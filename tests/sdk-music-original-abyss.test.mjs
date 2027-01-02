// Abyssal Engine against the instrument it is based on. The sources, delays,
// combs and tape are checked by numbers, and a drone runs over the loop point
// without a gap or a click. The panel is drawn in jsdom, to compare what it
// shows with what sounds.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { moveFader, pressFader } from './fixtures/abyssal-fader.mjs'
import { still } from './music-devices/abyssal-still.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { device, silentKeys } from '@waterfallmusic/sdk/devices/abyssal'
      export { recording } from '@waterfallmusic/sdk/devices/tape'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const { device, silentKeys, recording, renderOn } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const rate = 48000
const pads = Array.from({ length: 16 }, (_, i) => recording(i + 1))
const defaults = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
const lanes = 40

const stereo = n => ({
  left: new Float32Array(n),
  right: new Float32Array(n),
})

/** Render `seconds` once, by default at 120 BPM, so that one bar is two seconds. */
function render(patch, seconds = 2, more = {}) {
  const f = {
    rate,
    root: 440,
    bars: 1,
    tempo: 120,
    channel: 1,
    controls: [],
    notes: [],
    sources: pads,
    ...more,
  }
  Object.assign(f, { length: (seconds * f.tempo) / 15 }, stereo(Math.round(f.rate * seconds)), more)
  device.render({ ...defaults, ...patch }, f)
  return f
}

/** What a loop plays, as the host renders it: the pass that opens and the one
 * that repeats. A bar has `length` sixteenths. */
function passes(patch, { length = 16, ...more } = {}) {
  const p = { ...defaults, ...patch }
  const bars = device.cycle(p, length)
  const f = {
    rate,
    root: 440,
    bars,
    length: length * bars,
    tempo: 120,
    channel: 1,
    controls: [],
    notes: [],
    loop: true,
    sources: pads,
    ...more,
  }
  const size = (f.length * 15 * f.rate) / f.tempo
  const first = stereo(Math.round(size))
  Object.assign(f, stereo(Math.ceil(size - 1e-6)))
  const seconds = device.carries(p)
  if (seconds) renderOn(device, p, f, first, seconds)
  else {
    device.render(p, f)
    for (const side of ['left', 'right']) first[side].set(f[side].subarray(0, first[side].length))
  }
  return { first, repeat: f, bars }
}

