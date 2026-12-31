// Abyssal Engine against the instrument it is based on. Older songs keep their
// sound to the last bit. The new sources, delays, combs and tape are checked by
// numbers, and a drone runs over the loop point without a gap or a click.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { device } from '@waterfallmusic/sdk/devices/abyssal'
      export { recording } from '@waterfallmusic/sdk/devices/tape'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { device, recording, renderOn } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const rate = 48000
const pads = Array.from({ length: 16 }, (_, i) => recording(i + 1))
const defaults = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
const lanes = 40

/** Render `seconds` at 120 BPM, so that one bar is two seconds. */
function render(patch, seconds = 2, more = {}) {
  const n = Math.round(rate * seconds)
  const f = {
    rate, root: 440, bars: 1, length: seconds * 8, tempo: 120, channel: 1, controls: [], notes: [],
    sources: pads, left: new Float32Array(n), right: new Float32Array(n), ...more,
  }
  device.render({ ...defaults, ...patch }, f)
  return f
}

/** One steady voice or none at all, with every effect at rest. */
function plain(patch) {
  const p = { mode: 0, key: 69, octA: 0, octB: 0, blend: 0, echo: 0, tapeRoute: 0, chordRoute: 0, speed: 1 }
  for (let i = 0; i < lanes; i++) {
    p['len' + i] = 0
    if (i < 32) p['v' + i] = 0
  }
  for (let i = 0; i < 8; i++) p['a' + i] = p['b' + i] = 0
  // Drifts, shapes, tape pitch, shelves and output in the middle, filter open.
  for (const i of [8, 9, 14, 15, 17, 22, 23, 31]) p['v' + i] = 50
  return { ...p, v19: 100, v20: 100, ...patch }
}

const rms = (x, from = 0, to = x.length) => {
  let sum = 0
  for (let i = Math.floor(from); i < to; i++) sum += x[i] ** 2
  return Math.sqrt(sum / (to - from))
}
const db = x => 20 * Math.log10(x)
const largest = x => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
function step(x, from, to) {
  let most = 0
  for (let i = Math.max(1, from); i < to; i++) most = Math.max(most, Math.abs(x[i] - x[i - 1]))
  return most
}
/** Pitch from the upward crossings of zero, placed between samples. */
function pitch(x, from = rate / 2, to = x.length - rate / 4) {
  let count = -1
  let first = 0
  let last = 0
  for (let i = from; i < to; i++) {
    if (x[i - 1] >= 0 || x[i] < 0) continue
    last = i - 1 + x[i - 1] / (x[i - 1] - x[i])
    if (++count === 0) first = last
  }
  return (count * rate) / (last - first)
}
const cents = (hz, reference) => 1200 * Math.log2(hz / reference)
const near = (value, wanted, within, name) =>
  assert.ok(Math.abs(value - wanted) <= within, `${name}: ${value}, not ${wanted}`)

/** In place of the first recording: a tone burst of 10 ms, then silence. */
function burst(hz) {
  const left = new Float32Array(rate * 10)
  for (let i = 0; i < 480; i++)
    left[i] = 0.5 * Math.sin((Math.PI * i) / 480) ** 2 * Math.sin((2 * Math.PI * hz * i) / rate)
  return [{ id: 'pad-1', rate, left, right: left }]
}
/** Only the tape plays, once, at the speed of the recording. */
const tape = patch => plain({ v16: 100, rev: 0, tape: 0, key: 60, v31: 80, ...patch })

