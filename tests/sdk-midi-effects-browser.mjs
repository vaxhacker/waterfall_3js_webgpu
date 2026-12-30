import assert from 'node:assert/strict'

/** Run against a freshly opened installed WaterfallMusic workstation. */
export async function midiEffectsChecks(page) {
  const viewport = page.viewportSize()
  const rack = page.locator('midi-effects-panel')
  const button = name => rack.getByRole('button', { name, exact: true })
  const track = n => button('Effects track ' + n)
  const number = name => rack.getByRole('spinbutton', { name, exact:true })
  const slider = name => rack.getByRole('slider', { name, exact:true })
  const set = async (name, value) => {
    await number(name).fill(String(value))
    await number(name).press('Enter')
  }
  const open = () => page.evaluate(() => window.waterfallMusic.desktop.open('midi-effects'))
  const close = () => page.evaluate(() => window.waterfallMusic.desktop.close('midi-effects'))
  const read = n => page.evaluate(track => window.waterfallMusic.sequence.effects(track), n)
  const wire = () => page.evaluate(() => window.waterfallMusic.sequence.messages().filter(e => e.voice !== undefined))
  const snapshot = () => page.evaluate(() => {
    const { project, sequence, transport } = window.waterfallMusic
    return { cells: sequence.steps(16), output: sequence.track(16), part: sequence.channel(3),
      other: sequence.effects(1), mix: project.settings.audioLevel, playing: transport.playing }
  })
  await page.evaluate(() => {
    const {sequence} = window.waterfallMusic
    sequence.clock(120,4)
    sequence.setTrack(16,{channel:3})
    sequence.setStep(16,2,{note:60,velocity:64,gate:100})
  })
  const pristine = await read(16)
  const original = await snapshot()
  const dry = await wire()
  const revision = () => page.evaluate(() => window.waterfallMusic.sequence.version)
  const beforeOpen = await revision()
  await open()
  await track(1).waitFor()
  assert.equal(await rack.getByRole('button',{name:/^Effects track /}).count(), 16)
  await track(16).click()
  assert.equal(await track(16).getAttribute('aria-pressed'), 'true')
  assert.match(await rack.getByRole('status').innerText(), /Track 16 → CH 03/)
  assert.equal(await revision(),beforeOpen)
  assert.deepEqual(await wire(),dry)

  await set('Low note',60)
  await set('High note',60)
  assert.equal(await slider('Low note').getAttribute('max'),'60')
  assert.equal(await slider('High note').getAttribute('min'),'60')
  await set('Curve',99)
  await slider('Curve').press('ArrowRight')
  assert.equal(await number('Curve').inputValue(),'100')
  await set('Gate %',50)
  await set('Offset ms',25)
  const edited = { ...pristine, lowNote:60, highNote:60, curve:100, gateScale:50, offsetMs:25 }
  assert.deepEqual(await read(16),edited)
  const processed = await wire()
  assert.deepEqual(processed.map(e => e.bytes),[[0x92,60,90],[0x82,60,0]])
  assert.equal(processed[0].voice,processed[1].voice)
  assert.ok(Math.abs(processed[0].seconds-0.15)<1e-10)
  assert.ok(Math.abs(processed[1].seconds-0.2125)<1e-10)
  assert.deepEqual(await snapshot(),original)
  const bypass = button('Bypass MIDI effects')
  await bypass.click()
  assert.equal(await bypass.getAttribute('aria-pressed'),'true')
  assert.deepEqual(await wire(),dry)
  assert.deepEqual(await read(16),{...edited,bypass:true})
  await track(1).click()
  assert.deepEqual(await read(1),pristine)
  assert.equal(await number('Offset ms').inputValue(),'0')
  await track(16).click()
  assert.equal(await number('Offset ms').inputValue(),'25')
  await bypass.click()
  assert.deepEqual(await wire(),processed)
  await close()
  await rack.waitFor({state:'detached'})
  await open()
  await track(16).click()
  assert.deepEqual(await read(16),edited)
  assert.deepEqual(await wire(),processed)

  // An external public editor updates both the live graph and exact editors.
  await page.evaluate(() => window.waterfallMusic.sequence.setEffects(16,{lowNote:61,highNote:62}))
  assert.equal(await number('Low note').inputValue(),'61')
  assert.equal(await number('High note').inputValue(),'62')
  assert.deepEqual(await wire(),[])
  if (viewport) {
    try {
      await page.setViewportSize({width:360,height:780})
      await track(16).scrollIntoViewIfNeeded()
      assert.ok(await rack.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'MIDI rack overflow on phone')
      await track(1).click()
      await track(16).click()
      await slider('Curve').press('ArrowLeft')
      assert.equal((await read(16)).curve,99)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await button('Reset track effects').click()
  assert.deepEqual(await read(16),pristine)
  assert.deepEqual(await wire(),dry)
  assert.deepEqual(await snapshot(),original)
  await close()
  await page.reload()
  console.log('Passed MIDI Effects rack, shared controls, bypass, filtering, score isolation and phone layout')
}

/** A channel processor and an audio destination are independent edits. */
export async function channelChainChecks(page) {
  await page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
  const mixer = page.locator('midi-channel-mixer')
  const control = (role,name) => mixer.getByRole(role,{name,exact:true})
  for (let i=1;i<=16;i++)
    assert.equal(await control('combobox','MIDI channel '+i+' MIDI To').inputValue(),'0')
  for (const title of ['Transpose','Note range']) {
    await control('combobox','Add effect to MIDI channel 1').click()
    await control('option',title).click()
  }
  await control('slider','MIDI channel 1 Pitch').press('ArrowRight')
  await control('button','Move Note range up').click()
  await control('button','Bypass Note range').click()
  await control('combobox','MIDI channel 1 Instrument').selectOption('Wf33')
  await control('combobox','MIDI channel 1 Audio To').selectOption('12')
  const result=await page.evaluate(async()=>{
    const {documents,sequence,controls,project,encode,transport}=window.waterfallMusic
    sequence.clock(120,4)
    sequence.setStep(1,1,{note:63,velocity:96})
    const save=documents.save()
    const old=JSON.parse(save)
    old.version=1
    old.samplerChannel=10
    delete old.routing
    delete old.legacySources
    delete old.clipOutputs
    delete old.audioTo
    delete old.chains
    documents.load(JSON.stringify(old))
    const legacy=project.audioTo(1)==='source'&&!sequence.chain(1).order.length
    documents.revert()
    const restored=documents.save()===save
    const order=sequence.chain(1).order
    const notes=sequence.messages().filter(e=>e.bytes[0]===144).map(e=>e.bytes[1])
    const peak=async()=>{
      const {blob}=await encode()
      return new Int16Array(await blob.arrayBuffer(),44).reduce((n,x)=>Math.max(n,Math.abs(x)),0)
    }
    const active=await peak()
    project.tune({audioMixChantMute:1})
    const silent=await peak()
    project.routeAudio(1,'Falls')
    const redirected=await peak()
    // Gate a second instrument on a silent channel into the SAME strip.
    // Its closed gate must not silence the first channel or an unrelated clip.
    project.routeAudio(2,'Falls')
    project.receive('Rings',2)
    const shared=await peak()
    project.receive('Rings',0)
    const before=transport.midi.describe().armed
    controls.devices.midi.enqueue(1,[144,36,120])
    return {legacy,restored,order,notes,active,silent,redirected,shared,before}
  })
  assert.ok(result.legacy&&result.restored&&result.active>0&&result.silent===0&&result.redirected>0&&result.shared>0)
  assert.deepEqual(result.order,['range','pitch'])
  assert.deepEqual(result.notes,[64])
  assert.deepEqual(result.before,[])
  const meter=control('meter','MIDI channel 1 input velocity')
  await page.waitForFunction(el=>el.getAttribute('aria-valuenow')==='120',await meter.elementHandle())
  await page.evaluate(()=>window.waterfallMusic.controls.devices.midi.enqueue(1,[128,36,0]))
  await page.waitForFunction(el=>el.getAttribute('aria-valuenow')==='0',await meter.elementHandle())
  console.log('Passed channel chain ordering, velocity, song recall and shared-strip export',result)
}

/** Check first launch, instrument listeners, track sends and audio destinations
 * through the same controls as the installed Music workstation. */
export async function stripRoutingChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  await mixer.waitFor()
  assert.equal(await page.evaluate(() => window.waterfallMusic.desktop.active), 'midi')
  const midi = n => mixer.getByLabel('MIDI channel ' + n + ' Instrument', {exact:true})
  const audio = n => mixer.getByLabel('MIDI channel ' + n + ' Audio To', {exact:true})
  const current = el => el.evaluate(select => select.selectedOptions[0].textContent.trim())
  assert.equal(await mixer.locator('.strip').count(), 16)
  for (let n = 1; n <= 16; n++) {
    assert.equal(await current(midi(n)), 'None')
    assert.equal(await audio(n).count(),0)
    const strip = mixer.locator('.strip').nth(n-1)
    assert.equal(await current(strip.getByLabel('MIDI channel '+n+' MIDI From',{exact:true})), 'No Input')
    assert.equal(await current(strip.getByLabel('MIDI channel '+n+' MIDI To',{exact:true})), 'No Output')
    assert.equal(await strip.getByRole('button',{name:'MIDI channel '+n+' Monitor Auto'}).getAttribute('aria-pressed'),'true')
  }
  const inside = el => el.evaluate(select => {
    const {left,top,right,bottom}=select.getBoundingClientRect()
    return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight
  })
  assert.ok(await inside(midi(1)))
  assert.equal(await mixer.getByRole('button',{name:/^(Routing|Strips|Play mix|Stop mix)$/}).count(),0)
  assert.equal(await mixer.locator('music-toolbar,music-audio-print').count(),0)
  await page.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
  const outputs = page.locator('sound-mixer')
  await outputs.waitFor()
  const strips = outputs.locator('.generators mix-strip')
  assert.equal(await strips.count(),31)
  assert.equal(await strips.locator('select[aria-label$=" Audio From"]').count(),31)
  assert.equal(await strips.locator('select[aria-label$=" Audio To"]').count(),31)
  assert.equal(await strips.locator('button[aria-label$=" Monitor Off"][aria-pressed=true]').count(),31)
  assert.deepEqual(await strips.evaluateAll(list => list.map(el=>el.audioStrip.input)),Array(31).fill(''))
  assert.equal(await outputs.locator('sound-studio,[data-device="Source"]').count(),0)
  assert.equal(await outputs.locator('rack-add').count(),1)
  await page.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
  await midi(3).selectOption('Wf33')
  await midi(3).selectOption('Rings')
  assert.equal(await current(midi(1)), 'None')
  assert.equal(await current(midi(3)), 'WF-33 +1')
  await midi(3).selectOption('Rings')
  assert.equal(await current(midi(3)), 'WF-33')
  await audio(3).selectOption('12')
  await mixer.getByRole('button',{name:'Select MIDI channel 3',exact:true}).click()
  const jump = mixer.getByRole('button',{name:'Audio 12 · Audio FX',exact:true})
  assert.ok(await inside(jump))
  await jump.click()
  await outputs.getByRole('region',{name:'Audio 12 signal chain'}).waitFor()
  assert.equal(await strips.nth(11).evaluate(el=>el.audioStrip.input),'MIDI 03 · WF-33')
  assert.equal(await strips.nth(2).evaluate(el=>el.audioStrip.input),'')
  const incoming = outputs.getByLabel('Audio 12 Audio From',{exact:true})
  await incoming.selectOption('Field')
  const mode=name=>outputs.getByRole('button',{name:'Audio 12 '+name,exact:true})
  assert.equal(await mode('Monitor Off').getAttribute('aria-pressed'),'true')
  await mode('Monitor Auto').click()
  await mode('Arm').click()
  await mode('Monitor In').click()
  assert.equal(await outputs.getByLabel('Audio 02 Audio To',{exact:true}).inputValue(),'main')
  const stage = outputs.getByLabel('Audio 12 tap',{exact:true})
  assert.equal(await current(stage),'Post FX')
  await stage.selectOption('0')
  assert.match(await strips.nth(11).evaluate(el=>el.audioStrip.input),/Audio 02 · Pre FX/)
  await incoming.selectOption('')
  assert.equal(await stage.count(),0)
  const outgoing = outputs.getByLabel('Audio 12 Audio To',{exact:true})
  await outgoing.selectOption('Birds')
  assert.equal(await incoming.locator('option[value="Birds"]').isDisabled(),true)
  await outputs.getByRole('button',{name:'Undo strip routing',exact:true}).click()
  assert.equal(await outgoing.inputValue(),'main')
  await outputs.getByRole('button',{name:'Disconnect MIDI 03 · WF-33',exact:true}).click()
  assert.equal(await current(audio(3)),'No Output')
  assert.equal(await current(midi(3)),'WF-33')
  await outputs.getByRole('button',{name:'Undo input',exact:true}).click()
  assert.equal(await current(audio(3)),'Audio 12')
  assert.equal(await strips.nth(11).evaluate(el=>el.audioStrip.input),'MIDI 03 · WF-33')
  await page.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
  await midi(3).selectOption('Wf33')
  assert.equal(await current(midi(3)), 'None')
  await midi(3).selectOption('Wf33')
  await midi(16).selectOption('Sampler')
  assert.equal(await current(midi(10)), 'None')
  assert.equal(await current(midi(16)), 'Sampler')
  assert.equal(await audio(16).inputValue(), '16')
  await page.evaluate(() => window.waterfallMusic.desktop.open('generate-catchwater'))
  const panel = page.locator('music-generator')
  await panel.getByLabel('Generator track').selectOption('9')
  // Devices never pick a channel. The strip owns both ends of the route.
  assert.equal(await panel.locator('select[aria-label*="MIDI"],select[aria-label*="channel"],select[aria-label$="Audio To"]').count(),0)
  const from = n => mixer.getByLabel('MIDI channel ' + n + ' MIDI From', {exact:true})
  const audioTo = audio(3)
  assert.equal(await current(from(3)), 'No Input')
  assert.ok(await from(9).locator('option[value="9"]').isDisabled())
  await from(3).selectOption('9')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.sequence.track(9).channel),3)
  assert.match(await from(9).locator('option[value="9"]').innerText(),/CH 03/)
  await from(3).selectOption('9')
  assert.equal(await current(from(3)), 'No Input')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.sequence.track(9).channel),9)
  await from(3).selectOption('9')
  assert.equal(await panel.locator('.plate,.casting,.topline strong').count(),0)
  await audioTo.selectOption('6')
  await panel.getByRole('button',{name:'Generator',exact:true}).click()
  const result = await page.evaluate(() => {
    const {documents,sequence,project,transport} = window.waterfallMusic
    sequence.editChain(3,{add:'pitch'})
    sequence.editChain(3,{set:{semitones:1}})
    sequence.setStep(3,1,{note:60,velocity:91})
    const snapshot = documents.save()
    project.receive('Wf33', 1)
    project.sampler.route({channel:10})
    project.routeAudio(3,'Synth')
    sequence.setTrack(9,{channel:4})
    documents.load(snapshot)
    const notes = stage => sequence.messages(stage).filter(e=>e.bytes[0]===0x92).map(e=>e.bytes[1])
    const odd = new sequence.constructor(() => 50)
    odd.clock(120,1)
    odd.setGenerator(1,{active:'pebblegrid',patches:{}})
    return {input:notes('input'), output:notes('output'), saved:documents.save()===snapshot,
      gate:project.channel('Rings'), receiver:project.channel('Wf33'), sampler:project.sampler.routing.channel,
      bus:project.audioTo(3), sends:[sequence.track(9).channel,sequence.track(3).channel],
      armed:transport.midi.describe().armed, odd:odd.messages().every(e=>e.seconds<=odd.seconds)}
  })
  assert.ok(result.saved && result.odd && result.input.length > 1)
  assert.deepEqual(result.output,result.input.map(n=>n+1))
  assert.deepEqual(result.sends,[3,3])
  assert.deepEqual(result.armed,[])
  assert.equal(result.receiver,3)
  assert.equal(result.sampler,16)
  assert.equal(result.gate,0)
  assert.equal(result.bus,'Drone')
  await page.evaluate(async () => {
    const {desktop}=window.waterfallMusic
    desktop.close('generate-catchwater')
    await desktop.open('generate-catchwater')
  })
  assert.equal(await panel.getByLabel('Generator track').inputValue(),'9')
  assert.equal(await audioTo.inputValue(),'6')
  console.log('Passed first launch, 16 MIDI and audio selectors, generator send, layered recall and rack processing')
}
/** The ten clocked instruments each have their own gate before the shared bus. */
export async function instrumentGateChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  const route = n => mixer.getByLabel('MIDI channel ' + n + ' Instrument', {exact:true})
  const audio = n => mixer.getByLabel('MIDI channel ' + n + ' Audio To', {exact:true})
  assert.equal(await route(4).locator('optgroup[label="Instrument gates"] option').count(),10)
  await route(4).selectOption('rack:floodbell')
  await audio(4).selectOption('6')
  await route(5).selectOption('rack:glaciermill')
  await audio(5).selectOption('6')
  await page.evaluate(() => window.waterfallMusic.desktop.open('floodbell'))
  const bell = page.locator('floodbell-studio')
  assert.equal(await bell.getByLabel('Ding Dong Dam MIDI gate').count(),0)
  assert.equal(await page.evaluate(() => window.waterfallMusic.project.channel('rack:floodbell')),4)
  const power = bell.getByRole('button',{name:'Power',exact:true})
  assert.equal(await power.getAttribute('aria-pressed'),'false')
  await route(3).selectOption('rack:floodbell')
  assert.equal(await page.evaluate(() => window.waterfallMusic.project.channel('rack:floodbell')),3)
  await route(4).selectOption('rack:floodbell')
  await power.click()
  const result = await page.evaluate(async () => {
    const {project,sequence,documents,encode} = window.waterfallMusic
    sequence.clock(120,4)
    const snapshot = documents.save()
    project.receive('rack:floodbell',0)
    documents.load(snapshot)
    const recalled = [project.channel('rack:floodbell'),project.channel('rack:glaciermill')]
    const peak = async () => {
      const {blob} = await encode()
      return new Int16Array(await blob.arrayBuffer(),44).reduce((n,x) => Math.max(n,Math.abs(x)),0)
    }
    const closed = await peak()
    sequence.setStep(4,1,{note:64,velocity:100,gate:100})
    const open = await peak()
    project.tune({audioMixDroneMute:1})
    const muted = await peak()
    project.routeAudio(4,'Falls')
    const moved = await peak()
    return {recalled,closed,open,muted,moved}
  })
  assert.deepEqual(result.recalled,[4,5])
  assert.ok(result.closed===0 && result.open>0 && result.muted===0 && result.moved>0,JSON.stringify(result))
  console.log('Passed device MIDI gate, shared strip, recall, mute and reroute',result)
}

