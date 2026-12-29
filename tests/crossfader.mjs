import assert from 'node:assert/strict'

// Native options are only measurable when the customizable picker is open.
async function checkLoopPicker(page, pattern) {
  if (!await pattern.evaluate(() => CSS.supports('selector(select::picker(select))'))) return
  await pattern.click()
  const errors = await pattern.evaluate((select) => {
    const box = select.getBoundingClientRect()
    const rows = [...select.options].map((el) => el.getBoundingClientRect())
    const first = rows[0]
    const last = rows.at(-1)
    const style = getComputedStyle(select, '::picker(select)')
    const pad = parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth)
    return [
      Math.abs(first.left - pad - box.left) > 1 && 'picker start',
      Math.abs(first.right + pad - box.right) > 1 && 'picker end',
      (first.top < pad || last.bottom + pad > innerHeight) && 'picker clipped',
      rows.some((r) => r.height < 32) && 'row target',
      (last.bottom > box.top || box.top - last.bottom > 12) && 'picker anchor',
    ].filter(Boolean)
  })
  await page.keyboard.press('Escape')
  assert.deepEqual(errors, [], `loop menu at ${page.viewportSize().width}px`)
}

export async function crossfaderTest(page, showExplorer) {
  const app = page.locator('cascade-lab')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const fader = page.locator('scene-crossfader')
  const slider = fader.getByRole('slider', { name: 'Scene crossfader' })
  const library = page.locator('preset-browser')
  const search = library.getByRole('searchbox', { name: 'Search presets' })
  const editFlow = async (key) => {
    const { el, search } = await showExplorer()
    await search.fill('Flow rate')
    await el.locator('.settings setting-list').getByRole('slider', { name: 'Flow rate', exact: true }).press(key)
    await search.fill('')
  }
  const state = () =>
    app.evaluate(({ lab }) => ({
      flow: lab.settings.flow,
      a: lab.crossfader?.slot('A').settings.flow,
      b: lab.crossfader?.slot('B').settings.flow,
      side: lab.crossfader?.side,
      coverage: lab.crossfader?.coverage,
      pool: lab.settings.sendRevealPool,
      waterfall: lab.settings.sendRevealSheet,
      sky: lab.settings.sendRevealSky,
      blending: lab.stage.blending,
      scrubbing: lab.stage.scrubbing,
      running: lab.crossfader?.running,
    }))
  async function frame() {
    await page.waitForFunction(() => {
      const { dirty, crossfader } = document.querySelector('cascade-lab').lab
      return !dirty && !crossfader?.moving
    })
    await app.evaluate(({ lab }) => lab.device.queue.onSubmittedWorkDone())
  }
  async function position(percent) {
    await slider.evaluate((node, n) => {
      node.valueAsNumber = n
      node.dispatchEvent(new Event('input'))
    }, percent)
  }

  await editFlow('ArrowRight')
  const original = (await state()).flow
  await page.locator('.scene').click()
  await search.fill('Lunar Falls')
  await library.locator('.actions .mix').click()
  await slider.waitFor()
  console.log('Gallery mix opened')
  assert.equal((await state()).a, original)
  assert.equal(await slider.inputValue(), '0')
  await slider.press('End')
  await frame()
  console.log('Scene B reached')
  assert.equal((await state()).side, 'B')
  assert.equal((await state()).blending, false)
  await editFlow('End')
  const edited = (await state()).b
  assert.notEqual(edited, original)
  await slider.press('Home')
  assert.equal((await state()).flow, original)
  await slider.press('ArrowRight')
  assert.equal(await slider.inputValue(), '1')
  await slider.press('Shift+ArrowRight')
  assert.equal(await slider.inputValue(), '11')
  await slider.press('Home')
  const dock = page.locator('studio-window#explorer')
  const editor = await dock.boundingBox()
  const strip = await fader.boundingBox()
  assert.ok(editor && strip && editor.y + editor.height <= strip.y, 'Explorer must leave the fader available')
  const launchers = await page.locator('.readouts').boundingBox()
  assert.ok(editor.y + editor.height <= launchers.y, 'Explorer must leave the readout buttons clickable')
  await page.screenshot({ path: '.cache/crossfader-explorer.png' })
  const rail = await slider.boundingBox()
  await page.mouse.move(rail.x + 10, rail.y + rail.height / 2)
  await page.mouse.down()
  await page.mouse.move(rail.x + rail.width * 0.5, rail.y + rail.height / 2, { steps: 6 })
  await page.mouse.up()
  await frame()
  console.log('Center frame rendered')
  const halfway = await state()
  assert.ok(halfway.blending)
  assert.ok(Math.abs(halfway.flow - (edited + original) * 0.5) < 0.2)
  await position(28)
  const before = await state()
  const cancelTo = await app.evaluate((el) => el.originalScene)
  await button('Performance').click()
  const meter = page.locator('score-panel')
  await meter.getByRole('tab', { name: 'Benchmark' }).click()
  await meter.getByLabel('Test resolution').selectOption('Quick check')
  await button('Run test').click()
  await button('Cancel run').click()
  await button('Close performance').click()
  await slider.waitFor()
  assert.equal(await slider.inputValue(), '28')
  assert.equal(await app.evaluate((el) => el.originalScene), cancelTo)
  assert.equal((await state()).b, edited)
  await button('Swap scenes').click()
  assert.equal(await slider.inputValue(), '72')
  assert.equal((await state()).flow, before.flow)
  assert.equal((await state()).a, edited)
  await button('Settings').click()
  await page.keyboard.press('Escape')
  assert.equal(await fader.locator('aside').count(), 0)
  assert.ok(await dock.isVisible(), 'Escape at the Settings button must keep Explorer open')
  await button('Settings').click()
  const glide = fader.getByRole('slider', { name: 'Fader glide' })
  assert.equal(await glide.inputValue(), '110')
  await glide.press('End')
  assert.equal(await app.evaluate(({ lab }) => lab.crossfader.glideMs), 500)
  await glide.press('Home')
  assert.equal(await app.evaluate(({ lab }) => lab.crossfader.glideMs), 0)
  const mode = fader.getByLabel('Morph style')
  await mode.selectOption('Match')
  await frame()
  const shape = fader.locator('morph-controls summary')
  await shape.click()
  const readShape = () => app.evaluate(({ lab }) => lab.crossfader.shape)
  const originalShape = await readShape()
  await fader.getByRole('combobox', { name: 'Match cuts preset' }).selectOption('Springboard')
  assert.notDeepEqual(await readShape(), originalShape, 'A selected Match preset takes effect directly')
  assert.equal(await fader.getByRole('button', { name: 'Apply Match cuts preset' }).count(),0)
  const mapping = await readShape()
  assert.equal(mapping.matchFrom, 0)
  assert.equal(mapping.matchTo, 1)
  // Swap mirrored the UI. Scene A edits the physical target now.
  await fader.getByLabel('Scene A landmark').selectOption('Curtain')
  assert.equal((await readShape()).matchTo, 2)
  await shape.click()
  const sends = fader.locator('zone-sends')
  const materialSliders = () =>
    sends.locator('flow-slider').evaluateAll((sliders) =>
      sliders.filter((slider) => slider.param.startsWith('sendReveal')).map((slider) => slider.label),
    )
  async function soloMaterial(only) {
    for (const label of await materialSliders()) {
      const fader = sends.getByRole('slider',{name:label,exact:true})
      const wanted = only ? label === only : water.includes(label)
      if(await fader.inputValue()!==(wanted?'100':'0')) await fader.press(wanted?'End':'Home')
    }
    await frame()
  }
  await mode.selectOption('through')
  await frame()
  assert.equal((await state()).side, 'B')
  assert.equal((await state()).coverage, 'through')
  assert.equal((await state()).flow, original)
  const water = ['Pool & river', 'Waterfall', 'Spray & drops']
  assert.deepEqual(await materialSliders(), water)
  await soloMaterial('Waterfall')
  await frame()
  const curtain = await state()
  assert.deepEqual([curtain.pool, curtain.waterfall, curtain.sky], [0, 100, 0])
  await sends.getByRole('slider', { name: 'Second scene refraction', exact: true }).press('Home')
  await frame()
  assert.equal(await app.evaluate(({ lab }) => lab.settings.revealBend), 0)
  await page.screenshot({ path: '.cache/crossfader-glass.png' })
  await mode.selectOption('zones')
  assert.deepEqual(await materialSliders(), ['Sky', 'Stone & structures', 'Vegetation', ...water, 'Props & wildlife'])
  await soloMaterial('Sky')
  await frame()
  const sky = await state()
  assert.deepEqual([sky.pool, sky.waterfall, sky.sky], [0, 0, 100])
  assert.equal(sky.coverage, 'zones')
  assert.equal(sky.side, 'B')
  assert.equal(await sends.getByRole('slider', { name: 'Second scene refraction', exact: true }).count(), 0)
  await soloMaterial()
  await mode.selectOption('through')
  await sends.getByRole('slider',{name:'Second scene refraction',exact:true}).evaluate(el=>{
    el.value='100'
    el.dispatchEvent(new Event('input',{bubbles:true}))
  })
  await frame()
  const reset = await state()
  assert.deepEqual([reset.pool, reset.waterfall, reset.sky], [100, 100, 0])
  assert.equal(await app.evaluate(({ lab }) => lab.settings.revealBend), 100)
  console.log('Physical glass, direct surface levels, refraction and camera ownership passed')
  await mode.selectOption('Cascade morph')
  await fader.locator('morpheus-device').waitFor()
  await fader.getByLabel('Morph shape preset').selectOption('Whirlpool')
  assert.equal((await readShape()).warp, 85)
  await fader.getByLabel('Warp', { exact: true }).press('End')
  const pattern=fader.getByRole('combobox',{name:'Loop pattern'})
  await page.keyboard.press('Escape')
  assert.equal(await fader.locator('aside').count(), 0)
  assert.ok(await dock.isVisible(), 'Closing mix settings must leave Explorer open')
  const pass = fader.getByRole('slider', {name: 'Time per pass'})
  assert.equal(await pass.count(), 1)
  assert.ok(await pass.isEnabled())
  await pass.press('Home')
  assert.equal(await app.evaluate(({lab})=>lab.crossfader.seconds), 0.25)
  await pattern.selectOption('Ping-pong')
  const region=fader.locator('span-slider')
  const verify=async (from,to)=>{
    const span=await region.evaluate(el=>[el.from,el.to])
    assert.deepEqual(span,[from,to])
  }
  assert.equal(await region.getByRole('spinbutton').count(), 0)
  assert.equal(await fader.locator('ab-slider span-slider[compact]').count(), 1)
  const trim=async (edge,value)=>{
    const handle=region.getByRole('slider',{name:'Loop '+edge,exact:true})
    let delta=Math.round(Number(value)*10-Number(await handle.getAttribute('aria-valuenow'))*10)
    for(const [step,key] of [[50,'Page'],[10,'Shift+Arrow'],[1,'Arrow']]){
      const suffix=step===50 ? (delta<0?'Down':'Up') : (delta<0?'Left':'Right')
      while(Math.abs(delta)>=step){
        await handle.press(key+suffix)
        delta-=step*Math.sign(delta)
      }
    }
  }
  await trim('start','37.5')
  await trim('end','42.5')
  await verify(375,425)
  const end=region.getByRole('slider',{name:'Loop end',exact:true})
  await end.press('ArrowLeft')
  await verify(375,424)
  await end.press('Shift+ArrowRight')
  await verify(375,434)
  const track = region.locator('.track')
  await track.scrollIntoViewIfNeeded()
  const rect=await track.boundingBox()
  const point=f=>page.mouse.move(rect.x+f*rect.width, rect.y+rect.height/2)
  await point(0.4)
  await page.mouse.down()
  await point(0.55)
  await page.mouse.up()
  const offset=await region.evaluate(el=>[el.from,el.to])
  assert.equal(offset[1]-offset[0],59)
  assert.ok(Math.abs(offset[0]-525)<=2)
  await page.keyboard.down('Shift')
  await point(0.8)
  await page.mouse.down()
  await point(0.5)
  await page.mouse.up()
  await page.keyboard.up('Shift')
  const [a,b]=await region.evaluate(el=>[el.from,el.to])
  assert.ok(Math.abs(a-500)<=2 && Math.abs(b-800)<=2)
  await track.dblclick({position:{x:4,y:11}})
  await verify(0,1000)
  await trim('start','49.9')
  await trim('end','50')
  await verify(499,500)
  await fader.getByLabel('Loop delay').press('ArrowRight')
  await pattern.selectOption('Pendulum')
  await verify(499,500)
  await pattern.selectOption('')
  assert.equal(await region.count(),0)
  const off = await pattern.boundingBox()
  await pattern.selectOption('Double back')
  const on = await pattern.boundingBox()
  assert.equal(on.x, off.x)
  assert.equal(on.width, off.width)
  const aligned = await region.evaluate((trim) => {
    const rail = trim.getRootNode()
    const input = rail.querySelector('input').getBoundingClientRect()
    const track = trim.shadowRoot.querySelector('.track').getBoundingClientRect()
    const labels = [...rail.querySelectorAll('button')].map((el) => el.getBoundingClientRect())
    return track.bottom <= input.top && Math.abs(track.left - input.left - 10) < 1 &&
      Math.abs(input.right - track.right - 10) < 1 &&
      labels.every((r) => Math.abs(r.top + r.height / 2 - input.top - input.height / 2) < 1)
  })
  assert.ok(aligned, 'loop marks sit over the thumb travel, percentages beside the fader')
  await checkLoopPicker(page, pattern)
  await verify(499,500)
  await page.screenshot({ path: '.cache/crossfader-options.png' })
  await button('Start loop').click()
  assert.equal((await state()).running, true)
  const p=await app.evaluate(({lab})=>lab.crossfader.position)
  assert.ok(p>=0.499 && p<=0.5)
  console.log('A/B trimming, moving and drawing a range, 0.1% keyboard precision, loop start and delay passed')
  await position(42)
  assert.equal((await state()).running, false)
  await frame()
  await page.screenshot({ path: '.cache/crossfader-desktop.png' })
  console.log('Live A/B, pointer drag, mirrored swap, keyboard steps, shape and sweep passed')

  await fader.locator('.slot-A').click()
  await search.fill('Grand Canyon')
  assert.equal(await library.locator('.morph').count(), 0)
  await search.press('Enter')
  await fader.locator('.slot-A').getByText('Grand Canyon').waitFor()
  await frame()
  await button('Keep mix').click()
  await fader.waitFor({ state: 'detached' })
  await page.locator('.dock').waitFor()
  assert.equal((await state()).blending, true)
  await button('Scene crossfader').click()
  assert.equal(await slider.inputValue(), '42')
  await button('Cancel').click()
  assert.equal((await state()).flow, original)
  assert.equal((await state()).scrubbing, false)
  await page.keyboard.press('/')
  await position(36)
  await button('View / copy scene JSON (J)').click()
  const studio = page.locator('scene-studio')
  const saved = JSON.parse(await studio.locator('textarea').inputValue())
  assert.equal(saved.crossfader.position, 0.36)
  await button('Copy URL').click()
  const url = await studio.getByLabel('Share URL').inputValue()
  await button('Apply').click()
  await slider.waitFor()
  await page.evaluate((value) => (location.hash = new URL(value).hash), url)
  await page.getByText('Shared scene loaded').waitFor()
  await button('Keep the opened scene').click()
  await frame()
  assert.equal(await slider.inputValue(), '36')
  assert.equal((await state()).blending, true)
  console.log('Endpoint search, keep, cancel and A/B JSON and URL restore passed')

  for (const [width, height] of [
    [1580, 900],
    [1579, 900],
    [1491, 900],
    [1440, 900],
    [1439, 900],
    [1160, 800],
    [900, 660],
    [811, 555],
    [844, 390],
    [729, 450], // narrowest single-row loop controls
    [571, 620],
    [490, 760],
    [390, 844],
    [320, 560],
  ]) {
    await page.setViewportSize({ width, height })
    // A resize can wrap the transport before its ResizeObserver publishes
    // the new height. Read all neighboring boxes from that same layout.
    await page.waitForFunction(
      (el) => parseFloat(getComputedStyle(el).getPropertyValue('--mix-height')) === Math.ceil(el.getBoundingClientRect().height),
      await fader.elementHandle(),
    )
    const bad = await fader.evaluate((el) =>
      [el, ...el.shadowRoot.querySelectorAll('mix-transport,mix-loop')]
        .flatMap((part) => [...part.shadowRoot.querySelectorAll('section,footer,footer button,.transport,.transport + button,.loop-strip,.timing label')])
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => node.outerHTML.slice(0, 140)),
    )
    assert.deepEqual(bad, [], `fader overflow at ${width}`)
    const finish = await fader.locator('footer .cancel, footer .keep')
      .evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top))
    assert.equal(finish.length, 2)
    assert.equal(finish[0], finish[1], `both ways to finish share a row at ${width}`)
    const timing = await pass.boundingBox()
    assert.ok(timing && timing.width >= 65, 'Avoid a tiny timing slider at ' + width)
    const box = await fader.boundingBox()
    for (const selector of ['.corner', '.readouts', 'studio-window#explorer']) {
      const neighbor = await page.locator(selector).boundingBox()
      if (!neighbor) continue
      if (selector === 'studio-window#explorer' && width >= 811 && height >= 551) {
        const tools = await page.locator('.readouts').boundingBox()
        assert.ok(neighbor.y + neighbor.height <= tools.y, 'Explorer covers launchers at ' + width)
      }
      assert.ok(
        neighbor.y + neighbor.height <= box.y ||
          neighbor.x >= box.x + box.width ||
          neighbor.x + neighbor.width <= box.x,
        `${selector} overlaps fader at ${width}: ${JSON.stringify({ neighbor, box })}`,
      )
    }
    const chooser = await page.locator('.chooser').boundingBox()
    const tools = await page.locator('.utilities').boundingBox()
    assert.ok(chooser.x + chooser.width <= tools.x, `chooser overlaps at ${width}`)
    if (width === 390 || width === 844) await page.screenshot({ path: `.cache/crossfader-${width}.png` })
  }
  await checkLoopPicker(page, pattern)
  await button('Settings').press('Enter')
  assert.ok(await mode.evaluate((el) => el.matches(':focus')))
  await page.keyboard.press('Escape')
  assert.ok(await button('Settings').evaluate((el) => el.matches(':focus')))
  await button('Settings').click()
  await button('Capture settings to B').click()
  assert.equal(await slider.inputValue(), '100')
  await position(15)
  const mixed = (await state()).flow
  await button('Settings').click()
  await button('Apply as one scene').click()
  await frame()
  assert.equal((await state()).flow, mixed)
  assert.equal((await state()).scrubbing, false)
  console.log('Desktop, narrow, phone and landscape layouts, capture and apply passed')
}
