import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

// Check the closed field, the pop-up and the rows independently. On a glass
// window the backdrop can be either white spray or black rock.
function menuPaint(select) {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const light = (color) => {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const rgba = Array.from(ctx.getImageData(0, 0, 1, 1).data)
    if (rgba[3] !== 255) throw Error('Transparent menu surface ' + color)
    const [r, g, b] = rgba.map((v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const paint = (style) => {
    const { color, backgroundColor } = style
    const ratio = (light(color) + 0.05) / (light(backgroundColor) + 0.05)
    return { color, backgroundColor, contrast: Math.max(ratio, 1 / ratio) }
  }
  const field = paint(getComputedStyle(select))
  const native = getComputedStyle(select).appearance !== 'base-select'
  const picker = native ? null : paint(getComputedStyle(select, '::picker(select)'))
  const options = Array.from(select.options, (el) => paint(getComputedStyle(el)))
  return {
    name: select.getAttribute('aria-label') || 'Test resolution',
    field,
    picker,
    rows: options.length,
    contrast: Math.min(...[field, picker, ...options].filter(Boolean).map((item) => item.contrast)),
  }
}

function inspect(dialog) {
  const tabs = dialog.querySelector('studio-tabs').shadowRoot
  const view = tabs.querySelector('[role=tabpanel]')
  const nested = dialog.querySelector('device-limits')?.shadowRoot
  const problems = []
  const bounds = dialog.getBoundingClientRect()
  if (bounds.left < 0 || bounds.top < 0 || bounds.right > innerWidth || bounds.bottom > innerHeight)
    problems.push('off screen')
  for (const root of [dialog, tabs, nested].filter(Boolean)) {
    for (const node of root.querySelectorAll('nav,button,label,fieldset,section,select,.output,[role=tabpanel]')) {
      if (node.clientWidth && node.scrollWidth > node.clientWidth + 1)
        problems.push([
          node.getAttribute('aria-label') || node.outerHTML.slice(0, 48),
          node.clientWidth,
          node.scrollWidth,
        ])
    }
  }
  // Keep the Run action clear of every row in the resolution menu. A second
  // tap in the same spot after dismissing a picker must never start a test.
  const trigger = dialog.querySelector('.start button')
  let clearance
  if (trigger) {
    const start = trigger.getBoundingClientRect()
    const field = dialog.querySelector('.setup select')
    if (getComputedStyle(field).appearance === 'base-select') {
      const rows = Array.from(field.options, (option) => option.getBoundingClientRect())
      if (!field.matches(':open') || rows.some((row) => !row.height)) problems.push('menu did not open')
      clearance = Math.round(
        Math.min(
          ...rows.map((row) =>
            Math.max(
              start.left - row.right,
              row.left - start.right,
              start.top - row.bottom,
              row.top - start.bottom,
            ),
          ),
        ),
      )
      if (clearance < 12) problems.push(['Run test clearance', clearance])
    }
  }
  return {
    width: innerWidth,
    height: innerHeight,
    tab: tabs.querySelector('[aria-selected=true]').textContent,
    scroll: view.scrollHeight - view.clientHeight,
    clearance,
    problems,
  }
}

export async function checkPerformancePanel(fixture, page, proof = false) {
  const folder = '.cache/performance'
  if (proof) await mkdir(folder, { recursive: true })
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 820 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const launch = fixture.getByRole('button', { name: 'Performance', exact: true })
  const meter = fixture.locator('score-panel')
  const dialog = meter.getByRole('dialog', { name: 'Performance' })
  const button = (name) => dialog.getByRole('button', { name, exact: true })
  const tab = (name) => dialog.getByRole('tab', { name, exact: true })
  const field = (name) => dialog.getByLabel(name, { exact: true })
  const profile = field('Performance profile')
  const start = button('Run test')
  const restore = await fixture.evaluateHandle(({ lab }) => {
    const { fit, limitsSaved, liteStart } = lab
    const limits = lab.budget.limits
    const paused = lab.sim.paused
    lab.sim.paused = true
    const saved = localStorage.getItem('cascade.device.v1')
    const loading = localStorage.getItem('cascade.loading.v1')
    lab.recheck()
    return () => {
      lab.sim.paused = paused
      lab.setLimits(limits)
      Object.assign(lab, { fit, limitsSaved, liteStart })
      if (saved == null) localStorage.removeItem('cascade.device.v1')
      else localStorage.setItem('cascade.device.v1', saved)
      if (loading == null) localStorage.removeItem('cascade.loading.v1')
      else localStorage.setItem('cascade.loading.v1', loading)
    }
  })
  const snapshot = () =>
    fixture.evaluate(({ lab }) => [lab.index, lab.settings, lab.audio.enabled, lab.sim.paused])
  const initial = await snapshot()
  await launcher(fixture).choose('interface')
  const shell = fixture.locator('studio-window#interface')
  const theme = shell.getByLabel('Window theme', { exact: true })
  const saved = await theme.inputValue()
  const themes = proof
    ? await theme.locator('option').allTextContents()
    : ['Lagoon', 'Amiga Workbench', 'Windows 3.11', 'Windows XP', 'macOS Dark']
  const measures = []
  const colors = []
  const views = ['Graphics', 'Monitor', 'Benchmark']
  const widths = proof
    ? [
        [1024, 565],
        [390, 740],
        [270, 620],
      ]
    : [
        [1024, 565],
        [270, 620],
      ]
  const examine = async (name, select, shot) => {
    await select.click()
    assert.ok(await select.evaluate((el) => el.matches(':open')))
    const paint = await select.evaluate(menuPaint)
    colors.push({ ...paint, theme: name })
    if (proof && shot)
      await page.screenshot({ path: folder + '/' + shot + '.png', clip: await dialog.boundingBox() })
    await page.keyboard.press('Escape')
    assert.ok(await dialog.isVisible())
  }
  for (const [index, name] of themes.entries()) {
    const id = String(index).padStart(2, '0')
    await theme.selectOption(name)
    await launch.click()
    await profile.waitFor()
    assert.equal(await dialog.getByRole('combobox', { name: 'Performance profile' }).count(), 1)
    assert.equal(await start.count(), 0)
    if (proof) await dialog.screenshot({ path: folder + '/graphics/' + id + '.png' })
    const selects = await dialog.locator('device-limits select').all()
    assert.equal(selects.length, 9)
    const loading = field('While loading')
    assert.deepEqual(await loading.locator('option').allTextContents(), ['Auto', 'Light', 'Full only'])
    if (index === 0) {
      const before = await profile.inputValue()
      for (const mode of ['Light', 'Full only', 'Auto']) {
        await loading.selectOption(mode)
        assert.equal(await loading.evaluate(() => localStorage.getItem('cascade.loading.v1')), mode)
        assert.equal(await profile.inputValue(), before)
      }
    }
    assert.deepEqual(await field('Water ray tracing').locator('option').allTextContents(), ['Off', 'Auto', 'High', 'Ultra'])
    assert.equal(await dialog.getByRole('checkbox', { name: 'Virtualized Geometry' }).count(), 1)
    for (const [i, select] of selects.entries()) {
      if (i === 0 || proof) await examine(name, select, i === 0 ? 'menus/' + id : null)
      else colors.push({ ...(await select.evaluate(menuPaint)), theme: name })
    }
    await tab('Benchmark').click()
    await examine(name, field('Test resolution'), 'courses/' + id)
    for (const [width, height] of widths) {
      await page.setViewportSize({ width, height })
      for (const view of views) {
        await tab(view).click()
        if (view === 'Benchmark') await field('Test resolution').click()
        measures.push({ ...(await dialog.evaluate(inspect)), name })
        if (view === 'Benchmark') {
          assert.equal(await start.count(), 1)
          await page.keyboard.press('Escape')
          assert.equal(await meter.evaluate((el) => el.running), false)
        } else assert.equal(await start.count(), 0)
        if (proof && [0, 11, 19, 29, 41, 43].includes(index)) {
          await page.mouse.move(1, 1)
          await dialog.screenshot({ path: folder + '/' + view + '/' + width + '-' + id + '.png' })
        }
      }
    }
    await button('Close performance').click()
    await page.setViewportSize({ width: 1440, height: 820 })
    if ((index + 1) % 10 === 0) console.log('Performance', index + 1, 'themes')
  }
  if (proof) {
    await writeFile(folder + '/layouts.json', JSON.stringify(measures, null, 2))
    await writeFile(folder + '/menus.json', JSON.stringify(colors, null, 2))
  }
  const bad = measures.filter(
    (row) => row.problems.length || (row.width === 1024 && row.tab === 'Graphics' && row.scroll > 1),
  )
  assert.deepEqual(bad.slice(0, 5), [])
  const faint = colors.filter((row) => row.contrast < 4.5)
  assert.deepEqual(faint.slice(0, 2), [])
  await theme.selectOption(saved)
  await shell.getByRole('button', { name: 'Close UI Settings' }).click()
  await launch.click()
  await profile.waitFor()
  // Use the visible options and keyboard for the same operations as the
  // device-budget suite. The real GPU suite covers resize and persistence.
  await profile.click()
  await profile.getByRole('option', { name: 'Detail 30', exact: true }).click()
  assert.equal(await profile.inputValue(), 'Detail 30')
  assert.equal(await field('Render scale').inputValue(), '67')
  assert.equal(await field('Reconstruction sharpness').inputValue(), '35')
  await field('Render scale').selectOption('100')
  assert.ok(await field('Reconstruction sharpness').isDisabled())
  assert.equal(await profile.inputValue(), 'Custom')
  await profile.selectOption('Auto fit')
  await button('Recheck').click()
  await button('Keep these limits').click()
  assert.notEqual(await profile.inputValue(), 'Auto fit')
  assert.equal(await meter.evaluate((el) => el.running), false)
  await tab('Graphics').press('ArrowRight')
  assert.equal(await tab('Monitor').getAttribute('aria-selected'), 'true')
  assert.equal(await meter.evaluate((el) => el.lab.stats.enabled), true)
  await button('Show monitor').click()
  const overlay = meter.locator('article.monitor')
  await overlay.waitFor()
  assert.equal(await overlay.locator('header button').count(), 1, 'only Close belongs in the monitor header')
  const clocks = await meter.evaluate(async el => {
    const { lab } = el, before = lab.settings
    const readings = []
    try {
      for (const [tempo, audioTempo] of [[120,85], [120,150], [94,150]]) {
        lab.settings = { ...before, tempo, audioTempo, routes: {} }
        el.requestUpdate()
        await el.updateComplete
        readings.push(el.shadowRoot.querySelector('article.monitor .readings small').textContent)
      }
      return readings
    } finally {
      lab.settings = before
      el.requestUpdate()
      await el.updateComplete
    }
  })
  assert.deepEqual(clocks.map(text => text.split(' · ').at(-1)), ['LFO 120 BPM', 'LFO 120 BPM', 'LFO 94 BPM'])
  await overlay.getByRole('button', { name: 'Benchmark' }).click()
  assert.equal(await tab('Benchmark').getAttribute('aria-selected'), 'true')
  await tab('Benchmark').press('Home')
  assert.equal(await start.count(), 0)
  await button('Close performance').click()
  await overlay.getByRole('button', { name: 'Hide performance monitor' }).click()
  assert.equal(await meter.evaluate((el) => el.lab.stats.enabled), false)
  assert.deepEqual(await snapshot(), initial)
  await restore.evaluate((fn) => fn())
  await restore.dispose()
  await page.setViewportSize(viewport)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  console.log(
    'Performance',
    measures.length,
    'layouts,',
    colors.length,
    'menus, minimum contrast',
    Math.min(...colors.map((r) => r.contrast)).toFixed(2),
  )
}
