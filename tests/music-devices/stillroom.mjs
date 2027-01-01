import './core-sdk.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { html, svg } from 'lit'
const { device } = await import('../../examples/mixer/waterfallmusic/devices/stillroom.ts')

const defaults = Object.fromEntries(device.dials.map(d => [d.key, d.value]))
// One bar that reads a share of the memory with even grains, off the grid, and
// glides position and level each in its own time.
const plain = { read: 0, travel: 0, repeats: 0 }
for (const k of '12345678') Object.assign(plain, { ['snap' + k]: 0, ['spread' + k]: 0 })
const clean = {
  ...plain,
  mix: 100, count: 1, filter: 0, pan: 0, scatter: 0, echo: 0,
  feedback1: 0, feedback2: 0, size1: 50, size2: 50, smear1: 2, smear2: 2,
  jitter1: 0, jitter2: 0, transpose2: 0, level1: 100, level2: 100,
  glide1: 0, glide2: 0, slew1: 0, slew2: 0, position1: 25, position2: 75,
  freeze: 1, latch: 4,
}
const score = { tempo: 120, channel: 1, rate: 8000, root: 440, length: 12, sources: [], controls: [], notes: [] }
const tone = hz => (i, rate) => 0.24 * Math.sin(2 * Math.PI * i * hz / rate)
const source = tone(240)
const silence = () => 0
const note = (at, n, length = 1) => Object.freeze({ at, note: n, length, velocity: 100 })
function audio(patch, l = source, r = silence, params = {}) {
  const s = { ...score, ...params }
  const n = Math.round(s.length * s.rate * 15 / s.tempo)
  const left = Float32Array.from({ length: n }, (_, i) => l(i, s.rate))
  const right = Float32Array.from({ length: n }, (_, i) => r(i, s.rate))
  device.render(Object.freeze({ ...defaults, ...patch }), Object.freeze({ ...s, left, right }))
  return { left, right }
}
const play = (patch, ...args) => audio({ ...clean, ...patch }, ...args).left
function rms(samples, start = 0, end = samples.length) {
  let sum = 0
  for (let i = start; i < end; i++) sum += samples[i] ** 2
  return Math.sqrt(sum / (end - start))
}
function crossings(samples, start = 6000) {
  let count = 0
  for (let i = start; i < samples.length; i++) if (samples[i - 1] <= 0 && samples[i] > 0) count++
  return count
}

test('all programs produce distinct bounded stereo results, remember no samples and preserve dry bypass', () => {
  assert.equal(device.id, 'stillroom')
  assert.equal(device.kind, 'effect')
  assert.equal(Object.keys(defaults).length, device.dials.length)
  const prints = new Set()
  for (const program of device.presets) {
    for (const [key, value] of Object.entries({ ...defaults, ...program.patch })) {
      const d = device.dials.find(d => d.key === key)
      assert.ok(d && value >= d.min && value <= d.max && (d.step !== 1 || Number.isInteger(value)), key)
    }
    const a = audio(program.patch, source, tone(361))
    const b = audio({ ...program.patch }, source, tone(361))
    assert.deepEqual(b, a)
    assert.ok(rms(a.left) > 0.01 && rms(a.right) > 0.01)
    assert.ok(a.left.every(v => Math.abs(v) <= 1) && a.right.every(v => Math.abs(v) <= 1))
    prints.add(rms(a.left).toFixed(6))
    const empty = audio(JSON.parse(JSON.stringify({ ...program.patch, freeze: 1 })), silence)
    assert.equal(rms(empty.left) + rms(empty.right), 0)
  }
  assert.equal(prints.size, device.presets.length)
  assert.deepEqual(play({ mix: 0 }), Float32Array.from({ length: 12000 }, (_, i) => source(i, 8000)))
})

