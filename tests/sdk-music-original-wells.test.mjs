import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { deviceBank, patchFor, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
      export { renderOn } from '@waterfallmusic/sdk/devices/audio'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const { deviceBank, patchFor, defaultsFor, renderOn, StepSequence } = await import(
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
    rate,
    root,
    bars,
    length: 16 * bars,
    tempo: 120,
    channel: 1,
    controls: [],
    notes,
    sources: [],
    left: new Float32Array(n),
    right: new Float32Array(n),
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

const stereoHash = ({ left, right }) => createHash('sha256').update(left).update(right).digest('hex')
// V8's power function rounds some pitches differently in Node 24. Match
// the complete buffer from the same runtime, with no tolerance on samples.
const reference = (node20, node24) => (Number.parseInt(process.versions.node, 10) >= 24 ? node24 : node20)

// RMS of the second difference over the first 10 ms after the key change at 1 s.
function treble(x) {
  let sum = 0
  for (let i = rate; i < rate + rate / 100; i++) sum += (x[i] - 2 * x[i - 1] + x[i - 2]) ** 2
  return Math.sqrt(sum / (rate / 100))
}

test('Brackish strikes new notes only, including a second onset at the same pitch', () => {
  const play = (notes, patch) => render(brackish, { sustain: 0, ...patch }, notes).left
  const release = play([a, b])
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
  assert.equal(crossings(glide.subarray(rate / 4, (3 * rate) / 4)), 165)
  assert.equal(crossings(glide.subarray((5 * rate) / 4, (7 * rate) / 4)), 110)
  const air = play([b], { ...glass, sustain: 1 })
  assert.equal(crossings(air.subarray((5 * rate) / 4, (7 * rate) / 4)), 55)
  assert.ok(treble(air) < 0.03)
})

function checkRun(d) {
  const song = new StepSequence()
  song.editChain(1, { add: d.id })
  const patch = song.chain(1).patches[d.id]
  assert.deepEqual(patch, defaultsFor(d))
  assert.ok(d.carries(patch) > 0)
  assert.equal(song.bars, d.cycle(patch))
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map(run => d.cycle({ repeats: run })),
    [1, 1, 2, 4, 8, 16],
  )
  for (const program of d.presets) assert.ok(patchFor(d, program.patch).repeats > 0)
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
    const sineStep = 2 * peak * Math.sin((Math.PI * hz) / rate)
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
  checkSeam(
    brackish,
    {
      ...defaultsFor(brackish),
      ...row('air', 0),
      air1: 95,
      current: 0,
      coupling: 0,
      source: 2,
      tone: 0,
      returnGain: 0,
    },
    438.6 / 4,
  )
})

const well = deviceBank.get('phasewell')
const run = patch => render(well, patch).left
const rms = x => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0) / x.length)

test('Phase Well names its six circuits', () => {
  assert.deepEqual(well.dials.find(d => d.key === 'engine').choices, [
    'Loop',
    'Intake',
    'Arc',
    'Cavity',
    'Morph',
    'Sum',
  ])
})

const solo = {
  ...row('amp', 0),
  amp1: 40,
  pitch1: 75,
  fm1: 0,
  am1: 0,
  time1: 0,
  back1: 0,
  engine: 5,
  flow: 0,
  volume: 100,
  span: 50,
  contour: 50,
}

// Recover the mean of the eight taps for the original sub-audio and
// resonator checks. Use an open pass at -18 dB, below the guard's knee.
function tapMean(patch) {
  const f = { ...frame(), open: true }
  well.render(patchFor(well, { ...patch, volume: 50 }), f)
  assert.ok(f.left.every(v => Math.abs(v) < 0.75))
  const step = (2 * Math.PI * 8) / rate
  let band = 0,
    low = 0
  return f.left.map(high => {
    const input = high + low + Math.SQRT2 * band
    band += step * high
    low += step * band
    return input / (8 * 10 ** (-18 / 20))
  })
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
  assert.equal(
    tapMean({ ...solo, pitch1: 0 }).findIndex(v => v < 0),
    93937,
  ) // half a cycle at 0.25549 Hz
})

test('Sum normalizes a quiet source with feedback above the detector floor', () => {
  // One 440 Hz voice, 80% feedback. Compare the second half, clear of
  // the end fade. These drops were measured with the working model.
  function drop(flow) {
    const level = amp1 =>
      rms(run({ ...solo, volume: 50, time1: 42, back1: 80, flow, amp1 }).subarray(rate, 2 * rate - 500))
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
      assert.equal(switched, (rate * 0.2 * 0.5) / 0.96)
    }
  }
})

