import './core-sdk.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
const { device } = await import('../../packages/waterfall-core/music/waterfallmusic/devices/abyssal.ts')
import { still } from './abyssal-still.mjs'

const defaults = Object.fromEntries(device.dials.map((d) => [d.key, d.value]))
const base = Object.freeze({ ...defaults, ...still })
const sources = Array.from({ length: 16 }, (_, i) => {
  let seed = i + 124
  const wave = (delta) =>
    Float32Array.from({ length: 12000 }, (_, j) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const phase = (2 * Math.PI * (124 + 18 * i + delta) * j) / 24000
      return 0.22 * Math.cos(phase) + 0.06 * Math.sin(5 * phase) + 0.08 * (seed / 2147483648 - 1)
    })
  return Object.freeze({ left: wave(0), right: wave(2), rate: 24000, id: 'pad-' + (i + 1) })
})

function run(edits = {}, options = {}) {
  const patch = Object.freeze({ ...base, ...edits })
  const frame = {
    length: 4,
    rate: 24000,
    tempo: 120,
    channel: 1,
    notes: [],
    root: 440,
    scheduled: true,
    controls: [],
    sources,
    ...options,
  }
  const n = Math.ceil((frame.length * frame.rate * 15) / frame.tempo)
  frame.left = new Float32Array(n)
  frame.right = new Float32Array(n)
  device.render(patch, frame)
  return frame
}
const energy = (signal) => signal.reduce((sum, x) => sum + x * x, 0)

test('Continuous uses the shared tuning and goes silent when all sources are absent', () => {
  assert.equal(device.continuous({ ...base, mode: 0 }), true)
  assert.equal(device.continuous({ ...base, mode: 1 }), false)
  const empty = run({ mode: 0 }, { sources: [] })
  assert.equal(energy(empty.left) + energy(empty.right), 0)
  const a = run({ mode: 0 })
  assert.ok(energy(a.left) > 0)
  const b = run({ mode: 0 }, { root: 432 })
  assert.notDeepEqual(a.left, b.left)
  const c = run(
    { mode: 0, lane: (base.lane + 1) % 32 },
    { notes: [{ at: 0, note: 30, length: 1, velocity: 100 }] },
  )
  assert.deepEqual(a.left, c.left)
  assert.deepEqual(a.right, c.right)
  const zero = run({ mode: 0, len31: 0, v31: 0 })
  assert.equal(energy(zero.left) + energy(zero.right), 0)
})
test('Keys uses the last active note, respects both note edges and returns to the held pitch', () => {
  const a = { at: 1, note: 55, length: 2, velocity: 90 },
    b = { at: 1.5, note: 64, length: 0.5, velocity: 110 }
  const play = (notes) => run({ mode: 1 }, { notes })
  const empty = play([])
  assert.equal(energy(empty.left) + energy(empty.right), 0)
  const both = play([a, b])
  assert.equal(energy(both.left.subarray(0, 3000)), 0)
  assert.ok(energy(both.left.subarray(3000, 4500)) > 0)
  assert.notDeepEqual(play([a]).left, both.left)
  assert.deepEqual(play([b, a]).left, both.left)
  assert.deepEqual(play([{ ...a, length: 0.5 }, b, { ...a, at: 2, length: 1 }]).left, both.left)
  assert.notDeepEqual(play([{ ...a, curves: { bend: [0, 2, -2, 0] } }]).left, play([a]).left)
  assert.ok(energy(both.left.subarray(9000)) > 0)
  assert.equal(Math.abs(both.left.at(-1)), 0)
})

