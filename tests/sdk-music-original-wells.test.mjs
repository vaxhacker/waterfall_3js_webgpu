import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { deviceBank, patchFor, startFor } from '@waterfallmusic/sdk/devices/bank'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { deviceBank, patchFor, startFor, renderOn, StepSequence } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const brackish = deviceBank.get('brackish')
const rate = 48000
const a = { at: 0, length: 20, note: 57, velocity: 100 }
const b = { at: 0, length: 8, note: 64, velocity: 100 }
const crossings = x => x.reduce((n, v, i) => n + (v > 0 && x[i - 1] <= 0), 0)
const row = (key, value) => Object.fromEntries(Array.from({ length: 8 }, (_, i) => [key + (i + 1), value]))

function frame(notes = [], root = 440, bars = 1) {
  const n = rate * 2 * bars
  return {
    rate, root, bars, length: 16 * bars, tempo: 120, channel: 1, controls: [], notes, sources: [],
    left: new Float32Array(n), right: new Float32Array(n),
  }
}

function render(d, patch, notes, root, bars) {
  const f = frame(notes, root, bars)
  d.render(patchFor(d, patch), f)
  for (const samples of [f.left, f.right]) {
    assert.ok(samples.every(x => Math.abs(x) < 1))
    assert.equal(Math.abs(samples.at(-1)), 0)
  }
  return f
}

// Entire stereo buffers recorded at 9988cde201, before adding any settings.
function legacy(d, patch, expected) {
  const notes = [a, b, { at: 10, note: 66, length: 3, velocity: 80 }]
  const { left, right } = render(d, patch, notes)
  assert.equal(createHash('sha256').update(left).update(right).digest('hex'), expected)
  assert.equal(d.carries(patchFor(d, patch)), 0)
}

test('Brackish restores all three exciters in older songs bit for bit', () => {
  legacy(brackish, {}, '5b0ec5143ac1dd9c38668188f93e11e28cd0b4eb061976bfe87d88c357a60a73')
  legacy(brackish, { source: 1, sustain: 1 }, '09da3115826f47831e3484dc6bc8178235c7f559c5da8faaa3447fb84037e1e2')
  legacy(brackish, { source: 2 }, '0ad87a677552232b8174b8f50e0a3ba92b14452f50139c3956161c7da818f003')
})

// RMS of the second difference over the first 10 ms after the key change at 1 s.
function treble(x) {
  let sum = 0
  for (let i = rate; i < rate + rate / 100; i++) sum += (x[i] - 2 * x[i - 1] + x[i - 2]) ** 2
  return Math.sqrt(sum / (rate / 100))
}

test('Brackish strikes new notes only, including a second onset at the same pitch', () => {
  const strike = startFor(brackish).strike
  assert.equal(strike, 1)
  for (const { patch } of brackish.presets) assert.equal(patch.strike, strike)
  const play = (notes, patch) => render(brackish, { strike, ...patch }, notes).left
  const release = play([a, b])
  assert.ok(Math.abs(treble(play([a, b], { strike: 0 })) - 0.1934) < 0.0001)
  assert.ok(Math.abs(treble(release) - 0.0347) < 0.0001)

  const isolated = { ...row('air', 0), current: 0, coupling: 0 }
  const held = { ...isolated, air1: 90 }
  const moving = { ...isolated, air2: 90 }
  const press = [a, { ...b, at: 8 }]
  const alone = play([a], held)
  assert.ok(Math.abs(treble(alone) - 0.024) < 0.0001)
  assert.deepEqual(play([a, b], held), alone)
  assert.deepEqual(play(press, held), alone)
  assert.ok(treble(play(press, moving)) > 0.14)
  assert.ok(treble(play([a, { ...b, at: 8, note: a.note }], moving)) > 0.14)
  const retuned = play([a, b], moving)
  assert.ok(treble(retuned) < 0.03)
  // With the spread and reflections off, tube 2 follows E4 then the held A3.
  const glass = { ...moving, source: 2, tone: 0, spread: 0, returnGain: 0 }
  const glide = play([a, b], glass)
  assert.equal(crossings(glide.subarray(rate / 4, 3 * rate / 4)), 165)
  assert.equal(crossings(glide.subarray(5 * rate / 4, 7 * rate / 4)), 110)
  const air = play([b], { ...glass, sustain: 1 })
  assert.equal(crossings(air.subarray(5 * rate / 4, 7 * rate / 4)), 55)
  assert.ok(treble(air) < 0.03)
})