test('Cavity sends the feedback through both resonators on every trip', () => {
  // A single slow pulse, modulated by silent voice 1. The model gives
  // 1.356 Hz high-pass, 257.19 Hz low-pass and 12.650 ms between returns.
  const x = tapMean({
    ...solo,
    engine: 3,
    amp1: 0,
    amp2: 10,
    pitch2: 0,
    fm2: 0,
    am2: 0,
    high2: 30,
    low2: 49,
    aperture: 50,
    time2: 52,
    back2: 80,
  })
  for (const [i, value] of [
    [700, 0.03879744],
    [1300, 0.07019291],
    [6000, 0.08371965],
  ])
    assert.ok(Math.abs(x[i] - value) < 1e-7)
})

test('Morph blends the low, band and high outputs of one resonator', () => {
  // Voice 2 selects silent voice 1. Keep the signal below the normalizer floor.
  const filter = low2 =>
    run({
      ...solo,
      engine: 4,
      amp1: 0,
      amp2: 10,
      fm2: 0,
      am2: 0,
      back2: 0,
      aperture: 50,
      high2: 63,
      low2,
      time2: 0,
    })
  const low = filter(0),
    band = filter(50),
    high = filter(100)
  assert.notDeepEqual(low, band)
  assert.notDeepEqual(band, high)
  for (const [mix, a, b] of [
    [25, low, band],
    [75, band, high],
  ])
    assert.ok(filter(mix).every((v, i) => Math.abs(v - (a[i] + b[i]) / 2) < 1e-7))
})

test('the output rejects DC on both passes without filtering the voice returns or losing bass', () => {
  const patch = {
    ...defaultsFor(well),
    volume: 100,
    flow: 100,
    ...row('pitch', 0),
    ...row('back', 100),
    ...row('time', 0),
    ...row('amp', 100),
    ...row('am', 0),
    ...row('fm', 0),
  }
  const first = frame(),
    repeat = frame()
  renderOn(well, patch, repeat, first, well.carries(patch))
  for (const pass of [first, repeat]) {
    for (const samples of [pass.left, pass.right]) {
      const mean = samples.reduce((s, v) => s + v, 0) / samples.length
      assert.ok(Math.abs(mean) < 0.001, String(mean)) // repeat was -0.68874
      assert.ok(rms(samples) > 0.01 && samples.every(x => Math.abs(x) < 1))
    }
  }
  // A bipolar unit parabola has RMS sqrt(8/15). Measure whole cycles
  // clear of both the cold start and the end fade, at unity gain.
  for (const [pitch1, hz] of [
    [44, 20],
    [44, 21],
    [46, 25],
    [51, 40],
    [58, 80],
  ]) {
    const root = hz / 2 ** ((-60 + (172 * pitch1) / 100 - 69) / 12)
    const x = render(well, { ...solo, pitch1 }, [], root).left
    const db = 20 * Math.log10(rms(x.subarray(rate / 2, (3 * rate) / 2)) / (0.4 * Math.sqrt(8 / 15)))
    assert.ok(Math.abs(db) < 0.5, `${hz} Hz at ${db} dB`)
  }
})

/** The pass that opens and the one that repeats, for a bar of `length` sixteenths. */
function playPasses(
  patch,
  { tempo = 120, length = 16, rate = 48000, channel = 12, root = 440, player } = {},
) {
  const size = (length * 15 * rate) / tempo
  const stereo = n => ({
    left: new Float32Array(n),
    right: new Float32Array(n),
  })
  const first = stereo(Math.round(size))
  // The repeat is rounded up, as the host does it.
  const repeat = {
    ...frame(),
    tempo,
    length,
    rate,
    channel,
    root,
    player,
    loop: true,
    ...stereo(Math.ceil(size - 1e-6)),
  }
  renderOn(well, patchFor(well, patch), repeat, first, well.carries(patchFor(well, patch)))
  return { first, repeat }
}