/** Renderable channel devices are MIDI destinations. Selecting one twice
 * bypasses it without deleting the program or changing another channel. */
export async function channelDeviceChecks(page) {
  const mixer=page.locator('midi-channel-mixer')
  const route=mixer.getByLabel('MIDI channel 3 Instrument',{exact:true})
  const current=()=>route.evaluate(el=>el.selectedOptions[0].textContent.trim())
  const chain=()=>page.evaluate(()=>window.waterfallMusic.sequence.chain(3))
  await mixer.getByRole('button',{name:'Select MIDI channel 3',exact:true}).click()
  await route.selectOption('device:glassfin')
  assert.equal(await current(),'Glassfin')
  const face=mixer.locator('[data-model="glassfin"]')
  const program=face.getByLabel('Glassfin program')
  await program.selectOption('2')
  const active=await chain()
  await route.selectOption('device:glassfin')
  assert.equal(await current(),'None')
  assert.deepEqual((await chain()).patches,active.patches)
  await face.getByRole('button',{name:'Bypass Glassfin'}).click()
  assert.equal(await current(),'Glassfin')
  assert.deepEqual(await chain(),active)
  const next=await page.evaluate(()=>{
    const {sequence,documents,project}=window.waterfallMusic
    const before=documents.save()
    sequence.editChain(3,{remove:'glassfin'})
    documents.load(before)
    return [sequence.chain(3),sequence.chain(4).order,project.routedStrips().includes(project.audioTo(3))]
  })
  assert.deepEqual(next,[active,[],true])
  assert.ok(await face.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && Math.abs(el.getBoundingClientRect().width-el.parentElement.getBoundingClientRect().width)<1))
  console.log('Passed instrument selection, bypass, patch recall and device width')
}

