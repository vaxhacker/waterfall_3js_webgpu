import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/audio/eq-collision'
      export { stereoSpectrum } from './packages/waterfall-core/src/sim/audio-nodes'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { collisions, stereoSpectrum } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000, size = 8192, columns = 512
const read = stereoSpectrum(rate, size)
const db = level => 10 ** (level / 20)
function bins(samples) {
  const list = new Float32Array(columns)
  read(samples, samples, list)
  return list
}
const tone = (hz, level = -12) =>
  bins(Float32Array.from({ length: size }, (_, i) => db(level) * Math.sin(2 * Math.PI * hz * i / rate)))
const mix = (a, b) => a.map((v, i) => Math.max(v, b[i]))
const flat = level => new Float32Array(columns).fill(1 + level / 96)
const none = new Float32Array(columns)
const largest = view => Math.max(...view.amount)

test('two tones apart give nothing and two in one place give a region there', () => {
  for (const [a, b] of [[200, 1000], [50, 100], [1000, 1300], [8000, 10000]]) {
    const view = collisions(tone(a), tone(b))
    assert.deepEqual(view.regions, [], `${a} and ${b} Hz`)
    assert.ok(largest(view) < .15)
  }
  for (const hz of [60, 250, 1000, 8000]) {
    const { regions, amount } = collisions(tone(hz), tone(hz))
    assert.equal(regions.length, 1, `${hz} Hz`)
    const [region] = regions
    assert.ok(region.from < hz && region.to > hz)
    assert.ok(Math.abs(Math.log2(region.center / hz)) < .1, `${region.center} for ${hz}`)
    assert.ok(region.amount > .95 && region.amount <= 1)
    assert.ok(amount.every(v => v >= 0 && v <= 1))
    // An octave away the glow is gone.
    assert.equal(amount[Math.floor(Math.log2(hz * 2 / 20) / Math.log2(1000) * columns)], 0)
  }
  // Two notes inside one hearing band do clash, between them.
  const [near] = collisions(tone(1000), tone(1080)).regions
  assert.ok(near.center > 1000 && near.center < 1080)
})

test('the amount follows both levels and the distance between them', () => {
  const at = (a, b) => largest(collisions(tone(100, a), tone(100, b)))
  const falling = [0, -4, -8, -12, -18, -30].map(level => at(-12, -12 + level))
  for (let i = 1; i < falling.length; i++) assert.ok(falling[i] < falling[i - 1] || !falling[i], falling.join(' '))
  assert.equal(falling.at(-1), 0)
  // A pair that is quiet next to a louder part of the mix fades out too.
  const beside = level => {
    const pair = tone(200, level)
    return largest(collisions(mix(tone(3000, -6), pair), pair))
  }
  assert.ok(beside(-12) > .4 && beside(-24) < beside(-12))
  assert.equal(beside(-60), 0)
})

test('two notes in one band clash most when they are as loud, and cutting one clears it up', () => {
  // The two are most of a critical band apart, where the loss on the way between them is steep.
  for (const [low, high] of [[1000, 1100], [1000, 1111], [3000, 3250], [400, 450]]) {
    const cuts = [0, -9, -18].map(cut => collisions(tone(low), tone(high, -12 + cut)))
    const [even, cut, gone] = cuts.map(largest)
    const words = [low, high, ...cuts.map(largest)].join(' ')
    assert.ok(even > .3 && cut < even && gone < cut, words)
    assert.deepEqual(cuts.map(({ regions }) => regions.length), [1, cut >= .3 ? 1 : 0, 0], words)
  }
})

test('quiet sound, silence and missing data give nothing', () => {
  for (const [a, b] of [
    [none, none], [none, flat(-20)], [flat(-20), none], [flat(-95), flat(-95)], [flat(-20), flat(-70)],
    [flat(-20), new Float32Array(9)], [[], []], [[], flat(-20)], [flat(NaN), flat(-20)], [tone(1000, -80), tone(1000, -80)],
  ]) {
    const view = collisions(a, b)
    assert.deepEqual(view.regions, [])
    assert.equal(view.amount.length, a.length)
    assert.ok(view.amount.every(v => v === 0))
  }
})