/** One steady voice or none at all, with every effect at rest. */
function plain(patch) {
  const p = {
    ...still,
    mode: 0,
    key: 69,
    octA: 0,
    octB: 0,
    echo: 0,
    tapeRoute: 0,
    chordRoute: 0,
    speed: 1,
  }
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

/** A fader loop of 16 points. */
const motion = (i, length, points) => ({
  ['len' + i]: length,
  ...Object.fromEntries(
    Array.from({ length: 16 }, (_, k) => ['g' + i + '_' + k, points[k] ?? points.at(-1)]),
  ),
})

/** In place of the first recording: a tone burst of 10 ms, then silence. */
function burst(hz) {
  const left = new Float32Array(rate * 10)
  for (let i = 0; i < 480; i++)
    left[i] = 0.5 * Math.sin((Math.PI * i) / 480) ** 2 * Math.sin((2 * Math.PI * hz * i) / rate)
  return [{ id: 'pad-1', rate, left, right: left }]
}
/** Only the tape plays, once, at the speed of the recording. */
const tape = patch => plain({ v16: 100, rev: 0, tape: 0, key: 60, v31: 80, ...patch })

const hash = ({ left, right }) => createHash('sha256').update(left).update(right).digest('hex')
const notes = [
  { at: 0, length: 6, note: 45, velocity: 100 },
  { at: 4, length: 8, note: 57, velocity: 70 },
  { at: 10.5, length: 2, note: 50, velocity: 120 },
]
test('A new device plays recordings against oscillators, and every program names every setting', () => {
  assert.ok(defaults.oscB && !defaults.oscA)
  assert.equal(device.cycle(defaults), 4, 'four bars')
  // A program that left one out would get the value of the opening program.
  for (const { name, patch } of device.presets)
    for (const { key } of device.dials) assert.ok(key in patch, name + ' ' + key)
  // A file writes numbers. The packed curves have to survive that.
  for (const d of device.dials) assert.ok(Number.isSafeInteger(d.max), d.key)
})

test('Oscillators follow the tuning and both ranges of the drift', () => {
  const tone = patch => pitch(render(plain({ v0: 60, oscA: 1, ...patch })).left)
  near(cents(tone({ s0: 7, f0: 20 }), 440), 720, 0.1, 'seven semitones and 20 cents')
  for (const [fader, semitones] of [
    [0, -48],
    [37, -12],
    [50, 0],
    [75, 24],
  ])
    near(cents(tone({ a0: 1, rangeA: 1, v8: fader }), 440), 100 * semitones, 0.5, 'drift at ' + fader)
  for (const rangeA of [0, 1]) near(cents(tone({ a0: 2, rangeA, v8: 100 }), 440), 100, 0.5, 'fine drift')
  // The recordings average -28.6 dB at this place of the fader.
  near(db(rms(render(plain({ v0: 60, oscA: 1 })).left, rate / 2)), -28.6, 1, 'level')
  assert.ok(rms(render(plain({ v10: 60, oscA: 1 })).left, rate / 2) > 0.001, 'noise')
})

test('Spin as two delays puts the sides where the faders say', () => {
  const { left, right } = render(tape({ spin: 1, v24: 30, v25: 45, v36: 100, v37: 50 }), 2, {
    sources: burst(1000),
  })
  // The burst takes 1.2 ms to rise this far.
  const start = x => (1000 * x.findIndex(v => Math.abs(v) > 0.02)) / rate - 1.2
  near(start(left), 305, 0.5, 'left, 300 ms and 5 more')
  near(start(right), 450, 0.5, 'right')
})

test('A bar shorter than the two delays still repeats their sound, on both sides', () => {
  const voice = plain({
    v0: 60,
    oscA: 1,
    spin: 1,
    v24: 100,
    v25: 100,
    v36: 100,
    v37: 50,
    repeats: 1,
  })
  // The longest time counts, wherever its fader is moving, and 5 ms on the left.
  const moving = { ...voice, v24: 0, ...motion(24, 4, [0, 100, 0]), v25: 0 }
  for (const patch of [voice, moving])
    assert.ok(device.settles({ ...defaults, ...patch }, { tempo: 300 }) >= 1.005)
  assert.ok(device.settles({ ...defaults, ...voice, spin: 0 }, { tempo: 300 }) < 0.4, 'a pan needs no wait')
  for (const patch of [voice, moving, { v24: 100, v25: 100 }])
    for (const length of [16, 8, 4, 1]) {
      const { repeat } = passes(patch, { tempo: 300, length })
      const where = length + ' steps'
      for (const side of [repeat.left, repeat.right]) assert.ok(rms(side) > 0.001, where + ' ' + rms(side))
    }
  // One note, 0.1 s before the end of a bar of 0.8 s, comes out a second later.
  const note = [{ at: 14, length: 1, note: 69, velocity: 127 }]
  const { repeat } = passes({ ...voice, mode: 1 }, { tempo: 300, notes: note })
  assert.ok(rms(repeat.right, 0.1 * rate, 0.15 * rate) > 0.01)
  assert.ok(rms(repeat.right, 0.4 * rate, 0.55 * rate) < 1e-4)
})

test('Ring modulation and drive leave no DC, and the bass stays', () => {
  // Two banks at one pitch multiply to a constant and an octave.
  const ring = plain({
    v1: 100,
    v4: 100,
    oscA: 1,
    oscB: 1,
    s1: 0,
    s4: 0,
    key: 45,
    blend: 4,
    stage: 1,
    fmix: 0,
    v35: 0,
    v22: 100,
    v31: 100,
    repeats: 1,
  })
  const loud = { ...ring, spin: 1, v24: 0, v25: 0, v36: 0, v37: 0 }
  const pulse = plain({
    v0: 100,
    oscA: 1,
    w0: 2,
    v14: 100,
    v30: 100,
    v31: 100,
    key: 45,
    repeats: 1,
  })
  // The last guard bends the pulse a little again, by 1% of full scale at most.
  for (const [patch, most] of [
    [ring, 1e-4],
    [loud, 1e-4],
    [pulse, 0.01],
  ])
    for (const rate of [44100, 48000, 96000]) {
      const { repeat } = passes(patch, { rate })
      for (const x of [repeat.left, repeat.right]) {
        const mean = x.reduce((sum, v) => sum + v, 0) / x.length
        assert.ok(Math.abs(mean) < most, `${mean} at ${rate}`)
        assert.ok(rms(x) > 0.1)
      }
    }
  const level = key => db(rms(render(plain({ v0: 60, oscA: 1, key }), 2).left, rate / 2, 1.5 * rate))
  // 41.2 Hz and 32.7 Hz against 440 Hz.
  for (const key of [28, 24]) near(level(key) - level(69), 0, 0.3, 'key ' + key)
})

test('Abyssal Engine centers the bass that repeats after the host join', () => {
  const bass = plain({
    v0: 100,
    oscA: 1,
    w0: 2,
    s0: 0,
    v14: 0,
    v30: 100,
    v31: 100,
    key: 24,
    repeats: 1,
    stage: 1,
    fmix: 0,
  })
  for (const rate of [44100, 48000, 96000]) {
    for (const tempo of [300, 277]) {
      const { first, repeat } = passes(bass, { length: 1, tempo, rate })
      for (const side of ['left', 'right']) {
        const x = repeat[side]
        const mean = x.reduce((sum, v) => sum + v, 0) / x.length
        assert.ok(Math.abs(mean) < 1e-5, rate + ' Hz mean ' + mean)
        assert.ok(largest(x) < 1 && rms(x) > 0.1)
        for (const before of [first[side], x])
          assert.ok(Math.abs(x[0] - before.at(-1)) <= 1.05 * step(x, 1, x.length), 'click at ' + tempo)
      }
    }
  }
})

test('Abyssal Engine waits for the first key when centering a loop', () => {
  const bass = plain({ mode: 1, v0: 100, oscA: 1, w0: 2, stage: 1, fmix: 0 })
  // At 300 BPM one step is 50 ms. The last step falls inside the host join.
  for (const repeats of [0, 1]) {
    for (const at of [8, 15]) {
      const notes = [{ at, note: 24, length: 1, velocity: 127 }]
      const { first, repeat } = passes({ ...bass, repeats }, { tempo: 300, notes })
      for (const side of ['left', 'right']) {
        const x = repeat[side]
        assert.equal(largest(first[side].subarray(0, (rate * at) / 20)), 0)
        assert.ok(rms(x) > 0.001)
        assert.ok(Math.abs(x.reduce((sum, v) => sum + v, 0) / x.length) < 1e-5)
      }
    }
  }
})

test('Six combs ring as long as the reference says', () => {
  // Seconds to -60 dB at C3, for the unison chord and the damping fully open.
  for (const [ring, wanted, from, to] of [
    [40, 0.168, 0.1, 0.2],
    [50, 0.358, 0.1, 0.35],
    [80, 1.6, 0.25, 1.4],
  ]) {
    const { left } = render(tape({ key: 48, chord: 18, v26: 100, v27: ring }), 2, { sources: burst(130.8) })
    const level = at => db(rms(left, at * rate, (at + 0.1) * rate))
    // The combs beat against each other, so take the slope of a line through a
    // level every 50 ms instead of two of them.
    const times = Array.from({ length: Math.round((to - from) * 20) + 1 }, (_, k) => from + k / 20)
    const middle = (from + to) / 2
    const slope =
      times.reduce((sum, at) => sum + (at - middle) * level(at), 0) /
      times.reduce((sum, at) => sum + (at - middle) ** 2, 0)
    near(-60 / slope / wanted, 1, 0.12, 'Ring ' + ring)
  }
})

test('The tape turns round through a stop, without a click', () => {
  const left = new Float32Array(rate * 4).map((_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate))
  const sources = [{ id: 'pad-1', rate, left, right: left }]
  // A fader that sweeps from full reverse to full speed and back in two seconds.
  const sweep = Object.fromEntries(
    Array.from({ length: 16 }, (_, k) => ['g39_' + k, Math.round(50 - 50 * Math.cos((Math.PI * k) / 8))]),
  )
  const play = patch => render(tape({ tape: 0, ...patch }), 2, { sources }).left
  near(pitch(play({ v39: 75, len39: 0 })) / pitch(play({ v39: 100 })), 0.5, 0.002, 'half speed')
  // A saw that rises slowly and drops fast shows which way the tape runs.
  const saw = new Float32Array(rate * 4).map((_, i) => ((i / 480) % 1) - 0.5)
  const rising = v39 => {
    const x = render(tape({ tape: 0, v39 }), 1, {
      sources: [{ id: 'pad-1', rate, left: saw, right: saw }],
    }).left
    let up = 0
    for (let i = rate / 2; i < 0.9 * rate; i++) up += Math.sign(x[i] - x[i - 1])
    return up / (0.4 * rate)
  }
  for (const [fader, way] of [
    [100, 1],
    [75, 1],
    [25, -1],
    [0, -1],
  ])
    assert.ok(way * rising(fader) > 0.7, 'direction at ' + fader + ' ' + rising(fader))
  const swept = play({ ...sweep, len39: 16 })
  assert.ok(rms(swept, 0.2 * rate, 0.4 * rate) > 0.001)
  const clean = 2 * Math.sin((Math.PI * 440) / rate) * largest(swept)
  assert.ok(step(swept, 0, swept.length) < 1.15 * clean, 'the steepest place of a clean tone')
})

test('A tape that stands still from the start makes no sound at all', () => {
  const glass = { tape: 7, v18: 80, v19: 100, v31: 100, v39: 50 }
  for (const sources of [
    pads,
    pads.map(p => ({
      ...p,
      left: p.left.map(() => 0.5),
      right: p.right.map(() => 0.5),
    })),
  ])
    for (const rate of [44100, 48000, 96000]) {
      const { left, right } = render(tape(glass), 1, { sources, rate })
      assert.ok(largest(left) < 1e-5 && largest(right) < 1e-5, `${largest(left)} at ${rate}`)
      assert.ok(largest(render(tape({ ...glass, v39: 100 }), 1, { sources, rate }).left) > 0.01)
    }
})

test('Output glides between its readings', () => {
  // From silence to full and back sixteen times in one sixteenth of 125 ms.
  const patch = plain({
    v0: 100,
    oscA: 1,
    key: 45,
    ...motion(
      31,
      1,
      Array.from({ length: 16 }, (_, k) => 100 * (k & 1)),
    ),
  })
  for (const rate of [44100, 48000, 96000]) {
    const { left } = render(patch, 1, { rate })
    // The steepest place of a clean 110 Hz at this peak, and of the slowest fade
    // that goes all the way in 1/128 s.
    const clean = 2 * Math.sin((Math.PI * 110) / rate) * largest(left)
    const fade = (Math.PI / 2) * (128 / rate) * largest(left)
    const steepest = step(left, 0, left.length)
    assert.ok(steepest < clean + fade, `${steepest} at ${rate}, a clean fade ${clean + fade}`)
  }
})

/** What a sound holds above 4 kHz: a high-pass of 48 dB an octave, and the
 * first tenth of a second left out while it settles, like the last, where a
 * closed pass fades away. */
function treble(x) {
  const g = Math.tan((Math.PI * 4000) / rate)
  const y = Float64Array.from(x)
  // The four sections of a Butterworth filter, by their damping.
  for (const k of [1.9616, 1.6629, 1.1111, 0.3902]) {
    let band = 0
    let low = 0
    for (let i = 0; i < y.length; i++) {
      const high = (y[i] - low - (g + k) * band) / (1 + g * (g + k))
      const middle = band + g * high
      const bottom = low + g * middle
      band = middle + g * high
      low = bottom + g * middle
      y[i] = high
    }
  }
  return y.subarray(rate / 10, -rate / 10)
}
/** A fader that runs between 20 and 80 percent and back, eight times a turn. */
const zigzag = (i, length) =>
  motion(
    i,
    length,
    Array.from({ length: 16 }, (_, k) => (k & 1 ? 20 : 80)),
  )

test('A fader on the move leaves no staircase in the sound', () => {
  // One low sine of 110 Hz, so that all there is above 4 kHz comes from the
  // fader. At 4× a loop of two sixteenths turns 16 times a second, and a value
  // put in once a block would be a staircase there, 1500 steps a second.
  const sine = { oscA: 1, key: 45, v0: 60, speed: 3 }
  const ring = { chord: 3, v26: 60, v27: 40 }
  const comb = { chord: 10, v26: 60, v27: 40 }
  const hard = { stage: 1, v20: 60, v30: 30 }
  const faders = [
    // Name, fader, settings, and how far below the sound its highest peak stays.
    ['Bass', 22, {}, 42],
    ['Air', 23, {}, 65],
    ['Drive', 30, {}, 45],
    ['Driven mix', 35, { v30: 50 }, 50],
    ['Hard bass', 22, hard, 30],
    ['Hard air', 23, hard, 50],
    ['Hard drive', 30, hard, 40],
    ['Hard mix', 35, hard, 50],
    ['Pan depth', 25, { v24: 40 }, 45],
    ['Chord', 26, ring, 45],
    ['Comb chord', 26, comb, 50],
    ['Comb ring', 27, comb, 40],
    ['Comb tone', 38, { ...comb, chord: 5, v26: 100 }, 50],
    ['Plate', 28, { v28: 60, v29: 40 }, 45],
    ['Plate decay', 29, { v28: 60, v29: 40 }, 55],
    ['Room', 28, { room: 3, v28: 60, v29: 40 }, 35],
    ['Room decay', 29, { room: 3, v28: 60, v29: 40 }, 40],
    ['Regen', 37, { spin: 1, v24: 20, v25: 30 }, 40],
  ]
  for (const [name, i, patch, room] of faders) {
    const { left } = render(plain({ ...sine, ...patch, ...zigzag(i, 2) }), 1)
    const gap = db(rms(left, rate / 2) / largest(treble(left)))
    assert.ok(gap > room, `${name}: ${gap.toFixed(1)} dB below the sound, not ${room}`)
  }
})

test('A delay that jumps to a new time fades over, without a chirp', () => {
  // Time L falls from 80 to 10 percent of a second and comes back, twice in two
  // seconds. A head that raced there would pass 50 samples at a time.
  const points = [80, 80, 80, 80, 10, 10, 10, 10, 80, 80, 80, 80, 10, 10, 10, 10]
  const play = patch => render(plain({ oscA: 1, key: 69, v0: 60, ...patch }), 2).left
  const jumping = play({ spin: 1, v25: 30, ...motion(24, 8, points) })
  const still = play({ spin: 1, v25: 30, v24: 80 })
  const gap = x => db(rms(x, rate) / largest(treble(x).subarray(0.9 * rate)))
  assert.ok(gap(still) > 90, 'at rest ' + gap(still))
  // 3 dB louder than the whole sound before the heads could jump.
  assert.ok(gap(jumping) > 35, 'jumping ' + gap(jumping))
  // A chord of combs 48 semitones down has delays of up to half a second. A
  // drift of four octaves in steps moves all six at once.
  const combs = play({
    ...{ key: 57, chord: 14, v26: 100, v27: 50, chordRoute: 1, rangeA: 1, glideA: 0 },
    ...motion(8, 8, points),
  })
  assert.ok(gap(combs) > 20, 'combs ' + gap(combs))
  // A small move still bends the pitch. Time L grows by 140 ms in a second, so
  // the head hears 0.86 seconds of sound in one.
  const bent = play({ spin: 1, v25: 30, ...motion(24, 64, [20, 27, 34, 41, 48, 55, 62, 69]) })
  near(cents(pitch(bent, rate, 1.9 * rate), 440), 1200 * Math.log2(0.86), 6, 'bend in cents')
})

test('A delay time that runs away keeps the sound of the note', () => {
  // At 4× Time L crosses half a second in a quarter of one, up or down. A head
  // that ran along with it heard the same sample again and again: silence.
  const up = [20, 27, 34, 41, 48, 55, 62, 69]
  for (const points of [up, [...up].reverse()]) {
    const patch = { oscA: 1, key: 69, v0: 80, spin: 1, v25: 30 }
    const still = render(plain({ ...patch, v24: 30 }), 2).left
    const { left } = render(plain({ ...patch, speed: 3, ...motion(24, 16, [...points, ...points]) }), 2)
    let quietest = Infinity
    const window = rate / 50
    for (let at = rate; at < 1.9 * rate; at += window / 8) quietest = Math.min(quietest, rms(left, at, at + window))
    const fall = db(rms(still, rate) / quietest)
    // Two places a fade apart may cancel in its middle, which costs 3 dB here.
    assert.ok(fall < 6, `20 ms fall by ${fall.toFixed(1)} dB`)
  }
})

test('A new key bends a ringing chord without a tick', () => {
  // The same chord rings on while the key goes up by two octaves.
  const notes = [
    { at: 0, length: 12, note: 40, velocity: 100 },
    { at: 8, length: 8, note: 64, velocity: 100 },
  ]
  const { left } = render(plain({ oscA: 1, mode: 1, v0: 60, v26: 80, v27: 60, chord: 3 }), 2, { notes })
  const change = rate
  const tick = largest(treble(left).subarray(change - rate / 10 - 50, change - rate / 10 + 500))
  const gap = db(rms(left, change - 4800, change) / tick)
  assert.ok(gap > 50, 'below the chord by ' + gap)
  // The chord does arrive: its root is now two octaves up.
  assert.ok(rms(left, 1.5 * rate) > 0.01)
})

/** The largest step from one sample to the next. */
const steepest = x => {
  let most = 0
  for (let i = 1; i < x.length; i++) most = Math.max(most, Math.abs(x[i] - x[i - 1]))
  return most
}

test('A pulse keeps its rounded edges while Shape moves', () => {
  // An edge is rounded over two samples, so one sample takes 3/4 of it at most.
  // A width that moves in steps, or as fast as the phase, would take it whole.
  const pulse = { oscA: 1, v0: 60, w0: 2 }
  for (const w0 of [2, 3])
    for (const key of [21, 45, 69]) {
      const play = patch => render(plain({ ...pulse, w0, key, ...patch }), 2).left.subarray(rate / 20, -rate / 20)
      const points = Array.from({ length: 16 }, (_, k) => (k & 1 ? 100 : 40))
      const share = steepest(play(motion(14, 1, points))) / steepest(play({ v14: 30 }))
      assert.ok(share < 1.1, `wave ${w0}, key ${key}: ${share.toFixed(2)} times the edge at rest`)
    }
})

test('A high note over a held low one does not flip a narrow pulse', () => {
  // The narrowest pulse lasts two samples, which is more of a turn for a high
  // note. At 0.125 seconds the phase is just past the narrow pulse of note 41.
  // Widened at once for note 91, the pulse would catch up with it and tick.
  const held = { note: 41, at: 0, length: 3, velocity: 127 }
  const high = { note: 91, at: 1, length: 2, velocity: 127 }
  const { left } = render(plain({ oscA: 1, mode: 1, v0: 100, v14: 100, w0: 2 }), 0.25, { notes: [held, high] })
  const change = rate / 8
  const tick = steepest(left.subarray(change - 2, change + 8))
  assert.ok(tick < 0.01, 'a step of ' + tick)
})

test('A key that cuts a block short does not rush a fader', () => {
  // The Bass fader races at 4×. A second key starts shortly before the next block
  // would, so the block between is 1 to 31 samples long. Each length is tried at
  // several places of the fader, and one sine of 110 Hz moves 0.02 a sample.
  const fast = { oscA: 1, mode: 1, key: 45, v0: 80, stage: 1, fmix: 0, speed: 3, ...motion(22, 1, [100, 0]) }
  const step = 3600 // samples in a sixteenth at 200 BPM
  for (const short of [1, 2, 8, 31])
    for (let at = 5120; at < 14400; at += 32 * 29) {
      const key = frame => ({ at: frame / step, length: 9, note: 45, velocity: 127 })
      const notes = [key(0), key(at + 32 - short), key(at + 32)]
      const { left } = render(plain({ ...fast }), 0.32, { tempo: 200, notes })
      const jump = steepest(left.subarray(at - 8, at + 100))
      assert.ok(jump < 0.05, `${short} samples at ${at}: a step of ${jump.toFixed(3)}`)
    }
})

test('A key that goes up under a newer one changes nothing', () => {
  // Bass races at 4×, so a reading of the fader at any other time than every 32
  // samples gives another value. All places in a block are tried.
  const points = Array.from({ length: 16 }, (_, k) => (k & 1 ? 0 : 100))
  const fast = { oscA: 1, mode: 1, v0: 80, stage: 1, fmix: 0, speed: 3, ...motion(22, 1, points) }
  const tempo = 176
  const step = (15 * rate) / tempo
  const play = frame => {
    const covered = { at: 0, length: frame / step, note: 40, velocity: 127 }
    const newer = { at: 0.5, length: 32, note: 45, velocity: 127 }
    return render(plain(fast), 0.88, { tempo, notes: [covered, newer] }).left
  }
  const held = play(32 * step)
  for (let i = 0; i < 32; i++) {
    const same = play(36800 + i).every((x, j) => x === held[j])
    assert.ok(same, 'released at ' + i)
  }
})

test('A ringing chord is as loud after a long way up as after a short one', () => {
  // The second key is too soft to add much, so this is the first one ringing on.
  const after = note => {
    const notes = [
      { at: 0, length: 12, note: 45, velocity: 127 },
      { at: 8, length: 8, note, velocity: 1 },
    ]
    const patch = { oscA: 1, mode: 1, v0: 80, chord: 3, v26: 100, v27: 100 }
    return rms(render(plain(patch), 1.5, { notes }).left, 1.2 * rate, 1.4 * rate)
  }
  const near64 = after(64)
  for (const note of [96, 108, 120, 127]) near(db(after(note) / near64), 0, 1, 'note ' + note)
})

test('A faded blend passes through the five fixed ones', () => {
  const both = { v0: 60, v4: 60, oscA: 1, oscB: 1, key: 57, s4: 7 }
  for (const blend of [0, 1, 2, 3, 4]) {
    const fixed = rms(render(plain({ ...both, blend })).left, rate / 2)
    const faded = rms(render(plain({ ...both, blend: 5, v34: 25 * blend })).left, rate / 2)
    near(db(faded / fixed), 0, 0.1, 'blend ' + blend)
  }
})

// One copy of lit for all panels, bound to the document that asks for it.
const lit = await build({
  stdin: {
    contents: "export { html, svg, render } from 'lit'",
    resolveDir: resolve('examples/mixer'),
  },
  format: 'iife',
  globalName: 'lit',
  bundle: true,
  write: false,
})
const templates = new Script(lit.outputFiles[0].text + '\nlit')
const nodeAbort = globalThis.AbortController

/** The panel of a channel as the host draws it. A tick below zero is a stopped song. */
function panel(t, patch, score = {}) {
  const dom = new JSDOM('<main></main>', { runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const { html, svg, render: draw } = templates.runInContext(dom.getInternalVMContext())
  const root = dom.window.document.querySelector('main')
  // A stroke ends by a signal, which jsdom only takes from its own window.
  globalThis.AbortController = dom.window.AbortController
  t.after(() => {
    globalThis.AbortController = nodeAbort
  })
  const state = {
    channel: 1,
    tick: -1,
    tempo: 120,
    length: 16,
    bars: 1,
    notes: [],
    controls: [],
    ...score,
    patch: { ...defaults, ...patch },
  }
  const edits = []
  const change = (values, expected) => {
    if (expected && Object.entries(expected).some(([k, v]) => state.patch[k] !== v)) return
    edits.push(values)
    paint(values)
  }
  function paint(values = {}, next = {}) {
    Object.assign(state, next, { patch: { ...state.patch, ...values } })
    draw(device.face({ ...state, html, svg, change, now: () => state.tick }), root)
  }
  paint()
  const find = selector => root.querySelector(selector)
  const button = name => [...root.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(name))
  /** Draw across a control with the mouse: [ms, x, y], both from 0 to 1. */
  const drag = (target, path) => {
    target.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 1000,
      height: 1000,
    })
    target.setPointerCapture = target.releasePointerCapture = () => {}
    target.hasPointerCapture = () => false
    path.forEach(([ms, x, y], k) => {
      const send = type => {
        const event = new dom.window.MouseEvent(type, {
          clientX: 1000 * x,
          clientY: 1000 * y,
          button: 0,
          bubbles: true,
        })
        Object.assign(event, { pointerId: 3, isPrimary: true })
        Object.defineProperty(event, 'timeStamp', { value: 5000 + ms })
        target.dispatchEvent(event)
      }
      if (!k) send('pointerdown')
      else send('pointermove')
      if (k === path.length - 1) send('pointerup')
    })
  }
  const key = (target, name) =>
    target.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: name, bubbles: true }))
  const pick = (target, value) => {
    target.value = value
    target.dispatchEvent(new dom.window.Event('change', { bubbles: true }))
  }
  /** What the strip of a fader reads now, 0 to 100. */
  const reading = i => Number(find(`.ab-strip-lane[data-lane="${i}"] input`).value)
  return { state, edits, paint, find, button, drag, key, pick, reading }
}

