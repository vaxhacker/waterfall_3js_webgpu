import { pickOption } from './music-dropdown.mjs'
import assert from 'node:assert/strict'

// Exercise detached/replaced clocks without starting a second playback device.
// Each test clock exposes just the public read and event surface of the transport.
async function rebindChecks(page) {
  const result = await page.evaluate(async () => {
    const { project, receiver, sequence } = window.waterfallMusic
    const clock = () => Object.assign(new EventTarget(), {
      project, position:0, playing:false, starting:false,
      describe() { return { state:this.playing ? 'playing' : 'stopped' } },
    })
    const first = clock(), next = clock()
    const view = Object.assign(document.createElement('midi-step-editor'), {
      project, receiver, sequence, transport:first,
    })
    const changes = []
    const read = async () => {
      await view.updateComplete
      const panel = view.shadowRoot.querySelector('px24-studio')
      const bars = view.shadowRoot.querySelector('step-values[label="Velocity"]')
      await bars.updateComplete
      const head = [...bars.shadowRoot.querySelectorAll('[role=slider]')].findIndex(cell => cell.hasAttribute('data-head'))
      changes.push([panel.running,head])
    }
    try {
      document.body.append(view)
      await read()
      first.playing = true
      first.dispatchEvent(new Event('change'))
      await read()
      view.transport = next
      await read()
      // Mutate the new clock without notifying it. A listener leaking from
      // the old clock would inadvertently repaint from the new one here.
      next.playing = true
      next.position = 0.25
      first.dispatchEvent(new Event('change'))
      first.dispatchEvent(new Event('tick'))
      await read()
      next.dispatchEvent(new Event('change'))
      await read()
      next.position = 0.5
      next.dispatchEvent(new Event('tick'))
      await read()
      view.remove()
      next.playing = false
      next.dispatchEvent(new Event('change'))
      next.dispatchEvent(new Event('tick'))
      await read()
      document.body.append(view)
      await read()
      next.playing = true
      next.position = 0.125
      next.dispatchEvent(new Event('change'))
      await read()
      return changes
    } finally {
      view.remove()
    }
  })
  assert.deepEqual(result, [
    [false,-1], [true,0], [false,-1], [false,-1], [true,2],
    [true,4], [true,4], [false,-1], [true,1],
  ])
}