/** A view change must never fork the track or introduce a second transport. */
export async function channelNameChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  const button = name => mixer.getByRole('button', { name, exact: true })
  const field = mixer.getByLabel('MIDI channel 1 name', { exact: true })
  const old = await page.evaluate(() => window.waterfallMusic.documents.save())
  await field.fill('  Bass line  ')
  await field.press('Enter')
  assert.equal(await field.inputValue(), 'Bass line')
  await field.fill('Discard')
  await field.press('Escape')
  assert.equal(await field.inputValue(), 'Bass line')
  assert.equal(await button('Routing').count(),0)
  assert.match(await mixer.getByLabel('MIDI channel 2 MIDI From',{exact:true}).locator('option[value="channel:1"]').innerText(), /Bass line/)
  await page.evaluate(async () => {
    const { desktop } = window.waterfallMusic
    desktop.close('midi')
    await desktop.open('mixer')
  })
  const audio = page.getByLabel('Audio channel 1 name', { exact: true })
  await audio.fill('Low end')
  await audio.press('Tab')
  assert.equal(await audio.inputValue(), 'Low end')
  const named = await page.evaluate(() => window.waterfallMusic.documents.save())
  await page.evaluate(async song => {
    const { desktop, documents } = window.waterfallMusic
    desktop.close('mixer')
    documents.load(song)
    await desktop.open('midi')
  }, old)
  assert.equal(await field.inputValue(), '')
  await page.evaluate(song => window.waterfallMusic.documents.load(song), named)
  assert.equal(await field.inputValue(), 'Bass line')
  await mixer.getByLabel('MIDI channel 1 Instrument',{exact:true}).selectOption('Wf33')
  const target = mixer.getByLabel('MIDI channel 1 Audio To', { exact: true })
  assert.match(await target.locator('option:checked').innerText(), /Low end/)
  assert.equal(await target.inputValue(), '1')
  assert.equal(await page.evaluate(() => window.waterfallMusic.transport.playing), false)
  await page.evaluate(song => window.waterfallMusic.documents.load(song), old)
}