test('The opening, the repeat, one closed pass and the panel move together', t => {
  // Three bars of a fader, high at first.
  const patch = plain({
    v0: 60,
    oscA: 1,
    repeats: 1,
    lane: 31,
    ...motion(31, 48, [100, 100, 100, 80, 60, 40, 20, 0, 0, 30]),
  })
  const { first, repeat, bars } = passes(patch)
  assert.equal(bars, 4, 'three bars fit into four')
  const closed = render(patch, 8, { bars })
  const full = render({ ...patch, len31: 0, v31: 100 }, 8, { bars })
  const ui = panel(t, patch, { bars, length: 16 * bars })
  const window = tick => [(tick - 0.2) * 6000, (tick + 0.2) * 6000]
  for (const tick of [0.3, 1, 5, 10, 14, 17, 26, 40, 47, 55, 60, 63]) {
    ui.paint({}, { tick })
    const wanted = ui.reading(31) / 100
    for (const [name, x] of Object.entries({ first, repeat, closed }))
      near(rms(x.left, ...window(tick)) / rms(full.left, ...window(tick)), wanted, 0.03, name + ' at ' + tick)
  }
})

test('The panel follows the pass of its own channel in a longer song', t => {
  // Twelve sixteenths in a bar of sixteen, so the phase tells the bars apart.
  const patch = plain({
    v0: 60,
    oscA: 1,
    repeats: 1,
    lane: 31,
    ...motion(
      31,
      12,
      Array.from({ length: 16 }, (_, k) => 6 * k),
    ),
  })
  const player = new EventTarget()
  // The desk says which pass it plays. The sound itself can come from a worker. Here
  // the song has one pass, and the last value is its length in sample frames.
  const plays = ({ bars, length }, player) => {
    const score = { channel: 5, bars, length, tempo: 120, rate: 48000, player }
    device.panelClock({ ...defaults, ...patch }, score, length * 6000)
  }
  plays({ bars: 1, length: 16 }, player)
  const ui = panel(t, patch, { channel: 5, player, tick: 4 })
  const alone = ui.reading(31)
  const head = ui.find('.ab-motion-head').style.left
  // Another channel makes the song four bars long.
  ui.paint({}, { length: 64, bars: 4, tick: 20 })
  assert.equal(ui.reading(31), alone)
  assert.equal(ui.find('.ab-motion-head').style.left, head)
  ui.button('Restart').click()
  assert.equal(ui.state.patch.from, 4)
  // An export of the whole song on that channel has another player and does not change the pass.
  const whole = { bars: 4, length: 64 }
  plays(whole, new EventTarget())
  ui.paint({ from: 0 })
  assert.equal(ui.reading(31), alone)
  // The song itself does. With a note in only one bar it plays all four in one pass.
  plays(whole, player)
  ui.paint()
  assert.notEqual(ui.reading(31), alone)
})

