// The Donut Simulator's own screens, driven through the handlers they give the page.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { publicImports } from '../build/host.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const studio = {
  name: 'studio-source',
  setup(b) {
    b.onResolve({ filter: /^@waterfallsim\/studio\// }, a => a.pluginData === 'studio' ? undefined :
      b.resolve(a.path, { resolveDir: root + 'packages/waterfall-core/src', kind: a.kind, pluginData: 'studio' }))
  },
}
// Stand-ins for the browser, inside the bundle only. Other suites share this process.
const page = `
class HTMLElement extends globalThis.EventTarget {
  static observedAttributes = []
  constructor(tag = '', type = '') { super(); this.tag = tag; this.type = type; this.isContentEditable = false }
  matches(list) { return list.split(',').includes(this.tag) }
  hasAttribute() { return false }
  attachShadow() { return this }
}
const customElements = { define() {}, get() {} }
const matchMedia = () => ({ matches: false, addEventListener() {} })
const localStorage = { getItem: () => null, setItem() {} }
`
const { outputFiles } = await build({
  stdin: { contents: `
    export { DonutDesktop } from '@waterfallsim/donut/desktop'
    export { DonutRenderer } from '@waterfallsim/donut/renderer'
    export { PinTools } from '@waterfallsim/donut/pin-tools'
    export { pullView } from '@waterfallsim/donut/extraction'
    export { DonutDocument, addNumber, opening, position } from '@waterfallsim/donut/scene'
    export { mixScene, shapeSlot, startMix, swapMix } from '@waterfallsim/donut/morph'
    export { dropPin } from '@waterfallsim/donut/math/pins'
    export { point3 } from '@waterfallsim/donut/survey'
    export const PageElement = HTMLElement`, resolveDir: root + 'packages/waterfall-core/extensions/donut' },
  plugins: [studio, publicImports], banner: { js: page },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', logLevel: 'error',
  loader: { '.css': 'text', '.wgsl': 'text', '.webp': 'empty', '.bin': 'empty' },
})
const {
  DonutDesktop, DonutRenderer, PinTools, pullView, DonutDocument, addNumber, opening, position,
  mixScene, shapeSlot, startMix, swapMix, dropPin, point3, PageElement,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** The handler that a template puts between these two texts. */
function handler(view, before, after = '') {
  if (Array.isArray(view)) return view.map(part => handler(part, before, after)).find(Boolean)
  if (!view?.strings) return
  const i = view.values.findIndex((value, k) => typeof value === 'function' &&
    view.strings[k].endsWith(before) && view.strings[k + 1].trimStart().startsWith(after))
  return i < 0 ? handler(view.values, before, after) : view.values[i]
}

test('Undo and Redo work from a slider, a color and a list, and stay with a text field', () => {
  const desktop = new DonutDesktop()
  Object.defineProperty(desktop, 'renderRoot', { value: { querySelector: () => ({ matches: () => false }) } })
  const moves = []
  desktop.tools.move = redo => moves.push(redo)
  const press = (target, shiftKey = false) => {
    let kept = false
    desktop.shortcut({ key: 'z', ctrlKey: true, metaKey: false, altKey: false, shiftKey, target,
      defaultPrevented: false, composedPath: () => [target, desktop], preventDefault: () => { kept = true } })
    return kept
  }
  for (const [tag, type] of [['input', 'range'], ['input', 'color'], ['select', '']]) {
    assert.ok(press(new PageElement(tag, type)), tag + ' ' + type)
  }
  assert.ok(press(new PageElement('input', 'range'), true))
  assert.deepEqual(moves, [false, false, false, true])
  for (const [tag, type] of [['input', 'text'], ['input', 'number'], ['textarea', '']]) {
    assert.equal(press(new PageElement(tag, type)), false, tag + ' ' + type)
  }
  assert.equal(moves.length, 4)
})

test('Measure keeps the endpoint readings but gives no rate or range for an undefined turn', () => {
  const { tools } = new DonutDesktop()
  tools.doc.edit({ measure: 'between', terms: [] })
  const text = part => Array.isArray(part) ? part.map(text).join(' ')
    : part?.strings ? part.strings.join(' ') + text(part.values) : typeof part === 'string' ? part : ''
  const view = text(tools.measure())
  assert.match(view, /Δu/)
  assert.doesNotMatch(view, /(?:Rate|Range) 0°/)
})

test('Take out gives a wave its own row on the shelf when the same surface was applied twice', () => {
  const document = new DonutDocument()
  const start = { ...opening(), spread: 'stripes', lineAxis: 'u' }
  const n = start.terms.find(term => term.m === 0).n
  document.edit({ ...start, pullK: n })
  for (let i = 0; i < 2; i++) {
    document.edit({ terms: start.terms })
    const take = handler(pullView(document.value, patch => document.edit(patch), () => {}, false), ' @click=', '>Take out')
    take()
  }
  assert.equal(new Set(document.value.shelf.map(term => term.id)).size, document.value.shelf.length)
  assert.ok(document.value.shelf.length >= 2)
})

test('a pin name pasted with a tab is kept', () => {
  const document = new DonutDocument()
  document.edit(dropPin(document.value, { u: 64, v: 20 }))
  const tools = new PinTools(document, () => {}, patch => document.edit(patch), () => {})
  const change = handler(tools.view(), '@change=', '@keydown=')
  change({ target: { value: ' left\tside ' } })
  assert.equal(tools.current.name, 'left side')
})

test('changing Shape A in a swapped mix draws the pins again', () => {
  const plain = { ...opening(), ...position('horn') }
  const start = { ...plain, ...dropPin(plain, { u: 64, v: 20 }) }
  const mix = startMix(start)
  const mixed = mixScene(start, { ...mix, a: shapeSlot(mix.a, 'horn'), b: shapeSlot(mix.b, 'tube'), position: .3 })
  const first = mixScene(mixed, swapMix(mixed.mix))
  // Swapped, side B is where the morph starts. The scene keeps that shape, so nothing else says that A changed.
  const second = mixScene(first, { ...first.mix, a: shapeSlot(first.mix.a, 'sphere') })
  assert.ok(first.mix.flipped && second.mix.flipped)
  assert.equal(first.mix.position, .7)
  assert.equal(second.shapeId, first.shapeId)
  assert.equal(second.mix.b, first.mix.b)
  const drawn = []
  const engine = new Proxy({ ok: true, setAnnotations: pins => drawn.push(JSON.stringify(pins)) }, { get: (own, key) => own[key] ?? (() => {}) })
  const renderer = Object.assign(Object.create(DonutRenderer.prototype), { engine })
  renderer.draw(first, 1)
  renderer.draw(first, 1)
  assert.equal(drawn.length, 1)
  renderer.draw(second, 1)
  assert.equal(drawn.length, 2)
  // The engine places a pin when it is given one. The surface under this one has moved.
  assert.deepEqual(JSON.parse(drawn[1]).dots.map(({ u, v }) => ({ u, v })), [{ u: 64, v: 20 }])
  assert.notDeepEqual(point3(second, { u: 64, v: 20 }), point3(first, { u: 64, v: 20 }))
})
