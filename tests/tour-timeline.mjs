import assert from 'node:assert/strict'

const draft = {
  name: 'Three falls', loop: false, cues: [
    { scene: 'Multnomah Falls', hold: 8, mode: 'Soft morph', out: 1, in: 1, keepVolume: true },
    { scene: 'Victoria Falls', hold: 10, mode: 'Fade', out: .5, in: 1.5, wait: true },
    { scene: 'Latourell Falls', hold: 8, mode: 'Cut', out: 1, in: 1 },
  ]
}

async function mount(page, initial) {
  await page.evaluate(tour => {
    const w = document.createElement('studio-window')
    w.id = 'timeline'
    w.heading = 'Tour Editor'
    const el = document.createElement('tour-editor')
    el.settings = window.model.defaults
    el.open(tour)
    window.model.updateWindowStyle(w.style, el.settings)
    w.append(el)
    document.body.append(w)
    el.leaks = []
    for (const name of ['cue-tour', 'tune', 'tour-loop', 'play-tour', 'present-tour'])
      w.addEventListener(name, e => el.leaks.push([e.type, e.detail]))
  }, initial)
  const editor = page.locator('#timeline tour-editor')
  await editor.locator('.cue').waitFor()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  return editor
}
const drag = async (page, handle, dx, cancel = false) => {
  const box = await handle.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y, { steps: 7 })
  if (cancel) await page.keyboard.press('Escape')
  await page.mouse.up()
}

export async function checkTimeline(page, browser, bundle) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1320, height: 840 })
  const el = await mount(page, draft)
  const panel = page.locator('#timeline')
  const strip = el.locator('tour-sequence')
  const clock = strip.getByLabel('Tour playhead', { exact: true })
  const button = name => el.getByRole('button', { name, exact: true })
  const clip = n => strip.locator('.clip').nth(n - 1)
  const read = () => el.evaluate(e => e.draft)
  const hold = n => el.getByLabel('Hold seconds ' + n)
  const undo = () => button('Undo tour edit').click()
  const scale = async () => (await strip.locator('.track').boundingBox()).width / 30
  try {
    assert.deepEqual(await read(), draft)
    assert.equal(await clock.getAttribute('max'), '30')
    assert.match(await strip.locator('output').textContent(), /\+ wait/)
    assert.ok(Math.abs((await clip(2).boundingBox()).width - 10 * await scale()) < .5)
    await button('Edit Fade after scene 2').click()
    assert.equal(await clock.inputValue(), '21')
    assert.equal(await hold(2).inputValue(), '10')
    const waveform = el.locator('.handoff path').first()
    const curve = await waveform.getAttribute('d')
    await el.getByRole('slider', {name:'Exit curve',exact:true}).press('ArrowRight')
    assert.notEqual(await waveform.getAttribute('d'), curve)
    await undo()
    const balance = el.getByLabel('Transition balance')
    const box = await balance.boundingBox()
    await balance.click({ position:{x:box.width/2,y:box.height/2} })
    const c = (await read()).cues[1]
    assert.deepEqual([c.out,c.in], [1,1])
    assert.equal(await clock.getAttribute('max'), '30')
    await undo()
    assert.deepEqual(await read(), draft)
    await clock.press('Home')
    await clock.press('ArrowRight')
    assert.equal(await clock.inputValue(), '0.1')
    await clock.press('End')
    assert.equal(await hold(3).inputValue(), '8')
    assert.deepEqual(await read(), draft)
    await button('Zoom in').click()
    assert.ok(await strip.locator('nav').evaluate(e => e.scrollLeft > 0 && e.scrollWidth > e.clientWidth))
    await button('Fit tour').click()
    await clip(2).click()
    assert.equal(await clock.inputValue(), '10')
    await clip(2).press('ArrowRight')
    assert.equal(await el.getByLabel('Scene 3', { exact: true }).inputValue(), 'Latourell Falls')
    assert.equal(await clip(3).evaluate(b => b.matches(':focus')), true)
    await clip(3).press('ArrowLeft')
    assert.equal(await clip(2).evaluate(b => b.matches(':focus')), true)
    const handle = clip(2).locator('.trim')
    await drag(page, handle, -4 * await scale(), true)
    assert.deepEqual(await read(), draft)
    await drag(page, handle, -4 * await scale())
    const trimmed = await read()
    assert.ok(Math.abs(trimmed.cues[1].hold - 6) < .04, JSON.stringify(trimmed.cues[1]))
    assert.deepEqual([trimmed.cues[1].out,trimmed.cues[1].in], [.5,1.5])
    assert.ok(Math.abs(+await clock.getAttribute('max') - 26) < .04)
    await undo()
    assert.deepEqual(await read(), draft)
    await button('Redo tour edit').click()
    assert.deepEqual(await read(), trimmed)
    await undo()
    await drag(page, clip(2).locator('.grip'), 12 * await scale(), true)
    assert.deepEqual(await read(), draft)
    await drag(page, clip(2).locator('.grip'), 12 * await scale())
    const reordered = await read()
    assert.deepEqual(reordered.cues, [draft.cues[0],draft.cues[2],draft.cues[1]])
    assert.equal(await el.getByLabel('Scene 3',{exact:true}).inputValue(), 'Victoria Falls')
    assert.equal(await clock.getAttribute('max'), '28')
    await button('Loop tour').click()
    assert.equal(await clock.getAttribute('max'), '30')
    await button('Move cue 3 earlier').click()
    await button('Remove cue 2').click()
    assert.equal((await read()).cues.length,2)
    await undo()
    assert.equal((await read()).cues[1].scene, 'Victoria Falls')
    await hold(2).fill('')
    await hold(2).press('Tab')
    assert.equal(await hold(2).inputValue(),'10')
    await hold(2).fill('4.25')
    await hold(2).press('Enter')
    assert.equal((await read()).cues[1].hold,4.25)
    assert.deepEqual(await el.evaluate(e => e.leaks), [])
    const before = await read()
    const stored = await page.evaluate(() => localStorage.getItem('cascade.tours.v1'))
    try {
      await page.evaluate(() => localStorage.setItem('cascade.tours.v1','[{"unsupported":true}]'))
      await button('Save').click()
      await el.getByText(/Saved “Three falls”/).waitFor()
      const after = await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.tours.v1')))
      assert.deepEqual(after, [before,{unsupported:true}])
      await panel.evaluate(e => e.hidden = true)
      await page.evaluate(() => document.body.append(document.createElement('tour-library')))
      const library = page.locator('tour-library')
      await library.getByRole('option',{name:'Saved · Three falls',exact:true}).click()
      assert.deepEqual(await library.evaluate(e => e.selected), before)
      await library.getByRole('option',{name:'Fractal Fever',exact:true}).click()
      await library.evaluate(e => {
        const editor = document.querySelector('#timeline tour-editor')
        editor.open(e.selected)
        e.remove()
      })
      await panel.evaluate(e => e.hidden = false)
      await el.getByLabel('Tour name').waitFor()
      assert.equal(await strip.locator('.clip[data-zero]').count(), 6)
      assert.equal(await strip.locator('.join scene-thumb').count(), 6)
      await button('Next scene').click()
      assert.equal(await hold(2).inputValue(), '0')
      await button('Previous scene').click()
      assert.equal(await hold(1).inputValue(), '0')
      await undo()
      assert.deepEqual(await read(), before)
    } finally {
      await page.evaluate(value => {
        if (value === null) localStorage.removeItem('cascade.tours.v1')
        else localStorage.setItem('cascade.tours.v1', value)
      }, stored)
    }
    await button('Play tour').click()
    await button('Present').click()
    assert.deepEqual(await el.evaluate(e => e.leaks), [['play-tour',before],['present-tour',before]])
    await el.evaluate(e => {
      e.frames = 0
      e.player = { tour:e.leaks[1][1], position:0, get progress() { e.frames++; return .5 } }
      e.playing = true
    })
    const frames = () => el.evaluate(e => e.frames)
    await page.waitForTimeout(200)
    assert.ok(await frames() >= 2)
    await panel.getByRole('button', { name:'Fold Tour Editor' }).click()
    await page.waitForTimeout(150)
    const last = await frames()
    await page.waitForTimeout(180)
    assert.equal(await frames(),last)
    await panel.getByRole('button', { name:'Expand Tour Editor' }).click()
    await page.waitForTimeout(180)
    assert.ok(await frames() > last)
    console.log('Tour timeline trim, reorder, scrub, balance, history, storage, live visibility and zero holds passed')
  } finally {
    await panel.evaluate(w => w.remove())
    await page.setViewportSize(size)
  }
  await phone(browser, bundle)
}