test('A recorded motion is heard in full, at every motion rate and up to 16 bars', t => {
  const rec = '.ab-motion-rec'
  /** Raise the fader in the middle of a gesture of so many sixteenths. */
  const gesture = length =>
    [0, 0.45, 0.46, 0.5, 0.54, 0.55, 1].map((x, k) => [125 * length * x, 0.5, k > 1 && k < 5 ? 0 : 0.95])
  for (const speed of [0, 1, 2, 3])
    for (const [length, bars] of [
      [64, 4],
      [100, 8],
      [160, 16],
      [256, 16],
    ]) {
      const ui = panel(t, plain({ v0: 60, oscA: 1, repeats: 1, lane: 31, speed }))
      ui.drag(ui.find(rec), gesture(length))
      const where = length + ' at rate ' + speed
      assert.equal(device.cycle(ui.state.patch), bars, where)
      const score = { length: 16 * bars, bars }
      for (const [part, low, high] of [
        [0.25, 0, 5],
        [0.5, 95, 100],
        [0.75, 0, 5],
      ]) {
        ui.paint({}, { ...score, tick: length * part })
        assert.ok(ui.reading(31) >= low && ui.reading(31) <= high, `${where}, ${part}: ${ui.reading(31)}`)
      }
      assert.equal(ui.find('.ab-motion-cut'), null)
      if (length > 64 || speed !== 1) continue
      const { first, repeat } = passes(ui.state.patch)
      for (const x of [first.left, repeat.left]) {
        assert.ok(rms(x, 31.5 * 6000, 32.5 * 6000) > 0.02)
        assert.ok(rms(x, 8 * 6000, 24 * 6000) < 0.002)
      }
    }
  const wide = panel(t, plain({ v0: 60, oscA: 1, repeats: 1, lane: 31, speed: 3 }), { length: 24 })
  wide.drag(wide.find(rec), gesture(384))
  assert.equal(wide.state.patch.len31 + wide.state.patch.more31, 384 * 4)
  assert.equal(device.cycle(wide.state.patch, 24), 16)
  wide.paint({}, { length: 384, bars: 16, tick: 192 })
  assert.ok(wide.reading(31) > 95)
  // A take ends after 16 bars. What came later is not squeezed in.
  const ui = panel(t, plain({ v0: 60, oscA: 1, repeats: 1, lane: 31 }))
  ui.drag(ui.find(rec), gesture(400))
  ui.paint({}, { length: 256, bars: 16, tick: 200 })
  assert.ok(ui.reading(31) > 95)
})

