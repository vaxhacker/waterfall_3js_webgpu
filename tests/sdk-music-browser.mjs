import assert from 'node:assert/strict'

export async function checkHostedTransport(page) {
  await page.evaluate(async () => {
    const desk = window.waterfallMusic
    await desk.transport.play()
    if (!desk.transport.playing) throw Error(desk.transport.error || 'Playback failed')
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
    const picture=window.waterfallMusic.desktop.active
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
    await h.openInput('chainDepth')
    h.desktop.close('sensor')
  })
  await page.locator('#desktop-input side-chain').waitFor()
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.desktop.close('input')
    await h.desktop.open('spectra')
  })
  await page.getByRole('button',{name:'Show on desktop',exact:true}).click()
  const stage=page.locator('spectra-scope[projection]')
  await stage.waitFor()
  await page.evaluate(()=>window.waterfallMusic.desktop.close('spectra'))
  assert.ok(await stage.evaluate(node=>node.inert))
  await page.evaluate(()=>window.waterfallMusic.wallpaper.show('Ice'))
  await stage.waitFor({state:'detached'})
  assert.ok(await page.locator('img.backdrop').evaluate(async img=>{await img.decode();return img.naturalWidth>0}))

  // Inspect exact PCM at the patch bay on two laps. The longer second strip
  // must not retrigger the shorter one before the song returns to its start.
  const taps=await page.evaluate(async()=>{
    const {project,transport:t,sequence:s}=window.waterfallMusic
    const {clips}=project
    s.clock(120,2)
    const rate=48000
    const ctx=new OfflineAudioContext(2,rate,rate)
    const source=n=>{
      const b=ctx.createBuffer(1,n,rate)
      b.getChannelData(0)[30]=.5
      return b
    }
    clips.loadBuffer(0,source(2400))
    clips.loadBuffer(1,source(18800))
    const cycle=t.duration
    const gain=ctx.createGain()
    const ports=clips.patchClips(ctx,[ctx.destination,gain],0,0,false,cycle)
    const resumed=ctx.suspend(.3).then(()=>{ports.schedule();return ctx.resume()})
    const [pcm]=await Promise.all([ctx.startRendering(),resumed])
    ports.close()
    const channel=pcm.getChannelData(0)
    const peak=from=>Math.max(...channel.slice(from,from+2300).map(Math.abs))
    const proof=[cycle,peak(0),peak(2400),peak(24000)]
    clips.clearClip(0)
    clips.clearClip(1)
    return proof
  })
  assert.equal(taps[0],.5)
  // A running EQ can leave a very small IIR tail. A second hit would be well above -120 dBFS.
  assert.ok(taps[1]>.01&&taps[2]<1e-6&&Math.abs(taps[3]-taps[1])<.0001,JSON.stringify(taps))

  // A WF-33 print stays private to the deck. Muting the live voice must
  // leave silence in the song, even when the printed track is occupied.
  const print=await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.sequence.clock(120,8)
    h.sequence.setStep(1,1,{velocity:95})
    h.project.receive('Wf33',1)
    h.print()
    h.project.tune({audioMixFallsMute:1})
    const {blob}=await h.encode()
    const peak=new Int16Array(await blob.arrayBuffer(),44).reduce((n,x)=>Math.max(n,Math.abs(x)),0)
    await h.desktop.open('midi')
    return {peak,loaded:h.mixer.tracks[0].loaded,doubled:!!h.project.clips.clipBuffer(0)}
  })
  assert.deepEqual(print,{peak:0,loaded:true,doubled:false})
  await page.locator('midi-channel-mixer music-toolbar[slot=transport]').waitFor()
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
  await internalPrintChecks(page)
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

async function internalPrintChecks(page) {
  await page.locator('sound-mixer .print summary').click()
  const panel=page.locator('music-audio-print')
  const target=panel.getByLabel('Print to',{exact:true})
  const button=name=>panel.getByRole('button',{name,exact:true})
  const clear=n=>button('Clear Track '+n)
  const loaded=()=>page.evaluate(()=>window.waterfallMusic.mixer.tracks.map(t=>t.loaded))
  const output=n=>panel.getByLabel('Clip '+n+' output',{exact:true})
  const destinations=()=>page.evaluate(()=>JSON.parse(window.waterfallMusic.documents.save()).clipOutputs)
  const print=async n=>{
    await target.selectOption(String(n-1))
    await button('Print pattern to Track '+n).click()
  }
  assert.equal(await page.locator('music-toolbar').count(),0)
  await output(1).selectOption({label:'Audio 03'})
  await output(2).selectOption({label:'Audio 05'})
  assert.deepEqual(await destinations(),['Birds','Grains'])
  await print(1)
  await panel.getByText(/Track 1 is occupied/).waitFor()
  assert.deepEqual(await loaded(),[true,false])
  await print(2)
  await clear(2).waitFor()
  assert.deepEqual(await loaded(),[true,true])
  const outputs=await page.evaluate(async()=>{
    const {project,transport}=window.waterfallMusic
    transport.loop=true
    await transport.play()
    if(!transport.playing) throw Error(transport.error||'Could not test print protection')
    return [0,1].map(i=>!!project.clips.clipBuffer(i))
  })
  assert.deepEqual(outputs,[false,false])
  for(const n of [1,2]) assert.ok(await clear(n).isDisabled(),'Clearing a running track must be blocked')
  await page.evaluate(()=>window.waterfallMusic.transport.stop())
  await clear(1).click()
  assert.deepEqual(await loaded(),[false,true])
  await print(1)
  await clear(1).waitFor()
  assert.deepEqual(await loaded(),[true,true])
  await clear(2).click()
  assert.deepEqual(await loaded(),[true,false])
  await clear(1).click()
  assert.deepEqual(await loaded(),[false,false])
  assert.deepEqual(await destinations(),['Birds','Grains'],'Clearing takes must keep their routes')
  await output(1).selectOption({label:'Audio 01'})
  await output(2).selectOption({label:'Audio 02'})
  await page.evaluate(()=>window.waterfallMusic.desktop.close('mixer'))
}

