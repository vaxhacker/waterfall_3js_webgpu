// A pad moves two settings. The one an LFO drives has to stay as the scene has it.
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { CityStudio } from './packages/waterfall-core/src/ui/city-studio'
      export { BrinStudio } from './packages/waterfall-core/src/ui/brin-studio'
      export { CarrierStudio } from './packages/waterfall-core/src/ui/carrier-studio'
      export { TekherPad } from './packages/waterfall-core/src/ui/tekher-pad'
      import './packages/waterfall-core/src/ui/field-mic-desk'
      import './packages/waterfall-core/src/ui/didgeridoo'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { finitePatch } from './packages/waterfall-core/src/sim/recipe'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'binary', '.webp': 'empty', '.svg': 'text' },
})
const surface = new EventTarget()
const listening = {
  addEventListener: surface.addEventListener.bind(surface),
  removeEventListener: surface.removeEventListener.bind(surface),
}
class Observer { observe() {} unobserve() {} disconnect() {} }
const page = {
  window: surface, ...listening, matchMedia: () => ({ matches: false, ...listening }),
  PointerEvent: class {}, KeyboardEvent: class {}, HTMLInputElement: class extends EventTarget {}, ResizeObserver: Observer, IntersectionObserver: Observer,
}
const before = Object.keys(page).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)])
for (const [name, value] of Object.entries(page)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
after(() => {
  for (const [name, value] of before) {
    if (value) Object.defineProperty(globalThis, name, value)
    else delete globalThis[name]
  }
})
const { CityStudio, BrinStudio, CarrierStudio, TekherPad, defaults, finitePatch } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const Didgeridoo = customElements.get('wind-drone')

/** A pad whose scene holds `base`, while an LFO has it at `live` right now. */
function pad(Pad, base, live) {
  const el = new Pad()
  const edits = []
  el.base = { ...defaults, ...base }
  el.settings = { ...el.base, ...live }
  el.tune = (patch) => {
    edits.push(patch)
    el.base = { ...el.base, ...patch }
    el.settings = { ...el.settings, ...patch, ...live }
  }
  return { el, edits }
}
const target = Object.assign(new EventTarget(), {
  clientWidth: 440, clientHeight: 194, dataset: {},
  classList: { add() {}, remove() {} }, focus() {},
  setPointerCapture(id) { this.pointer = id }, hasPointerCapture(id) { return this.pointer === id },
  releasePointerCapture() { delete this.pointer },
  // Brïn Éo draws its beats to the right of a label gutter. The
  // drawing area defines its drag scale.
  querySelector: selector => selector === '.print' ? {
    getBoundingClientRect: () => ({ left: 50, top: 0, width: 390, height: 165, right: 440, bottom: 165 }),
  } : null,
  removeAttribute() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 440, height: 165, right: 440, bottom: 165 }),
})
const pointer = (type, clientX, clientY) => Object.assign(new PointerEvent(), {
  type, clientX, clientY, pointerId: 1, isPrimary: true, button: 0, currentTarget: target, preventDefault() {}, stopPropagation() {},
})
const press = (key) => Object.assign(new KeyboardEvent(), { type: 'keydown', key, currentTarget: target, preventDefault() {}, stopPropagation() {} })

test('bottom mic tabs select, remove and reopen the cabinet without disturbing other stands', () => {
  const { el, edits } = pad(customElements.get('field-mic-desk'), {
    audioFieldRigEnable: 1, audioFieldMic1Model: 5, audioFieldMic2Model: 6, audioFieldRigListen: 2,
  }, {})
  const click = n => {
    const { strings, values } = el.strip(n)
    values[strings.findIndex(part => part.endsWith('@click='))]()
  }
  click(2)
  assert.equal(el.selected, 2)
  assert.deepEqual(edits, [])
  click(2)
  assert.equal(el.base.audioFieldMic2Model, 0)
  assert.equal(el.base.audioFieldRigListen, 0)
  assert.equal(el.base.audioFieldMic1Model, 5)
  assert.equal(el.base.audioFieldRigEnable, 1)
  click(2)
  assert.ok(el.cabinet)
  click(1)
  assert.equal(el.cabinet, false)
  assert.equal(edits.length, 1)
  click(1)
  assert.equal(el.base.audioFieldMic1Model, 0)
  assert.equal(el.base.audioFieldRigEnable, 0)
})