test('Abyssal Engine plays the end of an output gesture in four-step bars', t => {
  const patch = plain({ lane: 31, repeats: 1, oscA: 1, v0: 100, s0: 0, key: 45, ...motion(31, 32, [0]) })
  const raised = { ...patch, g31_14: 70 }
  const song = { length: 4, tempo: 300 }
  const quiet = passes(patch, song)
  const { first, repeat, bars } = passes(raised, song)
  for (const [name, sound] of Object.entries({ first, repeat })) {
    const change = largest(sound.left.map((v, i) => v - quiet[name].left[i]))
    assert.ok(change > 0.01, name + ' changes by ' + change)
  }
  assert.equal(bars, 8)
  const ui = panel(t, raised, { bars, length: 32, tick: 28, tempo: 300 })
  assert.equal(ui.reading(31), 70)
  assert.equal(ui.find('.ab-motion-cut'), null)
  assert.equal(ui.find('select[data-setting="repeats"]').value, '4')
  assert.equal(device.cycle({ ...ui.state.patch, repeats: 0 }, 4), 1)
  assert.equal(device.cycle(ui.state.patch, 1), 16)
  assert.equal(device.cycle(ui.state.patch, 8), 4)
  assert.equal(device.cycle(ui.state.patch, 24), 2)
})