test('a pass of any length repeats without DC and without a step at its ends', () => {
  const pushed = {
    ...defaultsFor(well),
    engine: 3,
    volume: 100,
    flow: 100,
    ...row('pitch', 0),
    ...row('back', 100),
    ...row('time', 0),
    ...row('amp', 100),
    ...row('am', 0),
    ...row('fm', 0),
  }
  const single = { ...well.presets[0].patch, volume: 100, repeats: 1 }
  for (const rate of [44100, 48000, 96000])
    for (const length of [1, 2, 3, 6, 16])
      for (const [name, patch] of [
        ['Cavity', pushed],
        ['start', defaultsFor(well)],
        ['Loop', single],
      ]) {
        const where = `${name}, ${50 * length} ms at ${rate} Hz`
        const { first, repeat } = playPasses(patch, {
          tempo: 300,
          length,
          rate,
        })
        for (const side of ['left', 'right']) {
          const x = repeat[side]
          const mean = x.reduce((sum, v) => sum + v, 0) / x.length
          assert.ok(Math.abs(mean) < 1e-5, where + ' has a mean of ' + mean) // was up to 0.993
          assert.ok(rms(x) > 0.001 && x.every(v => Math.abs(v) < 1), where)
          let usual = 0
          for (let i = 1; i < x.length; i++) usual = Math.max(usual, Math.abs(x[i] - x[i - 1]))
          for (const before of [x, first[side]])
            assert.ok(Math.abs(x[0] - before.at(-1)) <= 1.2 * usual, where + ' clicks')
        }
      }
})

test('Phase Well Restart stays silent until the first delay tap', () => {
  const p = patchFor(well, {
    ...defaultsFor(well),
    engine: 5,
    volume: 100,
    flow: 100,
    repeats: 0,
    ...row('time', 100),
    ...row('amp', 100),
    ...row('back', 100),
    ...row('pitch', 12),
    ...row('am', 0),
    ...row('fm', 0),
  })
  for (const rate of [48000, 44100, 96000]) {
    const play = loop => {
      const f = {
        ...frame(),
        rate,
        tempo: 100,
        loop,
        left: new Float32Array(rate * 2.4),
        right: new Float32Array(rate * 2.4),
      }
      well.render(p, f)
      return f
    }
    const once = play(false)
    const repeat = play(true)
    for (const side of ['left', 'right']) {
      const x = repeat[side]
      const start = once[side].findIndex(v => v !== 0)
      assert.ok(start > rate * 2)
      assert.equal(
        x.findIndex(v => v !== 0),
        start,
        rate + ' Hz',
      )
      assert.ok(rms(x) > 0.001 && x.every(v => Math.abs(v) < 1))
      assert.ok(Math.abs(x.reduce((sum, v) => sum + v, 0) / x.length) < 1e-5)
    }
  }
})

test('Restart repeats a pass without DC in every circuit', () => {
  // The host renders this pass alone. It starts from silence each time around.
  for (const engine of [0, 1, 2, 3, 4, 5]) {
    const f = { ...frame(), loop: true }
    well.render(
      patchFor(well, {
        ...well.presets[0].patch,
        engine,
        volume: 100,
        repeats: 0,
      }),
      f,
    )
    for (const x of [f.left, f.right]) {
      assert.ok(rms(x) > 0.001 && x.every(v => Math.abs(v) < 1), String(engine))
      assert.ok(Math.abs(x.reduce((sum, v) => sum + v, 0) / x.length) < 1e-5, String(engine))
    }
  }
})

test('the new Phase Well programs keep their levels and the faster loop preserves every sample', () => {
  const start = defaultsFor(well)
  assert.equal(start.engine, 5)
  const programs = well.presets.filter(({ patch }) => patch.engine >= 3)
  assert.deepEqual(
    programs.map(({ patch }) => patch.engine),
    [3, 4, 5],
  )
  const first = rms(run(well.presets[0].patch))
  // One closed bar before optimizing the selectors, with the same new
  // output stage. The reference levels predate both output changes.
  const hashes = [
    reference(
      '634d152caac1eab7412b56158ed59426bd5af83bd109d4c7d3cafbb44b880bdc',
      'b8537e9bdacc210e846e0269708872086a0c05851f1d8b4306b5a27b9533ed5f',
    ),
    reference(
      'de967165ec98cb9ef88b891af6bb228c8ed9f575e95d380916082f6f1cf1364a',
      'd8c7252071b06ef8f022de2054d9a64184c66924cf53e09faa883652ad2368a0',
    ),
    '298ead1681a01f5ac9c6a4ff43300d7f237a998ddcd43f4e882fef60e90dc9f9',
  ]
  const levels = reference([-16.925, -16.514, -16.768], [-16.967, -16.441, -16.768])
  assert.deepEqual(start, patchFor(well, programs[2].patch))
  for (const [i, { patch }] of programs.entries()) {
    const { left, right } = render(well, patch)
    assert.equal(stereoHash({ left, right }), hashes[i])
    assert.notDeepEqual(left, right)
    const level = Math.hypot(rms(left), rms(right)) / Math.SQRT2
    assert.ok(Math.abs(20 * Math.log10(level) - levels[i]) < 0.5)
    assert.ok(Math.abs(20 * Math.log10(level / first)) < 1)
    const hidden = { width: 0, drift: 100, coupling: 100 }
    if (patch.engine === 5) Object.assign(hidden, { high1: 100, low2: 0, aperture: 0 })
    assert.deepEqual(run({ ...patch, ...hidden }), left)
  }
  assert.equal(rms(run({ ...start, mute: 1 })), 0)
})

