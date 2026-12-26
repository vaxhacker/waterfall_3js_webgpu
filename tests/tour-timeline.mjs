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
    el.auditions = []
    el.scrub = point => el.auditions.push(point ? [point.tour === el.draft,point.index,point.offset] : null)
    for (const name of ['cue-tour', 'tune', 'follow-tour', 'play-tour', 'present-tour', 'play-tour-at', 'tour-playback', 'choose-tour-scene'])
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
  const read = () => el.evaluate(e => JSON.parse(JSON.stringify(e.draft)))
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
    assert.equal((await el.getByLabel('Scene 3', { exact: true }).textContent()).trim(), 'Latourell Falls')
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
    assert.equal((await el.getByLabel('Scene 3',{exact:true}).textContent()).trim(), 'Victoria Falls')
    assert.equal(await clock.getAttribute('max'), '28')
    await el.getByRole('group', {name:'Follow action'}).getByRole('button', {name:'Loop',exact:true}).click()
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
    const marker = await el.evaluate(e => ({index:e.activeCue,offset:e.offset}))
    assert.deepEqual(await el.evaluate(e => e.leaks), [['play-tour-at',{tour:before,...marker}],['present-tour',before]])
    await el.evaluate(e => {
      e.frames = 0
      e.player = { tour:e.leaks[1][1], position:0, get progress() { e.frames++; return .5 } }
      e.playing = true
    })
    const frames = () => el.evaluate(e => e.frames)
    const waitForFrames = count => page.waitForFunction(n => document.querySelector('#timeline tour-editor').frames >= n, count)
    await waitForFrames(2)
    await panel.getByRole('button', { name:'Fold Tour Editor' }).click()
    // The meter stops when the browser reports the fold, which can take more than one frame.
    await strip.evaluate(node => new Promise((resolve, reject) => {
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) return
        clearTimeout(timer)
        observer.disconnect()
        resolve()
      })
      const timer = setTimeout(() => {
        observer.disconnect()
        reject(Error('Tour sequence still visible after folding'))
      }, 5000)
      observer.observe(node)
    }))
    const last = await frames()
    await page.waitForTimeout(180)
    assert.equal(await frames(),last)
    await panel.getByRole('button', { name:'Expand Tour Editor' }).click()
    await waitForFrames(last + 1)
    console.log('Tour timeline trim, reorder, scrub, balance, history, storage, live visibility and zero holds passed')
    await panel.evaluate(w => w.remove())
    await checkVideoExits(page)
    await transport(page)
  } finally {
    if (await panel.count()) await panel.evaluate(w => w.remove())
    await page.setViewportSize(size)
  }
  await phone(browser, bundle)
}

