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

/** The fields that say where the song is and how it is counted, with a real mouse
 * and keyboard. The song is left as it was found. */
async function fieldChecks(page, toolbar) {
  const read = fn => page.evaluate('(' + fn + ')(window.waterfallMusic)')
  const field = name => toolbar.getByRole('spinbutton',{name,exact:true})
  const position = field('Position')
  await read(m => {
    m.transport.stop()
    m.sequence.clock(120,16)
    m.transport.seek(0)
  })
  // Drag the beat: 16 px down are two beats.
  await position.fill('1.4.1')
  await position.press('Enter')
  const box = await position.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y + 16,{steps:4})
  await page.mouse.up()
  assert.equal(await read(m => m.transport.place),4)
  // A click selects one number. Typing replaces it, and arrow keys change it.
  await page.mouse.click(x,y)
  await page.keyboard.type('3')
  await page.keyboard.press('Enter')
  assert.equal(await position.inputValue(),'1.3.1')
  await page.mouse.click(x,y)
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  assert.equal(await read(m => m.transport.place),13)

  // The lower number offers what fits, and counts without changing the bar.
  const beats = field('Beats in a bar'), unit = toolbar.getByRole('combobox',{name:'Beat length',exact:true})
  await beats.fill('6')
  await beats.press('Enter')
  assert.deepEqual(await unit.locator('option').allTextContents(),['4','8','16'])
  await unit.selectOption('8')
  assert.equal(await read(m => m.sequence.length),12)
  await position.fill('1.6.2')
  await position.press('Enter')
  assert.equal(await read(m => m.transport.place),11)

  const length = field('Loop length'), start = field('Loop start')
  await length.fill('0.3')
  await length.press('Enter')
  await start.fill('1.3')
  await start.press('Enter')
  assert.deepEqual(await read(m => m.transport.loopRange),{start:4,length:6})
  assert.deepEqual(await read(m => { const { beatUnit, loopRange } = JSON.parse(m.documents.save()); return { beatUnit, loopRange } }),
    { beatUnit:8, loopRange:{start:4,length:6} })

  // Escape closes the metronome's menu and no window behind it.
  const windows = await read(m => m.desktop.apps.filter(app => m.desktop.isOpen(app.id)).map(app => app.id))
  await toolbar.getByRole('button',{name:'Metronome settings',exact:true}).click()
  const menu = toolbar.getByRole('dialog',{name:'Metronome',exact:true})
  await menu.getByRole('combobox',{name:'Count-in'}).selectOption('2 bars')
  await page.keyboard.press('Escape')
  await menu.waitFor({state:'hidden'})
  assert.equal(await read(m => m.transport.metronome.describe().countIn),2)
  assert.deepEqual(await read(m => m.desktop.apps.filter(app => m.desktop.isOpen(app.id)).map(app => app.id)),windows)
  await read(m => {
    m.transport.metronome.set({countIn:0})
    m.transport.setLoopRange()
    m.sequence.setSignature(4,4)
    m.sequence.clock(120,16)
    m.transport.seek(0)
  })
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
  const enter = async (name,n) => {
    await value(name).fill(String(n))
    await value(name).press('Enter')
  }
  const viewport = page.viewportSize()
  await page.evaluate(async () => {
    const { desktop,sequence } = window.waterfallMusic
    sequence.clock(120,16)
    await desktop.open('steps')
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
  await page.waitForFunction(host=>host.shadowRoot.querySelector('.volume input').value==='62',await toolbar.elementHandle())
  assert.equal(await value('Concert A').inputValue(),'440')
  await enter('Concert A',432.5)
  await enter('Root Hz',196)
  await enter('BPM',240)
  await enter('Swing',35)
  assert.equal(await page.evaluate(()=>window.waterfallMusic.script.run('clock().swing')),'35')
  await page.evaluate(()=>window.waterfallMusic.script.run('clock(240,16,0)'))
  assert.equal(await value('Swing').inputValue(),'0')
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
  assert.equal(await value('Concert A').inputValue(),'442')
  assert.equal(await value('Root Hz').inputValue(),'165')
  assert.equal(await value('BPM').inputValue(),'120')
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
  assert.equal(await toolbar.getByRole('slider',{name:'Song position'}).inputValue(),'0.5')
  assert.equal(await toolbar.locator('output').textContent(), '0.50s')
  assert.equal(await value('Position').inputValue(), '1.2.1')
  await value('Position').fill('1.3.2')
  await value('Position').press('Enter')
  assert.equal(await page.evaluate(()=>window.waterfallMusic.transport.position),1.125)
  // Shift+Space goes on from where playback last stopped, wherever the cursor is.
  await page.evaluate(()=>{ window.waterfallMusic.transport.stopPoint = 4 })
  await page.keyboard.press('Shift+Space')
  const begun = await page.waitForFunction(()=>{ const t = window.waterfallMusic.transport; return t.playing && [t.place] })
  const [from] = await begun.jsonValue()
  assert.ok(from >= 4 && from < 9,'Playback went on from step ' + from)
  await page.keyboard.press('Shift+Space')
  await page.waitForFunction(()=>!window.waterfallMusic.transport.playing)
  await page.evaluate(()=>window.waterfallMusic.transport.seek(0.5))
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

  await fieldChecks(page,toolbar)

  if (viewport) {
    try {
      await page.evaluate(()=>window.waterfallMusic.project.chain.connect('Water'))
      await disconnect.waitFor()
      const more = toolbar.getByRole('button',{name:/^Position, tempo/})
      for (const [width,open] of [[740],[360,false],[320,false],[320,true]]) {
        await page.setViewportSize({width,height:760})
        if (open !== undefined) {
          if (await more.getAttribute('aria-expanded') !== String(open)) await more.click()
          assert.equal(await value('BPM').isVisible(),open)
          assert.ok(await toolbar.getByRole('slider',{name:'Main volume'}).isVisible(),'Volume is always in reach')
        } else assert.equal(await more.isVisible(),false)
        const dimensions = await toolbar.evaluate(async element => {
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const box = element.getBoundingClientRect()
          const notice = element.getRootNode().querySelector('music-input-status').getBoundingClientRect()
          const shown = [...element.shadowRoot.querySelectorAll('button,output,input,label,music-position,music-signature,music-loop-range,music-tap,music-metronome')]
            .filter(item => item.getClientRects().length).map(item => [item,item.getBoundingClientRect()])
          const covered = shown.flatMap(([a,p],i) => shown.slice(i+1)
            .filter(([b,q]) => !a.contains(b) && !b.contains(a) &&
              Math.min(p.right,q.right)-Math.max(p.left,q.left) > 1 && Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top) > 1)
            .map(([b]) => [a,b].map(item => item.getAttribute('aria-label') || item.textContent.trim()).join(' / ')))
          const windows = [...element.getRootNode().querySelectorAll('desktop-window')]
            .map(panel => panel.getBoundingClientRect()).filter(panel => panel.height)
          return {
            covered,
            horizontal: element.scrollWidth <= element.clientWidth + 1 && box.left >= 0 && box.right <= innerWidth,
            vertical: box.top >= 0 && box.bottom <= innerHeight,
            notice: notice.height > 0 && notice.bottom <= box.top,
            windows: windows.length > 0 && windows.every(panel => panel.bottom <= notice.top + 1),
          }
        })
        assert.deepEqual(dimensions,{covered:[],horizontal:true,vertical:true,notice:true,windows:true},'Transport clear of every window at ' + width)
      }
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