test('2815 keeps the distance an LFO moves while the traffic is dragged', () => {
  const { el, edits } = pad(CityStudio, { audioCityTraffic: 10, audioCityDistance: 20 }, { audioCityDistance: 55 })
  el.streetDrag(pointer('pointerdown', 100, 100))
  el.streetDrag(pointer('pointermove', 150, 100))
  assert.deepEqual(edits, [{ audioCityTraffic: 15 }])
  el.streetDrag(pointer('pointercancel', 150, 100))
  assert.deepEqual(edits.at(-1), { audioCityTraffic: 10 })
  assert.equal(el.base.audioCityDistance, 20)
})

test('Brïn Éo keeps the cycle an LFO moves while its level is dragged', () => {
  const { el } = pad(BrinStudio, {}, {})
  el.point(pointer('pointerdown', 220, 80))
  const { part } = el.drag
  el.release(pointer('pointerup', 220, 80))
  const level = `audioBrin${part}`, cycle = `audioBrin${part}Cycle`
  const { el: moved, edits } = pad(BrinStudio, { [level]: 40, [cycle]: defaults[cycle] }, { [cycle]: defaults[cycle] + 3 })
  moved.drag = undefined
  moved.point(pointer('pointerdown', 220, 80))
  assert.equal(moved.drag.part, part)
  assert.equal(moved.drag.rect.width, 390)
  moved.point(pointer('pointermove', 220, 70))
  assert.deepEqual(edits, [{ [level]: 50 }])
})

test('Divine Moment of Truth keeps the beat offset an LFO moves while the pitch slides', () => {
  const { el, edits } = pad(CarrierStudio, { audioCarrierHz: 110, audioCarrierOffset: 4 }, { audioCarrierOffset: 7.3 })
  el.pointer(pointer('pointerdown', 60, 80))
  for (let x = 65; x <= 160; x += 5) el.pointer(pointer('pointermove', x, 80))
  assert.ok(edits.length > 5)
  assert.ok(edits.every((patch) => Object.keys(patch).join() === 'audioCarrierHz'))
  el.key(press('Escape'))
  assert.deepEqual([el.base.audioCarrierHz, el.base.audioCarrierOffset], [110, 4])
})

test('the arrow keys of the Didgeridoo and BAD MATH move one setting', () => {
  const { el, edits } = pad(Didgeridoo, { audioDidgeridooVowel: 30, audioDidgeridooBreath: 60 }, { audioDidgeridooVowel: 81 })
  el.key(press('ArrowUp'))
  assert.deepEqual(edits, [{ audioDidgeridooBreath: 61 }])

  const tekher = new TekherPad(), sent = []
  tekher.own = { audioTekherFM: 40, audioTekherDecay: 200 }
  Object.assign(tekher, { fm: 77, decay: 200 })
  tekher.addEventListener('tune', ({ detail }) => sent.push(detail))
  tekher.keys(press('ArrowUp'))
  tekher.keys(press('ArrowRight'))
  assert.deepEqual(sent, [{ audioTekherDecay: 201 }, { audioTekherFM: 41 }])
})

test('a pad that lost its size in the middle of a drag moves nothing', () => {
  const { el, edits } = pad(CityStudio, { audioCityTraffic: 12, audioCityDistance: 20 }, {})
  const gone = { ...target, clientWidth: 0, clientHeight: 0 }
  const at = (type, x, currentTarget) => el.streetDrag({ type, clientX: x, clientY: 90, pointerId: 1, isPrimary: true, button: 0, currentTarget, preventDefault() {}, stopPropagation() {} })
  at('pointerdown', 100, target)
  at('pointermove', 100, gone)
  at('pointermove', 140, gone)
  at('pointerup', 140, gone)
  assert.deepEqual(edits, [])
})

test('numbers that are none never reach the scene', () => {
  const good = { flow: 1, theme: 'Orbit' }
  assert.equal(finitePatch(good), good)
  assert.deepEqual(finitePatch({ flow: NaN, width: Infinity, theme: 'Orbit' }), { theme: 'Orbit' })
})