async function transport(page) {
  const el = await mount(page, draft)
  const panel = page.locator('#timeline')
  const sequence = el.locator('tour-sequence')
  const ruler = sequence.getByLabel('Tour playhead', {exact:true})
  const button = name => el.getByRole('button',{name,exact:true})
  const take = () => el.evaluate(e => e.leaks.splice(0))
  const state = () => el.evaluate(e => e.draft)
  await stableCamera(page, panel, el)
  const marker = () => ruler.evaluate(r => r.valueAsNumber)
  const at = async seconds => {
    const r = await ruler.boundingBox()
    return [r.x + r.width * seconds / 30, r.y + r.height / 2]
  }
  const check = async (index, offset) => {
    const calls = await take()
    assert.equal(calls.length,1)
    const [[name,detail]] = calls
    assert.equal(name, 'play-tour-at')
    assert.deepEqual(detail.tour, draft)
    assert.equal(detail.index,index)
    assert.ok(Math.abs(detail.offset-offset)<.04, JSON.stringify(detail))
    assert.equal(await panel.evaluate(e=>!!e.folded), false)
  }
  await page.mouse.click(...await at(21))
  await check(1,11)
  const saved = await marker()
  for (const cancel of [true,false]) {
    await page.mouse.move(...await at(4))
    await page.mouse.down()
    await page.mouse.move(...await at(25), {steps:8})
    assert.ok(Math.abs(await marker()-25)<.04)
    assert.deepEqual(await take(),[])
    const preview = await el.evaluate(e => e.auditions.splice(0))
    assert.ok(preview.length > 1 && preview.every(sample => sample?.[0]))
    assert.ok(preview.some(([,index]) => index === 1))
    assert.equal(preview.at(-1)[1], 2)
    assert.ok(Math.abs(preview.at(-1)[2]-3)<.04)
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await el.evaluate(e => e.auditions.splice(0)), [null])
    if (cancel) {
      assert.equal(await marker(),saved)
      assert.deepEqual(await take(),[])
    } else await check(2,3)
  }
  await ruler.press('Home')
  await ruler.press('Shift+ArrowRight')
  assert.equal(await marker(),1)
  assert.deepEqual(await take(),[])
  await ruler.press('Enter')
  await check(0,1)
  await ruler.press('End')
  await ruler.press('Enter')
  await check(2,8)
  await button('Zoom in').click()
  assert.ok(await sequence.locator('nav').evaluate(n => n.scrollLeft > 0))
  await page.mouse.click(...await at(20.5))
  await check(1,10.5)
  await button('Fit tour').click()
  await sequence.locator('.clip').nth(1).click()
  assert.deepEqual(await take(),[])
  await button('Play tour').click()
  await check(1,0)
  await button('Scene 2').click()
  assert.deepEqual(await take(),[['choose-tour-scene',{index:1,scene:'Victoria Falls'}]])
  await el.evaluate(e => {
    e.chooseScene(14, 'Multnomah Falls')
    e.chooseScene(1, 'Unknown scene')
  })
  assert.deepEqual(await state(),draft)
  await el.evaluate(e => e.chooseScene(1,'Multnomah Falls'))
  assert.equal(await button('Scene 2').evaluate(b => b.matches(':focus')),true)
  assert.equal((await state()).cues[1].scene,'Multnomah Falls')
  assert.deepEqual(await take(),[])
  await button('Undo tour edit').click()
  assert.deepEqual(await state(),draft)
  await el.getByLabel('Tour name').fill(' ')
  await page.mouse.click(...await at(12))
  assert.deepEqual(await take(),[])
  assert.match(await el.getByRole('status').first().textContent(), /needs a name/)
  await button('Undo tour edit').click()
  await button('Play tour').click()
  await check(1,0)
  await el.evaluate(e => {
    e.player = {tour:e.draft,position:1,progress:.5}
    e.playing = true
  })
  await page.waitForFunction(() => document.querySelector('tour-editor').shadowRoot.querySelector('tour-sequence')
    .shadowRoot.querySelector('input').valueAsNumber === 16)
  await button('Pause tour').click()
  assert.deepEqual(await take(),[['tour-playback','pause']])
  await el.evaluate(e => { e.paused=true })
  await button('Resume tour').click()
  assert.deepEqual(await take(),[['tour-playback','resume']])
  await el.evaluate(e => { e.paused=false })
  await button('Zoom in').click()
  const rail = sequence.locator('nav')
  await el.evaluate(e => {
    e.player.position=2
    e.player.progress=.8
  })
  await page.waitForFunction(() => document.querySelector('tour-editor').shadowRoot.querySelector('tour-sequence')
    .shadowRoot.querySelector('input').valueAsNumber > 28)
  assert.ok(await rail.evaluate(n=>n.scrollLeft>0))
  await rail.evaluate(n=>n.scrollLeft=0)
  await page.waitForTimeout(180)
  assert.equal(await rail.evaluate(n=>n.scrollLeft),0,'Manually scrolling to an earlier cue stays put')
  await button('Fit tour').click()
  await page.mouse.click(...await at(4.2))
  await check(0,4.2)
  await sequence.locator('.clip').nth(2).click()
  assert.deepEqual(await take(),[])
  await page.waitForTimeout(150)
  assert.equal(await marker(),22, 'Clip inspection stays put during playback')
  console.log('Tour ruler click, single drag commit, cancellation, zoom, keyboard, validation, transport and scene return passed')
}

