// Component tests run separately from shader compilation so every inspector
// branch can be exercised quickly, including devices with no WebGPU support.
import { strict as assert } from 'node:assert'
import { mkdir, readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { chromium } from 'playwright-core'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   import './src/ui/tip'
   import './src/ui/inspector'
   import './src/ui/math'
   import './src/ui/slides'
   import {equations, topics} from './src/sim/equations'
   import {modulate} from './src/sim/modulation'
   import {presets} from './src/sim/settings'
   window.model={equations,topics,modulate,presets,defaults}
   import './src/ui/browser'
   import {controls,defaults} from './src/sim/settings'
   import {assignable} from './src/sim/modulation'
   const inspector=document.querySelector('flow-inspector')
   inspector.settings={...defaults}
   inspector.time=1
   inspector.addEventListener('tune',({detail})=>{
     inspector.settings={...inspector.settings,...detail}
   })
   window.schema=Object.keys(controls)
   window.mappable=window.schema.filter(assignable)
 `,
  },
  loader: { '.webp': 'dataurl' },
  bundle: true,
  write: false,
  target: 'es2022',
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => console.warn(e.message))
  page.on('pageerror', (e) => errors.push(e.message))
  // A local, intercepted origin gives the panel real storage across reloads.
  const origin = 'https://cascade.test/'
  await page.route(origin, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<flow-inspector style="width:278px;max-height:640px"></flow-inspector><control-tip></control-tip>',
    }),
  )
  await page.goto(origin)
  await page.addScriptTag({ content: outputFiles[0].text })
  if (process.argv.includes('--ui-performance')) {
    const { profileInterface } = await import('./ui-performance.mjs')
    console.log('Chrome', browser.version())
    await profileInterface(page)
  }
  page.setDefaultTimeout(5000)
  const inspector = page.locator('flow-inspector')
  const button = (name) => inspector.getByRole('button', { name, exact: true })
  const find = inspector.getByLabel('Search settings', { exact: true })
  assert.equal(await button('Quick').getAttribute('aria-pressed'), 'true')
  assert.equal(await inspector.locator('flow-slider,flow-select').count(), 6)
  // The slider shares compiled CSS across instances, while each shadow root
  // still inherits its scene color and provides a keyboard focus ring.
  const sliders = inspector.locator('flow-slider')
  assert.ok(
    await sliders.evaluateAll(([a, b]) => {
      const first = a.shadowRoot.adoptedStyleSheets
      const second = b.shadowRoot.adoptedStyleSheets
      return first.length > 0 && first.every((sheet) => second.includes(sheet))
    }),
  )
  await inspector.evaluate((panel) => panel.style.setProperty('--aqua', '#89eca1'))
  const mapButton = button('Map LFO · Flow rate')
  await page.keyboard.press('Tab')
  await mapButton.focus()
  assert.equal(await mapButton.evaluate((el) => getComputedStyle(el).outlineStyle), 'solid')
  assert.equal(
    await sliders
      .first()
      .locator('output')
      .first()
      .evaluate((el) => getComputedStyle(el).color),
    'rgb(137, 236, 161)',
  )
  await inspector.evaluate((panel) => panel.style.removeProperty('--aqua'))
  assert.equal(await button('LFO A · Flow rate').count(), 0)
  await button('Map LFO · Flow rate').click()
  await inspector.evaluate((panel) =>
    panel.addEventListener('map-lfo', ({ detail }) => (window.route = detail)),
  )
  await button('Sidechain · Flow rate').click()
  assert.deepEqual(await page.evaluate(() => window.route), { key: 'flow', bit: 16 })
  await inspector.evaluate((panel) =>
    panel.addEventListener('route-amount', ({ detail }) => {
      const { key, bit, amount } = detail
      window.amount = detail
      panel.settings = { ...panel.settings, routeAmounts: { [key]: { [bit]: amount } } }
    }),
  )
  const channelA = button('LFO A · Flow rate')
  const amount = inspector.getByLabel('LFO A amount · Flow rate', { exact: true })
  await channelA.hover()
  await page.mouse.down()
  await amount.waitFor()
  await page.mouse.up()
  assert.equal(await amount.inputValue(), '100')
  assert.deepEqual(await page.evaluate(() => window.route), { key: 'flow', bit: 16 })
  await amount.press('Home')
  assert.deepEqual(await page.evaluate(() => window.amount), { key: 'flow', bit: 1, amount: -1 })
  await amount.press('Escape')
  await amount.waitFor({ state: 'hidden' })
  await channelA.press('ArrowDown')
  assert.equal(await amount.inputValue(), '-100')
  await amount.press('ArrowRight')
  assert.equal(await page.evaluate(() => window.amount.amount), -0.99)
  await amount.press('Enter')
  await channelA.click()
  assert.deepEqual(await page.evaluate(() => window.route), { key: 'flow', bit: 1 })
  await button('Pin Flow rate').click()
  await find.fill('mOoN styLe')
  await inspector.getByLabel('Moon style', { exact: true }).selectOption({ index: 1 })
  await button('Pin Moon style').click()
  await find.fill('anti-aliasing')
  await button('Pin Anti-aliasing · FXAA').click()
  await find.fill('zz-no-matches')
  await inspector.getByText(/No settings found/).waitFor()
  await find.press('Escape')
  assert.equal(await find.inputValue(), '')
  await page.reload()
  await page.addScriptTag({ content: outputFiles[0].text })
  await button('Favorites').click()
  await button('Unpin Flow rate').click()
  await button('Unpin Moon style').click()
  await button('Unpin Anti-aliasing · FXAA').click()
  await inspector.getByText(/Pin a setting/).waitFor()
  await find.fill('LFO D · Attack')
  await button('Pin LFO D · Attack').click()
  await button('World').click()
  assert.equal(await find.inputValue(), '')
  await button('Quick').click()
  await mkdir('.cache', { recursive: true })
  await page.addStyleTag({
    content:
      'body{--tint:194 44%;--aqua:#62eed8;--blur:21px;--radius:15px;--opacity:.76;--sheen:.14;--rim:.19;background:#123}',
  })
  await inspector.screenshot({ path: '.cache/quick.png' })
  assert.ok(
    await inspector.evaluate((panel) =>
      [...panel.shadowRoot.querySelectorAll('nav,.tools,article')].every(
        (el) => el.scrollWidth <= el.clientWidth,
      ),
    ),
  )
  const result = await page.evaluate(async () => {
    const seen = new Set(),
      mapped = new Set(),
      labels = new Set()
    const inspector = document.querySelector('flow-inspector')
    const root = inspector.shadowRoot
    const issues = []
    async function collect() {
      await inspector.updateComplete
      const panels = [
        ...root.querySelectorAll(
          'lfo-rack,skip-controls,river-controls,pour-controls,waterfall-designer,texture-studio,optical-controls,color-studio,sound-studio,side-chain,splash-controls,mote-controls',
        ),
      ]
      await Promise.all(panels.map((panel) => panel.updateComplete))
      const fields = (selector) =>
        [root, ...panels.map((panel) => panel.shadowRoot)].flatMap((el) => [...el.querySelectorAll(selector)])
      for (const slider of fields('flow-slider')) {
        await slider.updateComplete
        const shadow = slider.shadowRoot
        const input = shadow.querySelector('input')
        if (
          !input?.labels.length ||
          !input.getAttribute('aria-description') ||
          !Number.isFinite(input.valueAsNumber)
        )
          issues.push(slider.param)
        const map = shadow.querySelector('.map[aria-expanded=false]')
        if (map) {
          map.click()
          await slider.updateComplete
        }
        if (
          shadow.querySelectorAll('.channels button[aria-label^="LFO "]').length === 4 &&
          shadow.querySelector('.channels button[aria-label^="Sidechain · "]')
        )
          mapped.add(slider.param)
        seen.add(slider.param)
      }
      for (const field of fields('flow-select')) {
        await field.updateComplete
        const select = field.shadowRoot.querySelector('select')
        if (
          !select?.labels.length ||
          !select.getAttribute('aria-description') ||
          select.value !== inspector.settings[field.field]
        )
          issues.push(field.field)
        labels.add(field.label)
      }
    }
    await inspector.updateComplete
    for (const nav of root.querySelectorAll('nav button')) {
      nav.click()
      await collect()
      for (const button of root.querySelectorAll('.advanced')) {
        button.click()
        await collect()
        if (inspector.expanded === 'Color studio') {
          const studio = root.querySelector('color-studio')
          for (const button of studio.shadowRoot.querySelectorAll('.targets button')) {
            button.click()
            await collect()
          }
        }
        if (inspector.expanded === 'Upstream river') {
          inspector.settings = { ...inspector.settings, riverLinked: false }
          await collect()
          inspector.settings = { ...inspector.settings, riverLinked: true }
        }
      }
    }
    for (const patch of [
      { tab: 'LFO', envelopeA: true, envelopeB: true, envelopeC: true, envelopeD: true },
      { tab: 'LFO', syncA: true, syncB: true, syncC: true, syncD: true },
      { tab: 'Fluid', liquid: 'Magma' },
      { tab: 'Fluid', liquid: 'Kool-Aid' },
      { tab: 'World', space: 'Vortex' },
      { tab: 'Render', look: 'PlayStation' },
      { tab: 'Render', look: 'Voxel' },
      { tab: 'Render', look: 'Comic ink' },
      { tab: 'Render', look: 'N64' },
      { tab: 'Render', look: 'Pulse' },
      { tab: 'Render', look: 'Guild classic' },
      { tab: 'Render', look: 'Medieval' },
      { tab: 'Render', look: 'Elden Ring' },
      { tab: 'Render', filter: 'BBS ANSI', hdr: true },
    ]) {
      const { tab, ...settings } = patch
      inspector.tab = tab
      inspector.settings = { ...inspector.settings, ...settings }
      await collect()
      if (tab === 'LFO') {
        const rack = root.querySelector('lfo-rack')
        for (const button of rack.shadowRoot.querySelectorAll('.bank button')) {
          button.click()
          await collect()
          if (button.getAttribute('aria-pressed') !== 'true' || !rack.shadowRoot.querySelector('.env svg'))
            issues.push('LFO ' + rack.channel)
        }
      }
    }
    return {
      issues,
      missing: window.schema.filter((key) => !seen.has(key)),
      missingRoutes: window.mappable.filter((key) => !mapped.has(key)),
      seen: seen.size,
      mapped: mapped.size,
      labels: labels.size,
    }
  })
  assert.deepEqual(result.issues, [])
  assert.deepEqual(result.missing, [])
  assert.deepEqual(result.missingRoutes, [])
  const chooser = (label) => page.getByLabel(label, { exact: true })
  // Re-enter the inspector from outside its shadow root for the delegated focus hint.
  await page.mouse.click(900, 20)
  await chooser('Filter').scrollIntoViewIfNeeded()
  await chooser('Filter').focus()
  const help = page.getByRole('tooltip')
  await help.waitFor({ timeout: 2500 })
  assert.equal(await help.innerText(), await chooser('Filter').getAttribute('aria-description'))
  await chooser('Filter').press('Escape')
  await help.waitFor({ state: 'hidden', timeout: 1000 })
  await chooser('Filter').selectOption('JPEG')
  await page.getByText(/shared block color/).waitFor()
  await page.getByRole('button', { name: 'Interface glass' }).click()
  await chooser('Text mode').selectOption('PlayStation')
  await chooser('Window theme').selectOption('Aero glass')
  await page.getByRole('button', { name: 'Camera & motion' }).click()
  await chooser('Camera path').selectOption('Drift')
  await page.getByRole('button', { name: 'Glitch & bash' }).click()
  await page.getByRole('button', { name: 'Bash image' }).click()
  assert.ok(await page.evaluate(() => document.querySelector('flow-inspector').settings.glitch > 0))
  const bg = (await readFile('public/preview.webp')).toString('base64')
  await page.addStyleTag({
    content: `body{margin:0;--tint:194 44%;--aqua:#62eed8;--blur:21px;--radius:15px;--opacity:.76;--sheen:.14;--rim:.19;background:#123 url(data:image/webp;base64,${bg}) center/cover fixed}
      live-math{display:block;margin:12px;width:min(354px,100vw - 24px);height:min(640px,100dvh - 210px)}`,
  })
  await page.evaluate(() => {
    const panel = document.createElement('live-math')
    const base = {
      ...window.model.defaults,
      routes: { flow: 1 },
      tension: 1,
      shapeA: 'Sine',
      rateA: 1,
      phaseA: 0,
      depthA: 100,
    }
    Object.assign(panel, { settings: base, base, paused: true, time: 9.999, particles: 10, skips: 1 })
    document.body.replaceChildren(panel)
  })
  const math = page.locator('live-math')
  const tab = (name) => math.getByRole('tab', { name, exact: true })
  assert.equal(await math.locator('dt').count(), 6)
  assert.equal(await math.getByRole('tab').count(), 14)
  await math.screenshot({ path: '.cache/math.png' })
  const sampled = await math.evaluate(async (panel) => {
    const root = panel.shadowRoot
    const sample = () => [
      root.querySelector('header b').textContent,
      root.querySelector('figure path:last-child').getAttribute('d'),
    ]
    const initial = sample()
    panel.paused = false
    panel.base = { ...panel.base }
    panel.time = 10
    await panel.updateComplete
    const edited = sample()
    panel.time = 10.01
    await panel.updateComplete
    const playing = sample()
    panel.paused = true
    await panel.updateComplete
    return { initial, edited, playing, paused: sample() }
  })
  assert.notEqual(sampled.initial[0], sampled.edited[0])
  assert.equal(sampled.edited[0], sampled.playing[0])
  assert.notEqual(sampled.edited[1], sampled.playing[1])
  assert.notEqual(sampled.playing[0], sampled.paused[0])
  const topics = await page.evaluate(() => window.model.topics)
  let count = 0
  for (const name of topics) {
    await tab(name).click()
    assert.equal(await math.locator('[aria-selected=true]').count(), 1)
    assert.equal(await tab(name).getAttribute('aria-selected'), 'true')
    const expected = await page.evaluate(
      (key) => window.model.equations(window.model.defaults, 0)[key].map((r) => r.label),
      name,
    )
    assert.deepEqual(await math.locator('dt').allTextContents(), expected)
    count += expected.length
  }
  assert.equal(count, 130)
  const geometry = async (name) => {
    await tab(name).click()
    return math.evaluate(async (panel) => {
      const root = panel.shadowRoot
      const pane = root.querySelector('[role=tabpanel]')
      pane.scrollTop = 125
      const positions = [],
        readings = []
      for (const time of [9.75, 9.999, 10, 10.001, 10.25, 10.5, 10.75]) {
        panel.settings = window.model.modulate(panel.base, time)
        panel.time = time
        await panel.updateComplete
        readings.push(root.querySelector('dl').textContent)
        positions.push([
          pane.scrollTop,
          ...Array.from(root.querySelectorAll('dt,.formula,header b,.reading span'), (node) => {
            const { x, y, width, height } = node.getBoundingClientRect()
            return [x, y, width, height]
          }),
        ])
      }
      return { positions, readings }
    })
  }
  for (const name of ['Modulation', 'Waterfall']) {
    const { positions, readings } = await geometry(name)
    assert.ok(new Set(readings).size >= 3)
    for (const frames of positions) assert.deepEqual(frames, positions[0])
    if (name === 'Waterfall') assert.ok(positions[0][0] > 0)
  }
  await tab('Waterfall').press('Home')
  await tab('Overview').press('ArrowRight')
  assert.equal(await tab('Waves').getAttribute('aria-selected'), 'true')
  await math.getByText('0.00008', { exact: true }).waitFor()
  await math.locator('summary').click()
  assert.equal(await math.locator('flow-slider').count(), 7)
  await math.locator('summary').click()
  await math.screenshot({ path: '.cache/waves.png' })
  await page.setViewportSize({ width: 320, height: 600 })
  await tab('Waves').press('End')
  assert.ok(await tab('Modulation').evaluate((b) => b.getBoundingClientRect().right <= innerWidth))
  assert.ok(await math.getByRole('tabpanel').evaluate((p) => p.scrollWidth <= p.clientWidth))
  for (const name of ['Combustion', 'Heat & ice']) {
    await tab(name).click()
    assert.ok(await math.getByRole('tabpanel').evaluate((p) => p.scrollWidth <= p.clientWidth), name)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => document.body.replaceChildren(document.createElement('preset-browser')))
  const library = page.locator('preset-browser')
  const cards = library.locator('.card')
  assert.equal(await cards.count(), await page.evaluate(() => window.model.presets.length))
  assert.equal(await library.locator('h3').count(), 29)
  assert.equal(await library.locator('h3').filter({ hasText: 'Living water' }).count(), 1)
  assert.ok((await library.locator('section').boundingBox()).width >= 1300)
  // Use the real bundled data URI here. A live tile can mask a missing still.
  assert.ok(
    await library
      .locator('.picture span')
      .first()
      .evaluate(async (el) => {
        const url = getComputedStyle(el).backgroundImage
        if (!url.startsWith('url(')) return false
        const sheet = new Image()
        sheet.src = url.slice(5, -2)
        await sheet.decode()
        return sheet.width === 8 * 324 && sheet.height === Math.ceil(window.model.presets.length / 8) * 184
      }),
  )
  await page.screenshot({ path: '.cache/library.png' })
  await library.evaluate(async (el) => {
    const replacement = document.createElement('preset-browser')
    replacement.index = 122
    el.replaceWith(replacement)
    await replacement.updateComplete
  })
  const active = library.locator('.card[aria-pressed="true"]')
  const rect = await active.boundingBox(),
    list = await library.locator('article').boundingBox()
  assert.ok(rect.y >= list.y && rect.y + rect.height <= list.y + list.height)
  const search = chooser('Search presets')
  for (const [alias, category] of [
    ['Boards of Canada', 'Committees of Manitoba'],
    ['Bastion', 'The Orchard Above the Storm'],
    ['Hotline Miami', 'Hotline Broward County'],
  ]) {
    await search.fill(alias)
    assert.equal(await cards.count(), 8)
    assert.equal(await library.locator('h3').filter({ hasText: category }).count(), 1)
  }
  for (const style of ['PlayStation', 'Elden Ring']) {
    await search.fill(style)
    assert.equal(await cards.count(), 4)
  }
  await chooser('Preset category').selectOption('Space')
  assert.equal(await cards.count(), 0)
  await library.getByText('Show all scenes').click()
  await search.fill('lunar falls')
  assert.equal(await cards.count(), 1)
  await library.evaluate((el) => el.addEventListener('choose', (e) => (window.chosen = e.detail)))
  await library.evaluate((el) => el.addEventListener('morph', (e) => (window.target = e.detail)))
  await library.getByRole('button', { name: 'Morph to Lunar Falls' }).click()
  assert.equal(await page.evaluate(() => window.model.presets[window.target].name), 'Lunar Falls')
  await library.evaluate((el) => el.addEventListener('quick-morph', (e) => (window.quickResult = e.detail)))
  const morphButton = library.getByRole('button', { name: 'Morph to Lunar Falls' })
  const quick = library.getByRole('dialog', { name: 'Quick morph' })
  await morphButton.hover()
  await page.mouse.down()
  await quick.waitFor({ timeout: 3000 })
  await page.mouse.up()
  await quick.getByRole('button', { name: 'Whirlpool' }).click()
  await quick.getByLabel('Warp').press('End')
  await quick.getByRole('button', { name: /Start morph/ }).click()
  const quickResult = await page.evaluate(() => window.quickResult)
  assert.equal(quickResult.index, await page.evaluate(() => window.target))
  assert.equal(quickResult.options.warp, 100)
  assert.equal(quickResult.options.swirl, -85)
  await morphButton.press('ArrowDown')
  await quick.waitFor()
  await page.keyboard.press('Escape')
  await quick.waitFor({ state: 'hidden' })
  await cards.first().click()
  assert.equal(await page.evaluate(() => window.model.presets[window.chosen].name), 'Lunar Falls')
  await search.fill('')
  for (const [width, height] of [
    [1024, 700],
    [844, 390],
    [390, 844],
    [320, 560],
  ]) {
    await page.setViewportSize({ width, height })
    assert.ok(
      await library.evaluate((el) =>
        Array.from(el.shadowRoot.querySelectorAll('section,header,article,.caption')).every(
          (node) => node.scrollWidth <= node.clientWidth + 1,
        ),
      ),
      String(width),
    )
    if (width === 390) await page.screenshot({ path: '.cache/library-mobile.png' })
  }
  await page.setViewportSize({ width: 1200, height: 800 })
  await page.evaluate(() => {
    const slides = document.createElement('slide-settings')
    window.starts = window.stops = 0
    slides.settings = window.model.defaults
    slides.preview = (canvas, index, read) => {
      window.starts++
      window.currentPreview = read
      canvas.dataset.ready = 'yes'
      return () => window.stops++
    }
    slides.addEventListener('configure', (e) => (slides.options = e.detail))
    document.body.replaceChildren(slides)
  })
  const slides = page.locator('slide-settings')
  await slides.locator('canvas[data-ready]').waitFor()
  await slides.getByText('Cut', { exact: true }).click()
  assert.equal(await chooser('Fade in').count(), 0)
  await slides.getByText('Cascade morph', { exact: true }).click()
  await chooser('Time per scene').press('Home')
  await chooser('First half').press('End')
  await chooser('Second half').press('Home')
  assert.deepEqual(await slides.evaluate((el) => el.options), {
    mode: 'Cascade morph',
    shuffle: false,
    in: 0,
    out: 10,
    hold: 0,
  })
  await slides.getByText('Morph shape').click()
  await chooser('Swirl').press('End')
  assert.equal(await slides.evaluate((el) => el.options.swirl), 100)
  await slides.getByText('Iris', { exact: true }).hover()
  assert.match(await slides.getByRole('tooltip').innerText(), /Iris/)
  assert.equal(await page.evaluate(() => window.currentPreview().mode), 'Iris')
  await slides.getByText('Reset', { exact: true }).click()
  assert.equal(await chooser('Time per scene').inputValue(), '14')
  await page.screenshot({ path: '.cache/slides.png' })
  await slides.getByText('Random', { exact: true }).click()
  assert.equal(await slides.evaluate((el) => el.options.shuffle), true)
  await slides.getByRole('button', { name: 'Tours', exact: true }).click()
  await chooser('Tour presets').selectOption({ label: 'After dark' })
  assert.equal(await chooser('Scene 1').inputValue(), 'The Belfry')
  assert.equal(await chooser('Scene 3').inputValue(), 'Black Mass')
  await page.screenshot({ path: '.cache/tours.png' })
  assert.ok((await chooser('Scene 1').boundingBox()).width > 200)
  await slides.getByRole('button', { name: 'New', exact: true }).click()
  await slides.getByRole('button', { name: '+ Scene', exact: true }).click()
  await chooser('Scene 2').selectOption({ label: 'Black Mass' })
  await chooser('Hold seconds 2').fill('2.5')
  await chooser('Hold seconds 2').press('Tab')
  await chooser('Move up cue 2').click()
  await slides.getByRole('button', { name: '+ Current settings', exact: true }).click()
  await slides.evaluate((el) => el.addEventListener('play-tour', (e) => (window.played = e.detail)))
  await slides.getByRole('button', { name: 'Play tour', exact: true }).click()
  const tour = await page.evaluate(() => window.played)
  assert.equal(tour.cues[0].scene, 'Black Mass')
  assert.equal(tour.cues[0].hold, 2.5)
  assert.equal(tour.cues[2].settings.liquid, 'Water')
  await slides.getByRole('button', { name: 'JSON', exact: true }).click()
  assert.deepEqual(JSON.parse(await chooser('Tour JSON').inputValue()), tour)
  await chooser('Tour JSON').fill(JSON.stringify({ ...tour, loop: false, name: 'No loop' }))
  await slides.getByRole('button', { name: 'Import tour' }).click()
  assert.equal(await chooser('Tour name').inputValue(), 'No loop')
  assert.equal(await chooser('Loop').isChecked(), false)
  await page.setViewportSize({ width: 320, height: 568 })
  assert.ok(
    await slides
      .locator('tour-editor')
      .evaluate((el) =>
        [...el.shadowRoot.querySelectorAll('.cue,.row')].every(
          (row) => row.scrollWidth <= row.clientWidth + 1,
        ),
      ),
  )
  await slides.evaluate((el) => el.remove())
  assert.deepEqual(await page.evaluate(() => [window.starts, window.stops]), [1, 1])
  console.log('Stable equation layouts, responsive library and transition controls passed')
  assert.deepEqual(errors, [])
  console.log('Lit controls passed', result)
} finally {
  await browser.close()
}
