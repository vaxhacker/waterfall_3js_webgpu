import { routeMenu } from './sdk-music-routes.mjs'
import { fillTracks } from './sdk-music-tracks.mjs'
import assert from 'node:assert/strict'

export async function checkHostedTransport(page) {
  await page.evaluate(async () => {
    const desk = window.waterfallMusic
    const channel = desk.project.addMidiTrack()
    desk.sequence.clock(120, 8)
    desk.script.run('add_device({channel:' + channel + ',key:"px"})')
    desk.script.run('add_device({channel:' + channel + ',key:"chain:legowelt"})')
    desk.sequence.setStep(channel, 1, { note: 36, velocity: 110 })
    // Position also advances after a worker fails over. Observe the actual
    // stereo transfer from the packaged renderer, including its sample bank.
    const NativeWorker = window.Worker
    let part
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        super(url, options)
        if (options?.name === 'WaterfallMusic instruments')
          this.addEventListener('message', ({ data }) => {
            part = data.parts?.find(row => row.channel === channel)
          }, { once: true })
      }
    }
    try {
      await desk.transport.play()
    } finally {
      window.Worker = NativeWorker
    }
    if (!desk.transport.playing) throw Error(desk.transport.error || 'Playback failed')
    const plays = data => data instanceof Float32Array && data.every(Number.isFinite) &&
      data.some(sample => Math.abs(sample) > 1e-5)
    if (!plays(part?.left) || !plays(part?.right) || part.left.length !== part.right.length)
      throw Error('The hosted instrument worker did not return a stereo drum hit')
  })
  await page.waitForFunction(() => window.waterfallMusic.transport.position > 0)
  await page.evaluate(() => window.waterfallMusic.close())
}