test('two separate bursts remain addressable by position and isolated by side', () => {
  const l = i => Math.abs(i - 1000) < 70 ? 0.5 : 0
  const r = i => Math.abs(i - 3000) < 70 ? -0.5 : 0
  for (const [position1, wanted, unwanted] of [[25, 'left', 'right'], [75, 'right', 'left']]) {
    const a = audio({ ...clean, position1 }, l, r)
    assert.ok(rms(a[wanted], 5000) > 0.03)
    assert.equal(rms(a[unwanted], 5000), 0)
  }
  assert.notDeepEqual(play({}, l), play({ size1: 98 }, l))
  assert.ok(rms(play({ history: 0.25, position1: 50 }, l), 5000) === 0)
  assert.ok(rms(play({ history: 0.25, position1: 50 }, r), 5000) > 0.03)
})

test('freeze excludes new input and return, while scene progression and manual hold stay independent', () => {
  const before = (i, r) => i < 4000 ? source(i, r) : 0
  const after = (i, r) => before(i, r) + (i >= 4000 ? 0.9 : 0)
  const p = { count: 2, dwell1: 5, dwell2: 2, level2: 0 }
  const a = play(p, before)
  assert.deepEqual(a, play(p, after))
  assert.deepEqual(a, play({ ...p, feedback2: 89 }, after))
  assert.ok(rms(a, 4500, 5000) > 0.03)
  assert.equal(rms(a, 5000, 7000), 0)
  assert.ok(rms(a, 7100, 8500) > 0.03)
  assert.ok(rms(play({ ...p, mode: 1, holdAt: 4 }, before), 5100, 6800) > 0.03)
  assert.equal(rms(play({ ...p, mode: 1, holdAt: 5.1 }, before), 5100), 0)
  assert.equal(rms(play({ ...p, mode: 2, scene: 2 }, before)), 0)
  assert.deepEqual(a, play({ ...p, level3: 0, dwell3: 64 }, before))
  assert.equal(rms(play({ latch: 0 })), 0)
  assert.notDeepEqual(a, play({ ...p, freeze: 0 }, after))
})

test('host subdivisions scale a 16 + 32 scene pair, with independent smoothing', () => {
  const p = { count: 2, dwell1: 16, dwell2: 32, level2: 0 }
  const a = play(p, source, silence, { length: 50 })
  assert.ok(rms(a, 15000, 16000) > 0.04)
  assert.equal(rms(a, 16000, 48000), 0)
  assert.ok(rms(a, 48000) > 0.04)
  const b = play({ ...p, division: 1 }, source, silence, { tempo: 240, length: 26 })
  assert.equal(rms(b, 4000, 12000), 0)
  assert.ok(rms(b, 12000) > 0.04)
  const c = play({ ...p, division: 1, slew2: 150 })
  assert.ok(rms(c, 8050, 8400) > 3 * rms(c, 11000, 11400))
})

test('every manual scene has its own dwell, pitch, gain, position, overlap and feedback', () => {
  for (let s = 1; s <= 8; s++) {
    const p = { mode: 2, scene: s }
    for (const name of ['dwell','level','position','smear','size','feedback','shift','transpose','jitter','glide','slew','reverse','snap']) {
      assert.ok(Object.hasOwn(defaults, name + s))
    }
    const loud = play(p)
    assert.ok(rms(loud) > 0.01)
    assert.equal(rms(play({ ...p, ['level' + s]: 0 })), 0)
  }
})

test('pitch and density, pan jitter, grain envelope and ramp alter the cloud', () => {
  const a = play({})
  const b = play({ transpose1: 12 })
  assert.ok(crossings(b) > 1.8 * crossings(a))
  assert.deepEqual(b, play({ shift1: 12 }))
  assert.deepEqual(a, play({ seed: 5 }))
  for (const tweak of [{ jitter1: 2 }, { smear1: 4 }, { move: 8 }, { reverse1: 1 }, { pan: 80 }, { decay: 5 }]) {
    assert.notDeepEqual(a, play(tweak))
  }
  const flat = () => 0.15
  assert.ok(rms(play({ attack: 3, smear1: 1, keyGate: 1 }, flat, silence, { notes: [note(6, 60)] }), 6005, 6035) >
    2 * rms(play({ attack: 49, smear1: 1, keyGate: 1 }, flat, silence, { notes: [note(6, 60)] }), 6005, 6035))
  assert.notDeepEqual(play({ pan: 55, seed: 20 }), play({ pan: 55, seed: 21 }))
  assert.deepEqual(play({ period: 3 }), a)
})