// Real pointers and keys on the numbers, the volume, the Play key and the dial.
async function handChecks(page,toolbar,drawer) {
  const read = () => page.evaluate(()=>{
    const {project:p,sequence:s,transport:t} = window.waterfallMusic
    return {bpm:s.tempo,volume:p.settings.audioLevel,root:p.settings.audioRoot,at:t.position}
  })
  const state = () => page.evaluate(()=>window.waterfallMusic.transport.describe().state)
  const until = name => page.waitForFunction(name=>window.waterfallMusic.transport.describe().state===name,name)
  const number = name => toolbar.getByRole('spinbutton',{name,exact:true})
  const slider = name => toolbar.getByRole('slider',{name,exact:true})
  const before = await read()
  const drag = async (name,x,y,during) => {
    const box = await number(name).boundingBox()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width/2+x,box.y+box.height/2+y,{steps:5})
    await during?.()
    await page.mouse.up()
  }
  // Volume and pitch follow the hand. A new tempo starts the song's clock again, so it waits.
  await drag('BPM',30,0,async()=>{
    assert.equal((await read()).bpm,before.bpm)
    assert.notEqual(await number('BPM').inputValue(),String(before.bpm))
  })
  assert.ok((await read()).bpm > before.bpm)
  await number('BPM').dblclick()
  await drawer(true)
  await drag('Root Hz',20,0,async()=>assert.ok((await read()).root > before.root))
  await number('Root Hz').dblclick()
  assert.deepEqual(await read(),{...before,bpm:120,root:110})
  // The handle travels the length of the meter. The native input also
  // includes half a thumb at each end, significant on narrow screens.
  const groove = await toolbar.locator('stream-fader twin-meter').boundingBox()
  await page.mouse.click(groove.x+groove.width*.8,groove.y+groove.height/2)
  assert.ok(Math.abs((await read()).volume-80) < 5)
  // Arrows step, digits type an exact number, and Space still plays the song.
  await number('BPM').focus()
  await page.keyboard.press('ArrowUp')
  assert.equal((await read()).bpm,121)
  await number('BPM').click()
  await page.keyboard.type('97')
  assert.equal((await read()).bpm,121)
  await page.keyboard.press('Enter')
  assert.equal((await read()).bpm,97)
  await page.keyboard.type('132')
  await page.keyboard.press('Escape')
  assert.deepEqual([(await read()).bpm,await number('BPM').inputValue()],[97,'97'])
  await page.keyboard.press('Space')
  await until('playing')
  assert.equal(await number('BPM').inputValue(),'97')
  await page.keyboard.press('s')
  await until('stopped')
  // On the Play key Space and a click each count once, from the mouse and from the keyboard.
  await page.evaluate(()=>window.waterfallMusic.sequence.clock(120))
  const orb = toolbar.getByRole('button',{name:/^(Play|Pause) mix$/})
  await orb.click()
  await until('playing')
  await page.keyboard.press('Space')
  await until('paused')
  await orb.focus()
  await page.keyboard.press('Enter')
  await until('playing')
  await page.waitForTimeout(150)
  assert.equal(await state(),'playing')
  // The song plays on under a hand that holds the cap, and jumps when it lets go.
  const song = slider('Song position'), box = await song.boundingBox()
  const {duration} = await page.evaluate(()=>window.waterfallMusic.transport.describe())
  const seeks = () => page.evaluate(()=>window.barSeeks)
  await page.evaluate(()=>{
    const {transport} = window.waterfallMusic, {seek} = transport
    window.barSeeks = 0
    window.barSeek = seek
    transport.seek = at => { window.barSeeks++; seek(at) }
  })
  const middle = box.y+box.height/2
  await page.mouse.move(box.x+box.width*.25,middle)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.7,middle,{steps:12})
  assert.deepEqual([await seeks(),await state()],[0,'playing'])
  await page.mouse.move(box.x+box.width*.5,middle,{steps:4})
  await page.mouse.up()
  const at = await page.evaluate(()=>window.waterfallMusic.transport.position)
  assert.deepEqual([await seeks(),await page.evaluate(()=>window.waterfallMusic.transport.playing||window.waterfallMusic.transport.starting)],[1,true])
  assert.ok(at>=duration*.48 && at<duration*.5+.6,'It lands under the pointer: '+at+' of '+duration)
  await page.evaluate(()=>{ window.waterfallMusic.transport.seek = window.barSeek; window.waterfallMusic.transport.stop() })
  await page.mouse.click(box.x+box.width/2,middle)
  const clicked = (await read()).at
  assert.ok(Math.abs(clicked-duration/2) < duration*.02,'A click lands under the pointer: '+clicked+' of '+duration)
  await page.evaluate(()=>window.waterfallMusic.transport.seek(.5))
  await song.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal((await read()).at,1)
  await page.keyboard.press('Home')
  assert.equal((await read()).at,0)
  await page.evaluate(({bpm,volume,root})=>{
    const {project:p,sequence:s,transport:t} = window.waterfallMusic
    t.stop()
    s.clock(bpm)
    p.tune({audioLevel:volume,audioRoot:root})
  },before)
}

