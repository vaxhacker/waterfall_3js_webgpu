import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { checkBeaker } from './liquid-beaker.mjs'

// Open the real instrument surfaces on the component page. No landscape,
// sound or permission is needed to test the two material editors.
export async function checkLiquids(page, browser, code) {
  const routes = await page.evaluate(async () => {
    const { defaults, explore, readFolder } = window.model
    const explorer = explore({ ...defaults, liquidMix: 34, viscosity: 6, syrupCoils: 3 })
    document.body.append(explorer)
    try {
      const [fluid] = await readFolder(explorer, 'Fluid')
      const shortcuts = [...fluid.querySelectorAll('button.replay')]
        .filter(button => /Liquid Love|Walker House/.test(button.textContent)).length
      const source = fluid.querySelector('flow-select').field
      const recipe = await readFolder(explorer, '~scene')
      const quick = [...recipe[0].querySelectorAll('flow-slider')].map(slider => slider.param).sort()
      return { shortcuts, source, quick }
    } finally {
      explorer.remove()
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
    view.holds = []
    view.addEventListener('hold-setting', ({ detail }) => view.holds.push([detail.key, detail.hold.value !== undefined]))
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
  const picker = face.locator('header preset-picker select')
  const finish = face.getByRole('combobox', { name: 'Oil finish preset' })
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
      const over = roots.flatMap(root => Array.from(root.querySelectorAll('article, section, .knobs, .amount, .materials, .caption, dl, .row, .letters, label, precise-value'),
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
  const feedback = async (changes, rates = {}) => {
    // A new animation tick alone must never count as feedback. Keep the same
    // paused clock and isolate one setting from the live pre-blend frame.
    const inert = await scope.evaluate(async (glass, { edits, rates }) => {
      const { source, running } = glass
      const sheet = glass.shadowRoot.querySelector('canvas')
      const read = async patch => {
        glass.source = { ...source, ...patch }
        await glass.updateComplete
        return sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data
      }
      glass.running = false
      const base = await read({})
      const jumps = []
      for (const [key, value] of Object.entries(rates)) {
        const sample = await read({ [key]: value })
        if (sample.some((v, i) => v !== base[i])) jumps.push(key)
      }
      const missing = []
      for (const [key, value] of Object.entries(edits)) {
        const sample = await read({ [key]: value })
        let pixels = 0
        for (let i = 0; i < sample.length; i += 4) {
          const rgb = Math.abs(base[i] - sample[i]) + Math.abs(base[i+1] - sample[i+1]) + Math.abs(base[i+2] - sample[i+2])
          if (rgb + Math.abs(base[i+3] - sample[i+3]) > 12) pixels++
        }
        if (pixels < base.length / 400) missing.push(key)
      }
      glass.source = source
      glass.running = running
      await glass.updateComplete
      return { missing, jumps }
    }, { edits: changes, rates })
    assert.deepEqual(inert.jumps, [], 'a rate change keeps the paused image still')
    assert.deepEqual(inert.missing, [], 'each live edit changes at least 1% of the paused image')
  }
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
    assert.equal(await face.locator('pour-response').count(), 0)
    assert.ok(await slider('Viscosity').isEnabled())
    assert.ok(await slider('Liquid B share').isEnabled())
    assert.ok(await slider('Marbling').isDisabled())
    assert.ok(await slider('Ratio bias').isDisabled())
    assert.equal(await finish.count(), 0)
    assert.ok(await button('LFO A · Marbling').isEnabled())
    await illustrated(choice('Liquid B'), 'drop', 17)
    await illustrated(picker, 'blend', 13)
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
      const glass = panel.shadowRoot.querySelector('pour-scope').shadowRoot
      const share = glass.querySelector('input').ariaValueText
      const amount = glass.querySelector('.axes span').textContent
      panel.removeController(watch)
      panel.live = original
      await panel.updateComplete
      return { sound, ratio, body, label, share, amount }
    })
    assert.deepEqual(live, { sound: 0, ratio: 1, body: 2, label: 'Live 720 mPa·s',
      share: '37.0%', amount: '↔ B 45.0 mL' })
    assert.equal(await writes(), 1)
    for (const width of [900, 650, 390, 270]) {
      await sheet('love', width)
      if (width === 390) await illustrated(choice('Liquid A'), 'phone', 17)
    }
    await sheet('love', 900)
    // Mix travel and Film drift are paces. A paused picture stays where it is when they change.
    await feedback({
      liquidMix: 70, mixBias: 1.3, viscosity: 1000, density: 5600, tension: 250, ior: 1.85, absorption: 3.2,
      fluidity: 1.7, mixDrag: 2.5, mixSurface: .75, mixPattern: .51, mixScale: 2.5, mixSwirl: 1.76,
      mixStretch: 8, mixBoundary: .4, mixFoam: 1.7,
    }, { mixSpeed: -1 })
    await picker.selectOption('Ink in ice')
    await sheet('film', 900)
    await verifyDevice('liquid', 13)
    await checkBeaker({ page, host, face, frame, sheet, get, writes, exact, picker, slider, button, choice, photo, finish })
    await sheet('return', 900)
    const matchOil = () => host.evaluate(({base}) => {
      const {liquid, liquidB, liquidMix, mixBias, viscosity, routes} = base
      return {liquid, liquidB, liquidMix, mixBias, viscosity, routes}
    })
    for (const blend of ['Ink in ice', 'Ion storm']) {
      await picker.selectOption(blend)
      const start = await matchOil()
      for (const name of ['Petrol blue', 'Copper tide', 'Black mirror', 'Prism storm']) {
        const count = await writes()
        const frameBefore = await photo()
        await finish.selectOption(name)
        await frame()
        assert.equal(await writes(), count + 1)
        assert.deepEqual(await matchOil(), start)
        assert.equal(await picker.inputValue(), blend)
        assert.ok(frameBefore !== await photo())
      }
    }
    await sheet('prism', 390)
    await sheet('prism', 270)
    await sheet('prism', 900)
    await feedback({
      filmNm: 800, oilShine: .3, slickScale: 2, slickCurl: 2, slickBreak: .7, slickEdge: 2,
      slickBands: .45, slickMirror: .1, slickRough: .72,
    }, { slickRate: -1 })
    await picker.selectOption('Amber current')
    assert.equal(await finish.count(), 0)
    assert.ok(await slider('Marbling').isEnabled())
    await exact('Ratio bias', 1)
    assert.equal(await slider('Final B share').getAttribute('aria-valuetext'), '54.0%')
    const holds = () => host.evaluate(view => view.holds.splice(0))
    await holds()
    // Moving the live bias and share must not change the inversion used by the handle.
    await host.evaluate(el => { el.settings = { ...el.base, mixBias: -2, liquidMix: 86 } })
    await frame()
    assert.equal(await slider('Final B share').getAttribute('aria-valuetext'), '54.0%')
    // The preview follows the live bias. The handle retains the saved share.
    assert.deepEqual(await face.locator('.balance b').allTextContents(), ['A · 39.4 mL', 'B · 60.6 mL'])
    const track = await slider('Final B share').boundingBox()
    const y = track.y + .5 * track.height
    await page.mouse.move(track.x + .3 * track.width, y)
    await page.mouse.down()
    assert.deepEqual(await holds(), [], 'neither axis is held before the drag chooses a direction')
    await page.mouse.move(track.x + .5 * track.width, y)
    assert.deepEqual(await holds(), [['liquidMix', true]])
    await page.mouse.up()
    assert.deepEqual(await holds(), [['liquidMix', false]])
    assert.ok(Math.abs((await get('liquidMix')) - 33.3) < .4)
    assert.equal(await get('mixBias'), 1)
    const ratio = await get('liquidMix')
    assert.equal(await get('mixPattern'), .94)
    await page.mouse.move(track.x + .5 * track.width, y)
    await page.mouse.down()
    await page.mouse.move(track.x + .5 * track.width + 1, y + .45 * (track.height - 40), { steps: 5 })
    assert.deepEqual(await holds(), [['mixPattern', true]])
    await page.mouse.up()
    assert.deepEqual(await holds(), [['mixPattern', false]])
    assert.equal(await get('liquidMix'), ratio)
    assert.ok(Math.abs((await get('mixPattern')) - .49) < .012)
    const pattern = await get('mixPattern')
    await slider('Final B share').press('Shift+ArrowUp')
    assert.deepEqual(await holds(), [['mixPattern', true], ['mixPattern', false]])
    assert.equal(await get('mixPattern'), Number((pattern + .01).toFixed(2)))
    await page.mouse.move(track.x + .5 * track.width, y)
    await page.mouse.down()
    try {
      await page.mouse.move(track.x + .5 * track.width, y + 12)
      assert.deepEqual(await holds(), [['mixPattern', true]])
      await host.evaluate(el => { el.owner = {} })
      await frame()
      assert.deepEqual(await holds(), [['mixPattern', false]], 'a new visit releases marbling')
      const atCut = await writes()
      await page.mouse.move(track.x + .5 * track.width, y + 35)
      assert.equal(await writes(), atCut, 'the old drag cannot tune a replacement visit')
    } finally {
      await page.mouse.up()
    }
    await slider('Final B share').press('End')
    assert.equal(await get('liquidMix'), 100)
    assert.ok(await slider('Viscosity').isDisabled())
    assert.equal(await scope.locator('dd').first().innerText(), '8500.00 mPa·s')
    await slider('Final B share').press('ArrowLeft')
    await exact('Ratio bias', 4)
    await slider('Final B share').press('Home')
    assert.equal(await get('liquidMix'), 0)
    await slider('Final B share').press('ArrowRight')
    assert.equal(await get('liquidMix'), .1)
    await slider('Final B share').press('ArrowLeft')
    assert.equal(await get('liquidMix'), 0)
    await choice('Liquid B').selectOption('Oil')
    assert.equal(await finish.count(), 1)
    assert.equal(await slider('Iridescence').count(), 0)
    await finish.selectOption('Copper tide')
    assert.equal(await get('liquidMix'), 0)
    assert.equal(await get('filmNm'), 388)
    await slider('Final B share').press('ArrowRight')
    assert.equal(await slider('Iridescence').count(), 1)
    await slider('Final B share').press('Home')
    await choice('Liquid B').selectOption('Liquid metal')
    await choice('Liquid A').selectOption('Honey')
    assert.equal(await get('viscosity'), 8500)
    const visc = await slider('Viscosity').boundingBox()
    await page.mouse.move(visc.x + visc.width / 2, visc.y + visc.height / 2)
    await page.mouse.down()
    await page.mouse.move(visc.x + visc.width / 2, visc.y + visc.height / 2 + 1)
    await page.mouse.up()
    const thinner = await get('viscosity')
    assert.ok(thinner < 8500 && thinner > 7200, 'a single downward pixel must thin honey smoothly')
    await choice('Liquid A').selectOption('Methane')
    assert.equal(await get('temperature'), -170)
    assert.equal(await get('liquidB'), 'Liquid metal')
    await exact('Viscosity', 124.7)
    await button('Reset blend').click()
    assert.equal(await get('viscosity'), 124.7)
    assert.equal(await get('mixBias'), 0)
    await choice('Liquid A').selectOption('Water')
    await button('LFO A · Viscosity').click()
    await checkSidechain(button('Sidechain · Viscosity'), 'viscosity')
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
    const ropes = slider('Ropes in sight glass')
    await ropes.press('End')
    assert.equal(await get('syrupWidth'), 12)
    assert.equal(await get('liquid'), 'Water')
    assert.match(await scope.locator('.caption').innerText(), /Preview only/)
    await illustrated(picker, 'maple', 8)
    await verifyDevice('walker', 8)
    await picker.selectOption('Maple ribbon')
    for (const width of [900, 650, 390, 270]) {
      await sheet('maple', width)
      const centers = await face.locator('.drawing .bank:first-child flow-slider').evaluateAll(sliders =>
        sliders.map(slider => {
          const center = part => {
            const box = slider.shadowRoot.querySelector('[part=' + part + ']').getBoundingClientRect()
            return box.left + box.width / 2
          }
          return center('sockets') - center('knob')
        }))
      assert.equal(centers.length, 5)
      assert.ok(centers.every(offset => Math.abs(offset) <= 1), 'socket centers at ' + width)
    }
    await sheet('maple', 900)
    await feedback({ temperature: 54, syrupWidth: 7.3, syrupPull: .1, syrupTransmission: 18, syrupCoils: 3.4 })
    const trackRopes = await ropes.boundingBox()
    const top = trackRopes.y + 12
    await page.mouse.move(trackRopes.x + 18 + (trackRopes.width - 36) / 11, top)
    await page.mouse.down()
    await page.mouse.move(trackRopes.x + trackRopes.width / 2, top, { steps: 4 })
    await page.mouse.up()
    assert.ok(Math.abs((await get('syrupWidth')) - 6.5) <= .1)
    assert.equal(await slider('Ropes').inputValue(), String(await get('syrupWidth')))
    assert.equal(await scope.locator('.reed span').textContent(), (await get('syrupWidth')).toFixed(1))
    assert.equal(await picker.inputValue(), '')
    await picker.selectOption('Maple ribbon')
    await exact('Maple light', 20)
    assert.match(await scope.locator('.caption').innerText(), /Very dark maple/)
    assert.equal(await picker.inputValue(), '')
    await checkSidechain(button('Sidechain · Turns'), 'syrupCoils')
    await button('LFO C · Thinning').click()
    assert.deepEqual(await host.evaluate(el => el.maps), [
      { key: 'viscosity', bit: 1 }, { key: 'liquidMix', bit: 8 },
      { key: 'syrupHeat', bit: 4 },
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
  await checkTouch(browser, code, slates)
}

async function checkTouch(browser, code, slates) {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 }, hasTouch: true, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const client = await page.context().newCDPSession(page)
  try {
    await page.setContent('<body style="margin:0"></body>')
    await page.addScriptTag({ content: code })
    page.setDefaultTimeout(5000)
    await page.evaluate(() => {
      const el = document.createElement('instrument-view')
      const { applyPatch, defaults, updateWindowStyle, palette } = window.model
      Object.assign(el, { app: 'liquid', pins: [], standalone: true, playing: false, time: 0, settings: { ...defaults } })
      el.style.cssText = 'display:block;width:100%;max-height:100dvh;overflow:auto'
      el.addEventListener('tune', ({ detail }) => { el.settings = applyPatch(el.settings, detail) })
      updateWindowStyle(el.style, { ...defaults, ...palette('Atari ST'), theme: 'Atari ST' })
      document.body.append(el)
    })
    const view = page.locator('instrument-view')
    const track = view.locator('pour-scope .glass > input')
    const picker = view.locator('header preset-picker select')
    const value = key => view.evaluate((el, key) => el.settings[key], key)
    const wait = async () => view.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const drag = async (x, y, dx, dy, target = track) => {
      const bounds = await target.boundingBox()
      for (const step of [0, .5, 1, null]) {
        await client.send('Input.dispatchTouchEvent', {
          type: step === 0 ? 'touchStart' : step === null ? 'touchEnd' : 'touchMove',
          touchPoints: step === null ? [] : [{ x: bounds.x + x + dx * step, y: bounds.y + y + dy * step }],
        })
      }
      await wait()
    }
    await picker.selectOption('Amber current')
    await wait()
    const { width, height } = await track.boundingBox()
    assert.ok(await view.locator('pour-scope canvas').evaluate(c => Math.abs(c.width - c.clientWidth * 2) < 2))
    await drag(20 + .37 * (width - 40), 25, .2 * (width - 40), 2)
    assert.ok(Math.abs((await value('liquidMix')) - 57) < .6)
    assert.equal(await value('mixPattern'), .94)
    await drag(20 + .57 * (width - 40), 25, 1, .5 * (height - 40))
    assert.ok(Math.abs((await value('mixPattern')) - .44) < .02)
    assert.equal(await view.evaluate(el => el.scrollTop), 0)
    if (slates) await page.screenshot({ path: '.cache/love-touch.png' })
    await picker.selectOption('Prism tide')
    await wait()
    for (const letter of ['C', 'D']) {
      const tube = view.getByRole('slider', { name: 'Beaker dose ' + letter })
      const size = await tube.boundingBox()
      await drag(size.width / 2, size.height * .85, 0, -size.height * .44, tube)
      assert.ok(await value('mixDose' + letter) > 100)
    }
    assert.equal(await value('liquidMix'), 45)
    assert.equal(await view.evaluate(el => el.scrollTop), 0)
    if (slates) await page.screenshot({ path: '.cache/prism-touch.png' })
    await picker.selectOption('Ion storm')
    await view.getByRole('slider', { name: 'Mirror', exact: true }).scrollIntoViewIfNeeded()
    await wait()
    const pinned = await track.boundingBox()
    assert.ok(pinned.y >= 0 && pinned.y + pinned.height <= 320)
    if (slates) await page.screenshot({ path: '.cache/film-touch.png' })
    await view.evaluate(el => { el.scrollTop = 0; el.app = 'walker' })
    await view.locator('walker-house').waitFor()
    await picker.selectOption('Maple ribbon')
    await wait()
    const glass = await track.boundingBox()
    await drag(18 + (glass.width - 36) / 11, 12, (glass.width - 36) * .4, 0)
    assert.ok(Math.abs((await value('syrupWidth')) - 6.4) <= .1)
    if (slates) await page.screenshot({ path: '.cache/maple-touch.png' })
    await page.setViewportSize({ width: 690, height: 365 })
    await view.getByRole('slider', { name: 'Clarity', exact: true }).scrollIntoViewIfNeeded()
    await wait()
    assert.ok((await track.boundingBox()).y < 0)
    assert.deepEqual(errors, [])
  } finally {
    await client.detach()
    await page.close()
  }
}