test('Phase Well sounds across the join', () => {
  checkRun(well)
  checkSeam(well, patchFor(well, { ...solo, repeats: 1 }), 438.6)
})

// Run only Lit in the DOM realm. The face and the audio kernel share the
// real device instance, just as they do on the rack.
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

function panel(t, initial, channel = 12) {
  const dom = new JSDOM('<main></main>', { runScripts: 'outside-only' })
  // A page without our elements, so the panel draws native buttons and menus. Another
  // file in the same process may have registered music-key for all of Node.
  const elements = Object.getOwnPropertyDescriptor(globalThis, 'customElements')
  // The first panel of a test hides them, and only that one brings them back.
  if (elements?.value ?? elements?.get) {
    Object.defineProperty(globalThis, 'customElements', { value: undefined, configurable: true })
    t.after(() => Object.defineProperty(globalThis, 'customElements', elements))
  }
  t.after(() => dom.window.close())
  // These tests press the native buttons of a host without Music's own keys.
  // Another file in this process can leave Lit's server registry behind, with
  // music-key in it, and the face would draw that. Hide it until the test ends.
  const registry = Object.getOwnPropertyDescriptor(globalThis, 'customElements')
  if (registry) {
    delete globalThis.customElements
    t.after(() => Object.defineProperty(globalThis, 'customElements', registry))
  }
  const { html, svg, render } = templates.runInContext(dom.getInternalVMContext())
  const root = dom.window.document.querySelector('main')
  const state = {
    channel,
    tick: 0,
    tempo: 120,
    length: 16,
    bars: 1,
    notes: [],
    controls: [],
    patch: patchFor(well, initial),
  }
  const edits = []
  const change = (values, expected) => {
    if (expected && Object.entries(expected).some(([k, v]) => state.patch[k] !== v)) return
    edits.push(values)
    paint(values)
  }
  function paint(values = {}, score = {}) {
    Object.assign(state, score, {
      patch: patchFor(well, { ...state.patch, ...values }),
    })
    render(well.face({ ...state, html, svg, change }), root)
  }
  paint()
  const find = selector => root.querySelector(selector)
  const button = name => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === name)
  return { state, edits, paint, find, button, window: dom.window }
}

/** What the scope shows, and what it should show at `tick` of a 16-step pass. */
function reader(ui) {
  return {
    beam: () => ui.find('.pwBeam').getAttribute('d'),
    trace: () => ui.find('.pwGlass svg').getAttribute('aria-label'),
    level: () => ui.find('.pwReadout span:last-child').textContent.trim(),
    begins(pass, tick) {
      const count = Math.min(128, Math.ceil((20 * pass.left.length) / pass.rate))
      const i = Math.floor(((Math.floor((tick / 16) * count) + 0.5) * pass.left.length) / count)
      const zoom = ui.state.patch.scale * 77
      return 'M' + (pass.left[i] * zoom).toFixed(1) + ' ' + (-pass.right[i] * zoom).toFixed(1) + 'L'
    },
  }
}
const output = 'Stereo output phase trace'
const preview = 'Dry oscillator phase preview'