async function musicScriptChecks(page) {
  const result = await page.evaluate(async () => {
    const { script, desktop, project, sequence, transport, controls, receiver } = window.waterfallMusic
    const run = code => script.run(code)
    const read = () => JSON.stringify([project.describe(), transport.describe()])
    const catalog=controls.describe()
    for(const {id} of desktop.apps)if(!Object.hasOwn(catalog.commands,'@open.'+id))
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
  await input.press('Enter')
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
  await page.evaluate(()=>window.waterfallMusic.desktop.close('script'))
  console.log('Passed WaterfallScript commands, rollback, scope, transport, prompt and keyboard history')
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
      p.clips.loadBuffer(1,new AudioBuffer({numberOfChannels:1,length:48000,sampleRate:48000}))
      const row=()=>Array.from({length:8},(_,i)=>{
        const seconds=i*s.seconds/2
        return [s.playhead(1,seconds),p.frame(seconds,true).audioRoar]
      })
      const synced=row()
      s.setPattern(1,{...program,sync:false,start:.125,offset:0})
      const free=row()
      t.seek(.85)
      p.clips.clearClip(1)
      const cue=t.position
      t.loop=false
      t.seek(.21)
      s.clock(120,1)
      return {synced,free,cue,clamped:t.position}
    } finally {
      t.stop()
      h.documents.load(initial)
    }
  })
  assert.deepEqual(laps.synced,Array(4).fill([[0,10],[1,50]]).flat())
  assert.deepEqual(laps.free,[[0,10],[1,10],[0,50],[1,90],[0,10],[1,50],[0,90],[1,10]])
  assert.ok(Math.abs(laps.cue-.1)<1e-8 && laps.clamped===.125,JSON.stringify(laps))
  const proof = await page.evaluate(async()=>{
    const {transport:t,sequence:s,project:p,encode}=window.waterfallMusic
    const curves=[]
    const make=frames=>new AudioBuffer({sampleRate:48000,numberOfChannels:1,length:frames})
    for(const repeat of [true,false]){
      t.loop=repeat
      for(const long of [false,true]){
        s.clock(120,16)
        if(long)p.clips.loadBuffer(1,make(144000))
        t.seek(long?2.6:1.5)
        await t.play()
        if(!t.playing)throw Error(t.error||'No playback clock')
        await p.chain.connect('Mix')
        if(p.chain.mode!=='Mix')throw Error('Could not connect the live mixer tap')
        const old=t.position
        s.clock(240)
        curves.push([old,t.position])
        if (p.chain.mode!=='Mix')throw Error('Tempo edit lost the mixer tap')
        t.stop()
        p.chain.disconnect()
        if(long)p.clips.clearClip(1)
      }
    }
    // A 1% gate at 300 BPM lasts 24 frames. Its entire duration falls
    // between two offline updates. Only the second impulse should pass.
    const b=make(9600)
    const pcm=b.getChannelData(0)
    pcm[80]=pcm[2405]=pcm[6200]=0.5
    p.clips.loadBuffer(0,b)
    s.clock(300,4)
    p.routeClip(0,'Field')
    p.receive('Field',2)
    s.setStep(2,2,{velocity:127,gate:1})
    // Modern clip routes join their destination after the instrument gate.
    // Earlier projects instead route clips through Field and Grains gates.
    const direct=await encode()
    const firstDirect=new Int16Array(await direct.blob.arrayBuffer(),44).findIndex(x=>Math.abs(x)>2)
    const {documents}=window.waterfallMusic
    const old=JSON.parse(documents.save())
    old.legacySources=true
    old.clipOutputs=['Field','Grains']
    documents.load(JSON.stringify(old))
    const {blob}=await encode()
    const left=new Int16Array(await blob.arrayBuffer(),44).filter((_,i)=>i%2===0)
    const first=left.findIndex(x=>Math.abs(x)>2)
    const middle=Math.abs(left[2405])
    const late=Math.abs(left[6200])
    t.stop()
    return {curves,firstDirect,first,middle,late}
  })
  for(const [old,cue] of proof.curves)assert.ok(Math.abs(cue-old/2)<.03,JSON.stringify(proof))
  assert.equal(Math.floor(proof.firstDirect/2),80,'Instrument gate muted an independent clip')
  assert.equal(proof.first,2405)
  assert.ok(proof.middle>200&&proof.late<proof.middle/20,JSON.stringify(proof))
  console.log('Passed running tempo, loop, Mix input continuity and sub-frame MIDI gate tests')
}