test('filter cuts and resonance shape live recirculation before the freeze gate', () => {
  const a = play({})
  assert.ok(rms(play({ filter: 1, highpass: 1600 })) < rms(a) / 5)
  assert.ok(rms(play({ filter: 1, lowpass: 100 })) < rms(a) / 3)
  assert.notDeepEqual(play({ filter: 1 }), play({ filter: 1, resonance: 68 }))
  const hit = (i, r) => i < 900 ? source(i, r) : 0
  const p = { position1: 90, freeze: 0, history: 0.1 }
  assert.equal(rms(play(p, hit), 1800), 0)
  assert.ok(rms(play({ ...p, feedback1: 60 }, hit), 1800, 2500) > 0.0001)
})

test('independent low and high taps follow sixteenths and crossover motion is inaudible at dry', () => {
  const p = { echo: 100, highReturn: 0, lowReturn: 0, highSteps: 2, lowSteps: 3, sweep: 0, splitHz: 600 }
  const start = a => a.findIndex(v => Math.abs(v) > 1e-8)
  const onset = start(play({}))
  assert.equal(start(play(p)) - onset, 2000)
  assert.equal(start(play({ ...p, highSteps: 4 })) - onset, 3000)
  assert.equal(start(play(p, source, silence, { tempo: 60 })) - onset, 4000)
  const a = play(p)
  const b = play({ ...p, lowReturn: 87 })
  const c = play({ ...p, highReturn: 87 })
  assert.deepEqual(a.slice(0, 6000), b.slice(0, 6000))
  assert.deepEqual(a.slice(0, 4000), c.slice(0, 4000))
  assert.notDeepEqual(a, b)
  assert.notDeepEqual(a, c)
  assert.notDeepEqual(a, play({ ...p, sweep: 2 }))
  assert.notDeepEqual(a, play({ ...p, pulse: 44 }))
  assert.deepEqual(play({ sweep: 0, pulse: 0 }), play({ sweep: 4, pulse: 93 }))
})

test('remote notes recall white-key scenes, move the split, gate and transpose, pedal holds memory', () => {
  const settings = { keyScene: 1, level2: 0, level7: 0, slew7: 0 }
  const remote = (key, patch = {}) => play({ ...settings, ...patch }, source, silence, { notes: [note(5, key)] })
  assert.equal(rms(remote(50), 5000), 0)
  assert.equal(rms(remote(59), 5000), 0)
  assert.ok(rms(remote(48), 5000) > 0.01)
  assert.ok(rms(remote(50, { split: 60 }), 5000) > 0.01)
  assert.equal(rms(remote(62, { split: 60 }), 5000), 0)
  const notes = [note(5, 72, 5)]
  const gate = play({ keyGate: 1, keyPitch: 1 }, source, silence, { notes })
  assert.equal(rms(gate, 0, 5000), 0)
  assert.ok(rms(gate, 5000, 10000) > 0.05)
  assert.equal(rms(gate, 10000), 0)
  assert.ok(crossings(gate, 5000) > 250)
  const burst = i => i >= 4000 ? 0.5 : 0
  const p = { keyFreeze: 1, freeze: 0, position1: 95 }
  assert.equal(rms(play(p, burst, silence, { notes: [note(4, 61, 8)] })), 0)
  assert.equal(rms(play(p, burst, silence, { controls: [{ cc: 64, at: 4, value: 127 }] })), 0)
  assert.ok(rms(play(p, burst, silence, { notes: [note(4, 61, 2)] }), 7000) > 0.01)
})

test('extreme settings at slow and fast transport rates remain bounded', () => {
  const high = Object.fromEntries(device.dials.map(d => [d.key, d.max]))
  const noisy = i => (i % 37) / 9 - 2
  for (const tempo of [30, 300]) {
    const stereo = audio({ ...high, freeze: 0, keyFreeze: 0, keyGate: 0, lowSteps: 1, highSteps: 1, echo: 49 },
      noisy, noisy, { tempo, length: 6, rate: 11025 })
    assert.ok(stereo.left.every(v => Math.abs(v) <= 1))
    assert.ok(rms(stereo.left) > 0)
  }
})