export async function networkChecks(page) {
  const mixer = page.locator('midi-channel-mixer')
  const button = name => mixer.getByRole('button',{name, exact:true})
  const open = id => page.evaluate(id => window.waterfallMusic.desktop.open(id), id)
  const close = id => page.evaluate(id => window.waterfallMusic.desktop.close(id), id)
  const input = n => mixer.getByLabel('MIDI channel '+n+' MIDI From',{exact:true})
  const send = n => mixer.getByLabel('MIDI channel '+n+' MIDI To',{exact:true})
  const desk = page.locator('music-toolbar')
  await close('midi')
  const ids = await page.evaluate(() => window.waterfallMusic.desktop.apps
    .filter(app => app.id.startsWith('generate-')).map(app => app.id))
  assert.ok(ids.length)
  for (const id of ids) {
    await open(id)
    const face = page.locator('music-generator')
    await face.waitFor()
    assert.equal(await desk.count(),1,id)
    assert.ok(await desk.isVisible(),id)
    assert.equal(await face.getByRole('button',{name:/^(Play|Pause|Stop)( mix)?$/}).count(),0,id)
    await close(id)
  }
  await open('mixer')
  assert.equal(await page.locator('sound-mixer device-power[slot="transport"]').count(),0)
  await close('mixer')
  const id = ids.includes('generate-millrace') ? 'generate-millrace' : 'generate-catchwater'
  await open(id)
  const face = page.locator('music-generator')
  await face.getByRole('button',{name:'Generator',exact:true}).click()
  const label = await page.evaluate(id => window.waterfallMusic.desktop.apps.find(a=>a.id===id).title,id)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.describe().state),'stopped')
  await open('midi')
  assert.equal(await button('Routing').count(),0)
  assert.match(await input(3).locator('option[value="track:1"]').innerText(),new RegExp(label))
  await send(1).selectOption('3')
  assert.equal(await face.getByLabel('Generator send channel').count(),0)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.sequence.track(1).channel),1)
  await mixer.getByLabel('MIDI channel 3 Instrument',{exact:true}).selectOption('Wf33')
  assert.equal(await send(3).count(),0)
  await mixer.getByLabel('MIDI channel 3 Audio To',{exact:true}).selectOption('6')
  await input(5).selectOption('layer:1')
  assert.deepEqual(await page.evaluate(()=>window.waterfallMusic.sequence.layerChannels(1)),[5])
  const snapshot = await page.evaluate(() => window.waterfallMusic.documents.save())
  await input(5).selectOption('layer:1')
  assert.deepEqual(await page.evaluate(()=>window.waterfallMusic.sequence.layerChannels(1)),[])
  await desk.getByRole('button',{name:'Play mix',exact:true}).click()
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  await send(1).selectOption('4')
  assert.equal(await send(1).inputValue(),'4')
  assert.deepEqual(await page.evaluate(() => {
    const {sequence, transport} = window.waterfallMusic
    const notes = sequence.messages().filter(m=>m.bytes[0]>>4===9)
    return [transport.playing,[...new Set(notes.map(m=>m.bytes[0]))],sequence.track(2).channel,transport.midi.describe().armed]
  }),[true,[144,147],2,[]])
  await desk.getByRole('button',{name:'Stop mix',exact:true}).click()
  await page.evaluate(song=>window.waterfallMusic.documents.load(song),snapshot)
  assert.equal(await send(1).inputValue(),'3')
  assert.deepEqual(await page.evaluate(()=>window.waterfallMusic.sequence.layerChannels(1)),[5])
  assert.equal(await face.getByLabel('Generator send channel').count(),0)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.sequence.track(1).channel),1)
  assert.equal(await mixer.locator('.network').count(),0)
  assert.equal(await mixer.getByLabel('MIDI channel 3 Audio To',{exact:true}).inputValue(),'6')
  assert.equal(await desk.count(),1)
  console.log('Passed generator isolation, live routing, save and reload on channel strips',ids.length)
}