test('Abyssal programs use valid independent controls and render distinct stereo audio', () => {
  const dials = new Map(device.dials.map((d) => [d.key, d]))
  assert.equal(dials.size, device.dials.length)
  for (const d of device.dials) {
    assert.notEqual(d.key, 'root')
    assert.doesNotMatch(d.key + ' ' + d.label, /tempo|bpm|swing|tuning|reference pitch/i)
  }
  for (let i = 0; i < 32; i++) {
    assert.equal(dials.get('v' + i).max, 100)
    assert.equal(dials.get('len' + i).max, 64)
    for (let j = 0; j < 16; j++) assert.equal(dials.get('g' + i + '_' + j).max, 100)
  }
  const programs = new Map()
  for (const { name, patch: own } of device.presets) {
    assert.ok(name.trim() && !programs.has(name))
    const patch = { ...defaults, ...own }
    for (const [key, value] of Object.entries(patch)) {
      const d = dials.get(key)
      assert.ok(
        d && value >= d.min && value <= d.max && Number.isInteger((value - d.min) / d.step),
        name + ' ' + key,
      )
    }
    const { left, right } = run(patch, {
      rate: 12000,
      notes: [{ at: 0, length: 4, note: 60, velocity: 100 }],
    })
    for (const side of [left, right]) {
      assert.ok(side.every((x) => Math.abs(x) <= 1) && energy(side) > 1e-5, name)
    }
    for (const [prior, audio] of programs) {
      const difference = left.reduce((sum, x, i) => sum + (x - audio[i]) ** 2, 0)
      assert.ok(difference > 1e-5, name + ' vs ' + prior)
    }
    programs.set(name, left)
  }
  assert.ok(programs.size >= 12)
})

// One centered strand, neutral filter and no motion or effect returns.
function dryStrand(index = 0) {
  const patch = {
    bankA: 2,
    bankB: 0,
    octA: 0,
    octB: 0,
    key: 60,
    mode: 0,
    v8: 100,
    v9: 0,
    v10: 40,
    v11: 40,
    v12: 0,
    v13: 0,
    v14: 75,
    v15: 75,
    v16: 0,
    v20: 100,
    v21: 0,
    v22: 50,
    v23: 50,
    v25: 0,
    v26: 0,
    v28: 0,
    v30: 0,
    v31: 80,
  }
  for (let i = 0; i < 32; i++) patch['len' + i] = 0
  for (let i = 0; i < 8; i++) {
    patch['v' + i] = i === index ? 80 : 0
    patch['a' + i] = 0
    patch['b' + i] = 0
  }
  return patch
}

test('each strand routes either pitch lane, sums both and ignores neighbouring switches', () => {
  for (let i = 0; i < 8; i++) {
    const patch = dryStrand(i)
    const play = (edits) => run({ ...patch, ...edits }, { rate: 12000, length: 1 }).left
    const plain = play({})
    const a = 'a' + i,
      b = 'b' + i,
      octave = i < 4 ? 'octA' : 'octB'
    assert.ok(energy(plain) > 1e-5, 'strand ' + i)
    const up = play({ [a]: 1 })
    assert.deepEqual(up, play({ [octave]: 1 }), a)
    assert.deepEqual(play({ [b]: 1 }), play({ [octave]: -1 }), b)
    assert.deepEqual(play({ [a]: 1, [b]: 1 }), plain)
    assert.deepEqual(play({ ['a' + ((i + 1) % 8)]: 1 }), plain)
    assert.ok(
      up.some((x, n) => Math.abs(x - plain[n]) > 1e-4),
      a,
    )
  }
})

test('scan, width and grain shape are confined to the selected bank', () => {
  for (const bank of [0, 1]) {
    const patch = dryStrand(4 * bank)
    const play = (edits) => run({ ...patch, ...edits }, { length: 1 }).left
    const centered = play({})
    const other = {}
    for (const [lane, value] of [
      [10, 90],
      [12, 100],
      [14, 0],
    ]) {
      const key = 'v' + (lane + bank)
      const changed = play({ [key]: value })
      assert.ok(
        changed.some((x, i) => Math.abs(x - centered[i]) > 1e-4),
        key,
      )
      other['v' + (lane + 1 - bank)] = value
    }
    assert.deepEqual(play(other), centered)
  }
})