test('A loop that is still cut shows the length that plays', t => {
  // Restart starts over in every bar, so of four bars only the first is heard.
  const short = panel(t, plain({ v0: 60, repeats: 0, lane: 31, ...motion(31, 64, [0, 50, 100]) }), {
    tick: 3,
  })
  assert.equal(device.cycle(short.state.patch), 1)
  const text = ui => ui.find('.ab-strip-lane[data-lane="31"] .ab-strip-display span').textContent
  assert.equal(text(short), '16 of 64')
  const [cut] = short.find('.ab-motion-grid').querySelectorAll('.ab-motion-cut')
  near(Number.parseFloat(cut.style.width), 75, 0.01, 'three quarters are not heard')
  // 32 bars at half rate, of which 16 can repeat.
  short.paint({ repeats: 1, speed: 0, len31: 64, more31: 192 }, { length: 256, bars: 16 })
  assert.equal(text(short), '128 of 256')
  const menu = short.find('select[data-setting="len31"]')
  assert.equal(menu.value, '256')
  short.paint({ speed: 1 })
  assert.equal(menu.value, '256')
  assert.equal(text(short), 'Loop · 256')
  assert.equal(short.find('.ab-motion-cut'), null)
  // Runs too short for the loop would all play the same, so they are not listed.
  const runs = () =>
    [...short.find('select[data-setting="repeats"]').options].filter(o => !o.disabled).map(o => o.textContent)
  assert.deepEqual(runs(), ['Restart', '16 bars'])
  short.paint({ len31: 20, more31: 0 })
  assert.deepEqual(runs(), ['Restart', '2 bars', '4 bars', '8 bars', '16 bars'])
  assert.equal(short.find('select[data-setting="repeats"]').value, '2')
  short.paint({ len31: 0 })
  assert.equal(short.find('select[data-setting="repeats"]').value, '1')
})