// Regression coverage for public hosts which do not use the sample toolbar.
export async function musicSessionChecks(page) {
  const state=await page.evaluate(async()=>{
    const {project,receiver,transport:t,sequence:s,controls}=window.waterfallMusic
    // Hosts can cancel in the synchronous starting notification, before
    // resume has even been called. That cancellation may not open a device.
    t.addEventListener('change',t.stop,{once:true})
    await t.play()
    if(t.starting||project.audio.context)throw Error('Cancelled start opened a device')
    const start=t.play()
    t.stop()
    await start
    const stopped=t.describe().state==='stopped'&&!project.audio.context
    const rejection=[]
    for(const value of [NaN,Infinity,-Infinity]){
      try {t.seek(value)}catch(e){rejection.push(e.name)}
    }
    t.seek(-1)
    const minimum=t.position
    t.seek(1e6)
    const atEnd=t.position===t.duration
    t.seek(.25)
    const before=t.step
    s.clock(90)
    const after=t.step
    t.stop()
    const initial=project.settings
    receiver.setScene({...initial,audioWf33X:13})
    const updated=project.settings.audioWf33X
    controls.set('@studio.audioWf33X',33)
    const controlled=controls.read('@studio.audioWf33X')
    const original=project.describe()
    await window.waterfallMusic.openInput({picture:null})
    const picture=window.waterfallMusic.launcher.active
    await window.waterfallMusic.openInput({target:'audioWf33X'})
    return {rejection,minimum,atEnd,before,after,stopped,updated,controlled,picture,
      unchanged:JSON.stringify(original)===JSON.stringify(project.describe())}
  })
  assert.ok(state.stopped && state.atEnd && state.unchanged)
  assert.deepEqual(state.rejection,['RangeError','RangeError','RangeError'])
  assert.equal(state.minimum,0)
  assert.equal(state.before,state.after)
  assert.deepEqual([state.updated,state.controlled,state.picture],[13,33,'sensor'])
  await page.locator('sensor-studio .matrix').waitFor({state:'attached'})
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.launcher.close('sensor')
    await h.desktop.open('spectra')
  })
  assert.equal(await page.locator('#desktop-spectra .patch small').count(),0)
  await page.getByRole('button',{name:'Show on desktop',exact:true}).click()
  const stage=page.locator('spectra-scope[projection]')
  await stage.waitFor()
  await page.evaluate(()=>window.waterfallMusic.desktop.close('spectra'))
  assert.ok(await stage.evaluate(node=>node.inert))
  await page.evaluate(()=>window.waterfallMusic.wallpaper.show('Ice'))
  await stage.waitFor({state:'detached'})
  assert.ok(await page.locator('img.backdrop').evaluate(async img=>{await img.decode();return img.naturalWidth>0}))

  // A retired recorder must leave no desk command, hidden route or default binding.
  assert.deepEqual(await page.evaluate(() => {
    const desk = window.waterfallMusic
    let rejected = false
    try { desk.controls.invoke('@open.sampler') } catch { rejected = true }
    return ['sampler' in desk.project, 'print' in desk, 'sampler' in desk.project.describe(), rejected]
  }), [false, false, false, true])
  const blocked = await page.evaluate(async () => {
    const { project } = window.waterfallMusic
    const external = new File(['unused'], 'test.wav')
    let reads = 0
    external.arrayBuffer = async () => { reads++; throw Error('File read') }
    const denied = await Promise.allSettled([
      project.clips.loadClip(0, external),
      project.chain.connect('File', external),
      project.chain.connect('Example', external, '', true),
    ])
    return { rejected: denied.every(r => r.status === 'rejected'), reads }
  })
  assert.deepEqual(blocked, { rejected: true, reads: 0 })
  const drop = await page.locator('duet-desktop[data-music]').evaluate(el => {
    const target = el
    return ['outside.wav','bank.json','curve.csv'].map(name => {
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(new File(['invalid'],name))
      return target.dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true,cancelable:true,composed:true}))
    })
  })
  assert.deepEqual(drop, [false,false,false])
  // An internal test clip stays private to the deck when the live voice is muted.
  const print=await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.sequence.clock(120,8)
    h.sequence.setStep(1,1,{velocity:95})
    h.project.receive('Wf33',1)
    h.mixer.tracks[0].print('Test clip',new AudioBuffer({length:4800,numberOfChannels:1,sampleRate:48000}))
    h.project.tune({audioMixFallsMute:1})
    const {blob}=await h.encode()
    const peak=new Int16Array(await blob.arrayBuffer(),44).reduce((n,x)=>Math.max(n,Math.abs(x)),0)
    await h.desktop.open('midi')
    return {peak,loaded:h.mixer.tracks[0].loaded,doubled:!!h.project.clips.clipBuffer(0)}
  })
  assert.deepEqual(print,{peak:0,loaded:true,doubled:false})
  await page.locator('music-dock > music-toolbar').waitFor()
  assert.equal(await page.locator('#play,#stop,#seek,[slot=audition],input[type=file][accept*=audio]').count(),0)
  assert.equal(await page.getByRole('button',{name:/Preview clips|Stop clip preview/i}).count(),0)
  // An SDK client can still play an internal take. Global Stop releases
  // that device even though the desktop has no clip playback controls.
  assert.deepEqual(await page.evaluate(async()=>{
    const {project,transport,desktop}=window.waterfallMusic
    await project.clips.play(0,()=>{})
    const started=!!project.clips.playbackContext()
    transport.stop()
    desktop.close('midi')
    await desktop.open('mixer')
    return [started,!!project.clips.playbackContext()]
  }),[true,false])
  // The mixer mixes. Export is the one place that saves sound.
  assert.equal(await page.locator('sound-mixer details').count(),0)
  await page.evaluate(()=>window.waterfallMusic.desktop.close('mixer'))
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.transport.loop=false
    h.transport.seek(h.transport.duration-.1)
    await h.transport.play()
    if(!h.transport.playing)throw Error(h.transport.error||'Playback never began')
  })
  await page.waitForFunction(()=>window.waterfallMusic.transport.describe().state==='stopped')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),0)
  await musicScriptChecks(page)
  console.log('Passed start cancellation, seek, sensor destinations, projection, clip loops, print isolation and global Stop')
}