test('the scope shows the pass that repeats, at fractional frame counts and after a long wait', t => {
  const start = defaultsFor(well)
  const ui = panel(t, start, 13)
  const { beam, trace, level, begins } = reader(ui)
  assert.equal(trace(), preview)
  // With all delays at 2.2 seconds the host renders passes that nobody hears.
  for (const patch of [start, { ...start, ...row('time', 100) }])
    for (const tempo of [120, 137, 143, 300]) {
      const { repeat } = playPasses(patch, { tempo, channel: 13 })
      ui.paint(patch, { tempo, length: 16, bars: 1, tick: 4 })
      assert.equal(trace(), output)
      assert.ok(beam().startsWith(begins(repeat, 4)), tempo + ' BPM')
      assert.match(level(), /dB$/)
      // The panel keeps a copy, and a longer song shows the same bar again.
      const path = beam()
      repeat.left.fill(0)
      ui.paint({}, { length: 32, bars: 2, tick: 20 })
      assert.equal(trace(), output)
      assert.equal(beam(), path)
    }
  assert.equal(reader(panel(t, start, 14)).trace(), preview)
})

test('the scope never passes off an old patch, another song or an export as the output', t => {
  const patch = defaultsFor(well)
  const ui = panel(t, patch, 11)
  const { beam, trace, level, begins } = reader(ui)
  const { repeat } = playPasses(patch, { channel: 11 })
  ui.paint({}, { tick: 4 })
  const path = beam()
  assert.equal(trace(), output)

  // An export renders the same patch once more, all bars at once and to an end.
  for (const root of [440, 432]) {
    const bounce = { ...frame([], root, 2), channel: 11 }
    well.render(patchFor(well, patch), bounce)
    ui.paint()
    assert.equal(beam(), path)
  }
  assert.ok(path.startsWith(begins(repeat, 4)))

  // The host needs a moment for an edit. The figure stays, but not as the output.
  ui.paint({ pitch1: 7 })
  assert.equal(beam(), path)
  assert.notEqual(trace(), output)
  assert.equal(level(), '')
  assert.equal(ui.find('.pwBeam animate'), null)
  // Another tempo or bar length is another sound too.
  for (const score of [{ tempo: 121 }, { length: 12 }]) {
    ui.paint({ pitch1: patch.pitch1 }, { tempo: 120, length: 16 })
    assert.equal(trace(), output)
    ui.paint({}, score)
    assert.notEqual(trace(), output)
  }

  // Mute is silent at once, before the host has rendered it and after.
  ui.paint({ mute: 1 }, { tempo: 120, length: 16 })
  assert.equal(level(), '−∞ dB')
  assert.equal(beam(), '')
  playPasses(ui.state.patch, { channel: 11 })
  ui.paint()
  assert.equal(level(), '−∞ dB')
  assert.equal(beam(), '')

  // Stopped, there is no output, whatever another song left on this channel.
  playPasses(patch, { channel: 11 })
  ui.paint({ mute: 0 }, { tick: -1 })
  assert.equal(trace(), preview)
  assert.equal(level(), 'PREVIEW')
  const other = well.presets.find(p => p.patch.engine === 4).patch
  ui.paint(other)
  assert.equal(trace(), preview)
  ui.paint({}, { tick: 0 })
  assert.equal(trace(), preview)
  playPasses(other, { channel: 11 })
  ui.paint()
  assert.equal(trace(), output)
})

test('Phase Well keeps each player’s trace on its own channel across exports and retuning', t => {
  const patch = defaultsFor(well)
  const channel = 11
  const ui = panel(t, patch, channel)
  const { beam, trace, begins } = reader(ui)
  const player = new EventTarget()
  const other = new EventTarget()
  const show = (events, root) => {
    ui.paint({}, { audition: { events, root }, tick: 4 })
    assert.equal(trace(), output)
    return beam()
  }
  const { repeat } = playPasses(patch, { channel, player })
  const path = show(player, 440)
  assert.ok(path.startsWith(begins(repeat, 4)))
  well.render(patch, { ...frame([], 432), channel })
  assert.equal(show(player, 440), path)
  ui.paint({}, { audition: { events: other, root: 440 } })
  assert.equal(trace(), preview)
  const second = playPasses(patch, { channel, player: other, root: 432 })
  assert.ok(show(other, 432).startsWith(begins(second.repeat, 4)))
  assert.equal(show(player, 440), path)
  ui.paint({}, { audition: { events: player, root: 432 } })
  assert.notEqual(trace(), output)
  const retuned = playPasses(patch, { channel, player, root: 432 })
  assert.ok(show(player, 432).startsWith(begins(retuned.repeat, 4)))
})

