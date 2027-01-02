import './core-sdk.mjs'
import assert from 'node:assert/strict'
const { device } = await import('../../examples/mixer/waterfallmusic/devices/breakdeck.ts')

const base = Object.fromEntries(device.dials.map(f => [f.key, f.value]))
assert.equal(device.dials.length, Object.keys(base).length)
assert.equal(device.continuous(base), true)
for (const f of device.dials) {
  if (f.hidden) continue
  if (f.choices) assert.equal(f.choices.length, f.max - f.min + 1)
  for (const { patch } of device.presets) {
    assert(Number.isInteger(patch[f.key]) && patch[f.key] >= f.min && patch[f.key] <= f.max, f.key)
  }
}
const run = (patch = {}, options = {}) => {
  const frame = { rate: 16000, tempo: 120, length: 16, channel: 1, notes: [], controls: [],
    sources: [], root: 440, ...options }
  const n = Math.ceil(frame.rate * frame.length * 15 / frame.tempo)
  frame.left = new Float32Array(n)
  frame.right = new Float32Array(n)
  device.render(Object.freeze({ ...base, ...patch }), Object.freeze(frame))
  for (const side of [frame.left, frame.right]) assert(side.every(s => Number.isFinite(s) && Math.abs(s) <= 1))
  return frame
}
const sample = (fn, n = 32000) => {
  const left = Float32Array.from({ length: n }, (_, i) => fn(i, n))
  return Object.freeze({ id: 'pulse', rate: 16000, left, right: left.slice() })
}
const peak = a => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
const energy = a => a.reduce((n, v) => n + v * v, 0)
const above = (a, t = 0.05) => Array.from(a.keys()).filter(i => Math.abs(a[i]) > t)
const dry = {
  bank: 1, mix: 0, level: 100, glide: 0, cueCount: 1, cue0: 0, reelCount: 1, reel0: 0,
  spanCount: 1, span0: 11, pitchCount: 1, pitch0: 0, accentCount: 1, accent0: 3, release: 2000,
}
const asset = sample(i => i % 8000 === 100 ? 0.2 + Math.floor(i / 8000) * 0.1 : 0)
const before = asset.left.slice()
const audition = (patch = {}, source = asset, options = {}) =>
  run({ ...dry, ...patch }, { sources: [source], ...options })
const note = (note, at, length) => Object.freeze({ note, at, length, velocity: 127 })
assert.equal(peak(run(dry).left), 0)
assert.equal(peak(audition({ selected: 2 }).left), 0)
assert.deepEqual(above(audition().left), [100, 8100, 16100, 24100])
assert.deepEqual(above(audition({ span0: 3 }).left), Array.from({ length: 16 }, (_, i) => 100 + 2000 * i))
const repeats = audition({ spanRate: 6, spanCount: 2, span0: 7, span1: 1 }).left
assert.deepEqual(above(repeats.slice(0, 16000)), [100, 8100, 9100, 10100, 11100, 12100, 13100, 14100, 15100])
const reordered = audition({ cueRate: 6, cueCount: 2, cue1: 8 }).left
assert.equal(reordered[8100], reordered[24100])
assert(reordered[8100] > reordered[100] * 1.95)
assert.equal(above(audition({ offset: 4 }).left)[0], 100)
assert.equal(above(audition({ fine: 3 }).left)[0], 40)
const other = sample(i => i === 333 ? 0.75 : 0)
const change = audition({ reelRate: 6, reelCount: 2, reel1: 1 }, asset, { sources: [asset, other] }).left
assert.deepEqual(above(change), [100, 8333, 16100, 24333])
assert.deepEqual(asset.left, before)

