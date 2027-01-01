import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { m, flat } from './tape-bench.mjs'

const rate = 48000
const frame = { ...flat, Machine: 8, Azimuth: 3, ShellLift: .13, ShellGap: .6 }

// Direct evaluation from the original head model, without a cosine table.
function contact(p, hz) {
  const slope = Math.tan((p.Azimuth * Math.PI) / 10800)
  const speed = 47.625 * 2 ** (p.ShellSpeed - 1)
  const taps = new Float64Array(17)
  for (let k = 0; k <= 64; k++) {
    const w = Math.PI * k / 64, waves = k * hz / (128 * speed)
    const a = Math.PI * p.ShellWidth * slope * waves, g = Math.PI * p.ShellGap * waves / 1000
    const magnitude = (g ? Math.sin(g) / g : 1) * (a ? Math.sin(a) / a : 1) *
      Math.exp(-2 * Math.PI * waves * p.ShellLift / 1000)
    for (let i = 0; i < taps.length; i++) taps[i] += magnitude * Math.cos(i * w) * (k % 64 ? 1 : .5) / 64
  }
  return taps
}

test('cassette heads share the complete fixed tables and keep independent contact targets', () => {
  const make = m.shareCassetteModel(m.cassetteModel)
  const a = make(), b = make()
  assert.equal(a.curves(), b.curves())
  assert.equal(a.sinc, b.sinc)
  assert.equal(a.sinc.length, 257 * 16)
  for (let phase = 0; phase <= 256; phase++) {
    const row = a.sinc.subarray(phase * 16, phase * 16 + 16)
    assert.ok(Math.abs(row.reduce((sum, x) => sum + x, 0) - 1) < 1e-6)
  }
  for (const n of [8, 12, 16, 28]) {
    const taps = a.taps[n]
    assert.equal(taps, b.taps[n])
    assert.equal(taps.length, n)
    assert.deepEqual(taps, taps.slice().reverse())
    assert.ok(Math.abs(taps.reduce((sum, x) => sum + x, 0) - 1) < 1e-14)
  }

  const first = a.alignment(frame, rate)
  const saved = first.contact.slice()
  assert.deepEqual(saved, contact(frame, rate))
  b.alignment({ ...frame, ShellLift: 1 }, rate)
  const edit = a.alignment({ ...frame, Trim: 3, Bias: 5, Machine: 7, ShellStock: 3, ShellPitch: 1.1 }, rate)
  assert.equal(edit.contact, first.contact)
  assert.notEqual(edit.values.skew, first.values.skew)
  assert.notEqual(edit.values.trim, first.values.trim)
  for (const change of [{ ShellSpeed: 0 }, { Azimuth: 6 }, { ShellWidth: .72 }, { ShellLift: .5 }, { ShellGap: .2 }]) {
    const baseline = a.alignment(frame, rate)
    const settings = { ...frame, ...change }
    const next = a.alignment(settings, rate)
    assert.notDeepEqual(next.contact, baseline.contact)
    assert.deepEqual(next.contact, contact(settings, rate))
  }
  assert.notDeepEqual(a.alignment(frame, rate).contact, a.alignment(frame, 96000).contact)
  assert.deepEqual(first.contact, saved)
})

test('serialized decks only reserve cassette tables and print-through memory on demand', () => {
  const size = Math.ceil(rate * 6.61) + 2
  let curves = 0, interpolators = 0, rings = 0
  class Plane extends Float32Array {
    constructor(length) {
      super(length)
      if (length === 4097) curves++
      if (length === 257 * 16) interpolators++
      if (length === size) rings++
    }
  }
  const create = runInNewContext(m.tapeDeckSource(), { Float32Array: Plane })
  const cold = create(rate)
  const x = new Float32Array(128), l = x.slice(), r = x.slice()
  cold.process(flat, x, x, l, r)
  create(rate, { mode: 'loop', prepareCassette: true })
  assert.deepEqual([curves, interpolators, rings], [0, 0, 0])
  const ready = create(rate, { prepareCassette: true })
  assert.deepEqual([curves, interpolators, rings], [7, 1, 2])
  create(rate, { prepareCassette: true })
  assert.deepEqual([curves, interpolators, rings], [7, 1, 4])
  for (const ShellRate of [0, 1, 0]) ready.process({ ...frame, ShellRate }, x, x, l, r)
  assert.equal(rings, 4)
  cold.process(frame, x, x, l, r)
  assert.equal(rings, 6)
  assert.equal(interpolators, 1)
})