function checkRun(d) {
  const song = new StepSequence()
  song.editChain(1, { add: d.id })
  const patch = song.chain(1).patches[d.id]
  assert.deepEqual(patch, startFor(d))
  assert.ok(d.carries(patch) > 0)
  assert.equal(song.bars, d.cycle(patch))
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(run => d.cycle({ repeats: run })), [1, 1, 2, 4, 8, 16])
  for (const program of d.presets) assert.ok(program.patch.repeats > 0)
  song.setChain(1, { ...song.chain(1), patches: { [d.id]: {} } })
  assert.deepEqual(song.chain(1).patches[d.id], patchFor(d, {}))
  assert.equal(song.bars, 1)
}

// A clean sine at this pitch and peak gives the reference sample step. Allow
// for the steeper parabola and the two signals overlapping in the crossfade.
function checkSeam(d, patch, hz) {
  const first = frame([], 438.6)
  const repeat = frame([], 438.6)
  renderOn(d, patch, repeat, first, d.carries(patch))
  for (const side of ['left', 'right']) {
    const x = repeat[side]
    const peak = x.reduce((m, y) => Math.max(m, Math.abs(y)), 0)
    const sineStep = 2 * peak * Math.sin(Math.PI * hz / rate)
    assert.ok(peak > 0.01 && peak < 1)
    assert.notEqual(first[side].at(-1), 0)
    assert.equal(x.at(-1), first[side].at(-1))
    assert.notDeepEqual(first[side], x)
    let jump = Math.abs(x[0] - x.at(-1))
    for (let i = 1; i < x.length; i++) jump = Math.max(jump, Math.abs(x[i] - x[i - 1]))
    assert.ok(jump < 1.6 * sineStep, `${jump} vs sine step ${sineStep}`)
  }
}

test('Brackish keeps a continuous tube sounding across the host loop', () => {
  checkRun(brackish)
  checkSeam(brackish, {
    ...startFor(brackish), ...row('air', 0), air1: 95,
    current: 0, coupling: 0, source: 2, tone: 0, returnGain: 0,
  }, 438.6 / 4)
})

const well = deviceBank.get('phasewell')
const run = patch => render(well, patch).left
const rms = x => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length)

test('the original three Phase Well circuits keep their numbers and stereo output', () => {
  assert.deepEqual(well.dials.find(d => d.key === 'engine').choices,
    ['Loop', 'Intake', 'Arc', 'Cavity', 'Morph', 'Sum'])
  legacy(well, {}, 'eb110b19eef6c88d17199c5e9586922eb968f9b655f374ca9f7fe40d3eb4590a')
  legacy(well, { engine: 1 }, 'b5cc479917198561476514d7f2e707b05e61b44189c76ccd9ecf11a4db344b9e')
  legacy(well, { engine: 2 }, 'c7556b051cc09fb9f2ee14b08da36411b84aab8a808651e42e6303e2212d9e6f')
})

const solo = {
  ...row('amp', 0), amp1: 40, pitch1: 75, fm1: 0, am1: 0, time1: 0, back1: 0,
  engine: 5, flow: 0, volume: 100, span: 50, contour: 50,
}

test('the twin delays play only their taps and cover notes 136 down to −50', () => {
  const onset = x => x.findIndex(v => v !== 0)
  // The first nonzero sample brackets the fractional tap, with the last
  // sample of the round trip supplied by the feedback path.
  assert.equal(onset(run(solo)), 1) // 0.0474 ms
  assert.equal(onset(render(well, { ...solo, time1: 100 }, [], 440, 2).left), 105438) // 2196.65 ms
  assert.equal(onset(run({ ...solo, time1: 50, span: 25 })), 45) // (0.5^4 + 0.5) / 2
  const cycles = patch => crossings(run({ ...solo, ...patch }))
  assert.equal(cycles({}), 880) // 75% of −60..112 lands on A440.
  assert.equal(cycles({ pitch1: 100, contour: 0 }), 10548)
  assert.equal(cycles({ pitch1: 50, contour: 75 }), 400) // (0.5 + 0.5^0.25) / 2
  assert.equal(run({ ...solo, pitch1: 0 }).findIndex(v => v < 0), 93937) // half a cycle at 0.25549 Hz
})

test('Sum normalizes a quiet source with feedback above the detector floor', () => {
  // One 440 Hz voice, 80% feedback. Compare the second half, clear of
  // the end fade. These drops were measured with the working model.
  function drop(flow) {
    const level = amp1 => rms(run({ ...solo, time1: 42, back1: 80, flow, amp1 }).subarray(rate, 2 * rate - 500))
    return 20 * Math.log10(level(100) / level(5))
  }
  assert.ok(Math.abs(drop(0) - 22.01) < 0.02) // floor 1
  assert.ok(Math.abs(drop(100) - 3.64) < 0.02) // floor 0.05
  const depth = { ...solo, fm1: 90, am1: 90 }
  assert.deepEqual(run(depth), run(solo), 'the opposite copy of this voice is excluded')
  const pair = render(well, { ...depth, amp2: 50 })
  assert.notDeepEqual(pair.left, pair.right)
})