/** The place and the loop with a real mouse and keyboard. The song is left as it was found. */
async function songChecks(page,toolbar,drawer) {
  const read = fn => page.evaluate('(' + fn + ')(window.waterfallMusic)')
  const mark = edge => toolbar.getByRole('slider',{name:'Loop '+edge,exact:true})
  const drag = async (from,x,y) => {
    await page.mouse.move(from.x,from.y)
    await page.mouse.down()
    await page.mouse.move(from.x+x,from.y+y,{steps:6})
    await page.mouse.up()
  }
  await read(m => {
    m.transport.stop()
    m.transport.loop = true
    m.sequence.clock(120,16)
    m.transport.seek(0)
  })
  // The position is a readout. A drag, a click and typing on it move nothing.
  await read(m => m.transport.cue(13))
  const shown = toolbar.locator('slide-digits.place'), digits = await shown.boundingBox()
  await drag({x:digits.x+digits.width/2,y:digits.y+digits.height/2},0,16)
  await page.keyboard.type('3')
  assert.deepEqual([await read(m => m.transport.place),await shown.evaluate(el=>el.value)],[13,'1.4.2'])
  // Shift+Space goes on from where playback last stopped, wherever the cursor is.
  await read(m => { m.transport.stopPoint = 4 })
  await page.keyboard.press('Shift+Space')
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  assert.ok(await read(m => m.transport.place) < 12)
  await page.keyboard.press('Shift+Space')
  await page.waitForFunction(()=>!window.waterfallMusic.transport.playing)

  // Three quarters in a bar, as a script or another song sets them.
  await read(m => { m.sequence.clock(120,12); m.transport.cue(11) })
  assert.equal(await shown.evaluate(el=>el.value),'1.3.4')

  // Two marks, the line between them, and back to the whole song.
  const middle = async locator => {
    const box = await locator.boundingBox()
    return {x:box.x+box.width/2,y:box.y+box.height/2}
  }
  const one = (await middle(mark('end'))).x - (await middle(mark('start'))).x
  await drag(await middle(mark('start')),one/3,0)
  await drag(await middle(mark('end')),-one/6,0)
  assert.deepEqual(await read(m => ({...m.transport.loopRange})),{start:4,length:6})
  await drag(await middle(toolbar.locator('song-slider .line')),-one/6,0)
  assert.deepEqual(await read(m => ({...m.transport.loopRange})),{start:2,length:6})
  await mark('end').press('ArrowRight')
  assert.deepEqual(await read(m => JSON.parse(m.documents.save()).loopRange),{start:2,length:7})
  const start = await middle(mark('start'))
  await page.mouse.dblclick(start.x,start.y)
  assert.equal(await read(m => m.transport.chosenRange),undefined)
  assert.equal(await read(m => m.transport.place),11,'No mark moves the cursor')

  // The clock opens the same panel as More. Count the beats as eighths
  // without changing the length of a twelve-step bar.
  await toolbar.getByRole('button', {name:'Bars, time signature and loop',exact:true}).click()
  const select = (name,value) => pickOption(toolbar.getByRole('combobox', {name,exact:true}),value)
  await select('Bars','8')
  await select('Time signature','6/8')
  await select('Start bar','2')
  await select('End bar','5')
  await select('Loop mode','Ping-Pong')
  assert.deepEqual(await read(m => [m.sequence.bars,m.sequence.signature,m.transport.loopRange,m.transport.pingPong]),
    [8,{beats:6,unit:8},{start:12,length:48},true])
  await read(m => m.transport.cue(16))
  await toolbar.locator('.total').filter({hasText:'2/8'}).waitFor()
  assert.equal(await shown.evaluate(el=>el.value),'2.3.1')
  await select('Loop mode','Off')
  assert.equal(await mark('start').count(),0)
  await select('Loop mode','Forward')
  await select('Start bar','1')
  await select('End bar','8')
  await select('Time signature','3/4')
  await select('Bars','Auto')
  assert.deepEqual(await read(m => [m.sequence.bars,!!m.transport.chosenRange,m.transport.pingPong]),[1,false,false])
  await drawer(false)

  // Escape closes what is behind the key, and no window.
  const windows = () => read(m => m.desktop.apps.filter(app => m.desktop.isOpen(app.id)).map(app => app.id))
  const open = await windows()
  await drawer(true)
  await page.keyboard.press('Escape')
  await toolbar.locator('orb-bar .panel').waitFor({state:'hidden'})
  assert.deepEqual(await windows(),open)
  await read(m => {
    m.sequence.clock(120,16)
    m.transport.seek(0)
  })
}