test('swapping the channels gives the same view and nothing passed in changes', () => {
  const a = mix(tone(220), tone(90, -20)), b = mix(tone(235, -18), flat(-50))
  let one, two
  for (let i = 0; i < 20; i++) {
    const saved = structuredClone([a, b, one])
    const next = collisions(a, b, { previous: one, seconds: .03 })
    assert.deepEqual([a, b, one], saved)
    assert.deepEqual(collisions(a, b, { previous: one, seconds: .03 }), next)
    one = next
    two = collisions(b, a, { previous: two, seconds: .03 })
    assert.deepEqual(one, two)
  }
  assert.ok(one.regions.length)
})

test('the view eases in and out at the same pace at any frame rate', () => {
  const kick = tone(60)
  function run(frames) {
    let view = collisions(none, none)
    const seen = []
    for (let i = 1; i <= 4 * frames; i++) {
      const on = i <= 2 * frames
      view = collisions(on ? kick : none, on ? kick : none, { previous: view, seconds: 1 / frames })
      if (i % (frames / 10) === 0) seen.push({ amount: largest(view), regions: view.regions.length })
    }
    return seen
  }
  const slow = run(20), fast = run(60)
  for (const [i, { amount }] of slow.entries()) assert.ok(Math.abs(amount - fast[i].amount) < 1e-3)
  assert.ok(slow[0].amount > .4 && slow[0].amount < .7, `after .1 s: ${slow[0].amount}`)
  assert.equal(slow[19].regions, 1)
  assert.ok(slow[22].amount < slow[19].amount && slow[22].amount > .3)
  assert.equal(slow[39].regions, 0)
  let view = collisions(tone(60), tone(60))
  for (let i = 0; i < 200; i++) view = collisions(none, none, { previous: view, seconds: 1 / 30 })
  assert.equal(largest(view), 0)
  // A view from another size starts over.
  assert.deepEqual(collisions(tone(60), tone(60), { previous: collisions([0, 0], [0, 0]) }), collisions(tone(60), tone(60)))
})

test('a region does not blink when the amount hovers at its limits', () => {
  // Find the level where a steady pair is just at each limit, then wobble.
  const still = tone(100), steady = level => collisions(still, tone(100, level))
  for (const limit of [.3, .15]) {
    let low = -30, high = -12
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) / 2
      if (largest(steady(middle)) < limit) low = middle
      else high = middle
    }
    const frames = [-1.5, 1.5].map(offset => tone(100, high + offset))
    // From single frames to two seconds, slower than any smoothing.
    for (const start of [collisions(still, still), collisions(none, none)]) for (const hold of [1, 7, 60]) {
      let view = start, changes = 0
      for (let i = 0; i < 300; i++) {
        const next = collisions(still, frames[Math.floor(i / hold) % 2], { previous: view, seconds: 1 / 30 })
        if (next.regions.length !== view.regions.length) changes++
        view = next
      }
      assert.ok(changes <= 1, `${changes} changes at ${limit}, every ${hold} frames`)
    }
  }
})

test('two noises with bands that sit near the limits keep calm regions', () => {
  let seed = 5
  function next() {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 2 ** 31 - 1
  }
  const seconds = 8, hop = 1600
  const make = gain => Float32Array.from({ length: seconds * rate }, () => next() * gain)
  const a = make(.4), b = make(.16)
  let view, changes = 0, step = 0
  for (let i = 0; i + size <= a.length; i += hop) {
    const last = view
    view = collisions(bins(a.subarray(i, i + size)), bins(b.subarray(i, i + size)), { previous: last, seconds: hop / rate })
    if (!last) continue
    if (last.regions.length !== view.regions.length) changes++
    step = Math.max(step, ...view.amount.map((v, j) => Math.abs(v - last.amount[j])))
  }
  assert.ok(changes <= 2, `${changes} region changes in ${seconds} s`)
  assert.ok(step < .25, `a jump of ${step} in one frame`)
})