// Whole stereo buffers, recorded with the code of 9988cde201, which had none of
// the new settings.
const notes = [
  { at: 0, length: 6, note: 45, velocity: 100 },
  { at: 4, length: 8, note: 57, velocity: 70 },
  { at: 10.5, length: 2, note: 50, velocity: 120 },
]
const older = [
  ['a drone', {}, {}, '455384d375644c3da2a985fc49ab0a55100c1e59aa78f77c3a96b76bfecdc924'],
  ['the same drone under the ring', { blend: 4, v26: 60, v27: 80, chord: 4 }, {}, 'd2030d878fe6d6a83542b37203ca934187f2f5532304a8eb80e0fe96e43cb105'],
  ['keys, tape and echo', { mode: 1, blend: 2, echo: 3, returnGain: 60, v16: 90, v30: 70, len20: 24 }, { notes }, '865fb0eb01c83ffa2847a9c4ecf28d73ac0365d835e2791b8c26ab6d2a0eb0ff'],
  ['every route at 44.1 kHz', { tapeRoute: 3, chordRoute: 2, a0: 1, b1: 1, a4: 1, b5: 1, v21: 90, v24: 60, v28: 80 }, { rate: 44100 }, 'c29b80ce0c12f7a5710cb9d296793bd71dddf15f762dd5b830f51ae686ebc243'],
]
test('An older song sounds the same to the last bit', () => {
  for (const [name, patch, more, wanted] of older) {
    const { left, right } = render(patch, 2, more)
    assert.equal(createHash('sha256').update(left).update(right).digest('hex'), wanted, name)
  }
  assert.equal(device.cycle?.(defaults) ?? 1, 1)
  assert.equal(device.carries?.(defaults) ?? 0, 0)
})

test('A song leaves out what is new, and a new device and every program name it', () => {
  const added = device.dials.filter(d => d.added).map(d => d.key)
  for (const key of ['repeats', 'oscA', 'hissB', 's7', 'spin', 'stage', 'room', 'tapeIn', 'v39', 'h0_6'])
    assert.ok(added.includes(key), key)
  for (const key of ['v31', 'len31', 'g31_15', 'chord', 'blend', 'key']) assert.ok(!added.includes(key), key)
  for (const { name, patch } of device.presets) for (const key of added) assert.ok(key in patch, name + ' ' + key)
  assert.ok(device.start.oscB && !device.start.oscA, 'recordings against oscillators')
  // A file writes numbers. The packed curves have to survive that.
  for (const d of device.dials) assert.ok(Number.isSafeInteger(d.max), d.key)
})

test('Oscillators follow the tuning and both ranges of the drift', () => {
  const tone = patch => pitch(render(plain({ v0: 60, oscA: 1, ...patch })).left)
  near(cents(tone({ s0: 7, f0: 20 }), 440), 720, 0.1, 'seven semitones and 20 cents')
  for (const [fader, semitones] of [[0, -48], [37, -12], [50, 0], [75, 24]])
    near(cents(tone({ a0: 1, rangeA: 1, v8: fader }), 440), 100 * semitones, 0.5, 'drift at ' + fader)
  for (const rangeA of [0, 1]) near(cents(tone({ a0: 2, rangeA, v8: 100 }), 440), 100, 0.5, 'fine drift')
  // The recordings average -28.6 dB at this place of the fader.
  near(db(rms(render(plain({ v0: 60, oscA: 1 })).left, rate / 2)), -28.6, 1, 'level')
  assert.ok(rms(render(plain({ v10: 60, oscA: 1 })).left, rate / 2) > 0.001, 'noise')
})

test('Spin as two delays puts the sides where the faders say', () => {
  const { left, right } = render(tape({ spin: 1, v24: 30, v25: 45, v36: 100, v37: 50 }), 2, { sources: burst(1000) })
  // The burst takes 1.2 ms to rise this far.
  const start = x => (1000 * x.findIndex(v => Math.abs(v) > 0.02)) / rate - 1.2
  near(start(left), 305, 0.5, 'left, 300 ms and 5 more')
  near(start(right), 450, 0.5, 'right')
})

test('Six combs ring as long as the reference says', () => {
  // Seconds to -60 dB at C3, for the unison chord and the damping fully open.
  for (const [ring, wanted, from, to] of [[40, 0.168, 0.1, 0.2], [50, 0.358, 0.1, 0.35], [80, 1.6, 0.25, 1.4]]) {
    const { left } = render(tape({ key: 48, chord: 18, v26: 100, v27: ring }), 2, { sources: burst(130.8) })
    const level = at => db(rms(left, at * rate, (at + 0.1) * rate))
    near((-60 * (to - from)) / (level(to) - level(from)) / wanted, 1, 0.12, 'Ring ' + ring)
  }
})