test('host tuning and low-pass cutoff follow the selected take independently of slot order', () => {
  const tone = Float32Array.from(
    { length: 12000 },
    (_, i) => 0.5 * Math.sin((2 * Math.PI * 261.625565 * i) / 24000),
  )
  const take = { id: 'pad-3', rate: 24000, left: tone, right: tone }
  const patch = { ...dryStrand(), key: 69 }
  const play = (root, options = {}) => run(patch, { root, sources: [take], ...options }).left
  for (const root of [432, 460]) {
    const signal = play(root)
    let cycles = 0
    for (let i = 1; i < signal.length; i++) if (signal[i] > 0 && signal[i - 1] <= 0) cycles++
    assert.ok(Math.abs(cycles * 2 - root) < 5, 'measured Hz ' + cycles * 2)
    assert.deepEqual(signal, play(root, { tempo: 240, length: 8, channel: 16, sources: [sources[0], take] }))
  }
  assert.equal(energy(play(440, { sources: [sources[0]] })), 0)
  const lowPass = run({ ...patch, v20: 0 }, { sources: [take] })
  assert.ok(energy(lowPass.left) < energy(play(440)) * 0.02)
})

test('all 32 motion lanes override their manual faders and survive patch recall', () => {
  const manual = { ...dryStrand(), a0: 1, b4: 1 }
  const loop = {}
  for (let i = 0; i < 32; i++) {
    const value = 30 + i
    manual['v' + i] = value
    loop['v' + i] = 0
    loop['len' + i] = 2 * (i + 1)
    for (let j = 0; j < 16; j++) loop['g' + i + '_' + j] = value
  }
  const edits = { ...manual, ...loop, lane: 31 }
  const expected = run({ ...manual, lane: 0 })
  const recalled = run(JSON.parse(JSON.stringify(edits)))
  for (const side of ['left', 'right']) {
    assert.ok(energy(expected[side]) > 1e-5)
    assert.deepEqual(recalled[side], expected[side])
  }
})

test('two motion periods repeat independently on the host grid, including across the seam', () => {
  const patch = { ...dryStrand(), len0: 2, len31: 4 }
  for (let j = 0; j < 16; j++) {
    patch['g0_' + j] = j < 8 ? 100 : 0
    patch['g31_' + j] = j < 8 ? 100 : 0
  }
  for (const tempo of [90, 180]) {
    const { left, rate } = run(patch, { rate: 12000, tempo, length: 6 })
    const step = (rate * 15) / tempo
    // From sample to sample, which leaves out the high-pass at 8 Hz as it settles.
    const change = left.map((x, i) => x - (left[i - 1] ?? 0))
    const level = (tick) => energy(change.subarray((tick + 0.3) * step, (tick + 0.6) * step))
    assert.ok(level(0) > 1e-5 && level(4) > 1e-5)
    for (const tick of [1, 2, 3, 5]) assert.ok(level(tick) < 1e-6 * level(0), 'tick ' + tick)
  }
})

test('output moves through intermediate levels approaching the loop boundary', () => {
  // 1 kHz has 24 samples in a period. Two of them show the level.
  const tone = Float32Array.from({ length: 12000 }, (_, i) => 0.25 * Math.sin((2 * Math.PI * i) / 24))
  const patch = { ...dryStrand(), len31: 4, v31: 0 }
  for (let j = 0; j < 16; j++) patch['g31_' + j] = j < 8 ? 100 : 0
  const { left } = run(patch, {
    length: 5,
    sources: [{ id: 'pad-3', rate: 24000, left: tone, right: tone }],
  })
  // The last segment runs from tick 3.75 to 4.0 at 3000 samples per tick.
  const at = (tick) => energy(left.subarray(tick * 3000 - 24, tick * 3000 + 24))
  assert.ok(at(3.7) < at(3.85) && at(3.85) < at(3.93) && at(3.93) < at(4.1))
})

