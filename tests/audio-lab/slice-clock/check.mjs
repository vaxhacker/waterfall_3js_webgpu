import assert from 'node:assert/strict'
import { gateRange, SliceClock } from './clock.mjs'
import { copy, paste, select } from './patterns.mjs'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-11, `${a} vs ${b}`)

// One 4/4 bar at 120 bpm, supplied by a synthetic host.
const rate = 48000
const bar = 2 * rate
const clock = new SliceClock(bar, 8)
const held = { held: 3, link: true, gate: .5, repeats: 4 }
const starts = [0, 3000, 6000, 9000].map(frame => clock.read(frame, held))
assert.deepEqual(starts.map(s => s.repeatPhase), [0, 0, 0, 0])
assert.deepEqual(starts.map(s => s.open), [true, true, false, false])
assert.equal(clock.read(5999, held).open, true)
assert.equal(clock.read(6000, held).open, false)
assert.equal(clock.read(12000, held).open, true)
assert.equal(clock.read(bar - 1, { gate: 1 }).open, true)
assert.equal(clock.read(bar, { gate: 0 }).open, false)
assert.equal(clock.read(bar, { repeats: 32 }).repeatPhase, 0)
for (const repeats of [4, 32]) {
  const slip = clock.read(rate / 1000, { repeats }).repeatPhase
  close(slip, repeats === 4 ? .016 : .128)
}

const before = clock.read(35000)
clock.queueSteps(12)
clock.queueSteps(5)
assert.deepEqual(clock.read(35000), before)
clock.pulse(36000)
const linked = { ...held, gate: .55 }
const alternative = { ...linked, relock: true }
const continuous = clock.read(48000, linked)
const locked = clock.read(48000, alternative)
assert.equal(continuous.phase, 5 / 8)
assert.equal(locked.phase, 1 / 2)
assert.equal(continuous.open, false)
assert.equal(locked.open, true)
assert.equal(continuous.repeatPhase, locked.repeatPhase)
const firstClosed = options => {
  for (let frame = 40000; frame < 56000; frame++) if (!clock.read(frame, options).open) return frame
  assert.fail('missing gate edge')
}
const early = firstClosed(linked)
const late = firstClosed(alternative)
assert.deepEqual([early, late], [46560, 48960])
assert.equal((late - early) * 1000 / rate, 50)
for (const link of [false, true]) {
  const s = clock.read(61000, { held: 2, link })
  assert.deepEqual([s.step, s.sourceStep, s.laneStep], [4, 2, link ? 2 : 4])
}
assert.equal(clock.read(61000, { link: true }).laneStep, 4)
assert.throws(() => clock.read(35999), RangeError)
assert.throws(() => clock.read(48000, { held: 6 }), RangeError)
assert.throws(() => clock.queueSteps(0), RangeError)

// Independent sample-by-sample accumulator across repeated edits and wraps.
// 997 is prime, so none of these step counts divide the loop evenly.
const period = 997
const changes = new Map([[125, 3], [609, 11], [995, 32], [1532, 7], [1994, 2]])
const odd = new SliceClock(period, 8)
let phase = 0, steps = 8
for (let i = 0; i < period * 3; i++) {
  if (changes.has(i)) {
    steps = changes.get(i)
    odd.queueSteps(steps)
    odd.pulse(i)
  }
  const s = odd.read(i, { held: 1, link: true, repeats: 7 })
  assert.equal(s.phase, phase / period)
  assert.equal(s.step, 1 + Math.floor((i % period) * steps / period))
  assert.equal(s.repeatPhase, (i * steps * 7 % period) / period)
  phase = (phase + steps) % period
}

// Verify the analytic fixed point with independently restarted ramps.
for (const [on, off, ramp] of [[25, 25, 100], [5, 17, 9], [31, 13, 16], [8, 11, 0]]) {
  let low = 0, high = 0
  function advance(start, target, frames) {
    if (ramp === 0) return target
    let value = start
    for (let i = 0; i < Math.min(frames, ramp); i++) value += (target - start) / ramp
    return value
  }
  for (let cycle = 0; cycle < 100; cycle++) {
    high = advance(low, 1, on)
    low = advance(high, 0, off)
  }
  const expected = gateRange(on, off, ramp)
  close(low, expected.low)
  close(high, expected.high)
}
close(gateRange(25, 25, 100).low, 3 / 7)
close(gateRange(25, 25, 100).high, 4 / 7)

// Two invented slots. At startup the live timing edit differs from the selected slot.
const state = {
  bank: new Map([[0, { steps: 7, gates: [.4] }], [1, { steps: 5, gates: [.2] }]]),
  selected: 0,
  live: { steps: 3, gates: [.9] },
}
const atHalf = pattern => new SliceClock(bar, pattern.steps).read(bar / 2).step
assert.equal(atHalf(state.live), 2)
assert.equal(atHalf(state.bank.get(0)), 4)
const copied = copy(state)
const edited = { ...copied, live: { steps: 11, gates: [.3] } }
const switched = select(edited, 1)
assert.equal(switched.live.steps, 5)
const pasted = paste(switched)
assert.equal(atHalf(pasted.live), 6)
assert.equal(atHalf(select(pasted, 0).live), 6)
pasted.live.gates[0] = 1
assert.equal(pasted.bank.get(0).gates[0], .3)
assert.equal(pasted.bank.get(1).gates[0], .3)
assert.equal(state.bank.get(0).steps, 7)
assert.throws(() => paste(state), RangeError)

console.log(`Slice clock passed. Gate closes at frames ${early} and ${late} (50 ms apart at 48 kHz).`)