test('quality and format changes reuse private rings without reading old samples', () => {
  const pairs = []
  const trace = new Float32Array(2 * 317)
  const cassetteModules = { packet4: {}, packet8: {} }
  const parts = {
    ...m.tapeParts,
    cassetteKernel(...args) {
      assert.equal(args[5], trace)
      assert.equal(args[6], cassetteModules)
      const pair = args[7]
      assert.notEqual(pair[0], pair[1])
      // Make stale reads observable even where the previous turn was silent.
      for (const ring of pair) ring.fill(Number.NaN)
      pairs.push(pair)
      return m.tapeParts.cassetteKernel(...args.slice(0, 6), undefined, pair)
    },
  }
  const fresh = m.createTapeDeck(rate, {}, m.tapeCore, {
    ...m.tapeParts,
    cassetteKernel: (...args) => m.tapeParts.cassetteKernel(...args.slice(0, 6)),
  })
  const deck = m.createTapeDeck(rate, { trace, cassetteModules, prepareCassette: true }, m.tapeCore, parts)
  const still = { ...flat, ShellBed: 0, ShellModNoise: 0, ShellWow: 0, ShellMotor: 0, ShellFlutter: 0,
    ShellScrape: 0, ShellWander: 0, ShellSpeed: 2, ShellPack: 0, ShellPrint: -24 }
  for (const [Machine, ShellRate, count] of [[7, 0, 1024], [7, 1, 38400], [0, 0, 128], [8, 0, 38400]]) {
    const settings = { ...still, Machine, ShellRate }
    const input = new Float32Array(count), l = input.slice(), r = input.slice(), a = input.slice(), b = input.slice()
    input[0] = .25
    for (let i = 0; i < count; i += 317) {
      const x = input.subarray(i, i + 317)
      deck.process(settings, x, x, l.subarray(i, i + 317), r.subarray(i, i + 317))
      fresh.process(settings, x, x, a.subarray(i, i + 317), b.subarray(i, i + 317))
    }
    assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
    assert.deepEqual(l, a)
    assert.deepEqual(r, b)
    // Double speed and an empty take-up hub give a turn of about 726 ms.
    if (count === 38400) assert.ok(l.subarray(35000).some(v => Math.abs(v) > 1e-7))
  }
  assert.equal(pairs.length, 3)
  assert.equal(pairs[0], pairs[1])
  assert.equal(pairs[0], pairs[2])
})

test('cassette preparation waits for the frame and never rewinds the playing deck', () => {
  const built = []
  const parts = {
    ...m.tapeParts,
    cassetteKernel(...args) {
      built.push(args[4])
      return m.tapeParts.cassetteKernel(...args)
    },
  }
  const deck = m.createTapeDeck(rate, {}, m.tapeCore, parts)
  const reference = m.createTapeDeck(rate)
  const x = Float32Array.from({ length: 128 }, (_, i) => .2 * Math.sin(.4 * i))
  function play(ShellRate) {
    const settings = { ...frame, ShellRate }
    const l = x.slice(), r = x.slice(), u = x.slice(), v = x.slice()
    deck.process(settings, x, x, l, r)
    reference.process(settings, x, x, u, v)
    assert.deepEqual(l, u)
    assert.deepEqual(r, v)
  }
  deck.primeCassette(false)
  deck.primeCassette(false)
  assert.deepEqual(built, [false])
  for (let n = 0; n < 10; n++) play(0)
  deck.primeCassette(true)
  deck.primeCassette(false)
  for (let n = 0; n < 10; n++) play(0)
  for (let n = 0; n < 10; n++) play(1)
  assert.deepEqual(built, [false, true])
})

// The fresh kernel is silent for 512 frames. At 44.1 and 48 kHz that is longer
// than the 8 ms handover, so its first sound must fade in on its own.
test('a rate or format change in the middle of a tone never clicks', () => {
  const still = { ...flat, Machine: 8, Mix: 100, ShellBed: 0, ShellModNoise: 0 }
  for (const host of [44100, 48000, 96000]) for (const mode of ['insert', 'wet'])
    for (const [before, after] of [[{}, { ShellRate: 1 }], [{ ShellRate: 1 }, {}], [{ Machine: 0 }, {}]]) {
      const length = 128 * Math.round(host * .4 / 128), change = 128 * Math.round(host * .3 / 128)
      const tone = Float32Array.from({ length }, (_, i) => .3 * Math.sin(2 * Math.PI * 110 * i / host))
      const out = new Float32Array(length), other = out.slice()
      const deck = m.createTapeDeck(host, { mode })
      for (let i = 0; i < length; i += 128) {
        const x = tone.subarray(i, i + 128)
        deck.process({ ...still, ...(i < change ? before : after) }, x, x, out.subarray(i, i + 128), other.subarray(i, i + 128))
      }
      // The largest move from one frame to the next. An insert adds the direct tone.
      const step = (from, to) => {
        let most = 0
        for (let i = from; i < to; i++) {
          const direct = mode === 'insert' ? tone[i] - tone[i - 1] : 0
          most = Math.max(most, Math.abs(out[i] - out[i - 1] + direct))
        }
        return most
      }
      const usual = step(change - 1024, change), most = step(change, length)
      assert.ok(most < 3 * usual, [host, mode, JSON.stringify(after), most / usual].join(' '))
    }
})