test('Spin trades stereo energy and room and chord tails decay independently', () => {
  const patch = dryStrand()
  const plain = run(patch)
  assert.deepEqual(plain.left, plain.right)
  const bypassed = run({ ...patch, v24: 100, v27: 100, v29: 100, chord: 4 })
  assert.deepEqual(plain.left, bypassed.left)
  assert.deepEqual(plain.right, bypassed.right)
  const spin = run({ ...patch, v24: 100, v25: 100 })
  const side = (audio, start) => energy(audio.subarray(start, start + 1000))
  assert.ok(side(spin.right, 1000) > 2 * side(spin.left, 1000))
  assert.ok(side(spin.left, 4000) > 2 * side(spin.right, 4000))

  const burst = { ...patch, len0: 8 }
  for (let j = 0; j < 16; j++) burst['g0_' + j] = j < 2 ? 100 : 0
  const tail = (edits) => run({ ...burst, ...edits }).left.subarray(9600)
  assert.ok(energy(tail({})) < 1e-12)
  for (const [level, decay] of [
    ['v26', 'v27'],
    ['v28', 'v29'],
  ]) {
    const short = tail({ [level]: 100, [decay]: 0 })
    const long = tail({ [level]: 100, [decay]: 100 })
    assert.ok(energy(long) > 10 * energy(short) && energy(long) > 1e-10, decay)
  }
  assert.notDeepEqual(tail({ v26: 100, chord: 1 }), tail({ v26: 100, chord: 2 }))
})

function dryTape(edits, left, right = new Float32Array(left.length), rate = 24000) {
  const p = {
    mode: 0,
    key: 60,
    bankA: 1,
    bankB: 2,
    tape: 0,
    rev: 0,
    v16: 80,
    v17: 50,
    v18: 0,
    v19: 100,
    v20: 100,
    v21: 0,
    v22: 50,
    v23: 50,
    v25: 0,
    v26: 0,
    v28: 0,
    v30: 0,
    v31: 80,
  }
  for (let i = 0; i < 32; i++) p['len' + i] = 0
  for (let i = 0; i < 8; i++) p['v' + i] = 0
  return run({ ...p, ...edits }, { rate, sources: [{ id: 'pad-1', rate: 32000, left, right }] })
}

test('tape keeps its pitch across moving loop boundaries and both octave extremes', () => {
  const tone = Float32Array.from(
    { length: 16000 },
    (_, i) => 0.25 * Math.sin((2 * Math.PI * 261.63 * i) / 32000),
  )
  const motion = { len18: 2, len19: 1 }
  for (let i = 0; i < 16; i++) {
    motion['g18_' + i] = Math.min(i, 16 - i) * 12
    motion['g19_' + i] = i * 6
  }
  for (const v17 of [0, 50, 100]) {
    const { left, right } = dryTape({ ...motion, v17 }, tone)
    assert.equal(energy(right), 0)
    let cycles = 0
    for (let i = 1; i < left.length; i++) if (left[i - 1] <= 0 && left[i] > 0) cycles++
    const expected = 0.5 * 261.63 * 2 ** ((v17 - 50) / 25)
    assert.ok(Math.abs(cycles - expected) < 2 + expected * 0.01, 'pitch ' + v17 + ', cycles ' + cycles)
  }
})

