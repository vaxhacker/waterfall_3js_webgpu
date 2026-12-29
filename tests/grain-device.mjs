import { checkSidechain } from './sidechain-controls.mjs'
import { withSoundRoute } from './sound-route.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

async function layout(host, pictures) {
  const page = host.page()
  const original = page.viewportSize()
  const views = new Set([900, 820, 650, 390, 270, 245])
  if (pictures) {
    await mkdir('.cache/grains', { recursive: true })
    await page.setViewportSize({ width: 1200, height: 2200 })
  }
  try {
    const issues = await host.evaluate(el => {
      const issues = []
      const children = el.shadowRoot.querySelectorAll(
        'header,.monitor,.bank,flow-slider,grain-display,grain-figure,parameter-routes,.performance,.links,preset-picker',
      )
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [1060, 900, 850, 820, 819, 730, 650, 649, 520, 519, 390, 340, 339, 320, 270, 245]) {
          el.style.width = `${width}px`
          if (width >= 820 && el.clientHeight > 620) issues.push([theme, width, 'height', el.clientHeight])
          for (const child of [el, ...children]) {
            if (child.scrollWidth > child.clientWidth + 1)
              issues.push([theme, width, child.param || child.className, child.scrollWidth, child.clientWidth])
          }
        }
      }
      return issues
    })
    assert.deepEqual(issues, [])
    if (pictures) {
      for (const width of views) {
        await host.evaluate((el, width) => {
          el.style.width = `${width}px`
          el.theme([650, 245].includes(width) ? 'Windows 3.11' : 'Lagoon')
        }, width)
        await host.screenshot({ path: `.cache/grains/${width}-live.png` })
      }
    }
  } finally {
    if (pictures && original) await page.setViewportSize(original)
    await host.evaluate(el => { el.style.width = '900px'; el.theme('Lagoon') })
  }
}

async function checkScrub(host) {
  const page = host.page()
  const sample = host.getByRole('slider', { name: 'Scrub sample' })
  const position = () => host.evaluate(el => el.settings.audioPlayhead)
  const blend = () => host.evaluate(el => el.settings.audioGrainLive)
  const initialBlend = await blend()
  await sample.press('Home')
  assert.equal(await position(), 0)
  await sample.press('ArrowRight')
  assert.equal(await position(), 1)
  const box = await sample.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  assert.ok(Math.abs(await position() - 50) < 2)
  await page.mouse.move(x + 95, y, { steps: 4 })
  assert.ok(await position() > 62)
  assert.equal(await blend(), initialBlend, 'scrubbing leaves the live waterfall blend alone')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await position(), 1)
  // While modulation is active the pointer begins at a different value
  // from the one that Escape must put back into the scene.
  await host.evaluate(el => {
    el.holds = []
    el.addEventListener('hold-setting', ({ detail }) => {
      if (detail.key === 'audioPlayhead') el.holds.push(detail.hold.value !== undefined)
    })
  })
  await withSoundRoute(host, 'audioPlayhead', .3, { audioPlayhead: 20.25 }, async ({ read, unlink }) => {
    assert.deepEqual(await read(), [20.25, 50])
    await page.mouse.move(x, y)
    await page.mouse.down()
    try {
      assert.ok(Math.abs((await read())[0] - 50) < 2)
      await page.keyboard.press('Escape')
    } finally { await page.mouse.up() }
    assert.deepEqual(await read(), [20.25, 50])
    assert.deepEqual(await host.evaluate(el => el.holds), [true, false])
    await unlink()
    assert.equal(await position(), 20.25)
    await sample.press('ArrowRight')
    assert.equal(await position(), 21, 'arrows step from the saved position')
  })
  await page.mouse.move(x, y)
  await page.mouse.down()
  await host.evaluate(async el => {
    el.scene = {}
    el.settings = el.base = { ...el.settings, audioPlayhead: 37 }
    await el.updateComplete
    await el.shadowRoot.querySelector('grain-display').updateComplete
  })
  await page.mouse.move(x + 100, y)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.equal(await position(), 37, 'retire a scrub when another visit takes over')
  assert.deepEqual(await host.evaluate(el => el.holds.slice(-2)), [true, false])
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await host.evaluate(async el => {
      el.settings = el.base = { ...el.settings, audioPlayhead: 11.25 }
      await el.updateComplete
      await el.shadowRoot.querySelector('grain-display').updateComplete
    })
    await page.keyboard.press('Escape')
    assert.equal(await position(), 11.25, 'a newer scrub still owns its exact position')
  } finally {
    await page.mouse.up()
  }
  await host.evaluate(el => { el.base = undefined })
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    await page.touchscreen.tap(x, y)
    assert.ok(Math.abs(await position() - 50) < 2)
  }
  await host.getByRole('slider', { name: 'Capture history' }).press('Home')
  await host.getByText(/Full slice/).waitFor()
  assert.deepEqual(await sample.boundingBox(), box)
  const still = await position()
  await page.mouse.click(x - 90, y)
  assert.equal(await position(), still)
  await host.getByRole('slider', { name: 'Capture history' }).press('End')
  await sample.press('End')
  assert.equal(await position(), 100)
}