export async function musicMidiOutputChecks(page) {
  await page.evaluate(async()=>{
    const desk=window.waterfallMusic
    const wire=[]
    const port={id:'test-private-id',name:'Test device',state:'connected',
      async open(){this.opened=true},async close(){this.opened=false},
      send(bytes){wire.push([...bytes])}}
    const access=Object.assign(new EventTarget(),{outputs:new Map([[port.id,port]])})
    window.testMidi={wire,port,access,requests:[]}
    Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:async options=>{
      window.testMidi.requests.push(options)
      return access
    }})
    desk.sequence.clock(60,8)
    desk.sequence.setTrack(1,{channel:16,transpose:12})
    desk.sequence.setStep(1,1,{note:43,velocity:96,gate:100})
    desk.sequence.setStep(2,1,{velocity:66})
    await desk.desktop.open('midi')
  })
  const panel=page.locator('midi-channel-mixer')
  await panel.getByRole('button',{name:'Connect MIDI output'}).waitFor()
  const devices=panel.getByRole('group',{name:'Add a device'})
  const browser=devices.locator('music-device-browser')
  await browser.waitFor()
  const inventory=await browser.evaluate(menu=>{
    const choices=menu.catalog().filter(row=>!row.id.includes(':'))
    return [...new Set(choices.map(row=>row.family))].map(name=>[name,choices.filter(row=>row.family===name).map(row=>row.id)])
  })
  assert.deepEqual(inventory.map(([name])=>name),['Generators','Instruments','Audio FX','MIDI tools','Monitors'])
  const basic=['pitch','range','velocity','length','timing']
  const keys=inventory.flatMap(([,ids])=>ids)
  assert.equal(new Set(keys).size,keys.length,'Duplicate devices in category menus')
  for(const id of basic) assert.ok(keys.includes(id),id)
  const guitar=['pedal','amp','cabinet']
  for(const id of guitar) assert.ok(inventory.find(([name])=>name==='Audio FX')[1].includes(id),id)
  assert.ok(inventory.find(([name])=>name==='Instruments')[1].includes('onewave'))
  assert.equal(keys.length-basic.length,71)
  const saved=await page.evaluate(()=>window.waterfallMusic.documents.save())
  await browser.locator('.launch').click()
  await browser.getByLabel('Search devices and presets').fill('Pulse Forge')
  await browser.getByRole('treeitem',{name:/Pulse Forge/}).waitFor()
  await devices.locator('app-preview .art').waitFor()
  await page.keyboard.press('Escape')
  await browser.getByRole('dialog').waitFor({state:'hidden'})
  assert.equal(await page.evaluate(()=>window.waterfallMusic.documents.save()),saved)
  const button=name=>panel.getByRole('button',{name,exact:true})
  assert.equal(await page.evaluate(()=>window.testMidi.requests.length),0)
  await button('Connect MIDI output').click()
  const port=panel.getByLabel('MIDI output port')
  await port.selectOption('1')
  const arm=button('Send MIDI channel 16')
  await arm.waitFor()
  assert.deepEqual(await page.evaluate(()=>window.testMidi.requests),[{sysex:false}])
  assert.deepEqual(await page.evaluate(()=>window.testMidi.wire),[])
  await arm.click()
  await page.waitForFunction(()=>window.waterfallMusic.transport.midi.describe().armed.includes(16))
  assert.deepEqual(await page.evaluate(()=>{
    const h=window.waterfallMusic
    if(JSON.stringify(h.documents.save()).includes('test-private-id'))throw Error('Device leaked to song')
    return h.transport.midi.describe()
  }),{connected:true,armed:[16]})
  await page.evaluate(async()=>{
    const h=window.waterfallMusic
    h.desktop.close('midi')
    await h.transport.play()
    if(h.transport.error)throw Error(h.transport.error)
  })
  await page.waitForFunction(()=>window.testMidi.wire.some(e=>e[0]===159))
  const played=await page.evaluate(()=>{
    const {transport}=window.waterfallMusic
    transport.pause()
    const {port,access,wire}=window.testMidi
    port.state='disconnected'
    access.dispatchEvent(new Event('statechange'))
    return {wire,output:transport.midi.describe(),opened:port.opened}
  })
  assert.ok(played.wire.every(([status])=>(status&15)===15))
  assert.deepEqual(played.wire.filter(e=>e[0]>>4===9||e[0]>>4===8),[[159,55,96],[143,55,0]])
  assert.deepEqual(played.output,{connected:false,armed:[]})
  assert.equal(played.opened,false)
  console.log('Passed opt-in MIDI routing, device privacy, post-FX output, pause and hot unplug')
}
