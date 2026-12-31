// The shared charts in a DOM: what an owner gives them, and what they draw.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: 'src/ui',
    contents: `export * from './reference/graph-plot'
      export * from './reference/column-chart'
      export * from './heat-map'
      export * from './choice-keys'`,
  },
  absWorkingDir: process.cwd(),
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'plots',
  platform: 'browser',
  plugins: [litStyles],
})

// A page of its own for each test. JSDOM draws no canvas and lays nothing out, so
// the brush only writes down what it is asked, and every element is 700 wide.
function fixture(t) {
  const dom = new JSDOM('<!doctype html>', { runScripts: 'outside-only' }),
    { window } = dom,
    rects = [],
    words = []
  t.after(() => window.close())
  window.ResizeObserver = class {
    constructor(heard) {
      this.heard = heard
    }
    observe() {
      this.heard([{ contentRect: { width: 700 } }])
    }
    disconnect() {}
  }
  window.HTMLCanvasElement.prototype.getContext = () => ({
    measureText: text => ({ width: text.length * 6 }),
    scale() {},
    fillText: text => words.push(text),
    fillRect(...box) {
      rects.push({ box, color: this.fillStyle })
    },
  })
  const api = new Script(outputFiles[0].text + '\nplots').runInContext(dom.getInternalVMContext())
  const show = async (name, set) => {
    const node = Object.assign(window.document.createElement(name), set)
    window.document.body.append(node)
    // Twice: drawing a map tells it where its cells are.
    await node.updateComplete
    await node.updateComplete
    return node
  }
  return { api, window, show, rects, words }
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
  // Equal ratios are equal steps, a value past the end stays at the edge.
  assert.equal(gap.getAttribute('d'), 'M38.0 156.0M408.0 10.0')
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

test('a heat map draws every cell once, reads them with the keys and reports a choice', async t => {
  const { show, rects, words, window } = fixture(t),
    grid = [
      [-12, 0, 24],
      [null, 6, 1],
    ],
    map = await show('heat-map', {
      label: 'Gain',
      rows: ['one', 'two'],
      columns: ['a', 'b', 'c'],
      groups: ['x', 'x', 'y'],
      heads: true,
      tall: 20,
      value: (row, column) => grid[row][column],
      say: v => `${v} dB`,
    })
  const cells = rects.filter(({ box }) => box[3] === 19)
  assert.equal(cells.length, 5, 'an empty cell stays empty')
  assert.deepEqual(
    cells.map(({ color }) => Number(/(\d+)%/.exec(color)[1])),
    [100, 0, 100, 50, 8],
  )
  assert.deepEqual(words, ['one', 'two', 'a', 'b', 'c', 'x', 'y'])
  const canvas = map.shadowRoot.querySelector('canvas'),
    text = () => map.shadowRoot.querySelector('p').textContent.trim(),
    press = async key => {
      canvas.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }))
      await map.updateComplete
    },
    chosen = []
  map.addEventListener('choose', ({ detail }) => chosen.push(detail))
  const drawn = rects.length
  await press('ArrowRight')
  await press('ArrowDown')
  assert.equal(text(), 'two · b6 dB')
  await press('End')
  await press('ArrowDown')
  await press('Enter')
  assert.equal(text(), 'two · c1 dB')
  await press('Home')
  assert.equal(text(), 'two · a–')
  // Names take 26 pixels, heads 20, and three columns share the other 674.
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 })
  canvas.dispatchEvent(new window.MouseEvent('click', { clientX: 26 + 300, clientY: 25 }))
  canvas.dispatchEvent(new window.MouseEvent('click', { clientX: 5, clientY: 25 }))
  assert.deepEqual(
    chosen.map(({ row, column }) => [row, column]),
    [
      [1, 2],
      [0, 1],
    ],
  )
  assert.equal(rects.length, drawn, 'reading a cell draws none of them again')
})