async function musicScriptChecks(page) {
  const result = await page.evaluate(async () => {
    const { script, launcher, desktop, project, sequence, transport, controls, receiver } = window.waterfallMusic
    const run = code => script.run(code)
    const read = () => JSON.stringify([project.describe(), transport.describe()])
    const catalog=controls.describe()
    for(const {id} of launcher.apps)if(!Object.hasOwn(catalog.commands,'@open.'+id))
      throw Error('Unreachable app '+id)
    run('receive("Wf33", 1)')
    if(run('channel(1,{program:2}); get("audioWf33Sound")')!=='2')throw Error('Stale program')
    run('set("audioWf33Sound", 3); channel(1,{program:1})')
    if(run('get("audioWf33Sound")')!=='1')throw Error('Program write order')
    run('channel(1,{program:1}); set("audioWf33Sound", 2)')
    if(sequence.channel(1).program!==2)throw Error('Patch write order')
    if(run('tuning(432); loop(true); route("audioWf33X","A",true); route("audioWf33X","A")')!=='true' ||
      receiver.tuning!==432 || !transport.loop || !(project.settings.routes.audioWf33X&1))throw Error('Route and tuning')
    run('tuning(440); loop(false); route("audioWf33X","A",false)')
    const prior = read()
    for(const patch of [{audioRoot:999,audioWf33X:12},{audioTempo:61,tempo:62},{audioRoot:NaN}]){
      let failed=false
      try{project.tune(patch)}catch{failed=true}
      if(!failed||read()!==prior)throw Error('Invalid public patch committed')
    }
    const invalid = [
      'clock(83, 3); set("audioWf33X", 13); seek(.15); track(17)',
      'receive("Wf33", 4); step(1, 1, {velocity:128})',
      'clock(125); play(); stop()',
      'tuning(441); loop(true); route("audioWf33X","D",true); track(0)',
      'effects(1, {curve: -20}); effects(2, {highNote: 130})',
      'set("audioWf33X", -101)',
      'set("audioWf33X", 4); while(true) {}',
      'receive("Wf33", -1)',
      'set("audioWf33X", 13); get("constructor")',
      'step(2, 1, {notes: 55})',
      'window.document', 'fetch("local")', 'navigator', 'document', 'globalThis',
    ]
    for (const command of invalid) {
      let error = false
      try { run(command) } catch { error = true }
      if (!error || read() !== prior) throw Error('Invalid script changed the project or succeeded: ' + command)
    }
    const authored = receiver.authored.audioWf33Sound
    run('channel(2, {program: 2}); receive("Wf33", 2)')
    run('set("audioWf33X", 13)')
    if (receiver.authored.audioWf33Sound !== authored) throw Error('MIDI program leaked into saved patch')
    let events = 0
    project.addEventListener('change', () => events++)
    const answer = run('clock(144, 12); channel(2, {pan: 22}); track(1, {channel:2}); step(1, 1, {velocity:0}); set("audioWf33X", 33); seek(.25); channel(2).pan')
    const editCount = events
    if (run('effects(1, {gateScale:76}).gateScale') !== '76' || sequence.effects(1).gateScale !== 76)
      throw Error('MIDI effect did not reach the score')
    const keys = run('find("audioWf33X")')
    const functions = run('help()')
    const inputs = run('buses()')
    const cue = run('position()')
    run('stop()')
    await desktop.open('script')
    return { answer, editCount, keys, functions, inputs, cue, step:run('step(1, 1).velocity'),
      track:sequence.track(1).channel, channel:run('receive("Wf33")'), x:controls.read('@studio.audioWf33X'),
      tempo:sequence.tempo, length:sequence.length, stopped:transport.position===0 }
  })
  assert.match(result.keys, /audioWf33X/)
  assert.match(result.functions, /channel/)
  assert.match(result.inputs, /Wf33/)
  assert.deepEqual([result.answer,result.editCount,result.cue,result.step,result.track,result.channel,
    result.x,result.tempo,result.length,result.stopped],['22',1,'0.25','0',2,'2',33,144,12,true])
  const input = page.getByLabel('WaterfallScript input', {exact:true})
  await input.fill('get("audioWf33X")')
  // Both Run and the bottom tab strip must clear the window's resize grip.
  await page.locator('music-script-console').getByRole('button',{name:'Run',exact:true}).click()
  const output = page.locator('.music-script article pre').first()
  await output.waitFor()
  assert.equal(await output.textContent(),'33')
  await input.press('ArrowUp')
  assert.equal(await input.inputValue(),'get("audioWf33X")')
  await input.press('Shift+Enter')
  assert.match(await input.inputValue(),/\n/)
  await input.fill('set("audioWf33X",200)')
  await input.press('Enter')
  await page.locator('.music-script article pre[data-error]').waitFor()
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.settings.audioWf33X),33)
  // A failed command remains editable across tab and window changes.
  const panel = page.locator('music-script-console')
  const pick = name => panel.getByRole('button',{name,exact:true}).click()
  await pick('New terminal after Terminal 1')
  assert.equal(await input.inputValue(),'')
  await input.fill('set_channel({vol')
  await input.press('Tab')
  assert.equal(await input.inputValue(),'set_channel({volume')
  await input.fill('let privateValue = 27; privateValue')
  await input.press('Enter')
  assert.equal(await output.textContent(),'27')
  await pick('Move tabs to bottom')
  await pick('Close Terminal 2')
  assert.equal(await input.inputValue(),'set("audioWf33X",200)')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.script.language.names.includes('privateValue')),false)
  await pick('Reopen Terminal 2')
  await input.fill('privateValue + 2')
  await page.evaluate(()=>window.waterfallMusic.desktop.close('script'))
  await panel.waitFor({state:'detached'})
  await page.evaluate(()=>window.waterfallMusic.desktop.open('script'))
  assert.equal(await input.inputValue(),'privateValue + 2')
  await input.press('Enter')
  assert.equal(await output.textContent(),'29')
  await pick('Close Terminal 2')
  await pick('Move tabs to top')
  await page.evaluate(()=>window.waterfallMusic.desktop.close('script'))
  console.log('Passed WaterfallScript rollback, keyboard history, tab completion, tab isolation and recovery')
}

