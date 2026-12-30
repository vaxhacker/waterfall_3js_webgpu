// Exercise the public device module with deterministic synthetic signals.
// No output device or sound library is needed for the signal tests.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const result = await build({
  stdin: {
    contents:
      "export * from '@waterfallmusic/sdk/devices/one-engine';export * from '@waterfallmusic/sdk/devices/one-history';export * from '@waterfallmusic/sdk/devices/one-model'",
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const { Reader, buildTable, settingsFor, renderWave, WaveHistory, idFor, initialWave, normalizeWave } =
  await import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
const sr = 48000
const patch = {
  assetHi: 0xa9555bf9,
  assetLo: 0x001312ac,
  mode: 0,
  root: 57,
  tune: 0,
  level: 100,
  pan: 0,
  start: 0,
  end: 100,
  reverse: 0,
  gate: 0,
  position: 10,
  motion: 0,
  handoff: 70,
  loopStart: 20,
  loopEnd: 80,
  seam: 0,
  attack: 1,
  decay: 10,
  sustain: 100,
  release: 10,
  filter: 0,
  cutoff: 20000,
  res: 0.71,
}
const stereo = (n, fn) => [0, 1].map((c) => Float32Array.from({ length: n }, (_, i) => fn(i, c)))
const silence = (n) => [new Float32Array(n), new Float32Array(n)]
const sine = (hz, i) => Math.sin((2 * Math.PI * hz * i) / sr)
const tone = stereo(12000, (i, c) => (c ? 0.17 : 0.3) * (sine(220, i) + ((0.38 * i) / 12000) * sine(440, i)))
const pure = stereo(24000, (i, c) => (c ? 0.1 : 0.2) * sine(220, i))
const ramp = stereo(2000, (i, c) =>
  i === 99 ? [0.875, -0.625][c] : c ? (1100 - i) / 2500 : (i - 1000) / 1600,
)
const dc = stereo(2000, (_, c) => (c ? -0.25 : 0.5))
const rms = (a) => Math.sqrt(a.reduce((v, x) => v + x * x, 0) / a.length)
const silent = (a) => a.every((v) => v === 0)
const finite = (a) => a.every(Number.isFinite)
function near(value, expected, tolerance = 1e-6, label = '') {
  if (Math.abs(value - expected) <= tolerance) return
  assert.fail(label + ' expected ' + expected + ' ± ' + tolerance + ', got ' + value)
}
function pitch(a, rate = sr) {
  const crossings = []
  for (let i = 1; i < a.length; ++i)
    if (a[i - 1] <= 0 && a[i] > 0) crossings.push(i - a[i] / (a[i] - a[i - 1]))
  assert.ok(crossings.length > 6, 'too few cycles to estimate pitch')
  return (rate * (crossings.length - 1)) / (crossings.at(-1) - crossings[0])
}
function amplitude(a, hz) {
  let x = 0,
    y = 0
  for (let i = 0; i < a.length; ++i) {
    x += a[i] * Math.cos((2 * Math.PI * hz * i) / sr)
    y += a[i] * sine(hz, i)
  }
  return (2 * Math.hypot(x, y)) / a.length
}
const timbre = (a) => amplitude(a, 440) / amplitude(a, 220)
const banks = new WeakMap()
function begin(p = {}, audio = tone, midi = 57, velocity = 127, rate = sr, concertA = 440) {
  const r = new Reader(rate, concertA)
  const s = settingsFor({ ...patch, ...p })
  let bank = { table: new Float32Array(0), usable: false }
  if (s.mode === 'wave') {
    if (!banks.has(audio)) banks.set(audio, new Map())
    const key = [s.root, s.tune, s.snap, s.reverse, s.start, s.end, concertA].join('/')
    const cache = banks.get(audio)
    if (!cache.has(key)) cache.set(key, buildTable(audio, sr, s, concertA))
    bank = cache.get(key)
    assert.ok(finite(bank.table))
  }
  r.receive({ type: 'load', audio, bank, s })
  r.receive({ type: 'down', key: 'a', midi, velocity })
  return r
}
function read(r, n, block = 128) {
  const out = silence(n)
  for (let i = 0; i < n; i += block) r.render(...out.map((a) => a.subarray(i, i + block)))
  assert.ok(out.every(finite))
  return out
}
const lift = (r) => r.receive({ type: 'up', key: 'a' })

test('independent rates on one stereo source, linear velocity and silent zero', () => {
  const r = begin({}, pure)
  r.receive({ type: 'down', key: 'b', midi: 69, velocity: 127 })
  const combined = read(r, 2048)
  assert.equal(r.voices.length, 2)
  assert.deepEqual(
    r.voices.map((v) => v.pos),
    [2048, 4096],
  )
  assert.equal(r.audio, pure)
  const soft = read(begin({}, pure, 57, 32), 2048)
  const loud = read(begin({}, pure, 57, 96), 2048)
  assert.ok(read(begin({}, pure, 57, 0), 2048).every(silent))
  for (const c of [0, 1])
    for (let i = 48; i < 2048; ++i) {
      near(combined[c][i], pure[c][i] + pure[c][2 * i])
      near(loud[c][i], 3 * soft[c][i])
    }
})

test('stereo trim [200,1800), reverse and exclusive end at sub-frame rates', () => {
  const copy = ramp.map((a) => a.slice())
  const trim = { start: 10, end: 90 }
  for (const reverse of [0, 1]) {
    const a = read(begin({ ...trim, reverse }, ramp), 2000)
    for (const c of [0, 1]) {
      for (let i = 0; i < 1500; ++i)
        near(a[c][i], ramp[c][reverse ? 1799 - i : 200 + i] * Math.min(1, (i + 1) / 48))
      assert.ok(silent(a[c].subarray(1600)))
    }
    const outside = stereo(2000, (i) => (i < 200 || i >= 1800 ? 0.7 : 0))
    for (const midi of [45, 57, 64, 69])
      assert.ok(read(begin({ ...trim, reverse }, outside, midi), 3600).every(silent))
  }
  assert.deepEqual(ramp, copy)
})

test('natural speed, octave, cents and session tuning, including 44.1 kHz preview', () => {
  for (const [midi, tune, rate, concertA] of [
    [57, 0, sr, 440],
    [69, 0, sr, 440],
    [57, -50, sr, 440],
    [57, 50, sr, 440],
    [57, 0, 44100, 432],
  ]) {
    const a = read(begin({ tune }, pure, midi, 127, rate, concertA), 10000)[0]
    near(pitch(a.subarray(500), rate), concertA * 2 ** ((midi - 69 + tune / 100) / 12), 0.03)
  }
})

test('one-shot finishes at End, gate releases over 480 frames', () => {
  for (const gate of [0, 1]) {
    const r = begin({ gate, end: 90 }, dc)
    read(r, 240)
    lift(r)
    const out = read(r, 2000)
    for (const c of [0, 1]) {
      const end = gate ? 480 : 1560
      near(out[c][239] / dc[c][0], gate ? 0.5 : 1)
      assert.notEqual(out[c][end - 2], 0)
      assert.ok(silent(out[c].subarray(end)))
    }
    assert.equal(r.voices.length, 0)
  }
})

test('one onset, moving loop markers, stereo crossfade and no interpolation leakage', () => {
  const loop = (p) => read(begin({ mode: 1, ...p }, ramp), 5200)
  const a = loop({}),
    b = loop({ loopStart: 0 }),
    short = loop({ loopEnd: 50 }),
    soft = loop({ seam: 2 })
  for (const c of [0, 1]) {
    assert.equal(a[c].filter((x) => x === ramp[c][99]).length, 1)
    assert.equal(b[c].filter((x) => x === ramp[c][99]).length, 4)
    assert.deepEqual(a[c].slice(0, 1600), b[c].slice(0, 1600))
    assert.equal(short[c][1000], ramp[c][400])
    for (let i = 1600; i < 5200; ++i) near(a[c][i], ramp[c][400 + ((i - 1600) % 1200)])
    assert.deepEqual(a[c].slice(0, 1504), soft[c].slice(0, 1504))
    for (const wrap of [1600, 2704, 3808, 4912]) {
      for (let j = 0; j < 96; j++)
        near(soft[c][wrap - 96 + j], ramp[c][1504 + j] * (1 - j / 96) + (ramp[c][400 + j] * j) / 96)
      assert.ok(Math.abs(soft[c][wrap] - soft[c][wrap - 1]) < 0.01)
    }
  }
  for (const reverse of [0, 1]) {
    const marker = stereo(2000, (i) => (i === (reverse ? 399 : 1600) ? 1 : 0))
    for (const seam of [0, 2])
      for (const midi of [45, 64])
        assert.ok(read(begin({ mode: 1, reverse, seam }, marker, midi), 6600).every(silent))
  }
})

test('ADSR timing, fractional attacks, key-up during attack, decay and sustain', () => {
  for (const [attack, decay, sustain] of [
    [2, 5, 25],
    [10, 20, 25],
    [10, 20, 75],
  ]) {
    const n = 48 * attack,
      d = 48 * decay,
      plateau = sustain / 100
    const out = read(begin({ mode: 1, attack, decay, sustain }, dc), 4000)
    for (const c of [0, 1])
      for (let i = 0; i < 4000; i++) {
        const gain = i < n ? (i + 1) / n : 1 - (1 - plateau) * Math.min(1, (i - n) / d)
        near(out[c][i] / dc[c][0], gain)
      }
  }
  const fractional = read(begin({ mode: 1, attack: 1 }, dc, 57, 127, 44100), 120)
  near(Math.max(...fractional[0]), 0.5)
  near(Math.min(...fractional[1]), -0.25)
  for (const n of [480, 1440, 2640]) {
    const r = begin({ mode: 1, attack: 20, decay: 20, sustain: 25, release: 200 }, dc)
    const on = read(r, n)
    r.receive({ type: 'set', s: { ...r.s, release: 10 } })
    lift(r)
    const off = read(r, 700)
    for (const c of [0, 1]) {
      for (let i = 0; i < 480; ++i) near(off[c][i], (on[c].at(-1) * (479 - i)) / 480)
      assert.ok(silent(off[c].subarray(480)))
    }
    assert.equal(r.voices.length, 0)
  }
})

const hit = { at: 0, length: 8, note: 57, velocity: 127 }
function score(p = {}, audio = tone, notes = [hit], root = 440, tempo = 120, n = 24000) {
  const [left, right] = silence(n)
  const frame = {
    rate: sr,
    root,
    tempo,
    left,
    right,
    notes,
    controls: [],
    sources: [],
    channel: 1,
    length: 8,
  }
  renderWave(Object.freeze({ ...patch, ...p }), Object.freeze(frame), audio)
  assert.ok(finite(left) && finite(right))
  return [left, right]
}

test('cutoff suppresses highs, bypass restores both channels, Q boosts cutoff', (t) => {
  const bright = stereo(
    24000,
    (i, c) => (c ? -0.5 : 1) * (0.08 * sine(200, i) + 0.04 * sine(8000, i) + 0.03 * sine(1000, i)),
  )
  const off = score({ filter: 0, cutoff: 1000 }, bright)
  const low = score({ filter: 1, cutoff: 1000 }, bright)
  const high = score({ filter: 1, cutoff: 12000 }, bright)
  const q = score({ filter: 1, cutoff: 1000, res: 3 }, bright)
  for (const c of [0, 1]) {
    const tail = (x) => x[c].subarray(4800, 19200)
    assert.deepEqual(tail(off), tail(bright))
    const reduction = amplitude(tail(low), 8000) / amplitude(tail(high), 8000)
    const bump = amplitude(tail(q), 1000) / amplitude(tail(low), 1000)
    assert.ok(reduction < 0.04 && bump > 3)
    near(amplitude(tail(low), 200) / amplitude(tail(off), 200), 1, 0.01)
    assert.ok(tail(q).every((x) => Math.abs(x) < 0.3))
    if (!c) t.diagnostic('8 kHz ratio ' + reduction.toFixed(4) + ', cutoff boost ' + bump.toFixed(2) + 'x')
  }
  near(pitch(score({ filter: 1, cutoff: 1000 }, pure)[0].subarray(1200, 20400)), 220, 0.01)
  assert.deepEqual(score({ filter: 0 }, bright), off)
})

test('full and half gain, silence, preserved stereo center and hard panning', () => {
  const full = score({}, pure)
  const half = score({ level: 50 }, pure)
  assert.ok(score({ level: 0 }, pure).every(silent))
  const left = score({ pan: -100 }, pure),
    right = score({ pan: 100 }, pure)
  assert.ok(silent(left[1]) && silent(right[0]))
  for (let i = 48; i < 18000; i++) {
    for (const c of [0, 1]) {
      near(full[c][i], pure[c][i])
      near(half[c][i], 0.5 * full[c][i])
    }
    near(left[0][i], pure[0][i] + pure[1][i])
    near(right[1][i], left[0][i])
  }
})

test('Score timing · fractional steps, independent overlaps on the same pitch and host reference A', () => {
  const p = { mode: 1, gate: 1, level: 50 }
  const one = Object.freeze({ ...hit, at: 0.25, length: 0.5 })
  const two = Object.freeze({ ...hit, at: 0.5, length: 1 })
  for (const tempo of [120, 150]) {
    const step = (sr * 15) / tempo
    const overlapping = score(p, dc, Object.freeze([two, one]), 440, tempo)
    const a = score(p, dc, [one], 440, tempo)
    const b = score(p, dc, [two], 440, tempo)
    for (const c of [0, 1]) {
      const v = overlapping[c]
      assert.equal(
        v.findIndex((x) => x !== 0),
        step / 4,
      )
      near(v[step * 0.625], dc[c][0])
      near(v[step], 0.5 * dc[c][0])
      for (let i = 0; i < v.length; i++) near(v[i], a[c][i] + b[c][i])
      assert.ok(silent(v.subarray(step * 1.5 + 480)))
    }
  }
  assert.ok(
    score(p, dc, [
      { ...hit, length: 0 },
      { ...hit, velocity: 0 },
      { ...hit, at: 10 },
    ]).every(silent),
  )
  for (const root of [432, 440, 442]) {
    const held = score({ mode: 2 }, tone, [hit], root)[0]
    near(pitch(held.subarray(12000)), root / 2, 0.03)
  }
})

test('one stereo attack, 70 ms handoff, mono pitched sustain, natural sample end', (t) => {
  const sample = read(begin(), 30000)
  const loop = read(begin({ mode: 1 }), 30000)
  const wave = read(begin({ mode: 2 }), 30000)
  for (const c of [0, 1]) {
    assert.deepEqual(sample[c].subarray(0, 3360), wave[c].subarray(0, 3360))
    assert.deepEqual(sample[c].subarray(0, 3360), loop[c].subarray(0, 3360))
    assert.ok(silent(sample[c].subarray(12000)))
    assert.ok(rms(loop[c].subarray(12000)) > 0.05)
    assert.ok(rms(wave[c].subarray(12000)) > 0.05)
  }
  assert.notDeepEqual(wave[0].subarray(0, 3360), wave[1].subarray(0, 3360))
  assert.deepEqual(wave[0].subarray(6000), wave[1].subarray(6000))
  const transition = wave[0].subarray(3300, 6100)
  const step = transition.reduce((m, v, i) => (i ? Math.max(m, Math.abs(v - transition[i - 1])) : m), 0)
  assert.ok(step < 0.04)
  const fundamental = pitch(wave[0].subarray(12000))
  const octave = pitch(read(begin({ mode: 2 }, tone, 69), 24000)[0].subarray(10000))
  near(fundamental, 220, 0.03)
  near(octave, 440, 0.03)
  t.diagnostic(
    'Pitch ' +
      fundamental.toFixed(3) +
      ' / ' +
      octave.toFixed(3) +
      ' Hz, largest handoff step ' +
      step.toFixed(6),
  )
  assert.deepEqual(read(begin({ mode: 2 }), 30000, 211), wave)
  assert.deepEqual(score({ mode: 2 }, tone, [hit], 440, 120, 30000), wave)
})

test('live Position and Motion move the second harmonic without retrigger or detuning', (t) => {
  const r = begin({ mode: 2 })
  const voice = r.voices[0]
  const before = read(r, 19200)[0].subarray(9600)
  const first = voice.frame
  const fixed = read(r, 9600)[0]
  near(voice.frame, first)
  near(timbre(before), timbre(fixed), 0.001)
  r.receive({ type: 'set', s: { ...r.s, position: 90 } })
  const after = read(r, 19200)[0].subarray(9600)
  assert.ok(voice.frame > first + 15)
  assert.ok(timbre(after) > timbre(before) + 0.2)
  r.receive({ type: 'set', s: { ...r.s, position: 50, motion: 100 } })
  const moving = read(r, 96000)[0]
  const high = moving.subarray(9600, 19200)
  const low = moving.subarray(86400, 96000)
  assert.ok(Math.abs(timbre(high) - timbre(low)) > 0.08)
  assert.equal(r.voices.length, 1)
  assert.equal(r.voices[0], voice)
  assert.equal(voice.time, 144000)
  for (const a of [before, after, high, low]) near(pitch(a), 220, 0.15)
  t.diagnostic(
    'Second harmonic / fundamental at positions 10, 90 and two motion windows ' +
      [before, after, high, low].map((a) => timbre(a).toFixed(3)).join(', '),
  )
})

test('release scales the same uninterrupted note before, during and after handoff', () => {
  const p = { mode: 2, release: 20 }
  const reference = read(begin(p), 14400)
  for (const n of [1440, 4320, 12480]) {
    const r = begin(p)
    read(r, n)
    lift(r)
    const tail = read(r, 1200)
    for (const c of [0, 1]) {
      for (let i = 0; i < 960; i++) near(tail[c][i], (reference[c][n + i] * (959 - i)) / 960)
      assert.ok(silent(tail[c].subarray(960)))
    }
    assert.equal(r.voices.length, 0)
  }
})

test('bounded polyphony, releasing keys and Stop clear all active and stolen voices', () => {
  const r = begin({ mode: 2, release: 500 })
  for (let i = 0; i < 20; i++) {
    r.receive({ type: 'down', key: String(i), midi: 48 + i, velocity: 60 })
    read(r, 16)
  }
  assert.equal(r.voices.length, 8)
  assert.ok(r.tail.length > 0 && r.tail.length <= 8)
  r.receive({ type: 'up', key: '19' })
  r.receive({ type: 'stop' })
  for (const a of read(r, 1024)) assert.ok(silent(a.subarray(336)))
  assert.equal(r.voices.length + r.tail.length, 0)
})

test('silent trim fallback, one-frame recordings, very short hits and minimum loops', () => {
  const quiet = stereo(2000, (i) => (i < 200 || i >= 1800 ? 0.8 : 0))
  const r = begin({ mode: 2, start: 10, end: 90 }, quiet)
  assert.equal(r.usable, false)
  assert.ok(read(r, 4000).every(silent))
  assert.equal(r.voices.length, 0)
  for (const n of [1, 2, 63, 113, 1200]) {
    const audio = [tone[0].slice(10, 10 + n)]
    for (const mode of [0, 1, 2]) {
      const tiny = begin(
        {
          mode,
          start: 99,
          end: 100,
          loopStart: 98,
          loopEnd: 100,
          reverse: 1,
          seam: 65,
        },
        audio,
        81,
      )
      const out = read(tiny, 2000)
      assert.deepEqual(out[0], out[1])
      assert.ok(out[0].some((x) => x !== 0))
      if (mode === 1 && n > 1) {
        const v = tiny.voices[0]
        assert.ok(v.loopEnd - v.loopStart >= 2 && v.loopStart >= 0 && v.loopEnd <= v.len)
      }
    }
    if (n >= 63) {
      const hold = read(begin({ mode: 2, handoff: 800 }, audio), n * 2)[0]
      const dry = read(begin({}, audio), n * 2)[0]
      assert.deepEqual(hold.slice(0, Math.floor(n * 0.68)), dry.slice(0, Math.floor(n * 0.68)))
      assert.ok(rms(hold.subarray(n)) > 0)
      assert.ok(silent(dry.subarray(n)))
    }
  }
})

test('Preset neutrality · identical PCM and settings render alike under a different catalog ID', () => {
  const copy = tone.map((a) => a.slice())
  const common = {
    mode: 2,
    filter: 1,
    cutoff: 2800,
    res: 1.2,
    level: 64,
    pan: -24,
    motion: 31,
  }
  const renamed = { ...common, assetHi: 0x12345678, assetLo: 0x87654321 }
  const a = score(common, tone)
  assert.ok(a.every((ch) => rms(ch) > 0.01))
  assert.deepEqual(a, score(renamed, copy))
  assert.deepEqual(tone, copy)
})

test('Wave selection history commits only after the recording loads and retains no PCM', () => {
  const h = new WaveHistory()
  const a = { ...initialWave, tune: 19, mode: 1 },
    b = { ...initialWave, assetHi: 0x12, assetLo: 0x34 }
  assert.equal(idFor(b), 'lw-0000001200000034')
  h.remember(a, b)
  const waiting = h.peek(false)
  assert.deepEqual(waiting, a)
  waiting.tune = -47
  assert.deepEqual(h.peek(false), a)
  assert.deepEqual(h.undo(b), a)
  assert.deepEqual(h.redo(a), b)
  let p = b
  for (let i = 1; i <= 70; i++) {
    const next = { ...b, tune: i }
    h.remember(p, next)
    p = next
  }
  let count = 0
  while (h.canUndo) {
    p = h.undo(p)
    count++
  }
  assert.equal(count, 64)
  assert.equal(p.tune, 6)
  h.clear()
  assert(!h.canRedo && !h.canUndo)
})

test('Wave trim and loop cannot collapse during slider changes', () => {
  const p = normalizeWave({
    ...initialWave,
    start: 94,
    end: 41,
    loopStart: 90,
    loopEnd: 20,
  })
  assert.equal(p.start, 40)
  assert.equal(p.loopStart, 18)
  assert.throws(() => normalizeWave({ ...initialWave, tune: Infinity }))
})
// Synthetic signal tests for pitch, modulation and voice controls.
test('octave, transpose, key tracking and live pitch bend follow the session tuning', (t) => {
  for (const [p, key, semitones] of [
    [{ octave: 1 }, 57, 12],
    [{ transpose: -5 }, 57, -5],
    [{ octave: -1, transpose: 7 }, 62, 0],
    [{ tracking: 0 }, 69, 0],
    [{ tracking: 50 }, 69, 6],
  ]) {
    const a = read(begin(p, pure, key, 127, sr, 432), 9600)[0]
    near(pitch(a.subarray(1200)), 216 * 2 ** (semitones / 12), 0.08)
  }
  for (const mode of [1, 2]) {
    const r = begin({ mode, handoff: 0, bendRange: 12 }, pure)
    read(r, 4800)
    const measured = []
    for (const bend of [100, -50, 0]) {
      r.receive({ type: 'expression', bend, wheel: 0 })
      const hz = pitch(read(r, 9600)[0].subarray(3600))
      near(hz, 220 * 2 ** (bend / 100), 0.2)
      measured.push(hz.toFixed(2))
    }
    t.diagnostic((mode === 1 ? 'Loop' : 'Wave Hold') + ' bend in Hz ' + measured.join(', '))
  }
})

test('pitch envelope sweeps one octave then returns to the unmodulated note', (t) => {
  const p = {
    pitchEnv: 1,
    pitchAmount: 12,
    pitchAttack: 0,
    pitchDecay: 200,
    pitchSustain: 0,
    pitchCurve: 0,
  }
  const a = score(p, pure)[0]
  const early = pitch(a.subarray(240, 1920))
  const mid = pitch(a.subarray(3600, 6000))
  const late = pitch(a.subarray(13200, 18000))
  assert.ok(early > 365 && early < 445)
  assert.ok(mid > 265 && mid < 355)
  near(late, 220, 0.05)
  const sustained = score({ ...p, pitchSustain: 100 }, pure)[0]
  near(pitch(sustained.subarray(4800, 9600)), 440, 0.05)
  t.diagnostic('Pitch envelope in Hz ' + [early, mid, late].map((v) => v.toFixed(2)).join(', '))
})

test('fixed and ratio FM generate sidebands in the recording and held cycle', (t) => {
  const fm = { fm: 1, fmShape: 0, fmAmount: 15, fmEnv: 0, fmFine: 0 }
  for (const mode of [0, 2]) {
    const base = { mode, handoff: 0 }
    const measure = (p) => read(begin({ ...base, ...p }, pure), 14400)[0].subarray(4800)
    const dry = measure({ fm: 0 })
    for (const [config, hz] of [
      [{ fmFixed: 1, fmHz: 120 }, 120],
      [{ fmFixed: 0, fmRatio: 0.5 }, 110],
    ]) {
      const wet = measure({ ...fm, ...config })
      const lower = amplitude(wet, 220 - hz)
      const upper = amplitude(wet, 220 + hz)
      assert.ok(lower > 0.001 && upper > 0.001)
      assert.ok(lower > 10 * amplitude(dry, 220 - hz) && upper > 10 * amplitude(dry, 220 + hz))
      assert.ok(amplitude(wet, 220) > 0.02)
      t.diagnostic(
        'Mode ' + mode + ', ' + hz + ' Hz FM sidebands ' + lower.toFixed(5) + ', ' + upper.toFixed(5),
      )
    }
    const quiet = read(begin({ ...base, ...fm }, silence(24000)), 14400)
    assert.ok(quiet.every(silent))
  }
})

test('FM decay removes the sidebands while leaving the carrier audible', () => {
  const p = {
    fm: 1,
    fmFixed: 1,
    fmHz: 120,
    fmAmount: 15,
    fmShape: 0,
    fmEnv: 1,
    fmAttack: 0,
    fmDecay: 200,
    fmSustain: 0,
    fmCurve: 0,
  }
  const a = score(p, pure)[0]
  const early = a.subarray(480, 5280)
  const late = a.subarray(14400, 19200)
  for (const hz of [100, 340]) {
    assert.ok(amplitude(early, hz) > 0.001)
    assert.ok(amplitude(late, hz) < 0.05 * amplitude(early, hz))
  }
  near(amplitude(late, 220), 0.2, 0.001)
})

test('filter envelope opens the low-pass for the onset and decays back to cutoff', (t) => {
  const audio = stereo(24000, (i, c) => (c ? 0.05 : 0.1) * (sine(100, i) + sine(2000, i)))
  const base = {
    filter: 1,
    cutoff: 250,
    filterType: 0,
    filterAmount: 48,
    filterAttack: 0,
    filterDecay: 200,
    filterSustain: 0,
    filterCurve: 0,
  }
  const moving = score({ ...base, filterEnv: 1 }, audio)
  const fixed = score({ ...base, filterEnv: 0 }, audio)
  for (const c of [0, 1]) {
    const early = moving[c].subarray(480, 2400)
    const late = moving[c].subarray(14400, 19200)
    const ratio = amplitude(early, 2000) / amplitude(late, 2000)
    assert.ok(ratio > 10)
    near(amplitude(late, 2000), amplitude(fixed[c].subarray(14400, 19200), 2000), 0.0001)
    assert.ok(amplitude(late, 100) > 0.04)
    if (!c) t.diagnostic('2 kHz onset / sustain ' + ratio.toFixed(2))
  }
})

test('mono legato glides between keys and releasing the old key leaves the new pitch held', (t) => {
  const r = begin({ mode: 1, voices: 1, glide: 200, retrigger: 0 }, pure)
  near(pitch(read(r, 4800)[0]), 220, 0.05)
  r.receive({ type: 'down', key: 'b', midi: 69, velocity: 127 })
  const a = read(r, 14400)[0]
  const early = pitch(a.subarray(480, 2880))
  const mid = pitch(a.subarray(3840, 6240))
  const late = pitch(a.subarray(10800, 14400))
  assert.ok(early > 220 && early < mid && mid < 430)
  near(late, 440, 0.2)
  lift(r)
  near(pitch(read(r, 4800)[0]), 440, 0.2)
  assert.equal(r.voices.length, 1)
  r.receive({ type: 'up', key: 'b' })
  assert.ok(read(r, 1200).every((a) => silent(a.subarray(480))))
  t.diagnostic('Glide in Hz ' + [early, mid, late].map((v) => v.toFixed(2)).join(', '))
})

test('pitch routing follows quarter-note sync at two host tempos and free rate stays independent', () => {
  const p = {
    lfo1Shape: 3,
    lfo1Sync: 1,
    lfo1Division: 3,
    lfo1Rate: 2,
    lfo1Retrig: 1,
    route1Source: 1,
    route1Target: 1,
    route1Depth: 25,
  }
  const high = 220 * 2 ** 0.25
  const low = 220 / 2 ** 0.25
  for (const tempo of [120, 160]) {
    const quarter = (sr * 60) / tempo
    const a = score(p, pure, [hit], 440, tempo)[0]
    near(pitch(a.subarray(quarter / 8, (3 * quarter) / 8)), high, 0.05)
    near(pitch(a.subarray((5 * quarter) / 8, (7 * quarter) / 8)), low, 0.05)
    const free = score({ ...p, lfo1Sync: 0 }, pure, [hit], 440, tempo)[0]
    near(pitch(free.subarray(9600, 11760)), high, 0.05)
    near(pitch(free.subarray(13440, 16800)), low, 0.05)
  }
  const inverted = score({ ...p, route1Depth: -25 }, pure)[0]
  near(pitch(inverted.subarray(2400, 7200)), low, 0.05)
  assert.deepEqual(score({ ...p, modAmount: 0 }, pure), score({}, pure))
})

test('independent LFO, wheel and pressure routes reach pan, volume and pitch', () => {
  const pan = {
    lfo2Shape: 3,
    lfo2Rate: 2,
    lfo2Sync: 0,
    route6Source: 2,
    route6Target: 5,
    route6Depth: 100,
  }
  const r = begin({ ...pan, route2Source: 8, route2Target: 4, route2Depth: -100 }, pure)
  const [left, right] = read(r, 4800)
  assert.ok(silent(left) && rms(right) > 0.15)
  r.receive({ type: 'expression', wheel: 100, bend: 0 })
  assert.ok(read(r, 9600).every(silent))
  r.receive({ type: 'expression', wheel: 0, bend: 0 })
  const [l, h] = read(r, 4800)
  assert.ok(silent(h) && rms(l) > 0.15)
  const p = { route3Source: 9, route3Target: 1, route3Depth: 50 }
  const pressed = score(p, pure, [{ ...hit, pressure: 127, bend: -2 }])[0]
  near(pitch(pressed.subarray(1200, 9600)), 220 * 2 ** (4 / 12), 0.05)
})

test('sample and hold, per-note random and modulated filter render identically across block sizes', () => {
  const p = {
    mode: 1,
    filter: 1,
    cutoff: 1200,
    res: 1.2,
    slope: 1,
    lfo2Shape: 4,
    lfo2Rate: 13,
    lfo2Sync: 0,
    route1Source: 2,
    route1Target: 0,
    route1Depth: 50,
    route4Source: 10,
    route4Target: 1,
    route4Depth: 35,
    route5Source: 6,
    route5Target: 7,
    route5Depth: 25,
  }
  const a = read(begin(p, pure), 24000, 128)
  assert.deepEqual(read(begin(p, pure), 24000, 211), a)
  assert.deepEqual(score(p, pure), a)
  assert.notDeepEqual(score({ ...p, route1Depth: 0 }, pure), a)
  assert.notDeepEqual(score({ ...p, route4Depth: 0 }, pure), a)
})

test('filter modes isolate low, high, band and notch responses and steeper slope rejects more highs', () => {
  const source = stereo(12000, (i) => 0.1 * (sine(100, i) + sine(1000, i) + sine(6000, i)))
  const response = (filterType, slope = 0) => {
    const a = score({ filter: 1, cutoff: 1000, filterType, slope }, source)[0].subarray(2400, 9600)
    return [100, 1000, 6000].map((hz) => amplitude(a, hz))
  }
  const low = response(0),
    high = response(1),
    band = response(2),
    notch = response(3)
  assert.ok(low[0] > 0.09 && low[2] < 0.005)
  assert.ok(high[2] > 0.09 && high[0] < 0.005)
  assert.ok(band[1] > 3 * Math.max(band[0], band[2]))
  assert.ok(notch[1] < 0.001 && Math.min(notch[0], notch[2]) > 0.09)
  assert.ok(response(0, 1)[2] < low[2] / 10)
})

test('amp curvature changes the attack shape, velocity response can be disabled and retrigger replaces a unison voice', () => {
  const onset = (ampCurve, velocity) =>
    read(begin({ ampCurve, attack: 20, velocity: 0 }, dc, 57, velocity), 1000)[0]
  const fast = onset(-100, 32)
  const slow = onset(100, 32)
  assert.ok(fast[479] > 0.35 && slow[479] < 0.15)
  near(fast[959], 0.5)
  near(slow[959], 0.5)
  assert.deepEqual(onset(100, 96), slow)
  for (const retrigger of [0, 1]) {
    const r = begin({ retrigger, mode: 1, voices: 2 }, dc)
    read(r, 480)
    r.receive({ type: 'down', key: 'b', midi: 57, velocity: 127 })
    const [left] = read(r, 480)
    near(left.at(-1), retrigger ? 0.5 : 1)
    assert.equal(r.voices.length, retrigger ? 1 : 2)
  }
})

test('global cents retune the held cycle and the original onset together', () => {
  for (const mode of [0, 1, 2]) {
    const a = read(begin({ mode, fine: 46, handoff: 100 }, pure), 18000)[0]
    for (const part of [a.subarray(200, 3600), a.subarray(10000)]) {
      near(pitch(part), 220 * 2 ** (46 / 1200), 0.17)
    }
  }
})

test('alternating loop reflects on both boundaries and release can run into the tail', () => {
  const r = begin(
    {
      mode: 1,
      loopStart: 25,
      loopEnd: 50,
      pingPong: 1,
      playTail: 1,
      release: 500,
    },
    ramp,
  )
  const v = r.voices[0]
  read(r, 1020)
  assert.equal(v.returning, true)
  near(v.pos, 978)
  read(r, 500)
  assert.equal(v.returning, false)
  near(v.pos, 522)
  lift(r)
  read(r, 610)
  assert.ok(v.pos > 1100)
  read(r, 1200)
  assert.equal(r.voices.length, 0)
  const tiny = begin({ mode: 1, pingPong: 1, transpose: 24, octave: 3 }, [new Float32Array([1, -1])], 99)
  read(tiny, 500)
  assert.ok(tiny.voices[0].pos >= 0 && tiny.voices[0].pos <= 1)
})

test('zero crossing trim snaps in source frames and link starts loops at the trim', () => {
  const { lo, hi, loopStart, loopEnd } = begin({ mode: 1, start: 5.2, end: 90, snap: 1, linkStart: 1 }, pure)
    .voices[0]
  assert.equal(lo, 1200)
  assert.equal(loopStart, 0)
  for (const i of [lo, hi, lo + loopEnd]) assert.ok(pure[0][i - 1] * pure[0][i] <= 0)
})

test('held unison applies deterministic detune and stereo width to one table', () => {
  const settings = { mode: 2, unison: 3, width: 100, detune: 23, handoff: 0 }
  const a = read(begin(settings, pure), 22000)
  assert.deepEqual(a, read(begin(settings, pure), 22000, 93))
  assert.ok(rms(a[0].subarray(6000).map((v, i) => v - a[1][6000 + i])) > 0.015)
  const m = read(begin({ ...settings, width: 0 }, pure), 22000)
  assert.deepEqual(m[0].subarray(6000), m[1].subarray(6000))
})