// The transport plays a drag while the hand still moves, if it can tell that from a new program.
// Its tests use the edits of the fixture, so those have to be the ones that a fader makes.
test('A fader writes its value with every move, and stops its own loop with the first', t => {
  // Level, Scan, Cutoff, Blend and the level of bank A. All but the last have a loop in this program.
  for (const lane of [0, 10, 20, 34, 32])
    for (const mode of [0, 1]) {
      // Another fader of the same page is the selected one.
      const ui = panel(t, { mode, lane: lane + 1 })
      const input = ui.find(`.ab-strip-lane[data-lane="${lane}"] input`)
      const { Event, MouseEvent } = input.ownerDocument.defaultView
      const wanted = []
      let patch = ui.state.patch
      const expect = edit => {
        wanted.push(edit)
        patch = { ...patch, ...edit }
      }
      pressFader(patch, lane).forEach(expect)
      const press = new MouseEvent('pointerdown', { button: 0, bubbles: true })
      input.dispatchEvent(Object.assign(press, { pointerId: 3, isPrimary: true }))
      for (const value of [31, 32, 33]) {
        expect(moveFader(patch, lane, value))
        input.value = String(value)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
      assert.deepEqual(ui.edits, wanted, 'fader ' + lane + ', mode ' + mode)
      assert.equal(ui.edits.length, 4)
    }
})

test('A paused loop comes back at its length, whichever way', t => {
  const grid = ui => ui.find('.ab-motion-grid')
  const menu = ui => ui.find('select[data-setting="len31"]')
  const pauses = {
    button: ui => ui.button('Loop').click(),
    menu: ui => ui.pick(menu(ui), '0'),
    fader: ui => {
      const input = ui.find('.ab-strip-lane[data-lane="31"] input')
      input.value = '40'
      input.dispatchEvent(new input.ownerDocument.defaultView.Event('input', { bubbles: true }))
    },
  }
  const resumes = {
    button: ui => ui.button('Loop').click(),
    pointer: ui =>
      ui.drag(grid(ui), [
        [0, 0.1, 0.5],
        [20, 0.12, 0.4],
      ]),
    keyboard: ui => ui.key(ui.find('.ab-motion-node'), 'ArrowUp'),
    reverse: ui => ui.button('Reverse').click(),
  }
  for (const [length, more] of [
    [64, 192],
    [24, 0],
  ])
    for (const [how, pause] of Object.entries(pauses))
      for (const [by, resume] of Object.entries(resumes)) {
        const ui = panel(
          t,
          plain({
            lane: 31,
            v31: 50,
            ...motion(31, length, [20, 80]),
            more31: more,
            repeats: 1,
          }),
        )
        const shown = menu(ui).value
        assert.equal(shown, String(length + more))
        pause(ui)
        assert.equal(menu(ui).value, '0', how)
        if (how === 'fader') assert.equal(ui.reading(31), 40)
        resume(ui)
        assert.equal(menu(ui).value, shown, how + ', then ' + by)
        assert.deepEqual([ui.state.patch.len31, ui.state.patch.more31], [length, more])
      }
  // A fader that never had a loop gets one bar.
  for (const resume of Object.values(resumes)) {
    const ui = panel(t, plain({ lane: 31 }))
    resume(ui)
    assert.equal(menu(ui).value, '16')
    ui.button('Clear').click()
    assert.deepEqual([ui.state.patch.len31, ui.state.patch.more31], [0, 0])
  }
})

test('A control that does nothing in the chosen mode is out of reach and keeps its curve', t => {
  const both = plain({
    v0: 60,
    v4: 60,
    oscA: 1,
    oscB: 1,
    v26: 60,
    v16: 40,
    repeats: 1,
  })
  // Faders that nothing reads with these settings, and one setting that wakes them.
  for (const [i, mode, awake] of [
    [14, {}, { w0: 1 }],
    [15, {}, { w4: 2 }],
    [20, { stage: 1, fmix: 0 }, { filtB: 1 }],
    [20, { stage: 1, fmix: 0 }, { fmix: 50 }],
    [21, { stage: 1, fmix: 0 }, { stage: 0 }],
    [34, { blend: 0 }, { blend: 5 }],
    [36, { spin: 0 }, { spin: 1 }],
    [37, { spin: 0 }, { spin: 1 }],
    [38, { chord: 3 }, { chord: 18 }],
  ]) {
    const loop = { lane: i, ['v' + i]: 20, ...motion(i, 16, [0, 100, 30]) }
    const idle = { ...both, ...mode, ...loop }
    const ui = panel(t, idle, { tick: 3 })
    const strip = `.ab-strip-lane[data-lane="${i}"] `
    const parts = () => [
      ...[strip + 'input', strip + 'button', '.ab-motion-rec'].map(ui.find),
      ...ui.find('.ab-motion-tools').children,
    ]
    assert.equal(parts().length, 8)
    assert.ok(
      parts().every(e => e.disabled),
      i + ' is idle',
    )
    assert.equal(ui.find('.ab-motion-node').getAttribute('aria-disabled'), 'true')
    ui.key(ui.find('.ab-motion-node'), 'ArrowUp')
    ui.drag(ui.find('.ab-motion-grid'), [
      [0, 0.1, 0.5],
      [20, 0.4, 0.4],
    ])
    ui.button('Random').click()
    for (const key of Object.keys(loop)) assert.equal(ui.state.patch[key], idle[key], key)
    // Nothing is lost by that: the sound does not depend on it.
    const seconds = { rate: 24000 }
    const wanted = hash(render(idle, 1, seconds))
    assert.equal(hash(render({ ...idle, ['len' + i]: 0, ['v' + i]: 90 }, 1, seconds)), wanted, 'fader ' + i)
    ui.paint({ ...idle, ...awake })
    assert.ok(
      parts().every(e => !e.disabled),
      i + ' is in use',
    )
    assert.notEqual(
      hash(render({ ...idle, ...awake }, 1, seconds)),
      hash(render({ ...idle, ...awake, ['len' + i]: 0, ['v' + i]: 90 }, 1, seconds)),
      'fader ' + i,
    )
  }

  // A page opens on a fader that is in use.
  const ui = panel(t, { ...both, lane: 4 })
  ui.button('Mix').click()
  assert.equal(ui.state.patch.lane, 39)
  const has = name => !!ui.find(`[aria-label="${name}"]`)
  assert.ok(!has('Echo feedback'))
  ui.paint({ echo: 4, stage: 1, fmix: 0 })
  assert.ok(has('Echo feedback') && !has('Filter from low-pass to high-pass'))
  ui.paint({ fmix: 40 })
  assert.ok(has('Filter from low-pass to high-pass'))
  assert.ok(!ui.find('select[data-setting="key"]').disabled)
  ui.paint({ mode: 1 })
  assert.ok(ui.find('select[data-setting="key"]').disabled)
  const key = { ...both, mode: 1, lift: 5 }
  const late = [{ at: 2, length: 4, note: 52, velocity: 90 }]
  assert.equal(
    hash(render({ ...key, key: 30 }, 1, { notes: late })),
    hash(render({ ...key, key: 77 }, 1, { notes: late })),
  )
  // The same words for the eye and the ear.
  ui.paint({ hissA: 1 })
  assert.ok(has('Click rate of bank A') && has('Noise colour of bank B'))
  assert.match(ui.button('Random').getAttribute('aria-label'), /but Output and the bank levels/)
})

test('The silent settings change no sample', () => {
  const dials = silentKeys.map(key => device.dials.find(d => d.key === key))
  assert.ok(dials.length && dials.every(Boolean))
  for (const patch of [{}, plain({ v0: 60 }), device.presets[3].patch, { mode: 1 }])
    for (const repeats of [0, 1]) {
      const play = more => {
        const { first, repeat } = passes({ ...patch, repeats, ...more }, { rate: 12000, tempo: 300, notes })
        return hash(first) + hash(repeat)
      }
      const wanted = play({})
      for (const { key, min, max } of dials)
        for (const value of [min, max, Math.round((min + max) / 3)])
          assert.equal(play({ [key]: value }), wanted, key)
    }
})

test('Every loop of the programs for recordings comes round before the pass ends', () => {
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

test('Every point of every loop in the programs is reached', t => {
  const ui = panel(t, {}, { tick: 0 })
  for (const { name, patch } of device.presets) {
    const bars = device.cycle({ ...defaults, ...patch })
    for (let i = 0; i < lanes; i++) {
      const turn = (2 * (patch['len' + i] + patch['more' + i])) / 2 ** patch.speed
      if (!turn) continue
      for (const k of [0, 5, 10, 15]) {
        ui.paint({ ...patch, lane: i }, { bars, length: 16 * bars, tick: (turn * k) / 16 })
        assert.equal(ui.reading(i), patch['g' + i + '_' + k], `${name}, fader ${i}, point ${k}`)
      }
    }
  }
})

test('Every program stays below full scale as it repeats, and starts on a fader in use', t => {
  for (const { name, patch } of device.presets) {
    // At twice the tempo, so that four bars last four seconds.
    const { first, repeat } = passes(patch, { tempo: 240 })
    for (const { left, right } of [first, repeat]) {
      for (const side of [left, right]) assert.ok(largest(side) < 1, name)
      assert.ok(rms(left) > 0.005 && rms(right) > 0.005, name)
    }
    assert.ok(!panel(t, patch).find('.ab-strip-lane[data-picked] input').disabled, name)
  }
})

test('Every program stays below full scale and ends in silence when it restarts', () => {
  for (const { name, patch } of device.presets) {
    const { left, right } = render({ ...patch, repeats: 0 }, 2)
    for (const side of [left, right]) {
      assert.ok(
        side.every(x => Math.abs(x) < 1),
        name,
      )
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
  const blank = () => ({
    left: new Float32Array(size),
    right: new Float32Array(size),
  })
  const first = blank()
  const f = {
    rate,
    root: 440,
    bars,
    length: 16 * bars,
    tempo: 120,
    channel: 1,
    controls: [],
    notes: [],
    loop: true,
    sources: pads,
    ...blank(),
  }
  const seconds = device.carries(p)
  if (seconds) renderOn(device, p, f, first, seconds)
  else {
    device.render(p, f)
    for (const side of ['left', 'right']) first[side].set(f[side])
  }
  const sides = ['left', 'right'].map(side =>
    Float32Array.from([...first[side], ...f[side], ...f[side].subarray(0, rate)]),
  )
  // 4 ms around a loop point against the second around it, both sides together.
  const level = (at, reach) => Math.hypot(...sides.map(x => rms(x, at - reach, at + reach)))
  return {
    size,
    sides,
    dips: [size, 2 * size].map(at => db(level(at, 96) / level(at, rate / 2))),
  }
}

test('A drone runs on over the loop point without a gap or a click', () => {
  for (const patch of [defaults, { ...device.presets[0].patch, repeats: 1 }]) {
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