const sustained = sample(() => 0.25)
const accents = audition({ accentCount: 2, accent1: 2, high: 120, mid: 60 }, sustained).left
assert(Math.abs(accents[160] / accents[2160] - 2) < 0.001)
assert(audition({ release: 32 }, sustained).left[1999] < accents[1999] / 10)
assert.equal(energy(audition({ accent0: 0 }, sustained).left), 0)
const sine = sample(i => 0.4 * Math.sin(Math.PI * i / 40))
const crossings = (a, start, end) => a.slice(start, end).reduce((n, s, i, arr) => n + +(s > 0 && arr[i - 1] <= 0), 0)
const transposed = audition({ pitchCount: 2, pitchRate: 6, pitch1: 12 }, sine).left
assert(Math.abs(crossings(transposed, 400, 6800) - 80) < 2)
assert(Math.abs(crossings(transposed, 8400, 14800) - 160) < 2)
const held = { zone: 0, size: 11, strike: 60 }
const midi = [note(60, 0, 4), note(72, 4, 4)]
assert.deepEqual(audition(held, sine).left, audition({ zone: 0, size: 11 }, sine, { notes: [note(60, 0, 16)] }).left)
const turns = glide => crossings(audition({ zone: 0, size: 11, glide }, sine, { notes: midi }).left, 8100, 10500)
assert(turns(0) > turns(200) * 1.5)
const ramp = sample((i, n) => i / n - 0.5)
for (const rate of [44100, 48000]) {
  const render = notes => audition({ size: 1, zone: 8 }, ramp, { notes, rate }).left
  const steady = render([])
  for (const release of [3.99, 4.01, 9]) {
    const filled = render([note(62, 1.25, release - 1.25)])
    const landing = Math.round(Math.ceil(release) * rate / 8)
    assert.notEqual(filled[landing - 200], steady[landing - 200])
    assert.deepEqual(filled.slice(landing + 100), steady.slice(landing + 100))
  }
  const restored = JSON.parse(JSON.stringify({ ...dry, span0: 7 }))
  const events = audition(restored, asset, { rate }).left
  assert.deepEqual(events, audition({ ...dry, span0: 7 }, asset, { rate }).left)
  for (let i = 0; i < 4; i++) {
    const onset = Math.round(rate * (i / 2 + 100 / 16000))
    assert(peak(events.slice(onset - 2, onset + 3)) > 0.15)
  }
}

const clean = { mix: 100, shape: 0, filter: 0, pan: 0, echo: 0, space: 0, comp: 0 }
const fx = (params, src = sine, options = {}) => audition({ ...clean, ...params }, src, options)
const filtered = follow => fx({ filter: 1, lp: 170, follow }).left
assert(energy(filtered(100)) > energy(filtered(0)) * 1.25)
assert(energy(fx({ shape: 1, pre: 500, color: 100 }).left) > 2 * energy(fx({}).left))
const stereo = fx({ pan: 1, width: 80 }, sustained)
assert(stereo.right[8000] > 2 * stereo.left[8000] && stereo.right[24000] < 0.5 * stereo.left[24000])
const impulse = sample(i => i === 100 ? 0.6 : 0)
// Equal start positions in two cells play the slice twice. A single cell
// leaves the head running until the Length lane asks it to start again.
assert.deepEqual(above(audition({ cueRate: 4, cueCount: 2, cue1: 0 }, impulse).left),
  Array.from({ length: 8 }, (_, i) => 100 + 4000 * i))