test('The tape turns round through a stop, without a click', () => {
  const left = new Float32Array(rate * 4).map((_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate))
  const sources = [{ id: 'pad-1', rate, left, right: left }]
  // A fader that sweeps from full reverse to full speed and back in two seconds.
  const sweep = Object.fromEntries(Array.from({ length: 16 }, (_, k) => ['g39_' + k, Math.round(50 - 50 * Math.cos((Math.PI * k) / 8))]))
  const play = patch => render(tape({ tape: 0, ...patch }), 2, { sources }).left
  near(pitch(play({ v39: 75, len39: 0 })) / pitch(play({ v39: 100 })), 0.5, 0.002, 'half speed')
  const swept = play({ ...sweep, len39: 16 })
  assert.ok(rms(swept, 0.2 * rate, 0.4 * rate) > 0.001)
  const clean = 2 * Math.sin((Math.PI * 440) / rate) * largest(swept)
  assert.ok(step(swept, 0, swept.length) < 1.15 * clean, 'the steepest place of a clean tone')
})

test('A faded blend passes through the five fixed ones', () => {
  const both = { v0: 60, v4: 60, oscA: 1, oscB: 1, key: 57, s4: 7 }
  for (const blend of [0, 1, 2, 3, 4]) {
    const fixed = rms(render(plain({ ...both, blend })).left, rate / 2)
    const faded = rms(render(plain({ ...both, blend: 5, v34: 25 * blend })).left, rate / 2)
    near(db(faded / fixed), 0, 0.1, 'blend ' + blend)
  }
})

test('Every loop of the older programs comes round before the pass ends', () => {
  let loops = 0
  let cut = 0
  for (const { patch } of device.presets.slice(0, 12)) {
    const bars = device.cycle(patch)
    for (let i = 0; i < 32; i++) {
      if (!patch['len' + i]) continue
      // Sixteenths of one turn. The rate choices are 1/2, 1, 2 and 4.
      const turn = (patch['len' + i] * 2) / 2 ** patch.speed
      loops++
      if (turn > 16) cut++
      assert.ok(turn <= 16 * bars, 'fader ' + i)
    }
  }
  assert.deepEqual([loops, cut], [86, 45])
})

test('Every program stays below full scale and ends in silence when it restarts', () => {
  for (const { name, patch } of device.presets) {
    const { left, right } = render({ ...patch, repeats: 0 }, 2)
    for (const side of [left, right]) {
      assert.ok(side.every(x => Math.abs(x) < 1), name)
      assert.equal(Math.abs(side.at(-1)), 0, name)
    }
    assert.ok(rms(left) > 0.005, name)
  }
})

/** What is heard: the first pass, the repeating one and a second of the next. */
function loop(patch) {
  const p = { ...defaults, ...patch }
  const bars = device.cycle(p)
  const size = 2 * bars * rate
  const blank = () => ({ left: new Float32Array(size), right: new Float32Array(size) })
  const first = blank()
  const f = {
    rate, root: 440, bars, length: 16 * bars, tempo: 120, channel: 1, controls: [], notes: [], loop: true,
    sources: pads, ...blank(),
  }
  const seconds = device.carries(p)
  if (seconds) renderOn(device, p, f, first, seconds)
  else {
    device.render(p, f)
    for (const side of ['left', 'right']) first[side].set(f[side])
  }
  const sides = ['left', 'right'].map(side => Float32Array.from([...first[side], ...f[side], ...f[side].subarray(0, rate)]))
  // 4 ms around a loop point against the second around it, both sides together.
  const level = (at, reach) => Math.hypot(...sides.map(x => rms(x, at - reach, at + reach)))
  return { size, sides, dips: [size, 2 * size].map(at => db(level(at, 96) / level(at, rate / 2))) }
}

test('A drone runs on over the loop point without a gap or a click', () => {
  for (const patch of [device.start, { ...device.presets[0].patch, repeats: 1 }]) {
    // The fault itself: each restart falls to nothing over 6 ms and comes back.
    for (const dip of loop({ ...patch, repeats: 0 }).dips) assert.ok(dip < -15, 'restart ' + dip)
    const { size, sides, dips } = loop(patch)
    for (const dip of dips) assert.ok(dip > -4, 'gap ' + dip)
    for (const x of sides) {
      assert.ok(x.every(v => Math.abs(v) < 1))
      const usual = step(x, size + 4800, 2 * size - 12000)
      for (const at of [size, 2 * size]) assert.ok(step(x, at - 50, at + 50) <= 1.05 * usual, 'click')
    }
  }
})
