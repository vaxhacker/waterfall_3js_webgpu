import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome } from './launch-chrome.mjs'

const browser = await launchChrome({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--disable-gpu', '--disable-webgl', '--disable-background-networking'],
})
try {
  const url = pathToFileURL(
    resolve(process.argv[2]?.endsWith('.html') ? process.argv[2] : '.cache/sdk/CalculatorSimulator.html'),
  ).href
  // The portable display must work on a blank page, with no calculator or SDK globals.
  const standalone = await browser.newPage({ offline: true })
  const module = await readFile(new URL('DotMatrix.js', url))
  const screen = await standalone.evaluate(async src => {
    const { defineDotMatrix, DotFrame, schemes } = await import(src)
    defineDotMatrix()
    const panel = document.createElement('wf-dot-matrix')
    panel.frame = new DotFrame(160, 40)
    panel.palette = schemes.Amber
    panel.frame.bars([0.2, 0.9, 0.3], [1, 2, 3, 4])
    panel.frame.text(3, 3, 'PEAK', 4)
    document.body.append(panel)
    await panel.updateComplete
    return {
      dots: panel.frame.pixels.includes(4),
      png: (await panel.toPNG()).type,
      isolated: !customElements.get('calculator-simulator') && !window.waterfallAutomation,
    }
  }, 'data:text/javascript;base64,' + module.toString('base64'))
  assert.deepEqual(screen, { dots: true, png: 'image/png', isolated: true })
  await standalone.close()

  const embed = await browser.newPage({ offline: true })
  const appModule = await readFile(new URL('CalculatorSimulator.js', url))
  const result = await embed.evaluate(async src => {
    const { defineCalculator } = await import(src)
    if (customElements.get('calculator-simulator')) throw Error('Unexpected implicit registration')
    defineCalculator()
    const app = document.createElement('calculator-simulator')
    document.body.append(app)
    await app.updateComplete
    app.loadPreset('Quadratics')
    app.setDisplay({ skin: 'Paper', rails: 'Left' })
    app.setWindow([-4, 4, -2, 6])
    app.undo()
    if (!app.canRedo || app.snapshot.graph.bounds[0] !== -6) throw Error('Undo failed')
    app.redo()
    app.submit('3+4')
    app.store('B')
    app.seek(0.7)
    const trace = app.trace(2, 1)
    app.setPlaying(true)
    app.setPlaying(false)
    await app.press('2nd')
    await app.press('graph')
    const api = app.waterfallScript
    if (api.commands.length !== 11 || (await api.call('calculate', { expression: '6*7' })) !== 42)
      throw Error('Missing public script commands')
    const session = api.session()
    if ((await session.run('value(1,2)')).value !== 0) throw Error('Wrong script value')
    const png = await app.toPNG()
    const report = {
      view: app.view,
      answer: app.evaluate('B+Ans'),
      count: app.calculations.length,
      trace: trace.y,
      window: app.snapshot.graph.bounds[0],
      skin: app.snapshot.display.skin,
      image: png.size > 256,
      isolated: !window.waterfallAutomation,
    }
    app.remove()
    if (
      await session.run('help()').then(
        () => true,
        () => false,
      )
    )
      throw Error('Detached session still live')
    document.body.append(app)
    if (app.waterfallScript === api) throw Error('A remount must renew the connection')
    app.remove()
    return report
  }, 'data:text/javascript;base64,' + appModule.toString('base64'))
  assert.deepEqual(result, {
    view: 'table',
    answer: 14,
    count: 1,
    trace: 0,
    window: -4,
    skin: 'Paper',
    image: true,
    isolated: true,
  })
  await embed.close()
  for (const [width, height] of [
    [1366, 850],
    [390, 844],
    [320, 580],
    [960, 740],
  ]) {
    const mobile = width < 600
    const page = await browser.newPage({ offline: true, hasTouch: mobile, viewport: { width, height } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.setDefaultTimeout(5000)
    await page.goto(url)
    const matrix = page.locator('wf-dot-matrix.main')
    const canvas = matrix.locator('canvas')
    const press = async target => (mobile ? target.tap() : target.click())
    const button = name => page.getByRole('button', { name, exact: true }).first()
    const field = name => page.getByLabel(name, { exact: true }).first()
    const hit = name => press(button(name))
    const key = id => press(page.locator('calculator-keys button[data-key="' + id + '"]'))
    const state = () => page.locator('calculator-simulator').evaluate(el => el.snapshot)
    const paint = () =>
      page.evaluate(
        () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
      )
    const shot = async name => {
      await paint()
      if (process.env.CALCULATOR_PICTURES)
        await page.screenshot({
          path: resolve(process.env.CALCULATOR_PICTURES, name + '-' + width + '.png'),
          fullPage: true,
        })
    }
    await canvas.waitFor()
    await shot('graph')
    assert.deepEqual(errors, [])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Page overflows')
    if (!mobile)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight),
        'Keypad below fold',
      )
    assert.ok(
      await canvas.evaluate(c => {
        const ctx = c.getContext('2d')
        const p = ctx.getImageData(0, 0, c.width, c.height).data
        let green = 0,
          blue = 0,
          orange = 0
        for (let i = 0; i < p.length; i += 4) {
          if (p[i + 1] > 200 && p[i + 2] < 180) green++
          if (p[i + 2] > 205 && p[i] < 180) blue++
          if (p[i] > 225 && p[i + 2] < 150) orange++
        }
        return [green, blue, orange].every(n => n > 60)
      }),
      'All three colors must reach the display',
    )
    if (width === 960 || width === 320) {
      await page.close()
      continue
    }
    if (!mobile) {
      await page.keyboard.type('8*9')
      await page.keyboard.press('Enter')
      assert.equal(await field('Calculation').inputValue(), '72')
      await page.keyboard.press('Escape')
    }
    const api = await page.evaluate(async () => {
      const a = window.waterfallAutomation
      const original = document.querySelector('calculator-simulator').snapshot
      const answer = await a.call('calculator_calculate', { expression: '2(3+4)' })
      const help = await a.waterfallScript.session().run('help("plot")')
      const graph = await a.call('calculator_graph')
      const bad = await a.call('calculator_plot', { row: 1, expression: 'bad();clear()' })
      const app = document.querySelector('calculator-simulator')
      return {
        answer,
        help: help.value,
        error: !!bad.error,
        graph: graph.graph.mode,
        stable: JSON.stringify(original) === JSON.stringify(app.snapshot),
      }
    })
    assert.deepEqual(api, {
      answer: 14,
      help: 'plot(row, expression, optionalX)',
      error: true,
      graph: 'Function',
      stable: true,
    })
    assert.ok(
      await matrix.evaluate(async screen => {
        const rect = screen.getBoundingClientRect()
        const at = screen.cellAt(rect.left + rect.width / 2, rect.top + rect.height / 2)
        const ctx = document.createElement('canvas').getContext('2d')
        const blob = await screen.toPNG()
        return (
          blob.type === 'image/png' &&
          blob.size > 256 &&
          at.x === Math.floor(screen.frame.width / 2) &&
          at.y === Math.floor(screen.frame.height / 2) &&
          screen.cellAt(-100, -100) === undefined &&
          screen.drawTo(ctx) &&
          ctx.getImageData(1, 1, 1, 1).data[3] > 0
        )
      }),
    )
    const tools = await page.evaluate(async () => {
      const a = window.waterfallAutomation
      const model = await a.call('calculator_table', { start: 0, count: 2 })
      const root = await a.call('calculator_analyze', { operation: 'Value', row: 1, guess: 0 })
      const m = await a.call('calculator_matrix', { rows: '2 1;5 3' })
      const stat = await a.call('calculator_statistics', { first: '1,2,3' })
      const bad = await a.call('calculator_display', { shape: 'nope' })
      const screen = await a.call('calculator_display', { rails: 'Left' })
      await a.call('calculator_display', { rails: 'Right' })
      return [
        model.samples.length,
        root.value,
        Math.abs(m.det - 1) < 1e-10,
        stat.mean,
        !!bad.error,
        screen.rails,
      ]
    })
    assert.deepEqual(tools, [2, 0, true, 2, true, 'Left'])
    await hit('Zoom in')
    assert.equal((await state()).graph.bounds[1], 4)
    await hit('Reset view')
    assert.equal((await state()).graph.bounds[1], 8)
    await hit('Full view')
    await page.keyboard.press('Escape')
    await page.locator('calculator-keys').waitFor()
    const before = (await state()).cursor
    await press(canvas)
    assert.notEqual((await state()).cursor, before)
    await hit('Play')
    await page.waitForFunction(() => document.querySelector('calculator-simulator').snapshot.phase > 0.01)
    await hit('Pause')
    await field('Y1').fill('X^2-4')
    await field('Y1').press('Enter')
    await hit('Calculate')
    await field('Operation').selectOption({ label: 'Zero' })
    await field('Guess').fill('2')
    await press(page.locator('.overlay .primary'))
    await page.locator('.result').waitFor()
    assert.equal((await state()).cursor, 2)
    await hit('TABLE')
    await page.getByRole('table').getByText('-4', { exact: true }).first().waitFor()
    await hit('Back to graph')
    await hit('Show Y1')
    assert.equal((await state()).graph.curves[0].enabled, false)
    await hit('Undo')
    assert.equal((await state()).graph.curves[0].enabled, true)
    await hit('Add')
    await field('Y4').fill('cos(X)')
    await hit('Y4 style')
    await hit('Ink 7')
    await hit('Thick')
    await hit('Back to graph')
    assert.equal((await state()).graph.curves[3].stroke, 'Thick')
    await hit('Remove Y4')
    await key('home')
    for (const k of ['2', '+', '3', '×', '4', 'enter']) await key(k)
    assert.equal(await field('Calculation').inputValue(), '14')
    await key('graph')
    await key('2nd')
    await key('graph')
    await page.getByRole('table').waitFor()
    await key('graph')
    await key('window')
    await field('X min').fill('-12')
    await hit('Apply window')
    assert.equal((await state()).graph.bounds[0], -12)
    await hit('WaterfallScript')
    await field('WaterfallScript editor').fill('clear(); plot(1,"1+");')
    await hit('Run script')
    await page.getByRole('alert').waitFor()
    assert.equal((await state()).graph.curves.length, 3)
    await field('Example').selectOption({ label: 'Amber scope' })
    await hit('Run script')
    assert.equal((await state()).display.skin, 'Amber')
    await press(page.locator('.result'))
    await shot('amber')
    await hit('Undo')
    assert.equal((await state()).display.skin, 'Aurora')
    await hit('WaterfallScript')
    await field('Example').selectOption({ label: 'Flower' })
    await hit('Run script')
    assert.equal((await state()).graph.mode, 'Polar')
    await press(page.locator('.result'))
    await hit('Display')
    for (const shape of ['hex', 'diamond', 'cross', 'bar', 'slot', 'ring', 'square', 'round']) {
      await field('Pixels').selectOption({ label: shape })
      await paint()
      assert.equal(await page.locator('wf-dot-matrix.sample').evaluate(el => el.shape), shape)
    }
    await field('Backdrop').selectOption({ label: 'Stars' })
    await field('Palette').selectOption({ label: 'Midnight' })
    await field('Side buttons').selectOption({ label: 'Left' })
    assert.equal(await matrix.locator('aside.left button').count(), 4)
    await field('Side buttons').selectOption({ label: 'Off' })
    assert.equal(await matrix.locator('aside button').count(), 0)
    await field('Side buttons').selectOption({ label: 'Right' })
    await page.locator('input[accept*="image/png"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: await canvas.screenshot(),
    })
    await page.locator('.sample img').evaluate(img => img.decode())
    await hit('Remove')
    await field('Backdrop').selectOption({ label: 'Stars' })
    await hit('Waveform')
    await paint()
    await hit('Spectrum')
    await paint()
    await hit('XY')
    await paint()
    await hit('Video')
    await shot('display')
    await hit('Done')
    await shot('rose')
    await field('Graph preset').selectOption({ label: 'Orbit weave' })
    await shot('orbit')
    await field('Graph preset').selectOption({ label: 'Sequence' })
    await field('u').fill('prev*0.95')
    await key('graph')
    await key('stat')
    await hit('Plot data')
    assert.equal((await state()).points.length, 5)
    await key('2nd')
    await key('stat')
    await hit('Determinant & inverse')
    assert.match(await page.locator('output').innerText(), /det = 1/)
    await key('graph')
    await page.evaluate(async () => {
      const el = document.createElement('calculator-simulator')
      document.body.append(el)
      await el.updateComplete
      el.run('clear(); plot(1, "X")')
      if (
        el.snapshot.graph.curves[0].text !== 'X' ||
        document.querySelector('calculator-simulator').snapshot.points.length !== 5
      )
        throw Error('Two calculators shared a document')
      el.remove()
      const screen = document.createElement('wf-dot-matrix')
      const one = document.querySelector('calculator-simulator')
      document.body.append(screen)
      screen.buttons = [{ id: 'cue', label: 'Cue', face: 'C', side: 'left' }]
      await screen.updateComplete
      const action = new Promise(resolve =>
        screen.addEventListener('matrix-action', e => resolve(e.detail), { once: true }),
      )
      screen.shadowRoot.querySelector('aside.left button').click()
      if ((await action) !== 'cue' || one.snapshot.points.length !== 5)
        throw Error('Unexpected side button action')
      screen.remove()
    })
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Passed CalculatorSimulator at', width, height)
  }
} finally {
  await browser.close()
}