test('face captures the host position at gesture time and edits the selected stop', () => {
  const changes = []
  let now = 1
  const ui = device.face({ ...score, patch: { ...defaults, ...plain, position3: 62, scene: 3 }, tick: 1, now: () => now, html, svg, change: values => changes.push(values) })
  const handlers = []
  function walk(template) {
    if (Array.isArray(template)) return template.forEach(walk)
    if (!template?.strings) return
    template.values.forEach((v, i) => {
      if (typeof v === 'function') handlers.push({ v, before: template.strings[i], after: template.strings[i + 1], template })
      else walk(v)
    })
  }
  walk(ui)
  now = 3.25
  handlers.find(h => h.after.includes('Freeze</button>')).v()
  handlers.find(h => h.template.values.includes('Hold')).v()
  handlers.find(h => h.before.includes('@keydown')).v({ key: 'ArrowUp', preventDefault() {} })
  const bounds = { left: 0, bottom: 200, width: 400, height: 200 }
  handlers.find(h => h.before.includes('@pointerdown')).v({
    type: 'pointerdown', button: 0, clientX: 300, clientY: 100,
    currentTarget: { setPointerCapture() {}, getBoundingClientRect: () => bounds },
  })
  assert.deepEqual(changes, [
    { freeze: 1, latch: 3.25 }, { mode: 1, holdAt: 3.25 }, { position3: 62, size3: 45 }, { position3: 75, size3: 204 },
  ])
})

test('opposite capture boundaries retain isolated samples with no cross-bleed', () => {
  const first = i => Number(i === 0)
  const last = i => Number(i === 3999)
  const outside = i => Number(i === 4000)
  const a = audio({ ...clean, position1: 0 }, first, last)
  const b = audio({ ...clean, position1: 100 }, first, last)
  assert.ok(rms(a.left, 5500) > 0.01 && rms(b.right, 5500) > 0.01)
  assert.equal(rms(a.right, 5500) + rms(b.left, 5500), 0)
  assert.equal(rms(play({ position1: 100 }, outside)), 0)
})

test('unmapped keys leave the grain scheduler alone, and a key latch equals the same panel cut', () => {
  const unmapped = { notes: [note(2.146, 49, 0.72)] }
  assert.deepEqual(play({ keyScene: 1 }, source, silence, unmapped), play({}))
  const keyed = play({ keyFreeze: 1, freeze: 0 }, source, silence, { notes: [note(4, 55, 8)] })
  assert.deepEqual(keyed, play({}))
})

test('memory horizon discards the earliest transient independently of the number of scenes', () => {
  const transient = (i, r) => Math.abs(i - r) < 120 ? source(i, r) : 0
  const longPass = { rate: 4000, tempo: 30, length: 24 }
  const p = { position1: 10, latch: 20 }
  const short = play({ ...p, history: 8 }, transient, silence, longPass)
  const long = play({ ...p, history: 60 }, transient, silence, longPass)
  assert.equal(rms(short, 41500), 0)
  assert.ok(rms(long, 41500) > 0.05)
})

test('read glide moves gradually between attacks and the ramp repeats on the host grid', () => {
  const pulse = i => Math.abs(i - 1000) < 200 ? 0.25 : 0
  const p = { count: 2, dwell1: 5, dwell2: 6 }
  const a = play(p, pulse)
  const b = play({ ...p, glide2: 700 }, pulse)
  assert.equal(rms(a, 5500, 5900), 0)
  assert.ok(rms(b, 5500, 5900) > 0.025)
  const scan = play({ period: 2, move: 40 }, pulse)
  assert.deepEqual(scan.slice(6000, 8000), scan.slice(8000, 10000))
  assert.notDeepEqual(scan.slice(6000, 7000), scan.slice(7000, 8000))
})