test('tape reverses the trimmed interval and crossfades the loop without a hard edge', () => {
  // A tone that grows from silence, so its level tells the place on the tape. Two
  // octaves above middle C, the pitch of the recording, loops join in phase.
  const hz = 4 * 261.625565
  const ramp = Float32Array.from(
    { length: 8000 },
    (_, i) => (i / 16000) * Math.sin((2 * Math.PI * hz * i) / 32000),
  )
  const silence = new Float32Array(ramp.length)
  const { left, right } = dryTape({}, silence, ramp)
  assert.equal(energy(left), 0)
  const most = Math.max(...right)
  /** The place in the recording around a sample, 0 to 1. */
  const place = (signal, at) => Math.max(...signal.subarray(at - 24, at + 24)) / most
  assert.ok(place(right, 600) < 0.2)
  assert.ok(place(dryTape({ rev: 1 }, ramp).left, 600) > 0.8)
  assert.ok(place(dryTape({ rev: 1, v19: 0 }, ramp).left, 600) < 0.2)
  assert.ok(place(dryTape({ v18: 100 }, ramp).left, 600) > 0.8)
  const motion = { len18: 4, v19: 0 }
  for (let i = 0; i < 16; i++) motion['g18_' + i] = i < 8 ? 0 : 100
  const sweep = dryTape(motion, ramp).left
  assert.ok(place(sweep, 3000) < 0.2 && place(sweep, 9000) > 0.8)
  for (const signal of [right, sweep]) {
    let jump = 0
    for (let i = 601; i < signal.length - 600; i++) jump = Math.max(jump, Math.abs(signal[i] - signal[i - 1]))
    // The steepest place of the clean tone at 24 kHz.
    const clean = 2 * Math.sin((Math.PI * hz) / 24000) * Math.max(...signal)
    assert.ok(jump < 1.1 * clean, 'loop jump ' + jump + ' against ' + clean)
  }
})

test('tape handles short and unequal channels at both render-rate limits', () => {
  const l = Float32Array.of(0.2, -0.1, 0.1)
  const r = Float32Array.of(0.1, -0.2)
  const patch = { rev: 1, v17: 100, v18: 100, v19: 0 }
  for (const rate of [8000, 96000]) {
    const { left, right } = dryTape(patch, l, r, rate)
    assert.ok(left.every(Number.isFinite) && right.every(Number.isFinite))
  }
  assert.equal(energy(dryTape({ tape: 1 }, l, r).left), 0)
  assert.equal(energy(dryTape(patch, l, r.subarray(0, 1)).left), 0)
})

test('ring multiplication needs both banks, while the tape keeps its own path', () => {
  const patch = { ...dryStrand(), blend: 4 }
  assert.equal(energy(run(patch).left), 0)
  assert.ok(energy(run({ ...patch, v4: 80 }).left) > 0)
  assert.ok(energy(run({ ...patch, v16: 80 }).left) > 0)
  const both = { ...patch, tapeRoute: 3 }
  assert.deepEqual(run({ ...both, v16: 75 }).left, run({ ...patch, v16: 75 }).left)
  assert.notDeepEqual(run({ ...patch, v16: 75, tapeRoute: 1 }).left, run({ ...patch, v16: 75 }).left)
  assert.notDeepEqual(
    run({ ...patch, v4: 80, v26: 80, chordRoute: 1 }).left,
    run({ ...patch, v4: 80, v26: 80 }).left,
  )
})

test('echo crosses to the other side at a clocked distance, independent of room and ring time', () => {
  const left = Float32Array.from({ length: 10000 }, (_, i) => (i < 2000 ? 0.2 : 0))
  const patch = {
    ...dryStrand(),
    v0: 0,
    tape: 0,
    v16: 100,
    v17: 50,
    v18: 0,
    v19: 100,
    rev: 0,
    echo: 2,
    returnGain: 0,
  }
  for (const tempo of [90, 120, 180]) {
    const out = run(patch, {
      tempo,
      sources: [{ id: 'pad-1', rate: 24000, left, right: new Float32Array(left.length) }],
    })
    assert.equal(
      out.right.findIndex((x) => Math.abs(x) > 0.001),
      Math.round((2 * 24000 * 15) / tempo),
    )
  }
})
test('four gesture speeds scale the period without transposing a voice', () => {
  const patch = { ...dryStrand(), len31: 8 }
  for (let i = 0; i < 16; i++) patch['g31_' + i] = i * 6
  for (const [speed, length] of [
    [0, 16],
    [1, 8],
    [2, 4],
    [3, 2],
  ]) {
    assert.deepEqual(run({ ...patch, speed }).left, run({ ...patch, len31: length }).left)
  }
})
