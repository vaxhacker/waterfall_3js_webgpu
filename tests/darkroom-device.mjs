import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkDarkroom(page) {
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const el = document.createElement('darkroom-studio')
    el.id = 'darkroom-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    el.settings = { ...defaults, gravity: 5.17, sendHalationSky: 66, neutralDensity: 0.5, routes: { grain: 2 } }
    el.running = true
    el.pins = []
    el.writes = []
    el.signals = []
    el.subscriptions = []
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.watchVideo = canvas => {
      el.subscriptions.push('start')
      el.monitor = canvas
      return () => el.subscriptions.push('stop')
    }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const name of ['pin-setting', 'map-lfo', 'toggle-audio', 'get-audio'])
      el.addEventListener(name, ({ detail }) => el.signals.push([name, detail]))
    document.body.append(el)
  })
  const host = page.locator('#darkroom-test')
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const count = () => host.evaluate(el => el.writes.length)
  const last = () => host.evaluate(el => el.writes.at(-1))
  const picker = host.getByRole('combobox', { name: 'Darkroom preset' })
  const stock = host.getByRole('combobox', { name: 'Stock emulation' })
  const load = async name => {
    await stock.click()
    await host.getByRole('option', { name, exact: true }).click()
  }
  const power = host.getByRole('switch', { name: 'Darkroom film power' })
  const meter = host.locator('.meter output')
  const dials = host.locator('.dial flow-slider')
  try {
    await picker.waitFor()
    assert.equal(await count(), 0)
    assert.equal(await picker.inputValue(), 'Clear base')
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await meter.textContent(), '-0.75 EV')
    assert.equal(await dials.count(), 9)
    assert.equal(await dials.locator('button[data-bit]').count(), 45)
    await host.evaluate(el => { el.knobs = [...el.shadowRoot.querySelectorAll('.dial flow-slider')] })
    await checkLayout(host)

    await stock.click()
    const roll = host.locator('face-picker[setting=stock]')
    assert.equal(await roll.getByRole('option').count(), 12)
    assert.equal(await roll.locator('[role=option] svg').count(), 24)
    await stock.press('End')
    await stock.press('Escape')
    assert.equal(await count(), 0)
    assert.equal(await read('stock'), 'Neutral')
    const blend = host.locator('.stock .develop flow-slider input[type=range]')
    await blend.press('Home')
    assert.equal(await read('filmWet'), 0)
    assert.equal(await host.locator('figcaption span').first().textContent(), 'Dry')
    await blend.press('End')
    assert.equal(await read('filmWet'), 100)
    await dial('Stock strength').press('Home')
    await power.click()
    assert.deepEqual(await last(), { filmBypass: true })
    assert.equal(await meter.textContent(), '-0.75 EV')
    assert.equal(await host.locator('figcaption span').first().textContent(), 'Film bypassed')
    await dial('Film ISO').press('ArrowUp')
    assert.equal(await read('iso'), 125)
    assert.equal(await meter.textContent(), '-0.43 EV')
    const first = await count()
    await load('CineStill 800T')
    assert.equal(await count(), first + 1)
    assert.deepEqual(await last(), { stock: 'CineStill 800T', filmBypass: false, filmMix: 1 })
    assert.equal(await read('iso'), 125)
    assert.equal(await picker.inputValue(), '')
    await dial('Stock strength').press('ArrowDown')
    await load('Kodak Gold 200')
    assert.deepEqual(await last(), { stock: 'Kodak Gold 200' })
    assert.equal(await read('filmMix'), 0.99)
    assert.match(await roll.evaluate(el => el.hint), /except Neutral/)
    for (const [wet, mix] of [[0, .63], [45, 0], [0, 0]]) {
      for (const name of ['Neutral', 'Fujifilm Velvia 50']) {
        await host.evaluate(async (el, [filmWet, filmMix]) => {
          el.settings = { ...el.settings, filmWet, filmMix, filmBypass: true }
          await el.updateComplete
        }, [wet, mix])
        await load(name)
        const neutral = name === 'Neutral'
        if (neutral) assert.deepEqual(await last(), { stock: name, filmBypass: false })
        const note = neutral ? wet ? 'Stock strength at zero' : 'Dry print' : 'Deep blacks and vivid color.'
        assert.equal(await host.locator('.stock > small').textContent(), note)
        const reopened = await host.evaluate(async el => {
          const next = document.createElement('darkroom-studio')
          next.settings = structuredClone(el.settings)
          next.pins = []
          document.body.append(next)
          try {
            await next.updateComplete
            const { stock, filmWet, filmMix, filmBypass } = next.settings
            return [stock, filmWet, filmMix, filmBypass, next.shadowRoot.querySelector('figcaption span').textContent]
          } finally { next.remove() }
        })
        assert.deepEqual(reopened, [name, neutral ? wet : wet || 100, neutral ? mix : mix || 1,
          false, neutral && !wet ? 'Dry' : name])
      }
    }
    await dial('Stock strength').press('ArrowDown')
    await load('Kodak Gold 200')

    await power.press('Space')
    const begin = await count()
    await picker.selectOption('Last light')
    await picker.selectOption('Last light')
    assert.equal(await count(), begin + 1)
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    // A manually selected option has a dirty selected property. Updating just
    // its HTML attribute on preset recall can leave the old roll in view.
    assert.equal(await read('stock'), 'CineStill 800T')
    assert.equal((await stock.innerText()).trim(), 'CineStill 800T')
    assert.equal(await meter.textContent(), '-1.30 EV')
    assert.equal(await host.locator('zone-sends flow-slider').count(), 7)
    const sends = host.getByText('Halation by material', { exact: true })
    await sends.click()
    await dial('Sky').press('Home')
    assert.equal(await read('sendHalationSky'), 0)
    await sends.click()

    const grain = dial('Film grain')
    assert.match(await grain.getAttribute('data-tip'), /Drag.*Shift/)
    await host.evaluate(el => { el.scrollTop = 0 })
    const bounds = await grain.boundingBox()
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2
    const before = await count()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 39, { steps: 6 })
    assert.ok(await count() > before + 2)
    assert.equal(await read('grain'), 38)
    await page.mouse.up()
    assert.deepEqual(await grain.boundingBox(), bounds)
    assert.equal(await picker.inputValue(), '')
    await button('Edit value · Exposure').click()
    const exact = host.getByLabel('Exact value · Exposure')
    await exact.fill('-3.62')
    await exact.press('Enter')
    assert.equal(await read('exposure'), -3.62)
    const pin = button('Pin Color noise')
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await pin.tap()
    else await pin.click()
    await button('LFO A · Color noise').click()
    await toggleSidechain(button('Sidechain · Exposure'))
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'grainColor'],
      ['map-lfo', { key: 'grainColor', bit: 1 }],
      ['map-lfo', { key: 'exposure', bit: 16 }],
    ])

    await host.evaluate(el => {
      el.live = { ...el.settings, exposure: -3.12, grain: 0, halation: 0 }
    })
    assert.equal(await meter.textContent(), '-0.62 EV')
    await host.getByText('→ -3.12 EV', { exact: true }).waitFor()
    assert.equal(await read('exposure'), -3.62)
    assert.equal(await host.locator('zone-sends flow-slider').count(), 7)
    await host.evaluate(el => { el.live = undefined })
    await power.click()
    assert.equal(await host.locator('zone-sends').count(), 0)
    await power.click()
    assert.equal(await read('sendHalationSky'), 0)
    assert.equal(await read('gravity'), 5.17)
    assert.equal(await read('grain'), 38)
    assert.deepEqual(await read('routes'), { grain: 2 })
    const size = page.viewportSize()
    try {
      for (const width of [245, 375, 720]) {
        await page.setViewportSize({ width, height: width === 720 ? 380 : 568 })
        await host.evaluate((el, width) => { el.style.width = width + 'px' }, width)
        await stock.click()
        await stock.press('End')
        const end = host.getByRole('option', { name: 'LomoChrome Turquoise', exact: true })
        await end.waitFor()
        await end.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        const box = await end.boundingBox()
        assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1 && box.y >= 0 &&
          box.y + box.height <= page.viewportSize().height + 1, JSON.stringify({ width, box }))
        const before = await count()
        await stock.press('Enter')
        assert.equal(await read('stock'), 'LomoChrome Turquoise')
        assert.equal(await stock.getAttribute('aria-expanded'), 'false')
        assert.equal(await count(), before + 1)
        await stock.click()
        await stock.press('Home')
        await stock.press('Enter')
        assert.equal(await read('stock'), 'Neutral')
        assert.equal(await count(), before + 2)
      }
    } finally {
      if (size) await page.setViewportSize(size)
      await host.evaluate(el => { el.style.width = '900px' })
    }
    const lifecycle = await host.evaluate(async el => {
      if (el.monitor !== el.shadowRoot.querySelector('canvas') || el.knobs.some(d => !d.isConnected)) return
      const feed = el.watchVideo
      el.watchVideo = canvas => feed(canvas)
      await el.updateComplete
      el.remove()
      document.body.append(el)
      await el.updateComplete
      el.watchVideo = undefined
      await el.updateComplete
      return el.subscriptions
    })
    assert.deepEqual(lifecycle, ['start', 'stop', 'start', 'stop', 'start', 'stop'])
    await host.getByText('Scene preview unavailable').waitFor()
    console.log('Darkroom monitor, meter, instant prints, stock, power, material levels and routing passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}

async function checkLayout(host) {
  const errors = await host.evaluate(async el => {
    const root = el.shadowRoot
    const data = []
    const base = el.settings
    const nodes = [el, ...root.querySelectorAll('article,header,section,.gate,figcaption,.row,.pair,flow-slider,preset-picker,face-picker,flow-select')]
    for (const width of [900, 850, 800, 799, 695, 694, 650, 620, 619, 442, 441, 390, 330, 290, 270, 245]) {
      el.style.width = `${width}px`
      el.theme(width % 2 ? 'Amiga Workbench' : width < 850 ? 'Windows 3.11' : 'Lagoon')
      let previous
      for (const s of [base, { ...base, stock: 'Fujifilm Velvia 50', iso: 6400, exposure: 2, grain: 100, halation: 1 }, { ...base, stock: 'LomoChrome Turquoise', filmWet: 0 }, { ...base, stock: 'ILFORD DELTA 3200' }, { ...base, filmBypass: true }]) {
        el.settings = s
        await el.updateComplete
        await Promise.all(el.knobs.map(d => d.updateComplete))
        for (const node of nodes) if (node.scrollWidth > node.clientWidth + 1)
          data.push([width, node.param || node.className || node.localName, 'clipped'])
        for (const dial of el.knobs) {
          const knob = dial.shadowRoot.querySelector('[part=knob]').getBoundingClientRect()
          if (knob.right > dial.querySelector('.pin').getBoundingClientRect().left)
            data.push([width, dial.param, 'covered pin'])
        }
        const picture = el.monitor.getBoundingClientRect()
        if (Math.abs(picture.width / picture.height - 16 / 9) > 0.001) data.push([width, 'aspect ratio'])
        if (width === 900 && el.scrollHeight > 620) data.push([width, 'height', el.scrollHeight])
        const positions = el.knobs.map(dial => {
          const { x, y } = dial.shadowRoot.querySelector('input').getBoundingClientRect()
          return [x, y]
        })
        if (previous && JSON.stringify(previous) !== JSON.stringify(positions)) data.push([width, 'moving dials'])
        previous = positions
      }
    }
    el.settings = base
    el.style.width = '900px'
    el.theme('Lagoon')
    return data
  })
  assert.deepEqual(errors, [])
}
