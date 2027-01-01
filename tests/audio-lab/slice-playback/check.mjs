import assert from 'node:assert/strict'
import { boundary, cycle, fragment, identify, markers, step } from './markers.mjs'
import { balance, playStep, reorder } from './playback.mjs'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} differs from ${b}`)

// The two order lanes can select, reverse, repeat and silence different slots.
const tape = Float64Array.of(1, 2, 3, 4, 5, 6, 7, 8)
const left = reorder(tape, [-2, 0, 2, 1])
const right = reorder(tape, [4, 3, 1, 2])
assert.deepEqual([...left], [4, 3, 0, 0, 3, 4, 1, 2])
assert.deepEqual([...right], [7, 8, 5, 6, 1, 2, 3, 4])
assert.throws(() => reorder(tape, [1, 3]), RangeError)
const direct = { at: 0, steps: 4, frames: 2, repeats: 1 }
const [l, r] = playStep([left, right], { ...direct, pan: balance(3, 9) })
near(l[0], 4 * 0.541196100146197)
near(r[1], 8 * 1.306562964876377)
const [, silent] = playStep([right, left], { ...direct, at: 2, pan: balance(1, 9) })
assert.deepEqual([...silent], [0, 0])
for (let rows = 2; rows <= 21; rows++) {
  for (let row = 1; row <= rows; row++) {
    const [a, b] = balance(row, rows)
    near(a * a + b * b, 2)
    near(a, balance(rows + 1 - row, rows)[1])
  }
}
near(balance(1, 5, -20, 30)[0], Math.SQRT2 * Math.cos(0.4 * Math.PI))

// The earlier slot's head survives a reversed read. Index tags expose direction
// and the exact first and last sample included in each capture.
const tags = Float64Array.from({ length: 16 }, (_, i) => i + 1)
const reverse = reorder(tags, [-1, -2])
const small = { at: 16, frames: 8, steps: 2, repeats: 2, smooth: 50 }
const [forwardTail, reverseTail] = playStep([tags, reverse], small)
assert.deepEqual([...forwardTail], [0, 6, 7, 8, 0, 6, 7, 8])
assert.deepEqual([...reverseTail], [0, 3, 2, 1, 0, 3, 2, 1])
assert.throws(() => playStep([tags, reverse], { ...small, at: 0 }), RangeError)
assert.throws(() => playStep([tags, reverse], { ...small, repeats: 3 }), RangeError)

// DC isolates the envelope at both sides of each repeat seam.
const dc = new Float64Array(cycle).fill(1)
const settings = { at: cycle, frames: step, steps: 8, repeats: 4 }
for (const [smooth, edge] of [[0, 30], [2, 30], [10, 150], [100, 1500]]) {
  const [y] = playStep([dc, dc], { ...settings, smooth })
  for (let i = 0; i < step; i += fragment) {
    near(y[i], 0)
    near(y[i + edge / 2], 0.5)
    near(y[i + edge], 1)
    near(y[i + fragment - edge], 1)
    near(y[i + fragment - 1], 1 / edge)
  }
  near(y.reduce((sum, n) => sum + n, 0) / step, 1 - edge / fragment)
}

// Inject a whole cycle plus 73 frames of latency. Test the repeat model and
// independent rival constructions with a separate 17-frame trigger displacement.
const input = markers()
assert.notDeepEqual(input[0].subarray(0, 128), input[1].subarray(0, 128))
assert.throws(() => identify([input[0]]), RangeError)
assert.throws(() => identify([input[0], input[1].subarray(1)]), RangeError)
const delay = cycle + 73
const delayed = input.map(x => {
  const y = new Float64Array(x.length)
  y.set(x.subarray(0, x.length - delay), delay)
  return y
})
const model = playStep(delayed, { ...settings, at: boundary })
const cases = { previousTail: -87000, previousHead: -96000, currentHead: 0, recent: -3000 }
for (const [name, offset] of Object.entries(cases)) {
  const slip = name === 'previousTail' ? 0 : 17
  const channels = delayed.map((x, side) => {
    const y = x.slice()
    if (name === 'previousTail') y.set(model[side], boundary)
    else {
      const start = boundary + offset + slip
      for (let i = 0; i < step; i++) y[boundary + i] = x[start + i % fragment]
    }
    return y.map(value => value * (side ? -0.25 : 0.5))
  })
  const result = identify(channels)
  assert.equal(result.source, name)
  for (const [side, channel] of result.results.entries()) {
    assert.equal(channel.delay, delay)
    for (const hit of channel.hits) {
      assert.equal(hit.frames, offset + slip)
      near(hit.correlation, side ? -1 : 1)
    }
  }
}
assert.equal(identify(delayed.map(x => new Float64Array(x.length))).source, 'inconclusive')
assert.equal(identify(delayed).source, 'inconclusive')
assert.equal(identify([delayed[1], delayed[0]]).source, 'inconclusive')
console.log('Slice playback passed. 230 pan positions, four fade settings and 32 individual marker matches.')
