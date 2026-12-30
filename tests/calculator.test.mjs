import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

async function load(contents) {
  const { outputFiles, metafile } = await build({
    stdin: { contents, resolveDir: process.cwd() + '/examples/calculator' },
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    write: false,
    metafile: true,
    bundle: true,
  })
  const loaded = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  return { ...loaded, files: Object.keys(metafile.inputs) }
}
const { DotFrame, files, backdrop, backgrounds } = await load(
  "export * from '@waterfallsim/sdk/dot-matrix/frame'",
)
const {
  compile,
  calculate,
  initial,
  series,
  presets,
  draw,
  defaults,
  readWorkspace,
  runScript,
  samples,
  statistics,
  matrix,
  zoom,
  validateBounds,
  createWorkspace,
  table,
  analyze,
  renderGraph,
  scatterPlot,
  windowBounds,
  CalculationTape,
  CalculatorSimulator,
} = await load(
  ['math', 'model', 'plot', 'script', 'tools', 'graph', 'home', 'app']
    .map(m => `export * from '@calculatorsimulator/sdk/${m}'`)
    .join('\n'),
)
const close = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`)

test('headless matrix entry imports neither Lit nor the calculator', () => {
  assert.deepEqual(files, ['packages/sdk/dot-frame.ts', '<stdin>'])
  assert.throws(() => new DotFrame(-1, 3), RangeError)
  assert.throws(() => new DotFrame(2048, 2048), RangeError)
  const f = new DotFrame(5, 3)
  f.line(-1e12, 1, 1e12, 1, 17)
  assert.deepEqual([...f.pixels.slice(5, 10)], [17, 17, 17, 17, 17])
  f.dot(5, 0, 12)
  f.line(Infinity, NaN, 0, 0)
  f.line(-10, 0, -1, 10)
  assert.equal(
    f.pixels.reduce((a, b) => a + b),
    85,
  )
  f.clear().line(0, 0, 4, 2, 2)
  assert.equal(f.pixels.filter(v => v === 2).length, 5)
})
test('scope preserves a one-sample transient and RGBA respects transparency', () => {
  const f = new DotFrame(2, 3)
  f.waveform([0, 0, 1, 0, -1, 0, 0, 0], 6)
  assert.equal(f.pixels[0], 6)
  assert.equal(f.pixels[5], 6)
  f.image({ width: 2, height: 1, data: [255, 255, 255, 255, 255, 255, 255, 0] }, [1, 2, 3])
  assert.deepEqual([...f.pixels], [3, 1, 3, 1, 3, 1])
  assert.throws(() => f.image({ width: 2, height: 1, data: [0] }, []), RangeError)
})
test('EOS order, angular units, functions and explicit variables', () => {
  for (const [expr, value] of [
    ['2^3^2', 64],
    ['-3^2', -9],
    ['2^-2', 0.25],
    ['2(3+1)/4', 2],
    ['2X(3−X)', 4],
    ['5!', 120],
    ['5 nCr 2', 10],
    ['5 nPr 2', 20],
    ['log(100) + ln(e)', 3],
    ['2sin(π/2)+√(9)', 5],
    ['Ans+A', 12],
    ['(X>=2) and (X<4)', 1],
    ['1E-2', 0.01],
    ['3²', 9],
  ]) {
    close(compile(expr)(2, 4, 8), value)
  }
  close(compile('asin(1)+cos(0)', true)(0), 91)
  close(compile('atan2(1,0)', true)(0), 90)
  close(compile('sin(πX)')(0.5), 1)
  assert.ok(Number.isNaN(compile('tan(90)', true)(0)))
  for (const input of ['sin(', 'window', 'constructor()', 'x => x', '1 2', ';', '2+'.repeat(2000)])
    assert.throws(() => compile(input))
})
test('both forms of nCr preserve integer coefficients through floor and comparison', () => {
  assert.equal(compile('floor(11 nCr 5)')(0), 462)
  assert.equal(compile('nCr(11,6) = 462')(0), 1)
  assert.equal(compile('56 nCr 28')(0), 7648690600760440)
  assert.equal(compile('11 nPr 5')(0), 55440)
})
test('guidebook box example, all seven operations and domain failures', () => {
  const g = presets.get('Box with lid')
  const f = x => series(g)[0].point(x, 0).y
  close(f(4), 408)
  const { x, value } = calculate('Maximum', f, 0, 10, 4)
  close(x, 3.68118692, 1e-6)
  close(value, f(x))
  close(calculate('Minimum', x => (x - 1) ** 2, -5, 3, 0).x, 1, 1e-6)
  close(calculate('Value', Math.sin, 0, 0, Math.PI / 2).value, 1)
  close(calculate('Zero', x => x * x - 2, -3, 3, -1).x, -Math.SQRT2)
  close(
    calculate(
      'Intersect',
      x => 2 * x,
      -2,
      2,
      0,
      x => x + 1,
    ).x,
    1,
  )
  close(calculate('dy/dx', Math.cos, 0, 0, Math.PI / 2).value, -1)
  close(calculate('Integral', Math.sin, 0, Math.PI, 0).value, 2)
  assert.throws(() => calculate('Zero', x => 1 / (x - 0.1), -1, 1, 0))
  assert.throws(() => calculate('dy/dx', Math.abs, 0, 0, 0))
  assert.throws(() => calculate('Integral', Math.log, 0, 1, 0))
})
test('finite windows, anchored zoom and a gap at reciprocal poles', () => {
  assert.throws(() => validateBounds([1, 1, -1, 1]))
  assert.throws(() => validateBounds([-1, 1, 0, Infinity]))
  assert.deepEqual(zoom([0, 8, 0, 8], 0.5, 0, 1), [0, 4, 4, 8])
  const g = { ...initial, bounds: [-1, 1, -4, 4], curves: [{ ...initial.curves[0], text: '1/(X-0.001)' }] }
  const f = new DotFrame(180, 100)
  draw(f, { g, rows: series(g), display: defaults, phase: 0, active: 0, points: [] })
  assert.equal(f.pixels.slice(45 * 180, 55 * 180).includes(5), false)
})
test('all shipped equations compile and render under different window sizes', () => {
  for (const [name, g] of presets) {
    const rows = series(g)
    for (const r of rows) assert.equal(r.error, '', name + ' ' + r.curve.text)
    for (const [w, h] of [
      [105, 72],
      [249, 132],
    ]) {
      const f = new DotFrame(w, h)
      draw(f, { g, rows, display: defaults, phase: 0.2, active: 0, cursor: 1, points: [] })
      if (name !== 'Blank')
        assert.ok(
          f.pixels.some(v => v >= 5),
          name,
        )
    }
  }
  const sequence = series(presets.get('Sequence'))[1]
  close(sequence.point(9, 0).value, 0.94 ** 10)
  close(sequence.point(1, 1).value, 0.94 ** 2)
  close(series(presets.get('Rose'))[0].point(0, 0).x, 4)
  close(series(presets.get('Orbit weave'))[1].point(0, 0).y, 3)
})
test('WaterfallScript examples use the product runtime and commit atomically', () => {
  const initialState = { graph: initial, phase: 0, cursor: 0, points: [], display: defaults }
  for (const [name, source] of Object.entries(samples)) {
    const { state } = runScript(initialState, source)
    assert.ok(
      state.graph.curves.every(row => row.text),
      name,
    )
  }
  assert.equal(runScript(initialState, samples.Scatter).state.points.length, 19)
  assert.equal(runScript(initialState, 'print(calc("2^3")); value(1,0)').output, '8\n0')
  for (const bad of [
    'clear(); plot(1,"bad()")',
    'plot(11,"X")',
    'phase(4); bounds(1,0,1,0)',
    'point(4,5); while(true) {}',
    'window.alert(1)',
    'plot(1,2)',
  ])
    assert.throws(() => runScript(initialState, bad))
  assert.deepEqual(initialState.points, [])
  assert.equal(initialState.phase, 0)
  assert.equal(initialState.graph.curves.length, 3)
})
test('lists, regression, singular matrices and pivoting', () => {
  const { summary } = statistics('1 2 3 4', '3 5 7 9')
  assert.equal(summary.median, 2.5)
  assert.equal(summary.slope, 2)
  assert.equal(summary.intercept, 1)
  assert.equal(summary.r, 1)
  assert.throws(() => statistics('1 2', '4'))
  assert.equal(statistics('1, 2  3', '').summary.mean, 2)
  for (const list of [',', ',1', '1,2,3,', '1, ,2', '1,,2']) assert.throws(() => statistics(list, ''))
  assert.throws(() => scatterPlot('1 2 3', '4,5,'))
  assert.throws(() => matrix('1,;3,4'))
  assert.deepEqual(matrix('0 1;1 0'), {
    det: -1,
    inverse: [
      [0, 1],
      [1, 0],
    ],
  })
  assert.equal(matrix('1 2;2 4').det, 0)
  assert.deepEqual(matrix('1 2 3;4 5 6;7 8 9'), { det: 0, inverse: [] })
  assert.deepEqual(matrix('1e-20 0;0 1').inverse, [[1e20, 0], [0, 1]])
  assert.throws(() => matrix('1 2;3'))
})

test('every backdrop works without a DOM and keeps the ink plane separate', () => {
  const f = new DotFrame(150, 90)
  for (const pattern of backgrounds) {
    backdrop(f.clear(), pattern, 9)
    assert.equal(f.pixels.includes(9), pattern !== 'Plain', pattern)
  }
  f.clear().bars([0, 1, 0.5], [1, 2, 3])
  assert.equal(f.pixels[55], 3)
  assert.equal(f.pixels[150 * 89 + 55], 1)
  assert.equal(f.pixels[150 * 89 + 49], 0)
  f.clear().xy([-1, 1], [-1, 1], 6)
  assert.equal(f.pixels[149], 6)
  assert.equal(f.pixels[150 * 89], 6)
})
test('document restore makes an independent copy and rejects broken content before committing', () => {
  const original = {
    version: 1,
    display: defaults,
    graph: initial,
    phase: 0,
    cursor: 1,
    points: [[2, 3]],
    ans: 42,
    script: 'while(true) {}',
  }
  const read = doc => readWorkspace(doc)
  const copy = read(original)
  copy.graph.curves[0].text = 'X'
  assert.notEqual(initial.curves[0].text, 'X')
  assert.equal(copy.script, original.script)
  for (const bad of [
    { version: 2 },
    { points: [['x', 3]] },
    { graph: { ...initial, interval: [0, Infinity, 0] } },
    { display: { ...defaults, shape: 'triangle' } },
    { display: { ...defaults, pitch: 0 } },
    { script: 0 },
  ])
    assert.throws(() => read({ ...original, ...bad }))
})

test('script discovery and readbacks preserve graph state, and stroke edits validate before commit', () => {
  const state = { graph: initial, phase: 0, cursor: 0, points: [], display: defaults }
  assert.equal(runScript(state, 'help("style")').changed, false)
  assert.ok(runScript(state, 'help()').result.includes('style'))
  const { state: next } = runScript(state, 'style(1, 6, "Path")')
  assert.equal(next.graph.curves[0].color, 5)
  assert.equal(next.graph.curves[0].stroke, 'Path')
  assert.throws(() => runScript(state, 'style(1,1,"Thick"); style(1,12)'))
  assert.equal(initial.curves[0].stroke, 'Line')
})

test('matrix text clips, scales, wraps explicit lines and accepts lower case', () => {
  const f = new DotFrame(8, 18)
  f.text(-2, 0, 'l\n1', 8, 2)
  assert.equal(f.pixels[0], 0)
  assert.deepEqual([...f.pixels.slice(8 * 8, 8 * 9)], [8, 8, 8, 8, 0, 0, 0, 0])
  assert.equal(f.pixels[12 * 8], 8)
  assert.equal(f.pixels[13 * 8 + 1], 8)
  assert.throws(() => f.text(0, 0, 'A', 9, Infinity), RangeError)
})

test('scripted display updates are validated and isolated with graph edits', () => {
  const state = { graph: initial, phase: 0, cursor: 0, points: [], display: defaults }
  const { state: result } = runScript(state, samples['Amber scope'])
  assert.equal(result.display.skin, 'Amber')
  assert.equal(result.display.shape, 'square')
  assert.equal(result.display.pitch, 4)
  assert.throws(() => runScript(state, 'clear();screen("Ice","square","Pixels")'))
  assert.throws(() => runScript(state, 'screen("Ice","square","Stars");dots(0,1,0,0)'))
  assert.equal(state.display.skin, 'Aurora')
})

test('script Undo and Redo include phase and trace at the instant of the edit', () => {
  const app = new CalculatorSimulator()
  app.seek(0.25)
  app.trace(-1)
  const before = app.snapshot
  assert.equal(app.canUndo, false)
  app.run('phase(2); trace(3)')
  const moved = app.snapshot
  assert.deepEqual([moved.phase, moved.cursor], [2, 3])
  assert.deepEqual(Object.keys(moved), Object.keys(before))
  app.undo()
  assert.deepEqual(app.snapshot, before)
  assert.equal(app.canUndo, false)
  app.restore(before)
  assert.ok(app.canRedo)
  app.redo()
  assert.deepEqual(app.snapshot, moved)
  app.run('plot(1, "X"); phase(1); trace(0)')
  const mixed = app.snapshot
  app.undo()
  assert.deepEqual(app.snapshot, moved)
  app.redo()
  assert.deepEqual(app.snapshot, mixed)
  app.setWindow([-4, 4, -4, 4])
  app.seek(0.5)
  app.undo()
  assert.equal(app.snapshot.phase, 0.5)
})

test('the latest file choice owns both import results and diagnostics', async () => {
  const app = new CalculatorSimulator()
  const file = cursor => JSON.stringify({ ...app.snapshot, cursor })
  const read = text => app.read({ currentTarget: { files: [{ size: 100, text }] } })
  let finish
  const slow = read(() => new Promise(resolve => { finish = resolve }))
  await read(async () => file(2))
  finish(file(1))
  await slow
  assert.equal(app.snapshot.cursor, 2)
  const failed = read(() => new Promise((_, reject) => { finish = reject }))
  await read(async () => file(3))
  finish(Error('retired read'))
  await failed
  assert.equal(app.error, '')
  assert.equal(app.snapshot.cursor, 3)
  await read(async () => '{}')
  assert.match(app.error, /Cannot open/)
  assert.equal(app.snapshot.cursor, 3)
})

test('a late image read cannot reinstate a removed background', async () => {
  const original = globalThis.FileReader
  let reader
  globalThis.FileReader = class {
    readAsDataURL() { reader = this }
  }
  try {
    const app = new CalculatorSimulator()
    const image = new Blob(['image'], { type: 'image/png' })
    const pending = app.setBackground(image)
    await app.setBackground()
    reader.result = 'old image'
    reader.onload()
    await pending
    assert.equal(app.picture, '')
    assert.equal(app.canUndo, false)
    const failed = app.setBackground(image)
    app.setDisplay({ background: 'Stars' })
    reader.onerror()
    await failed
    assert.equal(app.snapshot.display.background, 'Stars')
  } finally {
    if (original) globalThis.FileReader = original
    else delete globalThis.FileReader
  }
})

function handler(template, name) {
  return template.values[template.strings.findIndex(s => s.endsWith('@' + name + '='))]
}

test('the script editor keeps a long paste intact for validation and blocks invalid saves', () => {
  const app = new CalculatorSimulator()
  app.show('script')
  const editor = app.contents()
  assert.doesNotMatch(editor.strings.join(''), /maxlength/i)
  const value = 'clear()'.padEnd(8192) + ' + 5'
  handler(editor, 'input')({ currentTarget: { value } })
  handler(editor, 'click')()
  assert.match(app.error, /8192/)
  assert.equal(app.canUndo, false)
  app.save()
  assert.match(app.error, /before saving/)
})

test('a second touch cannot drag or terminate the active graph trace', () => {
  const app = new CalculatorSimulator()
  app.renderRoot = { querySelector: () => ({ focus() {} }) }
  const graph = app.matrixView()
  const currentTarget = {
    setPointerCapture() {},
    hasPointerCapture: () => true,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 16, height: 10 }),
  }
  function send(name, pointerId, clientX) {
    handler(graph, name)({ currentTarget, pointerId, clientX, clientY: 0,
      isPrimary: pointerId === 1, composedPath: () => [] })
  }
  send('pointerdown', 1, 8)
  send('pointermove', 2, 5)
  assert.equal(app.snapshot.cursor, 0)
  send('lostpointercapture', 2)
  send('pointermove', 1, 9)
  assert.equal(app.snapshot.cursor, 1)
  send('lostpointercapture', 1)
  send('pointermove', 1, 10)
  assert.equal(app.snapshot.cursor, 1)
})

test('public graph operations share the calculator row numbering and keep separate documents', () => {
  const sheet = createWorkspace('Quadratics')
  const second = createWorkspace('Quadratics')
  sheet.graph.curves[1].enabled = false
  sheet.graph.curves[2].text = '1/X'
  assert.equal(second.graph.curves[1].enabled, true)
  assert.deepEqual(windowBounds(sheet, 'ZSquare', 2), [-6, 6, -1.5, 4.5])
  assert.deepEqual(windowBounds(sheet, 'Zoom in'), [-3, 3, -1.75, 4.75])
  const { columns, samples } = table(sheet, { start: 0, step: 2, count: 3 })
  assert.deepEqual(
    columns.map(c => c.row),
    [1, 3],
  )
  assert.equal(samples[0].values[1], null)
  assert.equal(samples[1].values[0].value, 0)
  close(analyze(sheet, { row: 1, operation: 'Zero', guess: 1 }).x, 2)
  assert.throws(() => analyze(sheet, { row: 1, operation: 'Intersect', other: 2 }))
  close(analyze(second, { row: 1, operation: 'Intersect', other: 2, guess: 2 }).x, Math.sqrt(14 / 3))
  assert.throws(() => analyze(createWorkspace('Rose'), { row: 1, operation: 'Minimum' }))
  assert.throws(() => table(sheet, { step: 0 }))
  assert.throws(() => table(sheet, { count: 1025 }))
  assert.throws(() => createWorkspace('Missing'))
  assert.throws(() => validateBounds([0, 1]))
  const frame = new DotFrame(128, 64)
  const palette = renderGraph(frame, sheet, 1)
  assert.equal(palette[5], 0xa6ff66)
  assert.ok(frame.pixels.includes(5))
  assert.throws(() => renderGraph(frame, sheet, 0))
  const scatter = scatterPlot('1 2 3', '3 5 7')
  assert.equal(scatter.summary.intercept, 1)
  close(series(scatter.graph)[0].point(4, 0).value, 9)
})
test('tape evaluation has separate recording, register and copy semantics', () => {
  const a = new CalculationTape()
  const b = new CalculationTape()
  assert.equal(a.submit('6*7'), 42)
  a.store('B')
  assert.equal(a.evaluate('B+Ans'), 84)
  assert.equal(a.evaluate('2B'), 84)
  assert.equal(a.evaluate('1E2'), 100)
  assert.equal(a.evaluate('sin(90)', { degrees: true }), 1)
  assert.equal(a.submit('B+X+A', { phase: 1, cursor: 2 }), 45)
  assert.throws(() => a.submit('1/0'))
  assert.throws(() => a.store('B', Infinity))
  assert.throws(() => a.recall('X'))
  const copy = a.history
  copy[0].result = 0
  assert.equal(a.history[0].result, 42)
  assert.equal(a.ans, 45)
  assert.equal(b.evaluate('B+Ans'), 0)
  for (let i = 0; i < 50; i++) a.submit(String(i))
  assert.equal(a.history.length, 40)
  assert.equal(a.lastExpression, '49')
})