test('Cavity blends opposite voices and Morph picks the nearest over a 200 ms glide', () => {
  const play = (engine, fm1, am1) => run({ ...solo, engine, amp1: 20, high1: 64, low1: 37, fm1, am1 })
  for (const engine of [3, 4]) {
    const first = play(engine, 0, 0)
    assert.deepEqual(first, play(engine, 100, 100), 'selectors wrap at the eighth interval')
    const pitch = play(engine, 6, 0)
    const level = play(engine, 0, 6)
    if (engine === 3) {
      assert.notDeepEqual(first, pitch)
      assert.notDeepEqual(first, level)
    } else {
      assert.deepEqual(first, pitch)
      assert.deepEqual(first, level)
      // 12% selects position 0.96. The nearest voice changes at position 0.5.
      const switched = play(engine, 0, 12).findIndex((v, i) => v !== first[i])
      assert.equal(switched, rate * 0.2 * 0.5 / 0.96)
    }
  }
})

test('Cavity sends the feedback through both resonators on every trip', () => {
  // A single slow pulse, modulated by silent voice 1. The model gives
  // 1.356 Hz high-pass, 257.19 Hz low-pass and 12.650 ms between returns.
  const x = run({
    ...solo, engine: 3, amp1: 0, amp2: 10, pitch2: 0, fm2: 0, am2: 0,
    high2: 30, low2: 49, aperture: 50, time2: 52, back2: 80,
  })
  for (const [i, value] of [[700, 0.03879744], [1300, 0.07019291], [6000, 0.08371965]])
    assert.ok(Math.abs(x[i] - value) < 1e-7)
})

test('Morph blends the low, band and high outputs of one resonator', () => {
  // Voice 2 selects silent voice 1. Keep the signal below the normalizer floor.
  const filter = low2 => run({
    ...solo, engine: 4, amp1: 0, amp2: 10, fm2: 0, am2: 0, back2: 0,
    aperture: 50, high2: 63, low2, time2: 0,
  })
  const low = filter(0), band = filter(50), high = filter(100)
  assert.notDeepEqual(low, band)
  assert.notDeepEqual(band, high)
  for (const [mix, a, b] of [[25, low, band], [75, band, high]])
    assert.ok(filter(mix).every((v, i) => Math.abs(v - (a[i] + b[i]) / 2) < 1e-7))
})

test('the new Phase Well programs have stereo motion, safe peaks and working controls', () => {
  const start = startFor(well)
  assert.equal(start.engine, 5)
  const programs = well.presets.filter(({ patch }) => patch.engine >= 3)
  assert.deepEqual(programs.map(({ patch }) => patch.engine), [3, 4, 5])
  const old = rms(run({}))
  for (const { patch } of programs) {
    const { left, right } = render(well, patch)
    assert.notDeepEqual(left, right)
    const level = Math.hypot(rms(left), rms(right)) / Math.SQRT2
    assert.ok(Math.abs(20 * Math.log10(level / old)) < 1)
    const hidden = { width: 0, drift: 100, coupling: 100 }
    if (patch.engine === 5) Object.assign(hidden, { high1: 100, low2: 0, aperture: 0 })
    assert.deepEqual(run({ ...patch, ...hidden }), left)
  }
  assert.equal(rms(run({ ...start, mute: 1 })), 0)
})

test('Phase Well sounds across the join and the display follows the repeating pass', () => {
  checkRun(well)
  checkSeam(well, patchFor(well, { ...solo, repeats: 1 }), 438.6)
  assert.ok(panel({ ...solo, repeats: 1 }).includes('Stereo output phase trace'))
})

// Collect the face's labels through its regular Lit template callbacks.
function panel(patch) {
  const fields = []
  const tag = (_, ...values) => { fields.push(...values) }
  well.face({ ...frame(), patch: patchFor(well, patch), tick: 0, html: tag, svg: tag, change: assert.fail })
  return fields
}

test('Phase Well shows only the controls used by each circuit', () => {
  assert.ok(well.panelOnly, 'the host must not add a second set of generic dials')
  for (let engine = 0; engine <= 5; engine++) {
    const fields = panel({ engine, row: 5 })
    assert.ok(fields.includes('Repeats'))
    for (const label of ['Cross feed', 'Tape drift', 'Stereo width'])
      assert.equal(fields.includes(label), engine < 3)
    assert.equal(fields.includes('High pass'), [0, 1, 3].includes(engine))
    assert.equal(fields.includes('Low-band-high'), engine === 4)
    assert.equal(fields.includes('Phase Well Delay 5'), [2, 5].includes(engine))
    assert.equal(fields.includes('Filter curve'), [3, 4].includes(engine))
  }
})