async function stableCamera(page, panel, el) {
  const frame = () => page.evaluate(() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const dimensions = () => el.evaluate(e=>{
    const root=e.shadowRoot
    return [e.parentElement,e,root.querySelector('tour-sequence'),root.querySelector('.cue'),root.querySelector('.shot')].map(node=>{
      const b=node.getBoundingClientRect()
      return [b.width,b.height,node===e.parentElement ? b.top : b.top-e.getBoundingClientRect().top]
    })
  })
  const preset = el.getByLabel('Camera moves preset', {exact:true})
  const apply = el.getByRole('button',{name:'Apply Camera moves preset', exact:true})
  const summary = el.locator('shot-controls summary')
  for(const [width,height,theme] of [[1320,840], [1040,700,'Atari ST'],[850,750,'Amiga Workbench'],[390,844]]) {
    await page.setViewportSize({width,height})
    await panel.evaluate((w,theme)=>{
      const s=window.model.defaults
      window.model.updateWindowStyle(w.style,theme ? {...s,theme} : s)
    },theme)
    await frame()
    const original=await dimensions()
    await summary.click()
    assert.deepEqual(await dimensions(),original,'Camera opened at '+width)
    await preset.selectOption('Pool skim')
    assert.equal(await apply.count(),0)
    await frame()
    assert.deepEqual(await dimensions(),original,'Camera applied at '+width)
    assert.equal(await el.getByLabel('Move target').inputValue(),'Pool')
    assert.equal((await el.locator('tour-sequence .camera span').textContent()).trim(),'Pool')
    await el.getByRole('button',{name:'Undo tour edit'}).click()
    assert.deepEqual(await dimensions(),original,'Camera reverted at '+width)
    await preset.selectOption('Pool skim')
    await el.getByRole('button',{name:'Next scene'}).click()
    assert.notEqual(await preset.inputValue(),'Pool skim','The camera move stays with its own cue')
    await el.getByRole('button',{name:'Previous scene'}).click()
    assert.equal(await el.getByLabel('Move target').inputValue(),'Pool')
    await el.getByRole('button',{name:'Undo tour edit'}).click()
    await summary.click()
  }
  await page.setViewportSize({width:1320,height:840})
  await frame()
  console.log('Camera move kept window, timeline and window geometry through preset selection and Undo on glass, Atari ST and Amiga Workbench')
}

async function phone(browser, bundle) {
  const page = await browser.newPage({hasTouch:true, deviceScaleFactor:2, reducedMotion:'reduce',
    viewport: {width:390, height:844}})
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror',e => errors.push(e.message))
  try {
    const url = 'https://cascade.test/'
    await page.route(url, route => route.fulfill({ contentType:'text/html', body:'' }))
    await page.goto(url)
    await page.addScriptTag({content:bundle})
    const el = await mount(page, draft)
    const ruler = el.getByLabel('Tour playhead', { exact:true })
    await ruler.tap()
    const [[event,detail]] = await el.evaluate(e => e.leaks.splice(0))
    assert.equal(event,'play-tour-at')
    assert.equal(detail.index,1)
    assert.ok(Math.abs(detail.offset-5)<.1)
    const clip = el.locator('tour-sequence .clip').nth(1)
    await clip.tap()
    assert.equal(await el.getByLabel('Hold seconds 2').inputValue(), '10')
    const box = await clip.locator('.trim').boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const cdp = await page.context().newCDPSession(page)
    const touch = (type,touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const face = await ruler.boundingBox()
    const finger = ratio => [{x:face.x+ratio*face.width,y:face.y+face.height/2}]
    await touch('touchStart',finger(.25))
    await touch('touchMove',finger(.8))
    assert.deepEqual(await el.evaluate(e=>e.leaks),[])
    assert.equal(await el.evaluate(e=>e.auditions.at(-1)?.[1]), 2)
    await touch('touchCancel',[])
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    assert.equal(await ruler.inputValue(),'10')
    assert.deepEqual(await el.evaluate(e=>e.leaks),[])
    await touch('touchStart',finger(.25))
    await touch('touchMove',finger(.8))
    assert.deepEqual(await el.evaluate(e=>e.leaks),[])
    await touch('touchEnd',[])
    const [[kind,mark],...rest] = await el.evaluate(e=>e.leaks.splice(0))
    assert.equal(kind,'play-tour-at')
    assert.equal(rest.length,0)
    assert.equal(mark.index,2)
    assert.ok(mark.paused, 'a drag from an idle editor should land paused')
    assert.equal(await el.evaluate(e=>e.auditions.at(-1)), null)
    assert.ok(Math.abs(mark.offset-2)<.1)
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
    await page.setViewportSize({width:390,height:844})
    await el.getByRole('button', {name:'Wipes & moves Toaster'}).tap()
    const desk = el.locator('video-transition')
    await desk.getByRole('button', {name:'Moves',exact:true}).tap()
    await desk.getByRole('button', {name:'Page peel',exact:true}).tap()
    const preview = desk.getByLabel('Preview position')
    await el.evaluate(e => {
      const scrub = e.scrub
      e.scrub = (point, screen) => {
        if (point) e.monitorUsed = screen
        scrub(point)
      }
    })
    await preview.scrollIntoViewIfNeeded()
    const bar = await preview.boundingBox()
    const fingerOnBar = fraction => [{x:bar.x+bar.width*fraction, y:bar.y+bar.height/2}]
    const dragBar = await page.context().newCDPSession(page)
    await dragBar.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingerOnBar(.5)})
    await dragBar.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingerOnBar(.82)})
    await dragBar.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await dragBar.detach()
    assert.ok(Number(await preview.inputValue()) > 75)
    assert.equal(await el.evaluate(e=>e.auditions.at(-1)), null)
    assert.ok(await el.evaluate(e => e.monitorUsed === e.shadowRoot.querySelector('video-transition').shadowRoot.querySelector('canvas')))
    for (const width of [390,320,280,260]) {
      await page.setViewportSize({width,height:844})
      assert.ok(await el.locator('dialog').evaluate(d => d.matches(':modal') && d.clientWidth <= innerWidth && d.clientHeight <= innerHeight))
      assert.equal(await desk.locator('article').evaluate(node => node.scrollWidth <= node.clientWidth+1), true, 'TOASTER fits at '+width)
    }
    await desk.getByRole('button',{name:'Cancel'}).tap()
    assert.deepEqual(await el.evaluate(e => e.draft),draft)
    assert.deepEqual(errors,[])
    console.log('2× touch trim, undo, copy, preview drag and 260–390 px layouts passed')
  } finally {
    await page.close()
  }
}