async function phone(browser, bundle) {
  const page = await browser.newPage({hasTouch:true, deviceScaleFactor:2, reducedMotion:'reduce',
    viewport: {width:390, height:844}})
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  try {
    const url = 'https://cascade.test/'
    await page.route(url, route => route.fulfill({ contentType:'text/html', body:'<flow-inspector hidden></flow-inspector>' }))
    await page.goto(url)
    await page.addScriptTag({content:bundle})
    const el = await mount(page, draft)
    const clip = el.locator('tour-sequence .clip').nth(1)
    await clip.tap()
    assert.equal(await el.getByLabel('Hold seconds 2').inputValue(), '10')
    const box = await clip.locator('.trim').boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const cdp = await page.context().newCDPSession(page)
    const touch = (type,touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart', [{x,y}])
    for (let i = 1; i <= 6; i++) await touch('touchMove', [{x:x-34*i/6,y}])
    // End at rest. A synthetic one-frame flick suppresses the next tap in Chromium.
    await page.waitForTimeout(160)
    await touch('touchEnd', [])
    await cdp.detach()
    const after = await el.evaluate(e => e.draft)
    assert.ok(after.cues[1].hold < 8 && after.cues[1].hold > 5)
    assert.deepEqual([after.cues[1].out,after.cues[1].in],[.5,1.5])
    await el.getByRole('button',{name:'Undo tour edit'}).tap()
    assert.deepEqual(await el.evaluate(e => e.draft),draft)
    await page.evaluate(() => {
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.tourText=text}}})
    })
    await el.getByRole('button',{name:'JSON',exact:true}).tap()
    await el.getByRole('button',{name:'Copy JSON',exact:true}).tap()
    assert.deepEqual(JSON.parse(await page.evaluate(() => window.tourText)), draft)
    await el.getByRole('button',{name:'JSON',exact:true}).tap()
    for (const width of [390,320,280,260]) {
      await page.setViewportSize({width,height:735})
      await page.waitForTimeout(70)
      const flaws = await el.evaluate(host => {
        const issues = []
        for (const box of host.shadowRoot.querySelectorAll('.desk,header,.placement,.cue,section,.meta,.step,.append,.arrange,.file,.actions')) {
          if (box.clientWidth && box.scrollWidth > box.clientWidth + 1) issues.push(box.className || box.localName)
        }
        return issues
      })
      assert.deepEqual(flaws, [], 'Tour Editor at ' + width)
      if (width === 390) await page.locator('#timeline').screenshot({path:'.cache/timeline-390-2x.png'})
    }
    assert.deepEqual(errors,[])
    console.log('2× touch trim, undo, copy and 260–390 px layouts passed')
  } finally {
    await page.close()
  }
}
