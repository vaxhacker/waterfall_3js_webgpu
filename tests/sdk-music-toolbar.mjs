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

// Real pointers and keys on the numbers, the volume, the orb and the slider.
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
  await drag('Main volume',0,-15,async()=>assert.ok((await read()).volume > before.volume))
  for (const name of ['BPM','Main volume']) await number(name).dblclick()
  await drawer(true)
  await drag('Root Hz',20,0,async()=>assert.ok((await read()).root > before.root))
  await number('Root Hz').dblclick()
  assert.deepEqual(await read(),{...before,bpm:120,volume:55,root:110})
  // The handle of the volume lies where it is grabbed.
  const groove = await slider('Main volume').boundingBox()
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
  // On the orb Space and a click each count once, from the mouse and from the keyboard.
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
  await page.evaluate(()=>{ delete window.waterfallMusic.transport.seek; window.waterfallMusic.transport.stop() })
  await page.mouse.click(box.x+box.width/2,middle)
  assert.ok(Math.abs((await read()).at-duration/2) < duration*.02,'A click lands under the pointer')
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

export async function toolbarChecks(page) {
  const toolbar = page.locator('music-dock > music-toolbar')
  const input = page.locator('music-input-status')
  const openMixer = () => page.evaluate(() => window.waterfallMusic.desktop.open('midi'))
  const closeMixer = () => page.evaluate(() => window.waterfallMusic.desktop.close('midi'))
  const steps = page.locator('midi-step-editor')
  const panel = steps.locator('px24-studio')
  const meter = steps.locator('step-values[label="Velocity"]')
  const transport = page.getByRole('toolbar',{name:'Transport'})
  const button = (host,name) => host.getByRole('button',{name,exact:true})
  const value = name => toolbar.getByRole('spinbutton',{name,exact:true})
  const more = button(toolbar,'Tuning and export'), panelOf = toolbar.locator('orb-bar .panel')
  // Narrow bars keep tuning and export in a panel. Small ones also keep swing there.
  const drawer = async open => {
    if (await more.isVisible() && await panelOf.isVisible() !== open) await more.click()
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
  await handChecks(page,toolbar,drawer)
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

  // The silent in-app mix tap needs no file, microphone, tab or hardware input.
  await page.evaluate(async () => {
    const { project, desktop } = window.waterfallMusic
    await desktop.open('input')
    await project.chain.connect('Mix')
    desktop.close('input')
  })
  const disconnect = button(input,'Disconnect sidechain')
  await disconnect.waitFor()
  assert.match(await input.locator('.source').innerText(),/Mixer output/)
  assert.equal(await transport.count(),1)
  await button(toolbar,'Pause mix').click()
  await button(toolbar,'Play mix').waitFor()
  assert.equal(await panel.evaluate(view=>view.running),false)
  assert.equal(await meter.locator('[data-head]').count(),0)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.chain.mode),'Mix')
  await page.evaluate(()=>window.waterfallMusic.transport.seek(0.5))
  // Half a second at 120 beats a minute is one beat.
  assert.equal(await toolbar.getByRole('slider',{name:'Song position'}).inputValue(),'1')
  assert.deepEqual(await toolbar.locator('slide-digits').evaluateAll(all=>all.map(el=>el.value)),['1.2.1','0:00.5'])
  assert.equal(await disconnect.isVisible(),true)
  await disconnect.click()
  assert.equal(await page.evaluate(()=>window.waterfallMusic.project.chain.mode),undefined)
  assert.equal(await disconnect.count(),0)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),0.5)
  await button(toolbar,'Play mix').click()
  await page.waitForFunction(()=>window.waterfallMusic.transport.playing)
  await button(toolbar,'Pause mix').waitFor()
  await button(toolbar,'Stop mix').click()
  await button(toolbar,'Play mix').waitFor()
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),0)
  assert.equal(await panel.evaluate(view=>view.running),false)

  if (viewport) {
    try {
      await page.evaluate(()=>window.waterfallMusic.project.chain.connect('Water'))
      await disconnect.waitFor()
      // Swing, tuning and export are out in the open wherever they fit.
      for (const [width,open,swing,tuning] of [
        [1440,false,true,true],[1100,false,true,true],[1099,false,true,false],[1024,false,true,false],[1024,true,true,true],[860,false,true,false],
        [740,false,false,false],[740,true,true,true],[500,false,false,false],[499,false,false,false],[360,false,false,false],[360,true,true,true],[320,false,false,false],[320,true,true,true],
      ]) {
        await page.setViewportSize({width,height:760})
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        const play = await button(toolbar,'Play mix').boundingBox()
        assert.equal(await more.isVisible(),width < 1100)
        await drawer(open)
        if (open) assert.deepEqual(await button(toolbar,'Play mix').boundingBox(),play,'Play stays put beside the panel at ' + width)
        assert.deepEqual([await value('Swing').isVisible(),await value('Root Hz').isVisible(),await value('Concert A').isVisible(),
          await button(toolbar,'Export WAV').isVisible()],[swing,tuning,tuning,tuning],'Panel ' + open + ' at ' + width)
        // Everything else is always in reach.
        for (const name of ['Play mix','Stop mix','Rewind','Loop']) assert.ok(await button(toolbar,name).isVisible(),name)
        for (const name of ['Main volume','Song position']) assert.ok(await toolbar.getByRole('slider',{name,exact:true}).isVisible(),name)
        assert.ok(await value('BPM').isVisible() && await toolbar.locator('.place').isVisible())
        assert.equal((await toolbar.boundingBox()).height,width < 500 ? 140 : 108,'Height of the bar at ' + width)
        const dimensions = await toolbar.evaluate(async element => {
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const box = element.getBoundingClientRect()
          const notice = element.getRootNode().querySelector('music-input-status').getBoundingClientRect()
          const deep = root => [...root.querySelectorAll('*')].flatMap(item => [item,...(item.shadowRoot ? deep(item.shadowRoot) : [])])
          const shown = deep(element.shadowRoot).filter(item => item.getClientRects().length)
          // What the eye sees and the hand takes. A number is its caption, its digits and its unit.
          const parts = shown.filter(item => item.matches('button,input[type=range],.caption,.value,slide-digits')).map(item => [item,item.getBoundingClientRect()])
          const name = item => item.getAttribute('aria-label') || item.label || item.textContent.trim()
          const covered = parts.flatMap(([a,p],i) => parts.slice(i+1)
            .filter(([b,q]) => Math.min(p.right,q.right)-Math.max(p.left,q.left) > 1 && Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top) > 1)
            .map(([b]) => [a,b].map(name).join(' / ')))
          // Nothing comes near the orb, not even the numbers under the slider.
          const orb = shown.find(item => item.localName==='water-orb'), ball = orb.getBoundingClientRect()
          const near = shown.filter(item => item!==orb && item.getRootNode()!==orb.shadowRoot && !orb.contains(item) &&
            item.matches('button,input,.caption,.value,slide-digits,.tick,.slot,b,.cap')).filter(item => {
            const r = item.getBoundingClientRect(), gap = r.left-ball.right
            return gap < 6 && r.top < ball.bottom && r.bottom > ball.top
          }).map(name)
          const windows = [...element.getRootNode().querySelectorAll('desktop-window')]
            .map(panel => panel.getBoundingClientRect()).filter(panel => panel.height)
          return {
            covered, near,
            small: parts.filter(([item,r]) => item.matches('button,[type=range]') && Math.min(r.width,r.height) < 44)
              .map(([item,r]) => name(item) + ' ' + r.width + 'x' + r.height),
            cut: shown.filter(item => item.matches('button,.caption,.value,slide-digits') && item.scrollWidth > item.clientWidth + 1).map(name),
            outside: parts.filter(([,r]) => r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight).map(([item]) => name(item)),
            horizontal: element.scrollWidth <= element.clientWidth + 1 && box.left === 0 && box.right === innerWidth,
            vertical: box.top >= 0 && box.bottom === innerHeight,
            notice: notice.height > 0 && notice.bottom <= box.top,
            windows: windows.length > 0 && windows.every(panel => panel.bottom <= notice.top + 1),
          }
        })
        assert.deepEqual(dimensions,{covered:[],near:[],small:[],cut:[],outside:[],horizontal:true,vertical:true,notice:true,windows:true},'Transport clear of every window at ' + width)
        if (open) await drawer(false)
      }
      await drawer(true)
      await enter('Concert A',440)
      assert.equal(await page.evaluate(()=>window.waterfallMusic.project.receiver.tuning),440)
      await disconnect.click()
      assert.equal(await disconnect.count(),0)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await page.reload()
  console.log('Passed PX-24XXL clock rebinding, shared transport, tuning, input release and phone toolbar checks')
}