// Tape controls belong to the cassette. Reopening its window recovers the same
// deck while the song stays where the toolbar left it.
export async function cassetteChecks(page,toolbar = page.locator('music-dock > music-toolbar')) {
  const song = () => page.evaluate(() => {
    const { transport, documents } = window.waterfallMusic
    return [transport.describe(),documents.save()]
  })
  const before = await song()
  const deck = page.locator('#desktop-four music-four')
  const close = page.getByRole('button',{name:'Close Waterfall Four',exact:true})
  const viewport = page.viewportSize()
  await page.locator('nav button[data-id=four]').click()
  await deck.waitFor()
  const first = await deck.elementHandle()
  try {
    assert.equal(await page.locator('music-toolbar').count(),1)
    assert.equal(await page.locator('midi-channel-mixer').count(),0)
    assert.equal(await deck.locator('#bars').count(),0)
    assert.equal(await deck.locator('button[id^=arm]').count(),4)
    assert.equal(await deck.locator('[data-listen]').count(),3)
    assert.equal(await deck.locator('#link').getAttribute('aria-pressed'),'false')
    await deck.locator('#link').click()
    assert.equal(await deck.locator('[data-listen=both]').getAttribute('aria-pressed'),'true')
    // Mount both windows so a second set of monitor keys cannot pass a deck-only check.
    await page.evaluate(() => window.waterfallMusic.desktop.open('mixer'))
    const mixer = page.locator('#desktop-mixer sound-mixer')
    try {
      await mixer.locator('music-route-menu[caption="Tape To"]').first().waitFor({ state:'attached' })
      assert.equal(await mixer.locator('four-output, music-four, [data-listen]').count(),0)
      assert.equal(await mixer.getByRole('button',{name:/mixer sync/i,includeHidden:true}).count(),0)
      assert.deepEqual(await deck.locator('[data-listen]').evaluateAll(keys => keys.map(key => key.dataset.listen)),
        ['song','both','tape'])
      assert.equal(await deck.getByRole('button',{name:/mixer sync/i,includeHidden:true}).getAttribute('aria-pressed'),'true')
    } finally {
      await page.evaluate(() => window.waterfallMusic.desktop.close('mixer'))
    }
    assert.equal(await deck.locator('.imprint').innerText(),'WATERFALL EXPERIMENTAL AUDIO DIST. BY WATERFALL CO.')
    await deck.locator('[data-listen=tape]').click()
    await close.click()
    await deck.waitFor({state:'detached'})
    // Leave Tape Only without reopening the deck or mixer.
    const restore = page.getByRole('button',{name:/Restore song audio/})
    await restore.click()
    await restore.waitFor({state:'hidden'})
    if (viewport) await page.setViewportSize({width:390,height:844})
    await page.getByRole('button',{name:'Apps',exact:true}).click()
    const search = page.getByRole('combobox',{name:'Find an app'})
    await search.fill('Waterfall Four')
    await search.press('Enter')
    await deck.waitFor()
    assert.ok(await deck.evaluate((el,first) => el === first,first))
    assert.equal(await deck.locator('[data-listen=tape]').getAttribute('aria-pressed'),'false')
    assert.equal(await deck.locator('[data-listen=both]').getAttribute('aria-pressed'),'true')
    assert.equal(await deck.locator('#link').getAttribute('aria-pressed'),'true')
    await deck.locator('#link').click()
    assert.ok(await page.locator('nav button[data-id=four]').isVisible())
    const windowBox = await page.locator('#desktop-four').boundingBox()
    const dock = await toolbar.boundingBox()
    assert.ok(windowBox.y + windowBox.height <= dock.y + 1)
    await close.click()
    await deck.waitFor({state:'detached'})
    assert.deepEqual(await song(),before)
  } finally {
    await first.dispose()
    if (viewport) await page.setViewportSize(viewport)
  }
}

// A direct desktop.open() would miss a missing or filtered Apps entry.
async function knobSettingsChecks(page) {
  const menu = page.locator('instrument-menu')
  const panel = page.locator('music-knob-settings')
  const close = page.getByRole('button',{name:'Close Knob Settings',exact:true})
  const shortcut = page.locator('nav button[data-id=knobs]')
  const viewport = page.viewportSize()
  const saved = () => page.evaluate(() => window.waterfallMusic.documents.save())
  const before = await saved()
  await panel.waitFor({state:'hidden'})
  await menu.getByRole('button',{name:'Apps',exact:true}).click()
  const apps = menu.getByRole('dialog',{name:'Apps'})
  await apps.getByRole('combobox',{name:'Find an app'}).fill('knob')
  await apps.getByRole('button',{name:'Knob Settings',exact:true}).click()
  await panel.getByRole('button',{name:'Lab Custom',exact:true}).waitFor()
  await close.click()
  await panel.waitFor({state:'hidden'})
  if (viewport && viewport.width >= 1180) {
    await shortcut.click()
    await panel.waitFor()
    await close.click()
    await panel.waitFor({state:'hidden'})
  }
  assert.equal(await saved(),before)
}