test('Source stays sample exact through cold and primed rate switches, including mid-fade', () => {
  const serialized = runInNewContext(m.tapeDeckSource())
  for (const options of [{}, { mode: 'insert' }]) {
    const deck = serialized(rate, options)
    const fixed = m.createTapeDeck(rate, options)
    let start = 0
    for (const [ShellRate, length, prime] of [
      [0, 97], [1, 317], [0, 2189], [0, 19, true], [1, 1117], [0, 1], [1, 2049],
    ]) {
      const l = Float32Array.from({ length }, (_, i) => .15 * Math.sin((start + i) * .073))
      const r = Float32Array.from({ length }, (_, i) => .23 * Math.cos((start + i) * .129))
      const settings = { ...frame, ShellMonitor: 2, Mix: 55 }
      if (prime) deck.primeCassette(true)
      const play = (player, quality) => {
        const a = new Float32Array(length), b = a.slice()
        player.process({ ...settings, ShellRate: quality }, l, r, a, b)
        return [a, b]
      }
      const expected = play(fixed, 0)
      if (start > 600 && length > 600) assert.ok(expected[1].some(x => Math.abs(x) > .01))
      assert.deepEqual(play(deck, ShellRate), expected)
      start += length
    }
  }
})

test('a change of recorder or magnetic rate during a note goes through silence without a jump', () => {
  const size = 128, blocks = 120, change = 60
  // A 100 Hz tone at 0.4 moves by 0.0052 from one frame to the next. The machines keep their own gain and
  // time, and no more than that may be added when one takes over from the other.
  for (const mode of ['insert', 'wet']) for (const [from, to] of [
    [{ Machine: 0 }, { Machine: 8 }], [{ Machine: 6 }, { Machine: 8 }], [{ Machine: 8 }, { Machine: 0 }],
    [{ ShellRate: 0 }, { ShellRate: 1 }], [{ ShellRate: 1 }, { ShellRate: 0 }],
  ]) {
    // A change that hits a zero of the wave hides the jump.
    for (let phase = 0; phase < 4; phase++) {
      const deck = m.createTapeDeck(rate, { mode })
      const l = new Float32Array(size), x = l.slice(), y = l.slice()
      let last = 0, jump = 0
      for (let block = 0; block < blocks; block++) {
        for (let i = 0; i < size; i++)
          l[i] = .4 * Math.sin(2 * Math.PI * (100 * (block * size + i) / rate + phase / 4))
        deck.process({ ...frame, ShellBed: 0, ...from, ...block >= change && to }, l, l, x, y)
        for (let i = 0; i < size; i++) {
          const out = x[i] + (mode === 'insert' ? l[i] : 0)
          if (block >= change - 10) jump = Math.max(jump, Math.abs(out - last))
          last = out
        }
      }
      assert.ok(jump < .0105, mode + ' ' + JSON.stringify(to) + ' jumps by ' + jump)
    }
  }
})

test('the record gain of a cassette goes over its whole range without a click', () => {
  const size = 128, change = 120
  const settings = { ...frame, ShellBed: 0, ShellModNoise: 0, ShellMemory: 0 }
  for (const [from, to] of [[24, -24], [-24, 24]]) {
    let usual = 0, most = 0
    // A change that hits a zero of the wave hides the jump.
    for (let phase = 0; phase < 4; phase++) {
      const deck = m.createTapeDeck(rate)
      const l = new Float32Array(size), x = l.slice(), y = l.slice()
      let last = 0
      for (let block = 0; block < 180; block++) {
        // Below the knee of the tape with 24 dB more as well. Bass stays longest in the low cut.
        for (let i = 0; i < size; i++)
          l[i] = .003 * Math.sin(2 * Math.PI * (100 * (block * size + i) / rate + phase / 4))
        deck.process({ ...settings, Record: block < change ? from : to }, l, l, x, y)
        for (const v of x) {
          const step = Math.abs(v - last)
          if (block >= change) most = Math.max(most, step)
          else if (block >= change - 8) usual = Math.max(usual, step)
          last = v
        }
      }
    }
    assert.ok(usual > 0 && most < 2 * usual, from + ' to ' + to + ' dB: ' + most / usual + ' times the usual step')
  }
})

test('a linked record gain changes on the tape and at replay for the same moment of the music', () => {
  const size = 128, change = 120
  // Well below the knee, so that the tape itself hardly changes the level.
  const settings = { ...frame, ShellBed: 0, ShellModNoise: 0, ShellMemory: 0 }
  for (const [from, to] of [[13, 0], [0, 13], [6, -6]]) {
    const deck = m.createTapeDeck(rate)
    const l = new Float32Array(size), x = l.slice(), y = l.slice()
    let steady = 0, loud = 0, low = Infinity
    for (let block = 0; block < 180; block++) {
      for (let i = 0; i < size; i++) l[i] = .01 * Math.sin(2 * Math.PI * 1000 * (block * size + i) / rate)
      deck.process({ ...settings, Record: block < change ? from : to }, l, l, x, y)
      const level = Math.max(...x.map(Math.abs))
      if (block === change - 1) steady = level
      if (block >= change) {
        loud = Math.max(loud, level)
        low = Math.min(low, level)
      }
    }
    assert.ok(loud < steady * 1.12 && low > steady / 1.12, from + ' to ' + to + ' dB: ' + [low / steady, loud / steady])
  }
})