export async function musicTimingChecks(page) {
  const laps=await page.evaluate(()=>{
    const h=window.waterfallMusic
    const {sequence:s,project:p,transport:t}=h
    const initial=h.documents.save()
    try {
      p.tune({audioRoar:24})
      s.clock(120,2)
      const program=s.pattern(1)
      program.on=true
      Object.assign(program.lanes[0],{length:3,glide:0,low:10,high:90})
      program.lanes[0].values.splice(0,3,0,50,100)
      s.setPattern(1,program)
      const row=()=>Array.from({length:8},(_,i)=>{
        const seconds=i*s.seconds/2
        return [s.playhead(1,seconds),p.frame(seconds,true).audioRoar]
      })
      const synced=row()
      s.setPattern(1,{...program,sync:false,start:.125,offset:0})
      const free=row()
      t.loop=false
      t.seek(.21)
      s.clock(120,1)
      return {synced,free,clamped:t.position}
    } finally {
      t.stop()
      h.documents.load(initial)
    }
  })
  assert.deepEqual(laps.synced,Array(4).fill([[0,10],[1,50]]).flat())
  assert.deepEqual(laps.free,[[0,10],[1,10],[0,50],[1,90],[0,10],[1,50],[0,90],[1,10]])
  assert.equal(laps.clamped,.125)
  const proof = await page.evaluate(async()=>{
    const {transport:t,sequence:s,project:p,encode}=window.waterfallMusic
    const curves=[]
    for(const repeat of [true,false]){
      t.loop=repeat
      s.clock(120,16)
      t.seek(1.5)
      await t.play()
      if(!t.playing)throw Error(t.error||'No playback clock')
      if(p.chain.mode!=='Mix')throw Error('The sidechain does not follow the mix')
      const ctx=p.audio.context
      const before=ctx.currentTime
      const old=t.position
      s.clock(240)
      const cue=t.position
      curves.push([old,cue,ctx.currentTime-before])
      if (p.chain.mode!=='Mix')throw Error('Tempo edit lost the mixer tap')
      t.stop()
    }
    // A second instrument on the same strip must stay independent of the gate.
    const strip=p.audioTo(3)
    s.editChain(3,{add:'glassfin'})
    p.routeAudio(3,'Field')
    s.setStep(3,1,{note:60,velocity:127})
    s.clock(300,4)
    p.receive('Field',2)
    const first=async()=>{
      const {blob}=await encode()
      return Math.floor(new Int16Array(await blob.arrayBuffer(),44).findIndex(x=>Math.abs(x)>2)/2)
    }
    // The mix waits for its slowest device, so ask the desk itself when the clip starts.
    const open=await first()
    s.setStep(2,2,{velocity:127,gate:1})
    const gated=await first()
    t.stop()
    s.setStep(3,1,{velocity:0})
    p.routeAudio(3,strip)
    s.editChain(3,{remove:'glassfin'})
    return {curves,open,gated}
  })
  // The song keeps its beat. It also plays on while the new notes are computed, for as
  // many seconds as that takes, which the audio clock tells.
  for(const [old,cue,passed] of proof.curves)
    assert.ok(cue-old/2>-.03&&cue-old/2<passed+.03,JSON.stringify(proof))
  assert.ok(proof.open>=0 && proof.open<2405,'Glassfin starts at '+proof.open)
  assert.equal(proof.gated,proof.open,'Instrument gate muted Glassfin')
  console.log('Passed running tempo, loop, Mix input continuity and instrument gate tests')
}

