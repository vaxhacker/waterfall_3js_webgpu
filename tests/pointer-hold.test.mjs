// The drag code that the WaterfallMusic faces share, with a stand-in for an element and its pointer capture.
import assert from 'node:assert/strict'
import test from 'node:test'
import { dragPoint, dragShare, followPointer, holdPointer } from '../src/controls/pointer-hold.ts'

// 200 by 100 pixels, with its corner at 10, 20.
class Control extends EventTarget {
  captured = new Set()
  focused = 0
  tabIndex = 0
  width = 200
  setPointerCapture(id) { this.captured.add(id) }
  hasPointerCapture(id) { return this.captured.has(id) }
  focus(options) { assert.deepEqual(options, { preventScroll: true }); this.focused++ }
  getBoundingClientRect() { return { left: 10, top: 20, width: this.width, height: 100 } }
  send(type, values = {}) {
    const event = Object.assign(new Event(type), { pointerId: 1, isPrimary: true, button: type === 'pointermove' ? -1 : 0, clientX: 60, clientY: 45, ...values })
    // A browser sets currentTarget while a listener runs.
    Object.defineProperty(event, 'currentTarget', { value: this })
    this.dispatchEvent(event)
    return event
  }
}
const second = { pointerId: 2, isPrimary: false }

test('a press of the main button holds the pointer until it lets go', () => {
  const pad = new Control()
  assert.equal(holdPointer(pad.send('pointermove')), false, 'passing over')
  assert.equal(holdPointer(pad.send('pointerdown')), true)
  assert.equal(holdPointer(pad.send('pointermove')), true)
  assert.equal(holdPointer(pad.send('pointerup')), true)
  assert.equal(pad.focused, 1)
  pad.captured.clear()
  assert.equal(holdPointer(pad.send('pointermove')), false)
  pad.tabIndex = -1
  assert.equal(holdPointer(pad.send('pointerdown')), true, 'the next press')
  assert.equal(pad.focused, 1, 'a control without arrow keys takes no focus')
})

test('the other buttons never take a control', () => {
  for (const button of [1, 2, 3, 4]) {
    const pad = new Control()
    assert.equal(holdPointer(pad.send('pointerdown', { button })), false)
    assert.equal(holdPointer(pad.send('pointermove', { buttons: 2 })), false)
    assert.equal(pad.captured.size + pad.focused, 0)
  }
})

test('a second finger leaves a held control alone and can have one of its own', () => {
  const pad = new Control(), other = new Control()
  holdPointer(pad.send('pointerdown'))
  assert.equal(holdPointer(pad.send('pointerdown', second)), false)
  assert.equal(holdPointer(pad.send('pointermove', second)), false)
  assert.equal(holdPointer(other.send('pointerdown', second)), true)
  assert.equal(holdPointer(other.send('pointermove', second)), true)
  assert.equal(other.focused, 0, 'the focus stays with the first finger')
  assert.equal(holdPointer(pad.send('pointermove')), true)
  // The first finger lifts, and the control is free for the second.
  pad.captured.delete(1)
  assert.equal(holdPointer(pad.send('pointerdown', second)), true)
})

test('shares run from 0 to 1 in the control and go on outside it', () => {
  const pad = new Control()
  assert.equal(dragShare(pad.send('pointermove')), undefined)
  assert.deepEqual(dragShare(pad.send('pointerdown')), { x: 0.25, y: 0.25 })
  assert.deepEqual(dragShare(pad.send('pointermove', { clientX: 410, clientY: -30 })), { x: 2, y: -0.5 })
  pad.width = 0
  assert.equal(dragShare(pad.send('pointermove')), undefined, 'folded away')
})

test('points come in the units of the drawing around a handle, or of a given one', t => {
  globalThis.DOMPoint ??= class { constructor(x, y) { this.x = x; this.y = y } matrixTransform(m) { return m(this) } }
  t.after(() => delete globalThis.DOMPoint)
  const drawing = scale => ({ getScreenCTM: () => ({ inverse: () => p => ({ x: p.x * scale, y: p.y * scale }) }) })
  const handle = Object.assign(new Control(), { ownerSVGElement: drawing(2) })
  assert.deepEqual(dragPoint(handle.send('pointerdown')), { x: 120, y: 90 })
  assert.deepEqual(dragPoint(handle.send('pointermove'), drawing(3)), { x: 180, y: 135 })
  handle.ownerSVGElement = { getScreenCTM: () => null }
  assert.equal(dragPoint(handle.send('pointermove')), undefined, 'not on the screen')
})

test('a stroke hears its own pointer and ends once', () => {
  for (const [type, done] of [['pointerup', true], ['pointercancel', false], ['lostpointercapture', false]]) {
    const pad = new Control(), seen = []
    const start = values => followPointer(pad.send('pointerdown', values), e => seen.push(e.clientX), (e, whole) => seen.push(e.type, whole))
    assert.equal(start({ button: 2 }), false)
    assert.equal(start(), true)
    assert.equal(start(second), false)
    pad.send('pointermove', { clientX: 70 })
    pad.send('pointermove', { ...second, clientX: 99 })
    pad.send(type, second)
    pad.send(type)
    pad.send('lostpointercapture')
    pad.send('pointermove', { clientX: 80 })
    assert.deepEqual(seen, [70, type, done])
  }
})