assert.deepEqual(above(audition({ cueRate: 4 }, impulse).left), [100])
// A straight row of eighths must preserve the attack at every join, even
// when the ideal cut is between two output samples.
const straight = { cueRate: 4, cueCount: 8 }
for (let i = 0; i < 8; i++) straight['cue' + i] = i * 2
for (const tempo of [120, 121, 147]) {
  const render = patch => audition(patch, sine, { tempo, rate: 48000 })
  const plain = render({}), sliced = render(straight)
  for (const side of ['left', 'right'])
    assert(sliced[side].every((x, i) => x === plain[side][i]), 'unbroken eighths at ' + tempo)
}
for (const rate of [16000, 44100, 48000]) {
  const smoothJoin = (a, at) => {
    for (let i = at - 8; i <= at + rate * .002; i++)
      assert(Math.abs(a[i] - a[i - 1]) <= 1.1 / (rate * .0012), 'jump at frame ' + i + ' at ' + rate)
  }
  for (const direction of [0, 1]) {
    const wrapped = audition({ pitch0: 12, direction, cue0: direction ? 15 : 0 }, ramp, { rate })
    for (const side of [wrapped.left, wrapped.right]) {
      smoothJoin(side, rate)
      assert(side[rate - 100] * side[rate + 100] < 0, 'wrap still lands on the other side')
    }
  }
  for (const velocity of [1, 127]) {
    const notes = [{ ...note(60, 0, 4), velocity: 128 - velocity }, { ...note(60, 4, 4), velocity }]
    const changed = audition({ zone: 0, size: 11 }, sustained, { rate, notes })
    for (const side of [changed.left, changed.right]) {
      smoothJoin(side, rate / 2)
      assert(Math.abs(side[rate / 2 + 100] - 0.25 * velocity / 127) < 1e-7)
    }
  }
}
// At 121 BPM, rounding the onset and period separately starts this roll
// one sample before the reel changes and plays the wrong source for a step.
const landing = audition({ size: 3, reelRate: 4, reelCount: 2, reel1: 1 }, sustained, {
  rate: 48000, tempo: 121, sources: [sustained, sample(() => -0.25)], notes: [note(60, 1, 3)],
})
assert.equal(landing.left[Math.round(48000 * 30 / 121) + 100], -0.25)
// An overfull first bar must leave room for a scheduled roll in bar two.
const full = audition({ accent0: 0 }, sustained, {
  bars: 2, length: 32, notes: [...Array(1024).fill(note(60, 0, 1)), note(60, 16, 1)],
})
assert.equal(full.left[32100], 0.25)

for (const tempo of [120, 150]) {
  for (const sync of [0, 1]) {
    const delayed = fx({ sync, echo: 100, feedback: 0, timeL: 100, timeR: 250, tapL: 2, tapR: 4 }, impulse, { tempo })
    const first = Math.round(100 * 120 / tempo)
    assert.deepEqual(above(delayed.left), [first, first + (sync ? 240000 / tempo : 1600)])
    assert.deepEqual(above(delayed.right), [first, first + (sync ? 480000 / tempo : 4000)])
  }
}
assert(energy(fx({ space: 90 }, impulse).left.slice(250)) > 0.001)
assert.equal(energy(fx({ space: 90, mix: 0 }, impulse).left.slice(250)), 0)
assert(energy(fx({ comp: 1, threshold: -30 }, sustained).left) < 0.2 * energy(fx({}, sustained).left))
const signatures = new Set()
for (const { name, patch } of device.presets) {
  const { left, right } = run(patch)
  assert(peak(left) > 0.15 && energy(left) > 1 && energy(right) > 1)
  signatures.add(energy(left))
  console.log(name, 'peak', peak(left).toFixed(3), 'RMS', Math.sqrt(energy(left) / left.length).toFixed(3))
}
assert.equal(signatures.size, device.presets.length)
assert.deepEqual(run().left, run(JSON.parse(JSON.stringify(base))).left)
assert.notDeepEqual(run().left, run({}, { root: 432 }).left)
assert.equal(energy(run({ level: 0 }).left), 0)