export async function musicInternalMidiChecks(page) {
  await fillTracks(page)
  await page.evaluate(async()=>{
    const desk=window.waterfallMusic
    window.midiRequests = 0
    Object.defineProperty(navigator, 'requestMIDIAccess', { configurable: true, value: async () => {
      window.midiRequests++
      throw Error('Only controller input may request MIDI access')
    } })
    desk.sequence.clock(60,8)
    desk.sequence.setTrack(1,{channel:16,transpose:12})
    desk.sequence.setStep(1,1,{note:43,velocity:96,gate:100})
    desk.sequence.setStep(2,1,{velocity:66})
    await desk.desktop.open('midi')
  })
  const panel=page.locator('midi-channel-mixer')
  const adder=panel.locator('music-add-device')
  await adder.waitFor()
  assert.equal(await adder.count(),1,'One way to add a device')
  const kinds=new Map(await adder.evaluate(({entries})=>entries.filter(({key})=>key.startsWith('chain:')).map(({key,kind})=>[key.slice(6),kind])))
  const basic=['pitch','range','velocity','length','timing']
  for(const id of basic) assert.equal(kinds.get(id),'midi',id)
  for(const id of ['pedal','amp','cabinet','riffle']) assert.equal(kinds.get(id),'effect',id)
  assert.equal(kinds.get('onewave'),'instrument')
  assert.equal(kinds.size-basic.length,73)
  const opener=adder.getByRole('button',{name:'Add device'})
  const saved=await page.evaluate(()=>window.waterfallMusic.documents.save())
  await opener.click()
  const search=adder.getByRole('combobox',{name:'Search devices'})
  await search.fill('Pulse Forge')
  await adder.getByRole('treeitem',{name:'Pulse Forge',exact:true}).waitFor()
  await adder.locator('app-preview .unit').waitFor()
  await search.press('Escape')
  await search.waitFor({state:'detached'})
  assert.equal(await opener.getAttribute('aria-expanded'),'false')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.documents.save()),saved)
  const to = routeMenu(panel, 'MIDI channel 16 MIDI To')
  assert.deepEqual(await to.menu.evaluate(el => el.rows().map(row => row.id)),
    Array.from({ length: 16 }, (_, n) => String(n)))
  await to.choose('3')
  assert.equal(await to.value(), '3')
  assert.deepEqual(await page.evaluate(() => {
    const { sequence } = window.waterfallMusic
    return sequence.messages().filter(e => e.bytes[0] === 0x92).map(e => e.bytes)
  }), [[0x92, 55, 96]])
  await to.choose('0')
  assert.equal(await to.value(), '0')
  assert.equal(await page.evaluate(() => window.midiRequests), 0)
  console.log('Passed internal MIDI routing and device picker without requesting MIDI access')
}
