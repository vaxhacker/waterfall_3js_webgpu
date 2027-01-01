// The drag code that the WaterfallMusic faces share, with a stand-in for an element and its pointer capture.
import assert from 'node:assert/strict'
import test from 'node:test'
import { dragPoint, dragShare, followPointer, holdPointer } from '../packages/waterfall-core/src/controls/pointer-hold.ts'

// 200 by 100 pixels, with its corner at 10, 20.
class Control extends EventTarget {
  ownerDocument = new EventTarget()
  captured = new Set()
  focused = 0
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
  pad.captured.clear()
  assert.equal(holdPointer(pad.send('pointermove')), false)
  assert.equal(holdPointer(pad.send('pointerdown')), true, 'the next press')
  assert.equal(pad.focused, 0, 'the space bar still plays the song')
  const focus = { focus: true }
  assert.equal(holdPointer(pad.send('pointerdown'), focus), true)
  assert.equal(holdPointer(pad.send('pointermove'), focus), true)
  assert.equal(pad.focused, 1, 'once for a press, and only where a control asks for it')
})

test('the other buttons never take a control', () => {
  for (const button of [1, 2, 3, 4]) {
    const pad = new Control()
    assert.equal(holdPointer(pad.send('pointerdown', { button })), false)
    assert.equal(holdPointer(pad.send('pointermove', { buttons: 2 })), false)
    assert.equal(pad.captured.size + pad.focused, 0)
  }
})

test('a press of a second finger counts only where any finger may press', () => {
  // Two cells of a grid can write the same value, so the second one stays still.
  const pad = new Control(), any = { anyFinger: true }
  holdPointer(pad.send('pointerdown'))
  assert.equal(holdPointer(pad.send('pointerdown', second)), false)
  assert.equal(holdPointer(pad.send('pointermove', second)), false)
  assert.equal(pad.captured.size, 1)
  // In a row of bars each finger moves its own, and neither ends the drag of the other.
  const bars = new Control()
  assert.equal(holdPointer(bars.send('pointerdown'), any), true)
  assert.equal(holdPointer(bars.send('pointerdown', second), any), true)
  for (const finger of [second, {}, second]) assert.equal(holdPointer(bars.send('pointermove', finger), any), true)
  bars.captured.delete(2)
  assert.equal(holdPointer(bars.send('pointermove'), any), true)
  assert.equal(holdPointer(bars.send('pointermove', second), any), false)
  assert.equal(holdPointer(bars.send('pointerdown', { ...second, button: 2 }), any), false)
})

test('a touch that the browser gave to a control moves it, as two hands expect on two controls', () => {
  const pad = new Control()
  pad.captured.add(2)
  assert.equal(holdPointer(pad.send('pointermove', second)), true)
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
  assert.deepEqual(dragPoint(handle.send('pointermove'), { drawing: drawing(3) }), { x: 180, y: 135 })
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

test('a control that leaves the page during a stroke ends it once, as cancelled', () => {
  // The document hears of it in one of these ways. The last one is the next press, if the browser
  // dropped a capture that had not begun.
  for (const type of ['lostpointercapture', 'pointerup', 'pointercancel', 'pointerdown']) {
    const pad = new Control(), seen = []
    const start = name => followPointer(pad.send('pointerdown'), e => seen.push(name + e.clientX), (_, done) => seen.push(name + done))
    const page = pointerId => pad.ownerDocument.dispatchEvent(Object.assign(new Event(type), { pointerId }))
    start('first ')
    page(2)
    pad.send('pointermove', { clientX: 70 })
    page(1)
    page(1)
    pad.send('pointermove', { clientX: 80 })
    start('second ')
    pad.send('pointermove', { clientX: 90 })
    pad.send('pointerup')
    page(1)
    assert.deepEqual(seen, ['first 70', 'first false', 'second 90', 'second true'], type)
  }
})

test('a pointer that passes over a control without its capture ends the old stroke', () => {
  const pad = new Control(), seen = []
  followPointer(pad.send('pointerdown'), e => seen.push(e.clientX), (_, done) => seen.push(done))
  pad.captured.clear()
  for (const clientX of [70, 80]) pad.send('pointermove', { clientX })
  assert.deepEqual(seen, [false])
})

test('a finger takes over the stroke of a mouse, and two controls keep one each', () => {
  const pad = new Control(), other = new Control(), seen = [], finger = { pointerId: 7 }
  const start = (control, name, values) => followPointer(control.send('pointerdown', values), e => seen.push(name + e.clientX), (_, done) => seen.push(name + done))
  start(other, 'other ', finger)
  start(pad, 'mouse ')
  start(pad, 'finger ', finger)
  pad.send('pointermove', { clientX: 70 })
  pad.send('pointermove', { ...finger, clientX: 80 })
  other.send('pointermove', { ...finger, clientX: 90 })
  pad.send('pointerup')
  pad.send('pointerup', finger)
  other.send('pointerup', finger)
  assert.deepEqual(seen, ['mouse false', 'finger 80', 'other 90', 'finger true', 'other true'])
})