// Triplet and quarter-step periods use absolute frame positions. A rounded
// period accumulated 64 times would drift even over this single bar.
for (const rate of [44100, 48000]) {
  const rolled = audition({ zone: 0, size: 0 }, impulse, { rate, notes: [note(60, 0, 16)] }).left
  const onsets = []
  for (let i = 0; i < rolled.length; i++) {
    if (rolled[i] > 0.1 && !(rolled[i - 1] > 0.1)) onsets.push(i)
  }
  assert.equal(onsets.length, 64)
  onsets.forEach((v, i) =>{ assert(Math.abs(v - rate * (i / 32 + 100 / 16000)) <= 3)})
  const pattern = { cueCount: 7, cueRate: 2, spanCount: 5, spanRate: 2, accentCount: 4, accentRate: 2,
    cue0: 0, cue1: 2, cue2: 5, cue3: 3, cue4: 14, cue5: 9, cue6: 15,
    span0: 0, span1: 1, span2: 2, span3: 3, span4: 5, accent0: 3, accent1: 1, accent2: 2, accent3: 3 }
  const sequence = audition(pattern, ramp, { length: 561, rate }).left
  const portion = start => sequence.slice(start + 250, start + Math.round(rate / 8) - 20)
  for (let i = 1; i <= 4; i++) assert.deepEqual(portion(140 * i * rate / 8), portion(0))
  assert.notDeepEqual(portion(16 * rate / 8), portion(0))
}
assert(audition({ direction: 1 }, ramp).left[170] > audition({}, ramp).left[170])
assert(peak(run({}, { length: 1, tempo: 30 }).left) > 0.2)
assert(peak(run({}, { length: 24, tempo: 300 }).left) > 0.2)

// Read the event bindings of the device face and dispatch directly to the
// callbacks. The same guarded patch merge prevents an old release from
// cancelling a later trigger.
let patch = { ...base }
const tag = (strings, ...values) => ({ strings, values })
const bindings = () => {
  const { strings, values } = device.face({
    html: tag, svg: tag, tick: 0, now: () => 4.125, patch: Object.freeze(patch),
    channel: 1, notes: [], tempo: 120, length: 16, controls: [],
    change: (edit, expected = {}) => {
      if (Object.entries(expected).every(([k, v]) => patch[k] === v)) patch = { ...patch, ...edit }
    },
  })
  return (name, occurrence = 0) => values.filter((_, i) => strings[i].endsWith('@' + name + '='))[occurrence]
}
const currentTarget = {
  dataset: {}, focus() {}, setPointerCapture() {}, hasPointerCapture: () => true,
  getBoundingClientRect: () => ({ left: 0, bottom: 160, width: 160, height: 160 }),
}
const fire = (type, n = 0, clientX = 40, clientY = 80) => bindings()(type, n)({
  currentTarget, type, pointerId: 1, isPrimary: true, clientX, clientY, button: 0, key: 'q', preventDefault() {}, stopPropagation() {},
})
fire('pointerdown')
assert.deepEqual([patch.strike, patch.mark, patch.zone, patch.size], [60, 50, 4, 6])
const pointed = audition({ ...patch, ...dry }, sine).left
fire('pointermove', 0, 60)
assert.deepEqual([patch.zone, patch.size], [6, 6])
fire('pointermove', 0, 60, 120)
assert.deepEqual([patch.zone, patch.size], [6, 3])
fire('lostpointercapture')
assert.equal(patch.strike, 0)
patch = { ...base, size: 6 }
fire('keydown')
assert.deepEqual(audition({ ...patch, ...dry }, sine).left, pointed)
fire('keyup')
assert.deepEqual(patch, { ...base, size: 6 })
fire('keydown')
patch = { ...patch, strike: 72 }
fire('blur')
assert.equal(patch.strike, 72)
patch = { ...base }
fire('pointerdown', 1)
assert.deepEqual([patch.offset, patch.selected], [4, 9])
fire('pointerup', 1)
assert.deepEqual([patch.offset, patch.selected], [4, 0])
patch = { ...patch, latch: 1 }
fire('pointerdown', 1, 40, 100)
fire('pointerup', 1)
assert.deepEqual([patch.offset, patch.selected], [4, 7])
fire('pointerdown', 2, 0, 80)
assert.deepEqual([patch.hp, patch.lp], [10, 1643])

const between = { reelRate: 2.4, reel0: 0.2, pitchCount: 3.9, span0: 2.4, spanCount: 0.8, accent1: 1.8 }
const snapped = { reelRate: 2, reel0: 0, pitchCount: 4, span0: 2, spanCount: 1, accent1: 2 }
assert.deepEqual(run(between).left, run(snapped).left)
