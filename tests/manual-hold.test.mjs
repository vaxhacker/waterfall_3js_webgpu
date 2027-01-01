import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Use a private event surface. Never replace the process's global listeners.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { HeldValue } from './packages/waterfall-core/src/ui/held-value'
      export { SceneGesture } from './packages/waterfall-core/src/ui/scene-gesture'
      export { ControlScene } from './packages/waterfall-core/src/ui/control-scene'
      export { RotaryDrag } from './packages/waterfall-core/src/ui/rotary'
      export { DialGesture } from './packages/waterfall-core/src/ui/dial-gesture'
      export const range = () => new HTMLInputElement()
      export const surface = window
    `,
  },
  banner: { js: `
    const window = new EventTarget(), addEventListener = window.addEventListener.bind(window)
    const getComputedStyle = input => ({
      getPropertyValue: name => name === '--dial-travel' ? input.travel ?? '' : '',
    })
    class ShadowRoot {}
    class Element extends EventTarget {
      attributes = new Set()
      isConnected = true
      ownerDocument = { hidden: false }
      checkVisibility() { return true }
      matches() { return this.hasAttribute('folded') }
      getRootNode() { return this.ownerDocument }
      toggleAttribute(name) { this.attributes.add(name) }
      removeAttribute(name) { this.attributes.delete(name) }
      hasAttribute(name) { return this.attributes.has(name) }
    }
    class HTMLInputElement extends Element {
      captures = new Set()
      setPointerCapture(id) { this.captures.add(id) }
      hasPointerCapture(id) { return this.captures.has(id) }
      releasePointerCapture(id) { this.captures.delete(id) }
      focus() {}
      value = '20'
      min = '0'
      max = '100'
      step = '1'
      valueAsNumber = 20
    }
  ` },
  write: false, bundle: true, platform: 'node', format: 'esm',
})
const { HeldValue, SceneGesture, ControlScene, RotaryDrag, DialGesture, range, surface } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const host = () => ({ addController() {}, requestUpdate() {}, scene: {} })
const fire = (type, detail) => surface.dispatchEvent(Object.assign(new Event(type), detail))

test('a manual hold survives modifier release and retires on the matching keyup', () => {
  const hand = new HeldValue(host())
  hand.key({ key: 'ArrowRight' }, 20)
  const light = hand.signal
  fire('keyup', { key: 'Shift' })
  assert.equal(hand.value, 20)
  assert.equal(light.aborted, false)
  fire('keyup', { key: 'ArrowRight' })
  assert.equal(hand.value, undefined)
  assert.equal(light.aborted, true)
})

test('an exact draft stays held through typing and releases its own signal on close or interruption', () => {
  const input = range(), hand = new HeldValue(host())
  const first = hand.draft(input, 23)
  fire('keyup', { key: 'Enter' })
  fire('pointerup', { pointerId: 1 })
  input.dispatchEvent(new Event('blur'))
  assert.equal(hand.value, 23, 'the numeric editor finishes validating the blur')
  assert.equal(input.hasAttribute('data-manual-hold'), true)
  hand.move(36)
  hand.end()
  assert.equal(first.aborted, true)
  assert.equal(input.hasAttribute('data-manual-hold'), false)
  const next = hand.draft(input, 36)
  fire('blur', {})
  assert.equal(next.aborted, true)
  const final = hand.draft(input, 36)
  hand.hostDisconnected()
  assert.equal(final.aborted, true)
  assert.equal(hand.value, undefined)
  assert.equal(input.hasAttribute('data-manual-hold'), false)
})

test('a held edit belongs to one loaded visit and ends on a same-value reload', () => {
  const panel = host(), gestures = new SceneGesture(panel), hand = new HeldValue(panel)
  hand.key({ key: 'Home' }, 50)
  gestures.watchKey(hand.signal, hand.end)
  gestures.hostUpdate()
  assert.equal(hand.value, 50)
  panel.scene = {}
  gestures.hostUpdate()
  assert.equal(hand.value, undefined)
  hand.key({ key: 'End' }, 80)
  fire('keyup', { key: 'Home' })
  assert.equal(hand.value, 80)
  hand.hostDisconnected()
  assert.equal(hand.value, undefined)
})

test('two independently held axes retire on their own pointer or blur', () => {
  const first = new HeldValue(host()), second = new HeldValue(host())
  first.press({ button: 0, pointerId: 1 }, 10)
  second.press({ type: 'pointermove', button: -1, pointerId: 2 }, 20)
  fire('pointercancel', { pointerId: 1 })
  assert.equal(first.value, undefined)
  assert.equal(second.value, 20)
  fire('blur', {})
  assert.equal(second.value, undefined)
})

test('overlapping keys hold until both rise and an old repeat cannot join a new edit', () => {
  const hand = new HeldValue(host()), target = range()
  const step = (key, repeat = false) => hand.key({ key, repeat, currentTarget: target, preventDefault() {} }, 20)
  step('ArrowUp')
  hand.move(21)
  step('ArrowRight')
  const signal = hand.signal
  fire('keyup', { key: 'ArrowUp' })
  assert.equal(hand.value, 21)
  assert.equal(signal.aborted, false)
  fire('keyup', { key: 'ArrowRight' })
  assert.equal(signal.aborted, true)
  step('Home')
  target.dispatchEvent(new Event('blur'))
  assert.equal(hand.value, undefined)
  step('End')
  assert.equal(step('Home', true), false)
  assert.equal(step('End', true), true)
  fire('keyup', { key: 'End' })
  assert.equal(hand.value, undefined)
  assert.equal(target.hasAttribute('data-manual-hold'), false)
})

test('focus can move to a second finger and a shared handle stays lit for its last axis', () => {
  const a = new HeldValue(host()), b = new HeldValue(host()), input = range()
  const press = pointerId => ({ button: 0, pointerId, currentTarget: input, preventDefault() {} })
  a.press(press(7), 10)
  input.dispatchEvent(new Event('blur'))
  assert.equal(a.press(press(8), 29), false)
  assert.equal(a.value, 10)
  b.press(press(8), 30)
  fire('lostpointercapture', { pointerId: 8 })
  assert.equal(b.value, undefined)
  assert.equal(a.value, 10)
  assert.equal(input.hasAttribute('data-manual-hold'), true)
  fire('pointerup', { pointerId: 7 })
  assert.equal(input.hasAttribute('data-manual-hold'), false)
})

test('a native drag retires on a cut or a new parameter, including a late mouseup input', () => {
  for (const cut of ['visit', 'parameter', 'during release']) {
    const panel = host(), gestures = new SceneGesture(panel), target = range()
    const point = { currentTarget: target, pointerId: 3, type: 'pointerdown' }
    const log = []
    gestures.capture(point, () => log.push('capture'))
    gestures.watch(point, () => log.push('x'))
    gestures.watch({ ...point, type: 'pointermove' }, () => log.push('y'))
    gestures.hostUpdate()
    assert.deepEqual(log, [])
    if (cut === 'during release') {
      fire('pointerup', { pointerId: 3 })
      target.releasePointerCapture(3)
    }
    if (cut === 'parameter') gestures.retire()
    else {
      panel.scene = {}
      gestures.hostUpdate()
    }
    target.value = '36'
    gestures.hostUpdated()
    assert.deepEqual(log, cut === 'during release' ? [] : ['capture', 'x', 'y'])
    assert.equal(target.hasPointerCapture(3), false)
    fire('pointerup', { pointerId: 7 })
    if (cut !== 'during release') fire('pointerup', { pointerId: 3 })
    for (const type of ['input', 'change']) {
      target.value = '93'
      target.dispatchEvent(new Event(type))
      assert.equal(target.value, '36', cut)
    }
    // The first genuine key may arrive before deferred cleanup runs.
    target.dispatchEvent(Object.assign(new Event('keydown'), { key: 'End' }))
    target.value = '100'
    target.dispatchEvent(new Event('input'))
    assert.equal(target.value, '100')
    gestures.hostDisconnected()
  }
})

test('only a blur within the same visit cancels a stroke, including axes acquired later', () => {
  for (const ending of ['blur', 'pending', 'loaded', 'retired', 'up']) {
    const panel = host(), gestures = new SceneGesture(panel), input = range()
    const down = { currentTarget: input, pointerId: 5 }
    const events = []
    gestures.capture(down, () => events.push('drop'), () => events.push('undo'))
    gestures.watch({ ...down, type: 'pointermove' }, () => events.push('axis'))
    if (ending === 'pending' || ending === 'loaded') panel.scene = {}
    if (ending === 'loaded') gestures.hostUpdate()
    if (ending === 'retired') gestures.retire()
    if (ending === 'up') fire('pointerup', { pointerId: 5 })
    fire('blur', {})
    fire('blur', {})
    gestures.hostDisconnected()
    assert.deepEqual(events, ending === 'up' ? [] : [ending === 'blur' ? 'undo' : 'drop', 'axis'], ending)
  }
})

test('a disconnected editor releases capture and leaves no stale input filter on return', () => {
  const panel = host(), gestures = new SceneGesture(panel), input = range()
  let retired = 0
  gestures.capture({ currentTarget: input, pointerId: 4 }, () => { retired++ })
  gestures.hostDisconnected()
  assert.equal(input.hasPointerCapture(4), false)
  panel.scene = {}
  gestures.hostUpdate()
  fire('blur', {})
  assert.equal(retired, 1)
  input.value = '78'
  input.dispatchEvent(new Event('input'))
  assert.equal(input.value, '78')
})

test('a rotary drag accepts a second touch on its own knob and ignores unrelated releases', () => {
  const drag = new RotaryDrag(), input = range()
  const point = { currentTarget: input, pointerId: 9, isPrimary: false, button: 0, clientX: 0, clientY: 0, preventDefault() {} }
  drag.start(point, 20)
  drag.end({ pointerId: 8 })
  drag.move({ ...point, pointerId: 8, clientX: 13 })
  assert.equal(input.valueAsNumber, 20)
  drag.move({ ...point, clientX: 13 })
  assert.equal(input.valueAsNumber, 30)
  drag.end(point)
  drag.move({ ...point, clientX: 26 })
  assert.equal(input.valueAsNumber, 30)
})

test('the face can lengthen normal rotary travel without changing Shift precision', () => {
  const drag = new RotaryDrag(), input = range()
  input.travel = '150'
  const point = { currentTarget: input, pointerId: 1, button: 0, clientX: 0, clientY: 0, preventDefault() {} }
  drag.start(point, 20)
  drag.move({ ...point, clientX: 30 })
  assert.equal(input.valueAsNumber, 40)
  drag.move({ ...point, clientX: 118, shiftKey: true })
  assert.equal(input.valueAsNumber, 50)
  drag.end(point)
})

test('two mixer dials accept separate touches and release the original keys', () => {
  const panel = Object.assign(new EventTarget(), host())
  const gestures = new SceneGesture(panel), holds = []
  let first = 'audioMixDronePan'
  const a = new DialGesture(panel, gestures, () => first)
  const b = new DialGesture(panel, gestures, () => 'audioToneDroneHigh')
  panel.addEventListener('hold-setting', ({ detail }) => holds.push([detail.key, detail.hold.value]))
  const point = pointerId => ({ type: 'pointerdown', currentTarget: range(), button: 0, pointerId, isPrimary: pointerId === 1,
    clientX: 0, clientY: 0, preventDefault() {} })
  const left = point(1), right = point(2)
  a.press(left, 20, 20)
  b.press(right, 20, 20)
  left.currentTarget.dispatchEvent(new Event('blur'))
  a.turn({ ...left, clientX: 13 })
  b.turn({ ...right, clientX: 26 })
  assert.deepEqual([left.currentTarget.valueAsNumber, right.currentTarget.valueAsNumber], [30, 40])
  fire('pointerup', { pointerId: 2 })
  assert.deepEqual([a.value, b.value], [20, undefined])
  first = 'audioMixDroneTapeA'
  gestures.retire()
  assert.deepEqual(holds, [['audioMixDronePan', 20], ['audioToneDroneHigh', 20],
    ['audioToneDroneHigh', undefined], ['audioMixDronePan', undefined]])
  gestures.hostDisconnected()
})

test('the shell pairs only its own live samples and hands unchanged controls to the next visit', () => {
  const shell = new EventTarget(), frames = new ControlScene(shell)
  const first = {}, second = {}, row = {}
  frames.load(first)
  const leave = ControlScene.find(shell).follow(row)
  const saved = { mist: 20 }, live = { mist: 50 }, audition = { mist: 50 }
  assert.equal(frames.sample(live, saved), live)
  assert.equal(frames.base(live), saved)
  assert.equal(frames.base(audition), audition)
  assert.equal(row.scene, first)
  const local = {}, explicit = {}
  frames.follow(local)
  local.scene = explicit
  frames.load(second)
  assert.equal(local.scene, explicit)
  assert.equal(row.scene, second)
  leave()
  frames.load(first)
  assert.equal(row.scene, undefined)
})

test('a cached control reconnects to its current editor and leaves an explicit deck alone', () => {
  const host = new EventTarget(), frames = new ControlScene(host)
  let controller
  host.addController = next => { controller = next }
  const first = {}, second = {}, local = {}
  frames.load(first)
  ControlScene.connect(host)
  controller.hostConnected()
  assert.equal(host.scene, first)
  controller.hostDisconnected()
  frames.load(second)
  assert.equal(host.scene, undefined)
  controller.hostConnected()
  assert.equal(host.scene, second)
  host.scene = local
  frames.load(first)
  frames.load(local)
  controller.hostDisconnected()
  controller.hostConnected()
  frames.load(second)
  assert.equal(host.scene, local)
})

test('a rotary samples a new release coordinate once, while its own hand still holds the original dial', () => {
  for (const ending of ['up', 'move', 'same', 'fine', 'pointercancel', 'lostpointercapture', 'blur', 'visit', 'parameter', 'fold']) {
    const panel = Object.assign(new EventTarget(), host())
    const gestures = new SceneGesture(panel), input = range()
    let field = 'mist'
    const dial = new DialGesture(panel, gestures, () => field)
    const edits = []
    input.addEventListener('input', () => {
      edits.push([input.valueAsNumber, input.hasAttribute('data-manual-hold')])
      dial.move(input.valueAsNumber)
    })
    const down = { type: 'pointerdown', currentTarget: input, button: 0, pointerId: 7,
      clientX: 50, clientY: 80, preventDefault() {} }
    dial.press(down, 20, 20)
    fire('pointerup', { pointerId: 8, clientX: 102, clientY: 80 })
    assert.equal(dial.value, 20)
    if (ending === 'move' || ending === 'same') dial.turn({ ...down, type: 'pointermove', clientX: 63 })
    if (ending === 'pointercancel' || ending === 'lostpointercapture' || ending === 'blur')
      fire(ending, { pointerId: 7, clientX: 102, clientY: 80 })
    // These changes precede any Lit update or visibility observer.
    if (ending === 'visit') panel.scene = {}
    if (ending === 'parameter') field = 'flow'
    if (ending === 'fold') input.parentElement = { matches: () => true }
    fire('pointerup', { pointerId: 7, clientX: ending === 'fine' ? 138 : 63,
      clientY: ending === 'move' ? 67 : 80, shiftKey: ending === 'fine' })
    const values = ending === 'move' ? [30, 40] : ['up', 'same', 'fine'].includes(ending) ? [30] : []
    assert.deepEqual(edits, values.map(value => [value, true]), ending)
    assert.equal(dial.value, undefined, ending)
    assert.equal(input.hasAttribute('data-manual-hold'), false, ending)
    gestures.hostDisconnected()
  }
})