// The production worklet and pad audio run in checkGrainRender. This stable
// capture tests the editor without acquiring an AudioContext or input.
export async function checkGrainDevice(page, pictures = false) {
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette, editMapping } = window.model
    const el = document.createElement('grain-studio')
    el.id = 'grain-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;z-index:500'
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.settings = { ...defaults, audioLevel: 23, audioMixGrainsTapeA: -13, audioMixFallsMute: 1 }
    el.running = false
    el.pins = []
    el.writes = []
    el.signals = []
    el.reads = 0
    el.beatClock = () => 6
    const peaks = Float32Array.from({ length: 80 }, (_, i) => .05 + Math.abs(Math.sin(i * .63) * .21 * Math.cos(i * .19)))
    el.capture = { state: 'held', seconds: 1.42, peaks }
    el.addEventListener('get-audio', e => e.detail({
      grainMeter() { el.reads++; return el.capture },
      meterLevels(id) { if (id !== 'Grains') throw Error(id); el.reads++; return [.17, .36] },
      holdGrain(pitch) { el.signals.push(pitch); return () => el.signals.push('release') },
    }))
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      if (el.base) el.base = { ...el.base, ...detail }
      el.settings = { ...el.settings, ...detail }
    })
    el.addEventListener('route-amount', ({ detail }) => {
      el.settings = { ...el.settings, ...editMapping(el.settings, detail) }
    })
    for (const event of ['toggle-audio', 'instrument-note', 'pin-setting', 'map-lfo'])
      el.addEventListener(event, ({ detail }) => el.signals.push([event, detail]))
    document.body.append(el)
  })
  const host = page.locator('#grain-test')
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const count = () => host.evaluate(el => el.writes.length)
  const button = name => host.getByRole('button', { name, exact: true })
  const preset = host.getByRole('combobox', { name: 'Live waterfall studies preset' })
  const figure = host.getByRole('combobox', { name: 'Burst figure' })
  const pad = button('Play grain · +7 semitones')
  try {
    assert.equal(await count(), 0)
    assert.equal(await preset.inputValue(), '')
    assert.equal(await host.locator('flow-slider[rotary]').count(), 16)
    assert.equal(await host.locator('button.pin').count(), 18)
    for (const bit of [1, 2, 4, 8, 16]) assert.equal(await host.locator(`[data-bit="${bit}"]`).count(), 18)
    assert.ok(await pad.isDisabled())
    if (pictures) {
      await mkdir('.cache/grains', { recursive: true })
      await host.screenshot({ path: '.cache/grains/900-off.png' })
    }
    const mix = () => host.evaluate(({ settings: s }) => [s.audioRoar, s.audioField, s.audioTempo, s.audioRoot, s.audioTapeBLevel])
    const beforeStudy = await mix()
    await preset.selectOption('Frost tape')
    await preset.selectOption('Frost tape')
    assert.deepEqual(await mix(), beforeStudy)
    assert.equal(await count(), 1)
    assert.equal(await read('audioLevel'), 23)
    assert.equal(await read('audioMixGrainsTapeA'), -13)
    assert.equal(await read('audioMixFallsMute'), 1)
    assert.equal(await host.evaluate(el => el.reads), 0)
    assert.deepEqual(await host.evaluate(el => el.signals), [])
    assert.ok(await pad.isDisabled())
    await host.evaluate(el => { el.running = true })
    await host.getByText('Frozen', { exact: true }).waitFor()
    await host.locator('grain-figure g[data-now]').waitFor()
    assert.equal(await host.locator('grain-figure g').nth(2).getAttribute('data-now'), '')
    assert.ok(Number(await host.getByRole('meter', { name: 'Right dry peak' }).getAttribute('aria-valuenow')) > -10)
    await layout(host, pictures)
    assert.equal(await count(), 1)
    await checkScrub(host)
    assert.equal(await preset.inputValue(), '')
    const attack = host.getByRole('slider', { name: 'Grain attack' })
    const canvas = host.locator('canvas')
    const before = await canvas.evaluate(el => el.toDataURL())
    const box = await attack.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    const prior = await count()
    await page.mouse.move(box.x + box.width / 2, box.y - 8, { steps: 6 })
    await page.mouse.up()
    assert.ok(await count() >= prior + 4 && await read('audioGrainRise') > 75)
    assert.ok(await canvas.evaluate((el, image) => el.toDataURL() !== image, before))
    await button('Edit value · Grain attack').click()
    const exact = host.getByLabel('Exact value · Grain attack')
    await exact.fill('29')
    await exact.press('Enter')
    assert.equal(await read('audioGrainRise'), 29)
    const names = await figure.locator('option').allTextContents()
    for (const [index, name] of names.entries()) {
      await figure.selectOption({ index })
      assert.equal(await read('audioGrainFigure'), index)
      assert.ok((await host.locator('grain-figure svg').getAttribute('aria-label')).startsWith(`${name} · `))
    }
    await button('Pin Burst figure').click()
    await button('LFO B · Grain attack').click()
    await checkSidechain(button('Sidechain · Freeze capture'), 'audioGrainFreeze')
    await button('LFO B · Grain attack').press('ArrowDown')
    const amount = host.getByLabel('LFO B amount · Grain attack',{ exact: true })
    await amount.press('Home')
    await amount.press('Escape')
    assert.equal((await read('routeAmounts')).audioGrainRise[2], -1)
    await pad.focus()
    await page.keyboard.down('Space')
    await page.keyboard.press('Escape')
    await page.keyboard.up('Space')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioGrainFigure'], ['map-lfo', { key: 'audioGrainRise', bit: 2 }],
      7, 'release',
    ])
    await page.keyboard.down('Space')
    await pad.click({ button: 'right' })
    assert.equal(await pad.getAttribute('aria-pressed'), 'true')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Space')
    assert.equal(await pad.getAttribute('aria-pressed'), 'true')
    await page.keyboard.up('Enter')
    assert.equal(await pad.getAttribute('aria-pressed'), 'false')
    await host.evaluate(el => { el.capture = { state: 'unavailable', seconds: 0, peaks: new Float32Array() } })
    await host.getByText(/Set Live waterfall to 0%/).waitFor()
    await host.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(180)
    const hidden = await host.evaluate(el => el.reads)
    await page.waitForTimeout(190)
    assert.equal(await host.evaluate(el => el.reads), hidden)
    await host.evaluate(el => { el.style.display = 'block'; el.running = false })
    const reads = await host.evaluate(el => el.reads)
    await page.waitForTimeout(190)
    assert.equal(await host.evaluate(el => el.reads), reads)
    assert.ok(await pad.isDisabled())
    console.log('Grains checks for 18 parameters, waveform scrubbing, pads, clock, presets and responsive rack passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}
