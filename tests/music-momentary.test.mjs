// The held button that Crossferry, Inkreef and Soundings share, with a stand-in for the button and its window.
import assert from 'node:assert/strict'
import test from 'node:test'
import './music-devices/core-sdk.mjs'
const { pressMomentary, releaseMomentary } = await import('../packages/waterfall-core/music/waterfallmusic/devices/momentary.ts')
const { memoryActions } = await import('../packages/waterfall-core/music/waterfallmusic/devices/memory-keys.ts')

const pointer = (type, pointerId, button = 0) => Object.assign(new Event(type, { cancelable: true }), { pointerId, button })
const key = (type, key, repeat = false) => Object.assign(new Event(type, { cancelable: true }), { key, repeat })

function setup() {
  const window = new EventTarget(), button = new EventTarget(), log = []
  Object.assign(button, { ownerDocument: { defaultView: window }, captured: [], setPointerCapture(id) { this.captured.push(id) }, setAttribute(name, value) { this[name] = value } })
  const start = () => { log.push('start'); return () => log.push('stop') }
  // A browser sets currentTarget while a listener runs.
  const send = (handle, event, ...rest) => { Object.defineProperty(event, 'currentTarget', { value: button }); handle(event, ...rest); return event }
  return { window, button, log, press: event => send(pressMomentary, event, start), release: event => send(releaseMomentary, event) }
}

test('a held button starts once and stops once, however the press ends', () => {
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
    const { button, log, press, release } = setup()
    assert.equal(press(pointer('pointerdown', 4)).defaultPrevented, true)
    assert.deepEqual([button.captured, button['aria-pressed']], [[4], 'true'])
    press(pointer('pointerdown', 5))
    release(pointer('pointerup', 5))
    assert.deepEqual(log, ['start'], 'a second finger leaves the press alone')
    release(end === 'blur' ? new Event('blur') : pointer(end, 4))
    release(pointer('lostpointercapture', 4))
    assert.deepEqual([log, button['aria-pressed']], [['start', 'stop'], 'false'], end)
  }
})

test('Space and Enter hold it too, and other buttons and keys leave it alone', () => {
  const { button, log, press, release } = setup()
  for (const event of [pointer('pointerdown', 1, 2), key('keydown', 'a'), key('keydown', ' ', true)]) assert.equal(press(event).defaultPrevented, false)
  assert.deepEqual(log, [])
  press(key('keydown', ' '))
  release(key('keyup', 'Enter'))
  assert.deepEqual(log, ['start'])
  release(key('keyup', ' '))
  assert.deepEqual([log, button.captured], [['start', 'stop'], []])
})

test('holding Space or Enter does not trigger the native button again', () => {
  for (const name of [' ', 'Enter']) {
    const { log, press, release } = setup()
    press(key('keydown', name))
    assert.equal(press(key('keydown', name, true)).defaultPrevented, true)
    release(key('keyup', name))
    assert.deepEqual(log, ['start', 'stop'])
  }
})

test('a release outside the button ends the press when its panel has closed', () => {
  for (const [down, wrong, up] of [
    [pointer('pointerdown', 2), pointer('pointerup', 3), pointer('pointerup', 2)],
    [key('keydown', 'Enter'), key('keyup', ' '), key('keyup', 'Enter')],
    [pointer('pointerdown', 2), pointer('pointercancel', 3), new Event('blur')],
  ]) {
    const { window, log, press } = setup()
    press(down)
    window.dispatchEvent(wrong)
    assert.deepEqual(log, ['start'])
    window.dispatchEvent(up)
    assert.deepEqual(log, ['start', 'stop'])
    for (const event of [pointer('pointerup', 2), key('keyup', 'Enter'), new Event('blur')]) window.dispatchEvent(event)
    assert.deepEqual(log, ['start', 'stop'], 'it has let go of the window')
  }
})

test('an action that lets go of the button, or fails, still ends the press', () => {
  const { button } = setup(), log = []
  const press = start => { const event = pointer('pointerdown', 1); Object.defineProperty(event, 'currentTarget', { value: button }); pressMomentary(event, start) }
  // A preview can move the focus, and the blur comes before the preview has returned what ends it.
  press(() => {
    const blur = new Event('blur')
    Object.defineProperty(blur, 'currentTarget', { value: button })
    releaseMomentary(blur)
    return () => log.push('stop')
  })
  assert.deepEqual([log, button['aria-pressed']], [['stop'], 'false'])
  assert.throws(() => press(() => { throw Error('no sound') }), /no sound/)
  assert.equal(button['aria-pressed'], 'false')
  press(() => () => log.push('again'))
  assert.equal(button['aria-pressed'], 'true', 'the next press works')
})

test('a memory stores a page, recalls all but its locked rows, and gives back what a preview replaced', () => {
  const edits = [], keys = ['one', 'two', 'three']
  const patch = { memory: 1, one: 1, two: 2, three: 3, play: 1, memoryA0: 9, memoryA1: 9, memoryA2: 9, memoryB0: 4, memoryB1: 5, memoryB2: 6 }
  const open = (values = {}, locked = 0) => memoryActions({ ...patch, ...values }, (...edit) => edits.push(edit), keys, { play: 0 }, locked)
  const last = act => { act(); return edits.pop() }
  const b = open()
  assert.deepEqual([b.slot, b.matches, open({ memory: 0 }).slot], ['B', false, 'A'])
  assert.deepEqual(last(b.store), [{ memoryB0: 1, memoryB1: 2, memoryB2: 3 }])
  assert.deepEqual(last(b.recall), [{ one: 4, two: 5, three: 6 }])
  assert.deepEqual(last(() => b.select(0)), [{ memory: 0 }])
  // A locked row stays as it is, but the readout still says that it differs.
  const locked = open({ one: 4, three: 6 }, 0b010)
  assert.equal(locked.matches, false)
  assert.deepEqual(last(locked.recall), [{ one: 4, three: 6 }])
  assert.equal(open({ one: 4, two: 5, three: 6 }, 0b010).matches, true)
  // The second argument is what the panel must still hold, so that an edit made meanwhile stays.
  let stop
  const during = { one: 4, three: 6, play: 0 }
  assert.deepEqual(last(() => { stop = open({}, 0b010).preview() }), [during])
  assert.deepEqual(last(stop), [{ one: 1, three: 3, play: 1 }, during])
})
