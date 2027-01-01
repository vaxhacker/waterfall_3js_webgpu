import assert from 'node:assert/strict'
import { boundary, cycle, fragment, identify, markers, step } from './markers.mjs'

// Build the reference step and four copies directly from the marker tape.
// Opposite search limits on L/R expose accidental sharing of the delays.
const tape = markers()
const tail = -87000
const probes = [
  { delay: cycle - 128, gain: 2, shift: -128 },
  { delay: 2 * cycle + 128, gain: -1 / 64, shift: 128 },
]
function capture(side, { delay, gain, shift }) {
  const output = new Float32Array(tape[side].length)
  for (let i = -step; i < step; i++) {
    const offset = i < 0 ? i : tail + shift + i % fragment
    output[boundary + i] = gain * tape[side][boundary - delay + offset]
  }
  return output
}

const [left, right] = probes.map((probe, side) => capture(side, probe))
const last = boundary + step - fragment
const middle = last + fragment / 2

// Each sign error subtracts 2/256 from the absolute correlation. Twelve
// errors clear 0.9, but a thirteenth must veto even seven perfect hits.
const noisy = right.slice()
for (let i = 0; i < 12; i++) noisy[middle + i] *= -1
const match = identify([left, noisy])
assert.equal(match.source, 'previousTail')
for (const [side, { delay, shift }] of probes.entries()) {
  const channel = match.results[side]
  assert.equal(channel.delay, delay)
  for (const hit of channel.hits) assert.equal(hit.frames, tail + shift)
  const scores = side === 0 ? [1, 1, 1, 1] : [-1, -1, -1, -232 / 256]
  assert.deepEqual(channel.hits.map(hit => hit.correlation), scores)
}
noisy[middle + 12] *= -1
const weak = identify([left, noisy])
assert.equal(weak.source, 'inconclusive')
assert.equal(weak.results[1].hits[3], null)

// A rival fragment is individually valid but breaks stereo consensus.
const rival = right.slice()
const head = boundary - probes[1].delay - cycle
for (let i = 0; i < fragment; i++) rival[last + i] = tape[1][head + i] * probes[1].gain
const split = identify([left, rival])
assert.equal(split.results[1].hits[3].source, 'previousHead')
assert.equal(split.source, 'inconclusive')

// Neither an equal blend nor a time reversal is a polarity inversion.
const blend = right.slice()
for (let i = last; i < last + fragment; i++) blend[i] = (right[i] + rival[i]) / 2
rival.subarray(last, last + fragment).reverse()
for (const channel of [blend, rival]) {
  const ambiguous = identify([left, channel])
  assert.equal(ambiguous.source, 'inconclusive')
  assert.equal(ambiguous.results[1].hits[3], null)
}

const outside = capture(1, { ...probes[1], shift: 129 })
assert.equal(identify([left, outside]).source, 'inconclusive')
const late = capture(1, { ...probes[1], delay: 2 * cycle + 129 })
assert.equal(identify([left, late]).source, 'inconclusive')
const invalid = right.slice()
invalid[boundary - step / 2] = NaN
const missing = identify([left, invalid])
assert.equal(missing.source, 'inconclusive')
assert.equal(missing.results[1], null)

for (const invalid of [null, [1, right], [left, right, right]]) {
  assert.throws(() => identify(invalid), RangeError)
}
const direct = tape.map((_, side) => capture(side, { delay: 0, gain: 1, shift: 0 }))
assert.deepEqual(identify(direct).results.map(channel => channel.delay), [0, 0])