test('Phase Well names each circuit accessibly and shows only the controls it uses', t => {
  assert.ok(well.panelOnly, 'the host must not add a second set of generic dials')
  const ui = panel(t, { row: 5 })
  const has = label => !!ui.find('[aria-label="Phase Well ' + label + '"]')
  for (const [engine, name] of well.dials.find(d => d.key === 'engine').choices.entries()) {
    const mode = ui.button(name)
    mode.click()
    assert.equal(ui.state.patch.engine, engine)
    const detail = mode.getAttribute('aria-label')
    assert.ok(detail.startsWith(name + ' · '))
    assert.ok(!ui.find('.pwDeck').textContent.includes(detail.slice(name.length + 3)))
    assert.ok(!mode.hasAttribute('title'))
    assert.ok(has('Repeats'))
    for (const label of ['Cross feed', 'Tape drift', 'Stereo width', 'Mutation', 'Seed'])
      assert.equal(has(label), engine < 3)
    assert.equal(!!ui.button('Stir row'), engine < 3)
    assert.equal(!!ui.button('Rand'), engine >= 3)
    assert.equal(!!ui.button('High pass'), [0, 1, 3].includes(engine))
    assert.equal(!!ui.button('Low-band-high'), engine === 4)
    assert.equal(has('Delay 5'), [2, 5].includes(engine))
    assert.equal(has('Filter curve'), [3, 4].includes(engine))
    assert.equal(has('Cutoff'), engine < 2)
  }
})

test('Cavity shows both source voices, Morph the nearest, and Sum the modulation depth', t => {
  const ui = panel(t, { engine: 3 })
  for (const [key, label] of [
    ['fm', 'FM'],
    ['am', 'AM'],
  ]) {
    ui.paint({
      engine: 3,
      [key + 1]: 6,
      [key + 2]: 7,
      [key + 3]: 93,
      [key + 4]: 94,
      [key + 5]: 100,
    })
    ui.button(label + ' voice').click()
    const digits = () => [...ui.find('.pwDigits').children].slice(0, 5).map(e => e.textContent)
    const readout = i =>
      ui.find(`[aria-label="Phase Well ${label} voice ${i}"]`).getAttribute('aria-valuetext')
    assert.deepEqual(digits(), ['1/2', '1/2', '8/1', '8/1', '1'])
    assert.equal(readout(4), '94% · Voice 8 at 48%, voice 1 at 52%')
    ui.button('Morph').click()
    assert.deepEqual(digits(), ['1', '2', '8', '1', '1'])
    assert.equal(readout(3), '93% · Voice 8')
    ui.button('Sum').click()
    assert.deepEqual(digits(), ['6', '7', '93', '94', '100'])
    assert.ok(!ui.button(label + ' voice'))
    assert.equal(ui.find('[role="slider"]').getAttribute('aria-valuetext'), '6%')
  }
})

test('the Output rail reaches every half dB from -54 to unity, and in percent for the first three circuits', t => {
  const ui = panel(t, { ...solo, amp1: 5, high1: 67, low1: 60 })
  const slider = () => ui.find('[aria-label="Phase Well Output"]')
  const sample = () => {
    const f = {
      ...ui.state,
      rate,
      root: 440,
      sources: [],
      left: new Float32Array(1200),
      right: new Float32Array(1200),
    }
    well.render(ui.state.patch, f)
    return rms(f.left)
  }
  for (const engine of [3, 4, 5]) {
    ui.paint({ engine, volume: 50 })
    assert.equal(slider().value, '-18')
    assert.deepEqual([slider().min, slider().max, slider().step], ['-54', '0', '0.5'])
    ui.paint({ volume: 100 })
    const full = sample()
    assert.ok(full > 0)
    const levels =
      engine === 5 ? Array.from({ length: 109 }, (_, i) => i / 2 - 54) : [-54, -18.5, -18, -0.5, 0]
    for (const db of levels) {
      slider().value = String(db)
      slider().dispatchEvent(new ui.window.Event('input'))
      assert.equal(slider().getAttribute('aria-valuetext'), db.toFixed(1) + ' dB')
      assert.ok(Math.abs(20 * Math.log10(sample() / full) - db) < 0.0001, String(db))
    }
  }
  ui.paint({ engine: 0, volume: 67 })
  assert.equal(slider().getAttribute('aria-valuetext'), '67%')
  assert.equal(slider().step, '1')
})

