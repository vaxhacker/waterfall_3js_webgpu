// The shared charts and TheSquirts' heat map in a DOM: what an owner gives them, and
// what they draw.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { litStyles } from '../build/styles.mjs'
import { studioExports } from './the-squirts/page/studio.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from '@waterfallsim/studio/ui/reference/graph-plot'
      export * from '@waterfallsim/studio/ui/reference/column-chart'
      export * from './tests/the-squirts/page/heat-map'
      export * from '@waterfallsim/studio/ui/choice-keys'`,
  },
  absWorkingDir: process.cwd(),
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'plots',
  platform: 'browser',
  plugins: [litStyles, studioExports],
})

// A page of its own for each test. JSDOM draws no canvas and lays nothing out, so
// the brush only writes down what it is asked, and `resize` says how wide things are.
function fixture(t) {
  const dom = new JSDOM('<!doctype html>', { runScripts: 'outside-only' }),
    { window } = dom,
    rects = [],
    watchers = new Set(),
    screens = new Set()
  let width = 600
  t.after(() => window.close())
  window.ResizeObserver = class {
    constructor(heard) {
      this.heard = () => heard([{ contentRect: { width } }])
    }
    observe() {
      watchers.add(this)
      // Browsers report after the layout, never within the call.
      queueMicrotask(this.heard)
    }
    disconnect() {
      watchers.delete(this)
    }
  }
  window.matchMedia = () => {
    const screen = new window.EventTarget()
    screens.add(screen)
    return screen
  }
  window.HTMLCanvasElement.prototype.getContext = () => ({
    scale() {},
    fillRect(...box) {
      rects.push({ box, color: this.fillStyle })
    },
  })
  const api = new Script(outputFiles[0].text + '\nplots').runInContext(dom.getInternalVMContext())
  const show = async (name, set) => {
    const node = Object.assign(window.document.createElement(name), set)
    window.document.body.append(node)
    // Twice: a map draws once it knows how wide it is.
    await node.updateComplete
    await node.updateComplete
    return node
  }
  const resize = to => {
    width = to
    for (const watcher of watchers) watcher.heard()
  }
  // What a zoom does: the old question about the screen gets a new answer.
  const zoom = to => {
    Object.defineProperty(window, 'devicePixelRatio', { value: to, configurable: true })
    for (const screen of [...screens]) screen.dispatchEvent(new window.Event('change'))
  }
  return { api, window, show, rects, resize, zoom, watchers }
}
// Lists made inside the page have another Array than the test. Copy them.
const places = marks => Array.from(marks, m => m.at)
const all = (node, query) => [...node.shadowRoot.querySelectorAll(query)]

test('a line chart starts at 0 unless told otherwise, and lifts its pen over a gap', async t => {
  const { api, show } = fixture(t)
  // The drawing is 420 by 190 with margins of 38, 12, 10 and 34.
  const plain = await show('graph-plot', {
    label: 'Speed',
    xs: [0, 1, 2],
    traces: [{ name: 'A', values: [0, 5, 10] }],
    top: 10,
  })
  assert.equal(all(plain, 'svg .trace')[0].getAttribute('d'), 'M38.0 156.0L223.0 83.0L408.0 10.0')
  assert.equal(all(plain, '.axis')[0].getAttribute('d'), 'M38 10V156H408')
  const both = await show('graph-plot', {
    label: 'Gain',
    xs: [10, 100, 1000],
    log: true,
    bottom: -10,
    top: 10,
    at: 1,
    traces: [
      { name: 'A', values: [-10, null, 99] },
      { name: 'B', values: [0, 0, 0] },
    ],
  })
  const [gap, flat] = all(both, 'figure > svg .trace')
  // Equal ratios are equal steps, a value past the end stays at the edge. A point
  // alone between two gaps is a short dash, or nobody would see it.
  assert.equal(gap.getAttribute('d'), 'M36.5 156.0h3M406.5 10.0h3')
  assert.equal(flat.getAttribute('d'), 'M38.0 83.0L223.0 83.0L408.0 83.0')
  assert.equal(all(both, '.axis')[0].getAttribute('d'), 'M38 10V156H408M38 83H408')
  assert.match(both.shadowRoot.querySelector('p').textContent, /A: –/)
  assert.deepEqual(places(api.marksBetween(-10, 10)), [-10, -5, 0, 5, 10])
  assert.ok(places(api.marksBetween(-10, 10)).every(at => !Object.is(at, -0)))
  assert.deepEqual(places(api.roundMarks(10)), [0, 2, 4, 6, 8, 10])
})

test('columns stand on 0 or on a floor of their own, and hang below it', async t => {
  const { show } = fixture(t),
    columns = values => values.map((value, i) => ({ name: `n${i}`, short: `${i}`, value, text: String(value) })),
    boxes = node => all(node, '.bar').map(bar => [Number(bar.getAttribute('y')), Number(bar.getAttribute('height'))])
  // 170 high with margins of 10 and 34, so 126 for the scale.
  assert.deepEqual(boxes(await show('column-chart', { label: 'a', columns: columns([5, 10]), top: 10 })), [
    [73, 63],
    [10, 126],
  ])
  assert.deepEqual(boxes(await show('column-chart', { label: 'b', columns: columns([5, -5]), top: 10, bottom: -10 })), [
    [41.5, 31.5],
    [73, 31.5],
  ])
  const floor = await show('column-chart', {
    label: 'c',
    columns: columns([-60, -120]),
    top: 0,
    bottom: -120,
    base: -120,
    rule: -40,
  })
  assert.deepEqual(boxes(floor), [
    [73, 63],
    [136, 0],
  ])
  assert.equal(all(floor, '.rule')[0].getAttribute('d'), 'M44 52H412')
  // Without a top it fits the values, as before.
  const free = await show('column-chart', { label: 'd', columns: columns([3, 9.9]) })
  assert.ok(boxes(free).every(([y, height]) => y > 10 && height > 0))
})

test('a line chart keeps its place when its line gets shorter, and lets go of the pointer', async t => {
  const { show, window } = fixture(t),
    line = values => ({ xs: values.map((_, i) => i + 1), traces: [{ name: 'A', values }] }),
    plot = await show('graph-plot', { label: 'Speed', top: 10, at: 3, sayX: x => `at ${x}`, ...line([1, 2, 3, 4, 5]) }),
    said = () => plot.shadowRoot.querySelector('p b').textContent
  assert.equal(said(), 'at 4')
  const drawing = plot.shadowRoot.querySelector('figure > svg')
  drawing.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  await plot.updateComplete
  assert.equal(said(), 'at 5')
  Object.assign(plot, line([1, 2]))
  await plot.updateComplete
  assert.equal(said(), 'at 2')
  assert.doesNotMatch(plot.shadowRoot.innerHTML, /NaN|undefined/)
  drawing.dispatchEvent(new window.Event('blur'))
  Object.assign(plot, line([1, 2, 3, 4, 5]))
  await plot.updateComplete
  assert.equal(said(), 'at 4', 'back to the place of the owner')
  // A mouse that leaves takes its reading along. A finger leaves with every tap, so
  // what it chose stays until the focus goes. JSDOM has no pointer events.
  const pointer = async (type, pointerType) => {
    drawing.dispatchEvent(Object.assign(new window.MouseEvent(type, { bubbles: true, clientX: 0 }), { pointerType }))
    await plot.updateComplete
    return said()
  }
  drawing.getBoundingClientRect = () => ({ left: 0, width: 420 })
  assert.deepEqual([await pointer('pointermove', 'mouse'), await pointer('pointerleave', 'mouse')], ['at 1', 'at 4'])
  assert.deepEqual([await pointer('pointerdown', 'touch'), await pointer('pointerleave', 'touch')], ['at 1', 'at 1'])
  drawing.dispatchEvent(new window.Event('blur'))
  await plot.updateComplete
  assert.equal(said(), 'at 4')
  // A log scale has no place for 0 or less. It falls back to even steps.
  for (const xs of [
    [0, 1, 2, 3, 4],
    [100, 10, 1, 0.1, 0],
    [10, -1, 20, 30, 40],
    [3, 3, 3, 3, 3],
  ]) {
    Object.assign(plot, { log: true, xs, xMarks: [{ at: 0, label: '0' }] })
    await plot.updateComplete
    assert.doesNotMatch(plot.shadowRoot.innerHTML, /NaN|Infinity/, `${xs}`)
    const places = [
      ...all(plot, 'figure > svg .trace')[0]
        .getAttribute('d')
        .matchAll(/[ML]([-\d.]+)/g),
    ].map(m => Number(m[1]))
    assert.ok(places.length === 5 && places.every(x => x >= 38 && x <= 408), `${xs}: ${places}`)
  }
})

test('columns without a given top fit any values', async t => {
  const { show } = fixture(t)
  for (const [values, bottom] of [
    [[-2, -9], -10],
    [[0, 0], 0],
    [[12, 30], 10],
    [[3], 10],
  ]) {
    const chart = await show('column-chart', {
      label: `${values}`,
      bottom,
      base: bottom < 0 ? 0 : bottom,
      columns: values.map(value => ({ name: 'n', short: 's', value, text: String(value) })),
    })
    assert.equal(all(chart, '.bar').length, values.length)
    assert.doesNotMatch(chart.shadowRoot.innerHTML, /NaN|Infinity/)
    // Every mark has a place of its own, none piled up at the edge.
    const heights = all(chart, 'text.left').map(mark => mark.getAttribute('y'))
    assert.ok(heights.length > 1 && new Set(heights).size === heights.length, `${values}: ${heights}`)
  }
})

// Two rows of three. One cell is empty.
const grid = [
    [-12, 0, 24],
    [null, 6, 1],
  ],
  gains = {
    label: 'Gain',
    rows: ['one', 'two'],
    columns: ['a', 'b', 'c'],
    groups: ['xx', 'xx', 'y'],
    heads: true,
    tall: 20,
    value: (row, column) => grid[row][column],
    say: v => `${v} dB`,
  }

test('a heat map draws every cell once, and again when something it shows has changed', async t => {
  const { show, rects, resize, zoom, watchers } = fixture(t),
    map = await show('heat-map', gains),
    canvas = map.shadowRoot.querySelector('canvas'),
    again = async change => {
      rects.length = 0
      change()
      await map.updateComplete
      await map.updateComplete
      return rects.length
    }
  // 600 wide, so 200 for each column. One pixel of air on the right and below.
  assert.deepEqual(
    rects.map(({ box }) => box),
    [
      [0, 0, 199, 19],
      [200, 0, 199, 19],
      [400, 0, 199, 19],
      [200, 20, 199, 19],
      [400, 20, 199, 19],
    ],
  )
  assert.deepEqual(
    rects.map(({ color }) => Number(/(\d+)%/.exec(color)[1])),
    [100, 0, 100, 50, 8],
  )
  const words = query => all(map, query).map(node => node.textContent)
  assert.deepEqual(
    [words('.names span'), words('.heads span'), words('.groups span')],
    [
      ['one', 'two'],
      ['a', 'b', 'c'],
      ['xx', 'y'],
    ],
  )
  assert.equal(await again(() => (map.chosen = { row: 0, column: 1 })), 0, 'an outline is no reason to draw')
  assert.equal(await again(() => resize(300)), 5)
  assert.deepEqual(rects[1].box, [100, 0, 99, 19])
  assert.equal(await again(() => zoom(2)), 5)
  assert.deepEqual([canvas.width, canvas.height], [600, 80])
  assert.equal(await again(() => (map.value = () => 1)), 6)
  // Nothing left to show: no old picture, no outline, nothing to choose.
  assert.equal(await again(() => Object.assign(map, { rows: [], groups: [] })), 0)
  assert.equal(canvas.height, 0)
  assert.equal(map.shadowRoot.querySelector('i'), null)
  // A tall map stays below the size where a phone gives up.
  zoom(3)
  Object.assign(map, { rows: Array(40).fill('row'), tall: 1000, columns: ['a'], value: () => null })
  resize(1400)
  await map.updateComplete
  await map.updateComplete
  assert.ok(canvas.width * canvas.height <= 16e6 && canvas.height > 4000, `${canvas.width} x ${canvas.height}`)
  map.remove()
  assert.equal(watchers.size, 0)
})

test('a heat map is read by keys, by mouse and by finger, and reports a choice', async t => {
  const { show, window } = fixture(t),
    map = await show('heat-map', gains),
    box = map.shadowRoot.querySelector('.map'),
    field = map.shadowRoot.querySelector('.field'),
    text = () => map.shadowRoot.querySelector('p').textContent.trim(),
    active = () => map.shadowRoot.querySelector('#cell')?.getAttribute('aria-label'),
    seen = [],
    chosen = []
  window.Element.prototype.scrollIntoView = function () {
    seen.push(this.className)
  }
  field.getBoundingClientRect = () => ({ left: 100, top: 50, width: 600 })
  map.addEventListener('choose', ({ detail }) => chosen.push([detail.row, detail.column]))
  const press = async (key, more = {}) => {
    box.dispatchEvent(new window.KeyboardEvent('keydown', { key, ...more }))
    await map.updateComplete
    await 0
    return active()
  }
  // JSDOM does not know whether the focus came by key or by click. This says it.
  let byKey = false
  box.matches = query => query === ':focus-visible' && byKey
  assert.equal(text(), 'Gain')
  box.focus()
  await map.updateComplete
  assert.equal(active(), undefined, 'a click says itself which cell it is')
  box.blur()
  byKey = true
  box.focus()
  await map.updateComplete
  assert.equal(active(), 'one · a, -12 dB', 'a place to start from')
  assert.equal(box.getAttribute('aria-activedescendant'), 'cell')
  assert.equal(await press('ArrowRight'), 'one · b, 0 dB')
  assert.equal(await press('ArrowDown'), 'two · b, 6 dB')
  assert.equal(await press('End'), 'two · c, 1 dB')
  assert.equal(await press('ArrowRight'), 'two · c, 1 dB')
  assert.equal(await press('Home', { ctrlKey: true }), 'one · a, -12 dB')
  assert.equal(await press('ArrowDown'), 'two · a, –')
  assert.ok(seen.length >= 6 && seen.every(name => name === 'probe'), 'keys bring the cell into view')
  await press('Enter')
  box.blur()
  await map.updateComplete
  assert.equal(text(), 'Gain')
  // JSDOM has no pointer events. Mouse events with the same fields do.
  const pointer = async (type, x, y, pointerType) => {
    field.dispatchEvent(
      Object.assign(new window.MouseEvent(type, { clientX: x, clientY: y, bubbles: true }), { pointerType }),
    )
    await map.updateComplete
    return text()
  }
  assert.equal(await pointer('pointermove', 350, 55, 'mouse'), 'one · b0 dB')
  assert.equal(await pointer('pointerleave', 0, 0, 'mouse'), 'Gain')
  // A tap: a click without any movement. The finger leaves, the reading stays.
  await pointer('click', 650, 75)
  assert.equal(await pointer('pointerleave', 650, 75, 'touch'), 'two · c1 dB')
  await pointer('click', 90, 75)
  assert.deepEqual(chosen, [
    [1, 0],
    [1, 2],
  ])
  // Fewer rows than before. The cell that was read is gone, for good.
  for (const rows of [['one'], ['one', 'other']]) {
    Object.assign(map, { rows })
    await map.updateComplete
    assert.equal(map.shadowRoot.querySelector('#cell'), null)
  }
  assert.equal(await press('ArrowLeft'), 'one · a, -12 dB')
})