// Giving the same scene two different exits must never change the running mix.
export async function checkVideoExits(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1320, height: 840 })
  const first = { ...draft.cues[1], fadeLight: 34, accentWindow: .25, keepVolume: true }
  const original = { ...draft, name: 'Video test', cues: [first, draft.cues[0], first] }
  const editor = await mount(page, original)
  const panel = page.locator('#timeline')
  const button = name => editor.getByRole('button', { name, exact: true })
  const style = editor.getByLabel('Transition 1', { exact: true })
  const read = () => editor.evaluate(e => e.draft)
  const sheet = editor.getByRole('article', { name: 'TOASTER' })
  try {
    await editor.evaluate(e => {
      const scrub = e.scrub
      e.previewCues = new Set()
      e.scrub = point => {
        if (point) e.previewCues.add(point.tour.cues[point.index])
        scrub(point)
      }
      e.live = { name: 'Zigzag', border: 12, soft: 5, borderHue: 48, borderTint: 0, beats: 8 }
      e.liveSwitch = () => e.live
    })
    const morph = button('Morph Morpheus')
    const video = button('Wipes & moves Toaster')
    assert.deepEqual(await style.locator('optgroup').evaluateAll(groups => groups.map(g => g.label)),
      ['Morpheus', 'Cuts & fades', 'Scene effects', 'Toaster'])
    await morph.click()
    await editor.locator('.shape morpheus-device').waitFor()
    assert.equal(await style.inputValue(), 'Soft morph')
    assert.equal(await morph.getAttribute('aria-current'), 'true')
    await button('Undo tour edit').click()
    assert.deepEqual(await read(), original)
    await style.selectOption('Video transition')
    await sheet.waitFor()
    assert.ok(await sheet.evaluate(el => el.getRootNode().host.closest('dialog').matches(':modal')))
    await button('Moves').click()
    await button('Page peel').click()
    const preview = sheet.getByLabel('Preview position')
    await preview.press('Shift+ArrowRight')
    assert.equal(Number(await preview.inputValue()), 60)
    assert.equal(await button('Repeat').count(), 0)
    assert.equal(await button('Layers').count(), 0)
    assert.equal(await sheet.locator('switcher-lever').count(), 0)
    const box = await preview.boundingBox()
    assert.ok(box.width > box.height * 3)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * .75, box.y + box.height / 2, { steps: 5 })
    await page.mouse.up()
    assert.ok(Number(await preview.inputValue()) > 70)
    const samples = await editor.evaluate(el => el.auditions.splice(0))
    assert.equal(samples.at(-1), null)
    assert.ok(samples.length > 2)
    assert.equal(await editor.evaluate(el => el.previewCues.size), 1, 'one temporary cue for the whole drag')
    assert.ok(samples.slice(0,-1).every(([same,index,time]) => !same && index === 0 && time >= first.hold && time <= first.hold + 2))
    assert.deepEqual(await read(), original)
    await preview.focus()
    await page.keyboard.press('Escape')
    await sheet.waitFor({state:'hidden'})
    assert.ok(await style.evaluate(s => s.matches(':focus')))
    assert.equal(await style.inputValue(), 'Fade')
    assert.deepEqual(await read(), original)
    await style.selectOption('Video transition')
    await button('Moves').click()
    await button('Page peel').click()
    await button('Apply to cue 1').click()
    const applied = await read()
    assert.deepEqual(applied.cues[0], { ...first, mode: 'Video transition', video: { name: 'Page peel' } })
    assert.deepEqual(applied.cues[2], first)
    assert.equal(await editor.locator('.shape, video-transition').count(), 0)
    assert.equal(await video.getAttribute('aria-current'), 'true')
    assert.equal(await style.evaluate(s => s.selectedOptions[0].text), 'Page peel')
    await button('JSON').click()
    await editor.getByText('Opening this tour requires', { exact: false }).waitFor()
    assert.deepEqual(JSON.parse(await editor.getByLabel('Tour JSON').inputValue()).cues[0].video, { name:'Page peel' })
    await button('JSON').click()
    await button('Undo tour edit').click()
    assert.deepEqual(await read(), original)
    await button('Redo tour edit').click()
    assert.deepEqual(await read(), applied)
    const exit = editor.getByRole('button', {name:'Edit Page peel after scene 1'})
    await exit.click()
    await sheet.waitFor()
    // GPU preparation can outlast the whole cue. Stop while waiting, then
    // let the cancelled draw finish after a second preview has already begun.
    await editor.evaluate(e => {
      e.auditions.length = 0
      e.frames = []
      const scrub = e.scrub
      e.scrub = (point, screen, wait) => {
        scrub(point)
        if (point && wait) {
          e.monitorUsed = screen
          return new Promise(resolve => e.frames.push(resolve))
        }
      }
    })
    const play = button('Preview transition')
    const frames = async () => editor.evaluate(async e => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return e.auditions.splice(0)
    })
    const finishFrame = () => editor.evaluate(e => e.frames.shift()(true))
    const start = [false, 0, first.hold]
    await play.click()
    await sheet.getByText('Loading…').waitFor()
    assert.deepEqual(await frames(), [start])
    assert.ok(await editor.evaluate(e => e.monitorUsed === e.shadowRoot.querySelector('video-transition').shadowRoot.querySelector('canvas')))
    await button('Stop preview').click()
    await play.click()
    await finishFrame()
    assert.deepEqual(await frames(), [null, start])
    await sheet.getByText('Loading…').waitFor()
    await finishFrame()
    await sheet.getByText('100% B', {exact:true}).waitFor()
    await page.waitForFunction(() => document.querySelector('#timeline tour-editor').frames.length === 1)
    const previewed = await frames()
    const end = first.hold + first.out + first.in
    assert.equal(previewed.at(-1)[2], end)
    assert.ok(previewed.every(([same, index, time]) => !same && index === 0 && time >= first.hold && time <= end))
    assert.equal(await button('Stop preview').count(), 1)
    await finishFrame()
    await play.waitFor()
    assert.deepEqual(await frames(), [null])
    assert.deepEqual(await read(), applied)
    await button('Cancel').click()
    assert.ok(await exit.evaluate(el => el.matches(':focus')))
    const out = editor.getByLabel('Out seconds 1')
    await out.fill('1.25')
    await out.press('Enter')
    await video.click()
    await button('Wipes').click()
    await button('Star').click()
    assert.equal(await button('Star').getAttribute('aria-pressed'), 'true')
    assert.equal(await sheet.locator('.duration').innerText(), '2.75 s')
    await page.screenshot({path:'.cache/toaster-tour.png'})
    await button('Cancel').click()
    assert.ok(await video.evaluate(el => el.matches(':focus')))
    assert.equal((await read()).cues[0].video.name, 'Page peel')
    await out.fill(String(first.out))
    await out.press('Enter')
    await video.click()
    await button('Copy from live').click()
    await button('Apply to cue 1').click()
    await editor.evaluate(e => { e.live.soft = 30 })
    assert.deepEqual((await read()).cues[0].video, { name: 'Zigzag', border: 12, soft: 5 })
    await button('Move cue 1 later').click()
    assert.equal((await read()).cues[1].video.name, 'Zigzag')
    await button('Move cue 2 earlier').click()
    await style.selectOption('Fade')
    assert.deepEqual(await read(), original)
    const opening = editor.getByLabel('Fade from black seconds')
    await opening.fill('1.25')
    await opening.press('Enter')
    assert.deepEqual(await read(), { ...original, fadeIn: 1.25 })
    await button('Undo tour edit').click()
    assert.deepEqual(await read(), original)
    await button('Next scene').click()
    await button('Next scene').click()
    assert.equal(await editor.locator('transition-tools, video-transition').count(), 0)
    assert.equal(await editor.locator('transition-fields option[value="Video transition"]').count(), 0)
    const closing = editor.getByLabel('Fade to black seconds')
    await closing.fill('1.75')
    await closing.press('Enter')
    assert.deepEqual(await read(), { ...original, fadeOut: 1.75 })
    await button('Undo tour edit').click()
    assert.deepEqual(await read(), original)
    assert.deepEqual(await editor.evaluate(e => [e.leaks,e.auditions]), [[],[]])
  } finally {
    await panel.evaluate(w => w.remove())
    await page.setViewportSize(size)
  }
}