export async function toolbarChecks(page) {
  await knobSettingsChecks(page)
  const toolbar = page.locator('music-dock > music-toolbar')
  const openMixer = () => page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
  const closeMixer = () => page.evaluate(() => window.waterfallMusic.desktop.close('midi'))
  const steps = page.locator('midi-step-editor')
  const panel = steps.locator('px24-studio')
  const meter = steps.locator('step-values[label="Velocity"]')
  const transport = page.getByRole('toolbar',{name:'Transport'})
  const button = (host,name) => host.getByRole('button',{name,exact:true})
  const value = name => toolbar.getByRole('spinbutton',{name,exact:true})
  const more = button(toolbar,'More'), panelOf = toolbar.locator('orb-bar .panel')
  // One key opens the tuning, and what the bar has no room for.
  const drawer = async open => {
    if (await panelOf.isVisible() !== open) await more.click()
  }
  // The panel closes by itself when the hand goes anywhere else.
  const field = async name => {
    if (!await value(name).isVisible()) await drawer(true)
    return value(name)
  }
  const enter = async (name,n) => {
    await (await field(name)).fill(String(n))
    await value(name).press('Enter')
  }
  const viewport = page.viewportSize()
  await page.evaluate(async () => {
    const { launcher,project,sequence } = window.waterfallMusic
    project.addMidiTrack()
    sequence.clock(120,16)
    window.waterfallMusic.script.run('add_device({channel:1,key:"px"})')
    await launcher.open('steps')
  })
  await panel.waitFor()
  assert.equal(await panel.locator('.ruler strong').textContent(),'Lanes off')
  await rebindChecks(page)
  await openMixer()
  assert.equal(await page.locator('midi-channel-mixer music-toolbar').count(),0)
  await closeMixer()
  await toolbar.waitFor()
  assert.equal(await transport.count(),1)
  assert.equal(await page.locator('music-toolbar').count(),1)
  assert.equal(await steps.getByRole('button',{name:/^(Play|Pause|Stop)$/}).count(),0)
  // Shortcuts belong to the song, whichever window is in front.
  await page.evaluate(()=>document.activeElement?.blur?.())
  await page.keyboard.press('Space')
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  await page.keyboard.press('s')
  await page.waitForFunction(()=>window.waterfallMusic.transport.describe().state==='stopped')
  // The one volume for everything stays in reach, with every window closed.
  const volume = toolbar.getByRole('slider',{name:'Main volume',exact:true})
  assert.equal(await volume.inputValue(),String(await page.evaluate(()=>window.waterfallMusic.project.settings.audioLevel)))
  await volume.fill('31')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.settings.audioLevel),31)
  await page.evaluate(()=>window.waterfallMusic.project.tune({audioLevel:62}))
  await page.waitForFunction(host=>host.shadowRoot.querySelector('stream-fader').shadowRoot.querySelector('input').value==='62',await toolbar.elementHandle())
  // The bar is all there is on an empty desk, and still does everything.
  await page.evaluate(()=>window.waterfallMusic.launcher.close('steps'))
  assert.equal(await page.locator('desktop-window').count(),0)
  // Do the coordinate-based drags before the cassette check changes the viewport.
  await handChecks(page,toolbar,drawer)
  await cassetteChecks(page,toolbar)
  await page.evaluate(()=>window.waterfallMusic.launcher.open('steps'))
  await panel.waitFor()
  assert.equal(await (await field('Concert A')).inputValue(),'440')
  await enter('Concert A',432.5)
  await enter('Root Hz',196)
  await enter('BPM',240)
  await enter('Swing',35)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.script.run('clock().swing')),'35')
  await page.evaluate(()=>window.waterfallMusic.script.run('clock(240,16,0)'))
  assert.equal(await (await field('Swing')).inputValue(),'0')
  const settings = await page.evaluate(() => {
    const {project,sequence,transport} = window.waterfallMusic
    return [project.receiver.tuning,project.settings.audioRoot,sequence.tempo,transport.duration]
  })
  assert.deepEqual(settings,[432.5,196,240,1])
  assert.equal(await panel.getByRole('spinbutton',{name:'Audio BPM',exact:true}).count(),0)
  assert.equal(await panel.evaluate(view => view.settings.audioTempo),240)
  await page.evaluate(() => {
    const {project,sequence} = window.waterfallMusic
    project.receiver.tuneA(442)
    project.tune({audioRoot:165})
    sequence.clock(120)
    sequence.setPattern(1,{ ...sequence.pattern(1), on:true, sync:true })
  })
  assert.equal(await (await field('Concert A')).inputValue(),'442')
  assert.equal(await (await field('Root Hz')).inputValue(),'165')
  assert.equal(await (await field('BPM')).inputValue(),'120')
  await panel.locator('.ruler strong').filter({hasText:'Lanes idle'}).waitFor({state:'attached'})
  const version = await page.evaluate(() => window.waterfallMusic.sequence.version)
  await button(toolbar,'Play mix').click()
  await page.waitForFunction(() => window.waterfallMusic.transport.playing)
  await openMixer()
  await closeMixer()
  assert.equal(await transport.count(),1)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.playing),true)
  await button(toolbar,'Pause mix').waitFor()
  await panel.locator('.ruler strong').filter({hasText:'Lanes on'}).waitFor({state:'attached'})
  assert.equal(await panel.evaluate(view => view.running),true)
  await meter.locator('[data-head]').waitFor({state:'attached'})
  assert.equal(await page.evaluate(() => window.waterfallMusic.sequence.version),version)

  await button(toolbar,'Pause mix').click()
  await button(toolbar,'Play mix').waitFor()
  assert.equal(await panel.evaluate(view=>view.running),false)
  assert.equal(await meter.locator('[data-head]').count(),0)
  // The sidechain follows the mix without a choice, and through a pause.
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.chain.mode),'Mix')
  await page.evaluate(()=>window.waterfallMusic.transport.seek(0.5))
  // Half a second at 120 beats a minute is one beat.
  assert.equal(await toolbar.locator('song-slider').evaluate(el=>el.position),1)
  assert.equal(await toolbar.getByRole('slider',{name:'Song position'}).getAttribute('aria-valuetext'),'Bar 1, beat 2')
  for (const [part,shown] of [['slide-digits.place','1.2.1'],['slide-digits.time','0:00.5']])
    assert.equal(await toolbar.locator(part).evaluate(el=>el.value),shown)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),0.5)
  await button(toolbar,'Play mix').click()
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  await button(toolbar,'Pause mix').waitFor()
  await button(toolbar,'Stop mix').click()
  await button(toolbar,'Play mix').waitFor()
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),0)
  assert.equal(await panel.evaluate(view=>view.running),false)
  await songChecks(page,toolbar,drawer)

  if (viewport) {
    try {
      // The most digits every number can have: bar 16, 300 BPM, 50 %, 330 Hz, 432.5 Hz and full volume.
      const song = await page.evaluate(()=>{
        const {project:p,sequence:s,transport:t} = window.waterfallMusic
        const {audioLevel,audioRoot,audioSwing} = p.settings, {tuning} = p.receiver
        s.setStep(1,16,{note:60,velocity:1,bar:16})
        s.clock(300)
        p.tune({audioLevel:100,audioRoot:330,audioSwing:50})
        p.receiver.tuneA(432.5)
        t.seek(12.7)
        return {audioLevel,audioRoot,audioSwing,tuning}
      })
      assert.equal(await toolbar.locator('slide-digits.place').evaluate(el=>el.value),'16.4.3')
      // The floating bar leaves 12 px either side at each layout change.
      // Swing and export are out in the open wherever they fit. Tuning is in the panel at any width.
      for (const [width,open,swing,output,tuning] of [
        [1920,false,true,true,false],[1440,true,true,true,true],[1260,false,true,true,false],
        [1224,false,true,true,false],[1223,false,true,false,false],[1024,false,true,false,false],[1024,true,true,true,true],[964,false,true,false,false],
        [963,false,false,false,false],[768,false,false,false,false],[768,true,true,true,true],[744,false,false,false,false],[743,false,false,false,false],[500,false,false,false,false],
        [360,false,false,false,false],[360,true,true,true,true],[320,false,false,false,false],[320,true,true,true,true],
      ]) {
        await page.setViewportSize({width,height:760})
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        const play = await button(toolbar,'Play mix').boundingBox()
        assert.ok(await more.isVisible())
        await drawer(open)
        if (open) assert.deepEqual(await button(toolbar,'Play mix').boundingBox(),play,'Play stays put beside the panel at ' + width)
        assert.deepEqual([await value('Swing').isVisible(),await value('Root Hz').isVisible(),await value('Concert A').isVisible(),
          await button(toolbar,'Export WAV').isVisible()],
          [swing,tuning,tuning,output],'Panel ' + open + ' at ' + width)
        // Everything else is always in reach.
        for (const name of ['Play mix','Stop mix','Rewind','Loop']) assert.ok(await button(toolbar,name).isVisible(),name)
        for (const name of ['Main volume','Song position','Loop start','Loop end']) assert.ok(await toolbar.getByRole('slider',{name,exact:true}).isVisible(),name)
        assert.ok(await value('BPM').isVisible() && await toolbar.locator('slide-digits.place').isVisible())
        assert.equal((await toolbar.boundingBox()).height,width < 744 ? 140 : 108,'Height of the bar at ' + width)
        const dimensions = await toolbar.evaluate(async element => {
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const box = element.getBoundingClientRect()
          const deep = root => [...root.querySelectorAll('*')].flatMap(item => [item,...(item.shadowRoot ? deep(item.shadowRoot) : [])])
          const shown = deep(element.shadowRoot).filter(item => item.getClientRects().length)
          // What the eye sees and the hand takes. A number is its caption, its digits and its unit.
          const parts = shown.filter(item => item.matches('button,input[type=range],select,.caption,.value,slide-digits')).map(item => [item,item.getBoundingClientRect()])
          const name = item => item.getAttribute('aria-label') || item.label || item.textContent.trim()
          const covered = parts.flatMap(([a,p],i) => parts.slice(i+1)
            .filter(([,q]) => Math.min(p.right,q.right)-Math.max(p.left,q.left) > 1 && Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top) > 1)
            .map(([b]) => [a,b].map(name).join(' / ')))
          // Compare beat labels with one another, independently of the slider hit area.
          const beats = shown.filter(item => item.matches('.view > b'))
          for (let i = 1; i < beats.length; i++) {
            if (beats[i - 1].getBoundingClientRect().right > beats[i].getBoundingClientRect().left)
              covered.push([beats[i - 1], beats[i]].map(name).join(' / '))
          }
          // The tuning needle follows the song on both scales after a resize.
          const slider = element.shadowRoot.querySelector('song-slider')
          const dial = slider.shadowRoot.querySelector('.scale').getBoundingClientRect()
          const cap = slider.shadowRoot.querySelector('.cap').getBoundingClientRect()
          const needle = Math.abs(cap.left + cap.width/2 - (dial.left + dial.width * slider.position/(slider.bars*slider.beats))) < 1
          // Keep the other controls clear of the large Play key.
          const orb = shown.find(item => item.localName==='water-orb'), ball = orb.getBoundingClientRect()
          const near = shown.filter(item => item!==orb && item.getRootNode()!==orb.shadowRoot && !orb.contains(item) &&
            item.matches('button,input,.caption,.value,slide-digits,.tick,.slot,b,.cap')).filter(item => {
            const r = item.getBoundingClientRect(), gap = r.left-ball.right
            return gap < 6 && r.top < ball.bottom && r.bottom > ball.top
          }).map(name)
          const windows = [...element.getRootNode().querySelectorAll('desktop-window')]
            .map(panel => panel.getBoundingClientRect()).filter(panel => panel.height)
          const glass = shown.find(item => item.localName==='still-glass')
          const clear = (x,y) => !element.getRootNode().elementFromPoint(x,y)?.closest('music-dock')
          return {
            covered, near, needle,
            small: parts.filter(([item,r]) => item.matches('button,select,[type=range]') && Math.min(r.width,r.height) < 44)
              .map(([item,r]) => name(item) + ' ' + r.width + 'x' + r.height),
            cut: shown.filter(item => item.matches('button,.caption,.value,slide-digits') && item.scrollWidth > item.clientWidth + 1).map(name),
            outside: parts.filter(([,r]) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).map(([item]) => name(item)),
            volume: element.shadowRoot.querySelector('stream-fader').getBoundingClientRect().width >= (innerWidth < 340 ? 60 : 80),
            horizontal: element.scrollWidth <= element.clientWidth + 1 && box.width <= 1320 && box.left >= 6 &&
              Math.abs(box.left + box.right - innerWidth) < 1 && clear(box.left - 3,box.top + 40),
            vertical: box.top >= 0 && box.bottom === innerHeight - 10 && glass.getBoundingClientRect().bottom === box.bottom &&
              clear(innerWidth/2,innerHeight - 4),
            windows: windows.length > 0 && windows.every(panel => panel.bottom <= box.top + 1),
          }
        })
        assert.deepEqual(dimensions,{covered:[],near:[],needle:true,small:[],cut:[],outside:[],volume:true,horizontal:true,vertical:true,windows:true},'Transport clear of every window at ' + width)
        if (open && width === 1440) {
          // The dock stays the same size, but moves when the desk gets wider.
          await page.setViewportSize({width:1920,height:760})
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          const bar = await toolbar.boundingBox(), panel = await panelOf.boundingBox()
          assert.ok(Math.abs(panel.x + panel.width - (bar.x + bar.width - 10)) < 1,'More follows the floating bar')
        }
        if (open) await drawer(false)
      }
      await page.evaluate(({tuning,...settings})=>{
        const {project:p,sequence:s,transport:t} = window.waterfallMusic
        t.stop()
        s.clock(120)
        p.tune(settings)
        p.receiver.tuneA(tuning)
      },song)
      await enter('Concert A',440)
      // In high contrast every mark has the colour of text, on a plain sheet without the picture.
      await page.emulateMedia({forcedColors:'active'})
      const marks = await toolbar.evaluate(el=>{
        const bar = el.shadowRoot, inside = (tag,name) => bar.querySelector(tag).shadowRoot.querySelector(name)
        const text = getComputedStyle(inside('song-slider','b')).color
        const glass = bar.querySelector('orb-bar').shadowRoot.querySelector('still-glass')
        return {
          picture: glass.shadowRoot.querySelector('canvas').getClientRects().length,
          lines: getComputedStyle(inside('song-slider','.tick.bar')).backgroundColor===text,
          dots: getComputedStyle(inside('slide-digits.place','.dot')).backgroundColor===text,
        }
      })
      await page.emulateMedia({forcedColors:null})
      assert.deepEqual(marks,{picture:0,lines:true,dots:true})
      // The first Escape gives up the edit, the next one closes the panel.
      await page.setViewportSize({width:768,height:760})
      await enter('Swing',10)
      await value('Swing').click()
      await page.keyboard.type('44')
      await page.keyboard.press('Escape')
      assert.deepEqual([await panelOf.isVisible(),await value('Swing').inputValue()],[true,'10'])
      await page.keyboard.press('Escape')
      assert.equal(await panelOf.isVisible(),false)
      await enter('Swing',0)
      // The panel gives way to the export window, and to a message above the bar in a host without one.
      await page.setViewportSize({width:360,height:760})
      await drawer(true)
      await button(toolbar,'Export WAV').click()
      const exporter = page.locator('music-export').getByRole('button',{name:'Export',exact:true})
      await exporter.waitFor()
      assert.equal(await panelOf.isVisible(),false)
      await page.evaluate(()=>window.waterfallMusic.desktop.close('export'))
      await drawer(true)
      await toolbar.evaluate(el=>{
        el.openExport = undefined
        el.encode = async()=>{ throw Error('Nothing to export') }
      })
      await button(toolbar,'Export WAV').click()
      await toolbar.getByRole('alert').filter({hasText:'Nothing to export'}).waitFor()
      assert.equal(await panelOf.isVisible(),false)
      assert.equal(await page.evaluate(()=>window.waterfallMusic.project.receiver.tuning),440)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await page.reload()
  console.log('Passed PX-24XXL clock rebinding, shared transport, tuning, input release and phone toolbar checks')
}
