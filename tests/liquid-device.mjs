import assert from 'node:assert/strict'

// Open the real instrument surfaces on the component page. No landscape,
// sound or permission is needed to test the two material editors.
export async function checkLiquids(page) {
  const routes = await page.evaluate(async () => {
    const panel = document.createElement('flow-inspector')
    panel.settings = { ...window.model.defaults, liquidMix: 34, viscosity: 6, syrupCoils: 3 }
    panel.tab = 'Fluid'
    panel.time = 1
    document.body.append(panel)
    try {
      await panel.updateComplete
      const shortcuts = [...panel.shadowRoot.querySelectorAll('button.replay')]
        .filter(button => /Liquid Love|Walker House/.test(button.textContent)).length
      const source = panel.shadowRoot.querySelector('flow-select').field
      panel.tab = 'Quick'
      await panel.updateComplete
      const recipe = panel.shadowRoot.querySelector('scene-recipe')
      await recipe.updateComplete
      const quick = [...recipe.shadowRoot.querySelectorAll('flow-slider')].map(slider => slider.param).sort()
      return { shortcuts, source, quick }
    } finally {
      panel.remove()
    }
  })
  assert.deepEqual(routes, { shortcuts: 0, source: 'liquid', quick: ['liquidMix', 'syrupCoils', 'viscosity'] })
  const original = page.viewportSize()
  const metrics = []
  const slates = !!process.env.CASCADE_LIQUID_SLATES
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion:reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 940, height: 850 })
  await page.evaluate(() => {
    const { applyPatch, defaults, palette, updateWindowStyle } = window.model
    const view = document.createElement('instrument-view')
    view.id = 'pour-test'
    view.style.cssText = 'position:fixed;left:0;top:0;display:block;width:900px;max-height:100dvh;overflow:auto;z-index:999'
    view.app = 'liquid'
    view.pins = []
    view.standalone = true
    view.playing = true
    view.time = 1.37
    view.readTime = () => view.time
    view.writes = []
    view.maps = []
    view.addEventListener('map-lfo', ({ detail }) => view.maps.push(detail))
    view.settings = view.base = { ...defaults, audioPad: 31, framePitch: 7, routes: { wind: 2 } }
    view.theme = theme => updateWindowStyle(view.style, { ...view.base, ...palette(theme), theme })
    view.theme('Lagoon')
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    document.body.append(view)
  })
  const host = page.locator('#pour-test')
  const face = host.locator('liquid-mixer, walker-house')
  const scope = host.locator('pour-scope')
  const picker = face.locator('preset-picker select')
  const frame = () => host.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
  })
  const sheet = async (name, width) => {
    await page.setViewportSize({ width: Math.max(width, 320), height: 840 })
    await host.evaluate((el, width) => {
      el.style.width = width + 'px'
      el.scrollTop = 0
      el.theme(width < 650 ? 'Atari ST' : 'Lagoon')
    }, width)
    await frame()
    const info = await face.evaluate(el => {
      const scope = el.shadowRoot.querySelector('pour-scope')
      const roots = [el.shadowRoot, scope.shadowRoot, ...Array.from(el.shadowRoot.querySelectorAll('flow-slider, flow-select'), f => f.shadowRoot)]
      const over = roots.flatMap(root => Array.from(root.querySelectorAll('article, section, .knobs, .materials, .caption, dl, .row, .letters, label, precise-value'),
        node => [node.localName, node.className, node.scrollWidth - node.clientWidth, node.textContent.trim().slice(0, 17)])).filter(row => row[2] > 2)
      return { width: el.clientWidth, height: el.scrollHeight, spill: el.scrollWidth - el.clientWidth, over }
    })
    metrics.push({ name, ...info })
    if (!slates) return
    await host.evaluate((el) => { el.style.maxHeight = 'none' })
    await face.screenshot({ path: '.cache/' + name + '-' + width + '.png', animations: 'disabled' })
    await host.evaluate((el) => { el.style.maxHeight = '100dvh' })
  }
  const get = key => host.evaluate((el, k) => el.base[k], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const button = name => face.getByRole('button', { name, exact: true })
  const slider = name => face.getByRole('slider', { name, exact: true })
  const choice = name => face.getByRole('combobox', { name, exact: true })
  const photo = () => scope.locator('canvas').evaluate(canvas => canvas.toDataURL())
  const exact = async (label, value) => {
    await button('Edit value · ' + label).click()
    const box = face.getByLabel('Exact value · ' + label, { exact: true })
    await box.fill(String(value))
    await box.press('Enter')
  }
  const illustrated = async (select, name, count) => {
    const options = select.locator('option[style]')
    assert.equal(await options.count(), count)
    assert.ok(await options.evaluateAll(nodes => nodes.every(n => n.value && n.style.getPropertyValue('--pour-a'))))
    if (!await page.evaluate(() => CSS.supports('appearance: base-select'))) return
    const total = await writes()
    await select.click()
    assert.equal(await select.evaluate(el => el.matches(':open')), true)
    const chip = await options.first().evaluate(node => getComputedStyle(node, '::before').backgroundImage)
    assert.ok(chip.includes('gradient'))
    if (slates) await page.screenshot({ path: '.cache/' + name + '-menu.png' })
    await page.keyboard.press('Escape')
    assert.equal(await writes(), total)
  }
  const verifyDevice = async (name, count) => {
    const unreachable = await host.evaluate(async view => {
      const missing = []
      const { instruments, revealSetting } = window.model
      for (const key of instruments[view.app].keys) {
        if (!await revealSetting(view, key)) missing.push(key)
      }
      view.scrollTop = 0
      return missing
    })
    assert.deepEqual(unreachable, [])
    const names = await picker.locator('option').evaluateAll(nodes => nodes.map(node => node.value).filter(Boolean))
    assert.equal(names.length, count)
    for (const recipe of names) {
      const before = await writes()
      const different = await picker.inputValue() !== recipe
      await picker.selectOption(recipe)
      await picker.selectOption(recipe)
      assert.equal(await picker.inputValue(), recipe)
      assert.equal(await writes(), before + Number(different), recipe)
    }
    assert.equal(await get('audioPad'), 31)
    assert.equal(await get('framePitch'), 7)
    assert.deepEqual(await get('routes'), { wind: 2 })
    assert.equal(await host.evaluate(el => el.app), name)
  }
  const timer = async active => {
    const meter = await scope.elementHandle()
    await page.waitForFunction(([node, active]) => !!node.meter.timer === active, [meter, active])
    await meter.dispose()
  }
  try {
    await scope.waitFor()
    await sheet('water', 900)
    await illustrated(choice('Liquid B'), 'drop', 17)
    await illustrated(picker, 'blend', 10)
    assert.equal(await writes(), 0)
    await picker.selectOption('Amber current')
    assert.equal(await get('liquidMix'), 37)
    await frame()
    assert.equal(await slider('Final B share').getAttribute('aria-valuetext'), '37.0%')
    assert.equal(await scope.locator('dd').first().innerText(), '39.28 mPa·s')
    const amber = await photo()
    await timer(true)
    await host.evaluate(el => { el.time += .3 })
    await page.waitForFunction(([canvas, image]) => canvas.toDataURL() !== image, [await scope.locator('canvas').elementHandle(), amber])
    await host.evaluate(el => { el.playing = false })
    await timer(false)
    const paused = await photo()
    await host.evaluate(el => { el.time += 8 })
    await frame()
    assert.equal(await photo() === paused, true)
    await host.evaluate(el => { el.playing = true })
    await timer(true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await timer(false)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await timer(true)
    await host.evaluate(el => { el.style.display = 'none' })
    await timer(false)
    await host.evaluate(el => { el.style.display = 'block' })
    await timer(true)

    const live = await face.evaluate(async panel => {
      const original = panel.live
      let renders = 0
      const watch = { hostUpdated() { renders++ } }
      panel.addController(watch)
      const change = async patch => {
        panel.live = { ...panel.live, ...patch }
        await panel.updateComplete
        return renders
      }
      const sound = await change({ audioPad: 45 })
      const ratio = await change({ liquidMix: 45 })
      const body = await change({ viscosity: 720 })
      const label = panel.shadowRoot.querySelector('.knob output')?.textContent
      const share = panel.shadowRoot.querySelector('pour-scope').shadowRoot.querySelector('input').ariaValueText
      panel.removeController(watch)
      panel.live = original
      await panel.updateComplete
      return { sound, ratio, body, label, share }
    })
    assert.deepEqual(live, { sound: 0, ratio: 1, body: 2, label: 'Live 720 mPa·s', share: '45.0%' })
    assert.equal(await writes(), 1)
    for (const width of [900, 650, 390, 270]) {
      await sheet('love', width)
      if (width === 390) await illustrated(choice('Liquid A'), 'phone', 17)
    }
    await sheet('love', 900)
    await verifyDevice('liquid', 10)
    await picker.selectOption('Amber current')
    await exact('Ratio bias', 1)
    assert.equal(await slider('Final B share').getAttribute('aria-valuetext'), '54.0%')
    const track = await slider('Final B share').boundingBox()
    const y = track.y + .5 * track.height
    await page.mouse.move(track.x + .3 * track.width, y)
    await page.mouse.down()
    await page.mouse.move(track.x + .5 * track.width, y, { steps: 5 })
    await page.mouse.up()
    assert.ok(Math.abs((await get('liquidMix')) - 33.3) < .4)
    assert.equal(await get('mixBias'), 1)
    await slider('Final B share').press('End')
    assert.equal(await get('liquidMix'), 100)
    assert.equal(await scope.locator('dd').first().innerText(), '8500.00 mPa·s')
    await slider('Final B share').press('Home')
    assert.equal(await get('liquidMix'), 0)
    await exact('Ratio bias', 4)
    await slider('Final B share').press('ArrowRight')
    assert.equal(await get('liquidMix'), .1)
    await slider('Final B share').press('ArrowLeft')
    assert.equal(await get('liquidMix'), 0)
    await choice('Liquid B').selectOption('Liquid metal')
    await choice('Liquid A').selectOption('Methane')
    assert.equal(await get('temperature'), -170)
    assert.equal(await get('liquidB'), 'Liquid metal')
    await exact('Viscosity', 124.7)
    await button('Use A only').click()
    assert.equal(await get('viscosity'), 124.7)
    assert.equal(await get('mixBias'), 0)
    await choice('Liquid A').selectOption('Water')
    await button('LFO A · Viscosity').click()
    await button('Sidechain · Viscosity').click()
    await button('Map LFO · Liquid B share').click()
    await button('LFO D · Liquid B share').click()
    const pinned = await host.evaluate(el => el.pins.includes('viscosity'))
    for (const active of [pinned, !pinned]) await button((active ? 'Unpin ' : 'Pin ') + 'Viscosity').click()

    const old = await scope.elementHandle()
    const count = await writes()
    await host.evaluate(el => { el.app = 'walker' })
    await face.locator('.walker').waitFor()
    assert.equal(await old.evaluate(el => !!el.meter.timer), false)
    await old.dispose()
    await sheet('sample', 900)
    assert.match(await scope.locator('.caption').innerText(), /Preview only/)
    assert.equal(await writes(), count)
    assert.equal(await get('liquid'), 'Water')
    await illustrated(picker, 'maple', 8)
    await verifyDevice('walker', 8)
    await picker.selectOption('Maple ribbon')
    for (const width of [900, 650, 390, 270]) await sheet('maple', width)
    await sheet('maple', 900)
    await exact('Maple light', 20)
    assert.match(await scope.locator('.caption').innerText(), /Very dark maple/)
    assert.equal(await picker.inputValue(), '')
    await button('Sidechain · Turns').click()
    await button('LFO C · Thinning').click()
    assert.deepEqual(await host.evaluate(el => el.maps), [
      { key: 'viscosity', bit: 1 }, { key: 'viscosity', bit: 16 }, { key: 'liquidMix', bit: 8 },
      { key: 'syrupCoils', bit: 16 }, { key: 'syrupHeat', bit: 4 },
    ])
    await picker.selectOption('Cold honey')
    const flight = async () => parseFloat(await scope.locator('dd').nth(1).innerText())
    const cold = await flight()
    await exact('Bath', 53)
    assert.ok(await flight() < cold * .25)
    await host.evaluate(el => {
      const previous = el.base
      el.base = el.settings = window.model.applyPatch(previous, { liquid: 'Water', liquidB: 'Honey', liquidMix: 35 })
    })
    assert.match(await scope.locator('.caption').innerText(), /Honey/)
    assert.match(await scope.locator('.caption').innerText(), /35.0% syrup/)
    assert.deepEqual(metrics.filter(m => m.spill > 1 || m.over.length), [])
    console.log('Liquid Love and Walker House passed', metrics.map(m => m.name + ' ' + m.width + '×' + m.height).join(', '))
  } finally {
    await host.evaluate(el => el.remove())
    await page.setViewportSize(original)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}