test('the existing patch keys carry Rand and half-dB edits through a chain round trip', () => {
  const song = new StepSequence()
  song.clock(137, 16)
  song.editChain(1, { add: well.id })
  const edit = { tool: 2, volume: 46.5 }
  song.editChain(1, { configure: well.id, patch: edit })
  const saved = JSON.parse(JSON.stringify(song.chain(1)))
  song.setChain(1, saved)
  assert.deepEqual(song.chain(1).patches[well.id], {
    ...defaultsFor(well),
    ...edit,
  })
  assert.equal(song.tempo, 137)
})

function pointer(ui) {
  const pad = ui.find('.pwFaders')
  pad.getBoundingClientRect = () => ({
    left: 0,
    width: 200,
    bottom: 100,
    height: 100,
  })
  let held
  pad.setPointerCapture = id => {
    held = id
  }
  pad.hasPointerCapture = id => id === held
  pad.releasePointerCapture = () => {
    held = undefined
  }
  return (type, clientX, clientY) => {
    const event = new ui.window.MouseEvent('pointer' + type, {
      clientX,
      clientY,
      button: 0,
    })
    pad.dispatchEvent(Object.assign(event, { pointerId: 3, isPrimary: true }))
  }
}

test('Rand holds eight signed speeds through a drag and Reflect uses half vertical travel', t => {
  const ui = panel(t, { engine: 3, row: 6, ...row('time', 50) })
  const bars = () => Object.keys(row('time', 0)).map(k => ui.state.patch[k])
  const drag = pointer(ui)
  ui.button('Rand').click()
  let calls = 0
  t.mock.method(Math, 'random', () => (calls++ % 8) / 8)
  drag('down', 40, 80)
  assert.equal(calls, 8)
  assert.deepEqual(bars(), Array(8).fill(50))
  drag('move', 120, 40) // +40% across, +40% up, speeds -2 through 1.5
  assert.deepEqual(bars(), [30, 10, 10, 30, 50, 70, 90, 90])
  drag('move', 140, 10)
  assert.deepEqual(bars(), [70, 40, 10, 20, 50, 80, 90, 60])
  drag('move', 80, 100)
  assert.deepEqual(bars(), Array(8).fill(50))
  drag('up', 80, 100)
  assert.equal(calls, 8)
  drag('down', 40, 80)
  drag('cancel', 40, 80)
  assert.equal(calls, 16)
  ui.button('Reflect').click()
  drag('down', 40, 80)
  drag('move', 120, 40)
  assert.deepEqual(bars(), Array(8).fill(70))
  drag('up', 120, 40)
})

test('Stir all replaces all 64 bars in one edit', t => {
  const before = defaultsFor(well)
  const ui = panel(t, before)
  // Draw once from each of 64 equally spaced bins, including both extremes.
  const values = Array.from({ length: 64 }, (_, i) => Math.round((100 * i) / 63))
  let calls = 0
  t.mock.method(Math, 'random', () => (values[calls++ % 64] + 0.5) / 101)
  ui.button('Stir all').click()
  assert.equal(calls, 64)
  assert.equal(ui.edits.length, 1)
  const keys = ['pitch', 'amp', 'fm', 'am', 'high', 'low', 'time', 'back'].flatMap(k =>
    Object.keys(row(k, 0)),
  )
  const drawing = Object.fromEntries(keys.map((k, i) => [k, values[i]]))
  assert.deepEqual(ui.state.patch, { ...before, ...drawing })
})

test('Phase Well repeats a sound that starts later than its bar', () => {
  // All delays at their longest, 2.2 seconds, against bars of 50 to 800 ms.
  const patch = patchFor(well, {
    ...defaultsFor(well),
    ...row('time', 100),
    repeats: 1,
  })
  assert.ok(well.settles(patch, { tempo: 300 }) > 2.197)
  for (const [tempo, length] of [
    [300, 16],
    [300, 8],
    [300, 4],
    [300, 2],
    [300, 1],
    [120, 1],
  ]) {
    const { first, repeat } = playPasses(patch, { tempo, length })
    const bar = `${length} steps at ${tempo} BPM`
    for (const side of ['left', 'right']) {
      assert.ok(rms(repeat[side]) > 0.01, bar + ', ' + side + ' ' + rms(repeat[side]))
      // The first tap is still to come. Only the end already leads into the
      // repeat, over the last 0.2 seconds or the last quarter of a short bar.
      const size = first[side].length
      const quiet = size - Math.min(0.2 * rate, size >> 2)
      assert.ok(
        first[side].subarray(0, quiet).every(x => x === 0),
        bar + ', opening',
      )
    }
  }
})
