import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { deflateSync, inflateSync } from 'node:zlib'
import { build } from 'esbuild'

const files = [
  'audio-module',
  'insert',
  'insert-design',
  'vintage-network',
  'vintage-design',
  'vintage-effects',
  'effect-chains',
  'rack-edit',
  'vintage-circuit',
  'vintage-filter',
  'vintage-kernel',
  'analog-design',
  'equalizer',
  'settings',
  'config',
  'camera',
  'dynamics',
  'share',
  'crossfader',
  'multitap-design',
  'multitap-processor',
]
const { outputFiles } = await build({
  stdin: {
    contents: [
      ...files.map((f) => 'export * from "./src/sim/' + f + '"'),
      'export { matchedPair, blindRun } from "./tests/vintage-abx.mjs"',
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  write: false,
  minify: true,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rates = [32000, 44100, 48000, 96000]
const models = m.vintageUnits
const passive = models.filter((u) => u.family === 'Passive network')
const unit = (u, extra = {}) => ({ id: u.id, on: true, values: { ...m.starting(u), ...u.example, ...extra } })
test('matching scenes keep ringing circuits across copies, order changes and new dial objects', () => {
  assert.ok(m.sameBoards(null, null))
  assert.ok(m.sameVintageFX(null, null))
  assert.ok(!m.sameVintageFX({ Master: { Tape: unit(models[0]) } }, null))
  for (const model of models) {
    const original = unit(model)
    const copy = { ...original, values: Object.fromEntries(Object.entries(original.values).reverse()) }
    assert.ok(m.sameVintage(original, copy))
    assert.ok(!m.sameVintage(original, { ...copy, on: false }))
    assert.ok(!m.sameVintage(original, { ...copy, id: 'another' }))
    const fx = { TapeA: { EQ: original }, Master: { Glue: original, Tape: original } }
    const loaded = { Master: { Tape: copy, Glue: copy }, TapeA: { EQ: copy } }
    assert.ok(m.sameVintageFX(fx, loaded))
    assert.ok(!m.sameVintageFX(fx, { Master: loaded.Master }))
    assert.ok(!m.sameVintageFX({ ...fx, Master: { Tape: original } }, loaded))
    for (const d of model.dials) {
      const value = copy.values[d.key]
      copy.values[d.key] = value === d.max ? d.min : d.max
      assert.ok(!m.sameVintageFX(fx, loaded), model.name + ' / ' + d.key)
      assert.ok(!m.sameBoards({ Field: copy }, { Field: original }))
      copy.values[d.key] = value
    }
  }
})

const db = (x) => 20 * Math.log10(Math.max(x, 1e-12))
const peak = (x) => x.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
test('blind comparisons keep the same recording and dials, match stereo RMS and leave headroom', () => {
  for (const rate of rates) {
    const left = Float32Array.from(
      { length: 4097 },
      (_, i) => 0.2 * Math.sin((2 * Math.PI * 96 * i) / rate) + 0.14 * Math.cos((2 * Math.PI * 2400 * i) / rate),
    )
    const stereo = [left, left.map((x) => x * 0.33)]
    const before = structuredClone(stereo)
    for (const model of models) {
      const board = { ...unit(model, { drive: 12, spread: 0 }), on: false }
      const snapshot = structuredClone(board)
      const pair = m.matchedPair(rate, board, stereo)
      assert.deepEqual(board, snapshot)
      const energy = pair.map(([l, r]) => {
        assert.ok(Math.max(peak(l), peak(r)) <= 0.280001)
        assert.ok(peak(r) < peak(l))
        return [l, r].reduce((sum, channel) => sum + channel.reduce((p, x) => p + x * x, 0), 0)
      })
      assert.ok(energy[0] > 0 && Math.abs(10 * Math.log10(energy[0] / energy[1])) < 0.00001)
      assert.notDeepEqual(pair[0][0], pair[1][0])
      assert.equal(Math.abs(pair[0][0].at(-1)), 0)
    }
    assert.deepEqual(stereo, before)
  }
  const silence = new Float32Array(512)
  assert.throws(() => m.matchedPair(48000, unit(models[0]), [silence, silence]), /Too little signal/)
})

test('blind listening keeps one X for all replays, counts one answer and hides the score to the end', () => {
  const draws = [0.1, 0.23, 0.75, 0.5, 0.4, 0.8, 0.9, 0.11]
  let cursor = 0
  const run = m.blindRun(() => draws[cursor++])
  for (const [i, draw] of draws.entries()) {
    run.answer(1)
    assert.equal(run.progress, i)
    assert.equal(run.score, undefined)
    const expected = Number(draw >= 0.5)
    assert.equal(run.play(2), expected)
    assert.equal(run.play(1), 1)
    assert.equal(run.play(0), 0)
    assert.equal(run.play(2), expected)
    run.answer(i < 5 ? expected : 1 - expected)
  }
  assert.equal(run.score, 5)
  assert.equal(cursor, 8)
  assert.equal(run.play(2), undefined)
  run.answer(0)
  assert.equal(run.score, 5)
})

const near = (x, y, tol = 1e-6) => assert.ok(Math.abs(x - y) < tol, x + ' differs from ' + y)
const frequencies = Array.from({ length: 81 }, (_, i) => 20 * (15000 / 20) ** (i / 80))
function render(v, rate, x, block = 127) {
  const kernel = m.makeVintage(rate, m.vintagePlan(v, rate))
  const left = new Float32Array(x.length),
    right = new Float32Array(x.length),
    zero = new Float32Array(x.length)
  for (let i = 0; i < x.length; i += block)
    kernel.process(
      i / rate,
      x.subarray(i, i + block),
      zero.subarray(i, i + block),
      left.subarray(i, i + block),
      right.subarray(i, i + block),
    )
  assert.equal(peak(right), 0)
  assert.ok(Number.isFinite(peak(left)))
  return left
}
function fourier(pcm, f, rate) {
  let re = 0,
    im = 0,
    x = 1,
    y = 0
  const c = Math.cos((2 * Math.PI * f) / rate),
    s = -Math.sin((2 * Math.PI * f) / rate)
  for (const v of pcm) {
    re += x * v
    im += y * v
    const old = x
    x = c * x - s * y
    y = s * old + c * y
  }
  return { re, im, db: db(Math.hypot(re, im)) }
}

function smallSignal(board, rate) {
  // Probe the live Circuit branch solver with a −100 dBFS impulse before
  // downsampling. Undo the 6 Hz output coupling pole to read the raw load.
  const hz = board.values.oversample * rate
  const run = m.circuitChannel(hz, m.vintagePlan(board, rate).circuit[0])
  const k = Math.expm1((2 * Math.PI * 6) / hz)
  let offset = 0
  return Float64Array.from({ length: hz / 4 }, (_, i) => {
    const y = 1e5 * run(i ? 0 : 1e-5)
    offset += k * y
    return y + offset
  })
}

test('loaded EQ+ circuits match ngspice AC voltages before gain recovery, including phase', async () => {
  // Only read the stored voltages here. The test never calls the display
  // solver. See the netlist beside the data to regenerate it.
  const table = await readFile(new URL('./fixtures/vintage-passive.dat', import.meta.url), 'utf8')
  const rows = table
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(/\s+/).map(Number))
  const original = passive.filter((u) => u.id !== 'programEx')
  assert.deepEqual(original.map((u) => u.id), ['program', 'mid', 'line', 'bridge'])
  assert.equal(rows.length, 814)
  for (const factor of [1, 2, 4]) {
    const color = factor === 1 ? 0 : 5
    // Bound the treble discrepancy separately from the solver error.
    // The first ceiling covers 20 Hz–10 kHz and the second goes to 20 kHz.
    const ceilings = {
      1: [
        [1.01, 2.17],
        [0.014, 0.014],
        [1.97, 17.71],
        [0.73, 1.82],
      ],
      2: [
        [0.24, 0.57],
        [0.004, 0.004],
        [0.46, 2.68],
        [0.17, 0.49],
      ],
      4: [
        [0.059, 0.15],
        [0.001, 0.001],
        [0.12, 0.62],
        [0.042, 0.13],
      ],
    }[factor]
    let worst = 0,
      phase = 0,
      checks = 0
    for (const [i, model] of original.entries()) {
      let lower = 0,
        full = 0,
        highAt = 0,
        continuous = 0
      for (const load of [600, 1200])
        for (const rate of rates) {
          const v = unit(model, {
            color,
            oversample: Math.max(2, factor),
            trim: 0,
            recover: 0,
            load,
            drive: 0,
            core: 0,
            bias: 0,
            wear: 0,
            spread: 0,
          })
          const impulse = new Float32Array(rate / 4)
          impulse[0] = 1
          const hz = rate * factor
          const h = color ? smallSignal(v, rate) : render(v, rate, impulse)
          let count = 0
          for (const [f, fs, ohms, ...values] of rows) {
            if (load !== ohms) continue
            const re = values[2 * i],
              im = values[2 * i + 1]
            if (fs === 1e12 && rate === 48000 && load === 1200) {
              // Separately measure frequency warping. Compare the same Hz to
              // the continuous-time drawing, with no bilinear remapping.
              const error = Math.abs(fourier(h, f, hz).db - db(Math.hypot(re, im)))
              if (f <= 10000) lower = Math.max(lower, error)
              if (error > full) highAt = f
              full = Math.max(full, error)
              continuous++
              continue
            }
            if (fs !== hz) continue
            assert.equal(values.length, 8)
            near(Math.log10(f / 20), count / 12, 1e-8)
            // Bilinear frequency mapping from s = j 2π f to the unit circle.
            const measured = fourier(h, (hz / Math.PI) * Math.atan((Math.PI * f) / hz), hz)
            assert.ok(4 * v.values.source * (re * re + im * im) <= load)
            worst = Math.max(worst, Math.abs(measured.db - db(Math.hypot(re, im))))
            phase = Math.max(
              phase,
              (Math.abs(Math.atan2(measured.im * re - measured.re * im, measured.im * im + measured.re * re)) * 180) /
                Math.PI,
            )
            count++
            checks++
          }
          assert.equal(count, 37)
        }
      assert.equal(continuous, 37)
      console.log({ sameHz: model.id, factor, lower, full, highAt })
      assert.ok(lower < ceilings[i][0] && full < ceilings[i][1], model.name + ' warping')
    }
    console.log({ ngspice: checks, factor, worst, phase })
    assert.equal(checks, 1184)
    assert.ok(worst < 0.001 && phase < 0.01)
  }
})

const extended = (id, dials) => {
  const u = models.find((u) => u.id === id)
  return unit(u, { ...m.starting(u), ...dials })
}
test('new EQ+ curves follow measured mid gain, bass interaction and treble attenuation', () => {
  const rate = 48000
  const level = (id, values, hz) => {
    const v = extended(id, { color: 0, ...values })
    const impulse = new Float32Array(rate)
    impulse[0] = 1
    const audio = render(v, rate, impulse, 128)
    const curve = m.vintageResponse(v, rate, hz)
    return hz.map((f, i) => {
      const actual = fourier(audio, f, rate)
      const measured = db(Math.hypot(actual.re, actual.im))
      near(measured, curve[i].db, 0.003)
      return measured
    })
  }
  const [peak, shoulder] = level('console', { bHz: 966, b: 10, bQ: 1 }, [966, 1530])
  near(peak, 11.118, 0.01)
  near(shoulder, 8.147, 0.05)
  const [upper] = level('console', { cHz: 2760, c: -10, cQ: 1 }, [2760])
  near(upper, -11.055, 0.01)
  for (const [bass, dipHz] of [[30, 442], [60, 887], [80, 1183]]) {
    const [foot, dip] = level('programEx', { bass, lift: 5, dip: 5 }, [bass, dipHz])
    near(foot, 3.145, 0.04)
    near(dip, -2.81, 0.04)
  }
  const [deep] = level('programEx', { lift: 10, dip: 10 }, [60])
  near(deep, 10.9, 0.04)
  const [peakOnly] = level('programEx', { peak: 7, width: 5 }, [10000])
  const [combined] = level('programEx', { peak: 7, width: 5, shelf: 5 }, [10000])
  near(peakOnly, 6.44, 0.25)
  near(combined, 5.01, 0.25)
})

test('old boards retain their original curve and new boards start calibrated', () => {
  for (const id of ['console', 'programEx']) {
    const board = extended(id, { color: 0 })
    assert.equal(board.values.calibration, 1)
    delete board.values.calibration
    const restored = m.readVintage({ Master: board }).Master
    assert.equal(restored.values.calibration, 0)
    assert.deepEqual(m.vintagePlan(restored, 48000), m.vintagePlan(board, 48000))
  }
})

test('Spillway EX matches the loaded ngspice voltage before its recovery amplifier', async () => {
  const text = await readFile(new URL('./fixtures/spillway-ex.dat', import.meta.url), 'utf8')
  const rows = text.trim().split(/\r?\n/).map((line) => line.trim().split(/\s+/).map(Number))
  assert.equal(rows.length, 37)
  const v = unit(models.find((u) => u.id === 'programEx'), {
    hp: 1, hpHz: 35, trim: 0, recover: 0, drive: 0, wear: 0, core: 0,
  })
  const rate = 96000
  const impulse = new Float32Array(rate / 4)
  impulse[0] = 1
  // Probe the voltage where the grid driver would connect. Leave the
  // reactive components in place and replace only the valve with unity.
  const ear = m.vintagePlan(v, rate / 2).circuit[0]
  const branch = m.circuitChannel(rate, ear, () => ({ set() {}, tick: (x) => x }))
  const clean = render({ ...v, values: { ...v.values, color: 0 } }, rate, impulse)
  for (const pcm of [clean, Float64Array.from(impulse, branch)]) {
    for (const [f, re, im] of rows) {
      const measured = fourier(pcm, rate / Math.PI * Math.atan(Math.PI * f / rate), rate)
      assert.ok(Math.hypot(measured.re - re, measured.im - im) < 1e-6, 'load voltage at ' + f)
    }
  }
})

test('Spillway EX couples the boost tank to shelf cut and switches whole branches out', () => {
  for (const rate of rates) {
    const curve = (p, ...hz) =>
      m.vintageResponse(extended('programEx', { color: 0, calibration: 0, ...p }), rate, hz).map((p) => p.db)
    const [low, center, high] = curve({ peak: 7 }, 8000, 10000, 12000)
    const [left, held, right] = curve({ peak: 7, shelf: 6 }, 8000, 10000, 12000)
    assert.ok(center > 6 && left < low - 2 && right < high - 2)
    near(held, center)
    assert.ok(curve({ peak: 7, width: 9 }, 10000)[0] < center)
    assert.ok(curve({ peak: 7, peakMode: 2 }, 10000)[0] < -2)
    assert.ok(curve({ shelf: 6, shelfMode: 1 }, 14000)[0] > 2)
    const bass = { lift: 7, dip: 5, shift: 0.5 }
    const [foot, hollow] = curve(bass, 20, 250)
    assert.ok(foot > 3 && hollow < -2 && curve({ ...bass, shift: -0.5 }, 250)[0] > hollow + 0.8)
    const off = { ...bass, bassIn: 0, mid: 8, midMode: 0, peak: 9, peakMode: 0, shelf: 9, shelfMode: 0 }
    for (const dB of curve(off, ...frequencies)) near(dB, 0)
    near(curve({ ...off, hp: 1, hpHz: 40 }, 40)[0], db(Math.SQRT1_2))
    for (const mode of [1, 2]) assert.ok(curve({ mid: 8, midMode: mode }, 700)[0] * (mode === 1 ? 1 : -1) > 2)
  }
})

test('Albion EX uses nominal Q at full gain, with four independent band switches and a filter-only bypass', () => {
  for (const rate of rates) {
    const curve = (p, ...hz) =>
      m.vintageResponse(extended('classicEx', { color: 0, ...p }), rate, hz).map((p) => p.db)
    const all = { hp: 1, a: 10, b: -7, c: 6, d: 8, trim: -1 }
    for (const dB of curve({ ...all, eq: 0 }, ...frequencies)) near(dB, -1)
    for (const dB of curve({ ...all, hp: 0, aIn: 0, bIn: 0, cIn: 0, dIn: 0 }, ...frequencies)) near(dB, -1)
    for (const c of [-20, -7, 7, 20]) {
      const [gain, side] = curve({ c, q: 3 }, 3500, 2400)
      near(gain, c)
      near(curve({ c, ten: 0 }, 350)[0], c)
      const fixed = curve({ c, q: 3, auto: 0 }, 2400)[0]
      if (Math.abs(c) === 20) near(side, fixed)
      else assert.ok(Math.abs(side) > Math.abs(fixed) + 0.5)
    }
    assert.ok(curve({ b: -12, bQ: 1 }, 450)[0] > curve({ b: -12 }, 450)[0])
    assert.ok(curve({ a: 10, aMode: 1 }, 60)[0] > curve({ a: 10 }, 60)[0])
    assert.ok(curve({ d: 10, dHz: 5000, dMode: 1 }, 8000)[0] > curve({ d: 10, dHz: 5000 }, 8000)[0])
  }
})

test('Albion EX drives the winding with Output and can saturate with Class A or filters out', () => {
  const signal = Float32Array.from({ length: 12000 }, (_, i) => 0.45 * Math.sin(i * 2 * Math.PI * 60 / 48000))
  const run = (p) => render(extended('classicEx', p), 48000, signal)
  assert.deepEqual(run({ eq: 0, hp: 1, a: 15, d: 9 }), run({}))
  assert.deepEqual(run({ eq: 0, color: 0 }), signal)
  assert.notDeepEqual(run({ eq: 0 }), signal)
  for (const core of [0, 100]) {
    const quiet = run({ core }), loud = run({ core, trim: 12 })
    const error = peak(quiet.map((x, i) => loud[i] / 10 ** 0.6 - x))
    if (core) assert.ok(error > 0.05)
    else assert.ok(error < 1e-6)
  }
  const sat = { eq: 0, trim: 20, sat: 1 }
  for (const color of [0, 5]) assert.ok(peak(run({ ...sat, color })) < 1.01)
  assert.deepEqual(run({ ...sat, color: 0, drive: 20 }), run({ ...sat, color: 0, drive: -12 }))
})

test('production EQ+ refuses a missing or invalid block module before processing audio', () => {
  let Processor
  runInNewContext(m.vintageSource('EQ+'), {
    sampleRate: 48000, currentTime: 0, WebAssembly,
    AudioWorkletProcessor: class { port = { postMessage: x => this.messages.push(x) }; messages = [] },
    registerProcessor: (_, processor) => { Processor = processor },
  })
  const plan = m.vintagePlan(extended('console', { color: 0, b: 6 }), 48000)
  for (const vintageModule of [undefined, new WebAssembly.Module(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0))]) {
    const node = new Processor({ processorOptions: { plan, loudness: 1, vintageModule } })
    assert.match(node.messages[0].kernelFailure, /EQ\+ setup failed/)
    assert.equal(node.messages[1], 'failed')
    const block = [new Float32Array(128).fill(1), new Float32Array(128).fill(1)]
    assert.equal(node.process([block], [block]), false)
    assert.ok(block.every(channel => channel.every(x => !x)))
  }
})

test('minified EQ+ worklet runs both shared valves and the Class A stage with independent histories', () => {
  let Processor
  runInNewContext(m.vintageSource(), {
    sampleRate: 48000, currentTime: 0,
    AudioWorkletProcessor: class { port = {} },
    registerProcessor: (_, processor) => { Processor = processor },
  })
  const x = Float32Array.from({ length: 8192 }, (_, i) => 0.38 * Math.sin(i * 0.09))
  const variants = [
    extended('programEx', { tube: 1, drive: 14, peak: 7, shelf: 5 }),
    extended('programEx', { tube: 2, drive: 14, peak: 7, shelf: 5 }),
    extended('programEx', { tube: 2, drive: 14, peak: 7, shelf: 5, sag: 0 }),
    extended('programEx', { tube: 2, drive: 14, peak: 7, shelf: 5, cathode: 150 }),
    extended('classicEx', { drive: 14, a: 5, trim: 4, sat: 1, oversample: 4 }),
  ]
  const signatures = new Set()
  for (const v of variants) {
    const processor = new Processor({ processorOptions: { plan: m.vintagePlan(v, 48000), loudness: 1 } })
    const left = new Float32Array(x.length), right = left.slice()
    for (let i = 0; i < x.length; i += 128) {
      const block = (a) => a.subarray(i, i + 128)
      processor.process([[block(x), new Float32Array(128)]], [[block(left), block(right)]])
    }
    assert.deepEqual(left, render(v, 48000, x))
    assert.equal(peak(right), 0)
    signatures.add(left.at(-1))
  }
  assert.equal(signatures.size, variants.length)
})

test('measured impulse magnitude and phase versus independent complex arithmetic, both ears and irregular buffers', () => {
  let worst = 0,
    phase = 0,
    count = 0
  for (const u of models)
    for (const rate of rates) {
      const v = unit(u, { color: 0 }),
        x = new Float32Array(Math.ceil(0.25 * rate))
      x[0] = 1
      const h = render(v, rate, x)
      assert.deepEqual(render(v, rate, x, 512), h)
      const ref = m.vintageResponse(v, rate, frequencies)
      for (const [i, f] of frequencies.entries()) {
        const a = fourier(h, f, rate),
          b = ref[i]
        assert.ok(Math.hypot(a.re - b.re, a.im - b.im) < 0.00001, u.id + ' @ ' + rate + ' ' + f)
        if (b.db < -60) continue
        worst = Math.max(worst, Math.abs(a.db - b.db))
        phase = Math.max(
          phase,
          (Math.abs(Math.atan2(a.im * b.re - a.re * b.im, a.im * b.im + a.re * b.re)) * 180) / Math.PI,
        )
        count++
      }
    }
  console.log({ count, maxErrorDB: worst, maxPhaseDegrees: phase })
  assert.ok(worst < 0.003 && phase < 0.02)
})

test('raw passive output power stays within available source power across loads and tap combinations', () => {
  let seed = 348712
  const draw = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (const u of passive) {
    let maxPower = 0,
      checks = 0
    for (const rate of rates)
      for (let i = 0; i < 96; i++) {
        const values = {}
        for (const d of u.dials) {
          const t = i === 0 ? 0 : i === 1 ? 1 : draw()
          values[d.key] = d.stops ? d.stops[Math.floor(t * (d.stops.length - 0.00001))] : d.min + t * (d.max - d.min)
        }
        const v = unit(u, { ...values, color: 0, recover: 0, trim: 0 })
        const response = m.vintageResponse(v, rate, frequencies)
        for (const { re, im } of response) {
          const power = (4 * values.source * (re * re + im * im)) / values.load
          assert.ok(Number.isFinite(power) && power <= 1 + 1e-9, u.id + ' created power')
          maxPower = Math.max(power, maxPower)
          checks++
        }
        const x = new Float32Array(4096)
        x[0] = 1
        const h = render(v, rate, x)
        const energy = h.reduce((sum, x) => sum + x * x, 0)
        assert.ok((energy * 4 * values.source) / values.load <= 1.00001)
      }
    const dry = unit(u, { ...m.starting(u), recover: 0, color: 0 })
    const response = m.vintageResponse(dry, 48000, [40, 1000, 10000])
    for (const p of response) assert.ok(p.db < -3)
    dry.values.recover = 1
    for (const p of m.vintageResponse(dry, 48000, [40, 1000, 10000])) near(p.db, 0)
    console.log(u.name, { checks, maxPower, rawFlatDB: response[1].db })
  }
})

test('loaded control interactions survive, with the current Tone bank as an additive control', () => {
  const interaction = (f) => {
    const r = [f(0, 0), f(8, 0), f(0, 8), f(8, 8)]
    return peak(r[0].map((x, i) => r[3][i] - r[2][i] - r[1][i] + x))
  }
  for (const name of m.analogModels) {
    const f = (low, high) => m.toneCurve(m.analogBands(name, low, 0, 1000, high), frequencies)
    const delta = interaction(f)
    near(delta, 0)
    console.log(name, {
      zeroDB: m.toneCurve(m.analogBands(name, 0, 0, 1000, 0), [40, 200, 1000, 10000]).map((x) => +x.toFixed(3)),
      delta,
    })
  }
  for (const [i, keys] of [
    ['lift', 'dip'],
    ['chest', 'scoop'],
    ['rumble', 'hiss'],
    ['a', 'b'],
  ].entries()) {
    const u = passive[i]
    const f = (a, b) =>
      m
        .vintageResponse(
          unit(u, { [keys[0]]: i === 2 && a ? 1000 : a, [keys[1]]: i === 2 && b ? 1200 : b }),
          48000,
          frequencies,
        )
        .map((x) => x.db)
    const delta = interaction(f)
    console.log(u.name, { interactionDB: delta })
    assert.ok(delta > 0.01)
  }
  const response = (g) => m.analogBands('Broadcast', g, 0, 1000, 0)[2].gain
  console.log('Broadcast endpoints', [-9, -1, 1, 9].map(response))
})

test('drive changes harmonics separately from the filters, with pre and post in different places', () => {
  const rate = 48000,
    x = Float32Array.from({ length: rate }, (_, i) => Math.sin((2 * Math.PI * 250 * i) / rate))
  const run = (color, level, pre = 0) =>
    render(
      unit(models[0], { color, pre, drive: 9 }),
      rate,
      x.map((v) => v * level),
    ).slice(rate / 2)
  for (let c = 0; c < 5; c++) {
    const harmonic = (y) =>
      db(Math.hypot(...[2, 3, 4, 5].map((n) => 10 ** (fourier(y, n * 250, rate).db / 20)))) - fourier(y, 250, rate).db
    const quiet = harmonic(run(c, 0.002)),
      loud = harmonic(run(c, 0.32))
    console.log({ color: c, quiet, loud })
    if (c === 0) assert.ok(loud < -115)
    else {
      assert.ok(loud > quiet + 12 && loud > -100)
      const before = run(c, 0.32, 1),
        after = run(c, 0.32)
      assert.ok(peak(before.map((x, i) => x - after[i])) > 0.0001)
    }
  }
})

test('every dial, stop and example survives files, legacy links, both scene slots and bad input checks', async () => {
  const rig = new m.CameraRig(),
    sim = new m.Simulation(),
    base = m.preset(0)
  const legacy = { ...base }
  delete legacy.vintageEQ
  assert.equal(m.validateSettings(legacy).vintageEQ, null)
  const rack = {}
  let combinations = 0
  for (const [i, u] of models.entries()) {
    const track = m.channelIds[i]
    rack[track] = unit(u)
    assert.equal(u.dials.length, new Set(u.dials.map((d) => d.key)).size)
    for (const d of u.dials) {
      for (const x of d.stops ?? [d.min, d.max]) {
        const v = unit(u, { [d.key]: x })
        assert.deepEqual(m.readVintage({ Master: v }).Master, v)
        const source = Float32Array.from({ length: 1700 }, (_, j) => (j ? 0.1 * Math.cos(j * 0.29) : 0.5))
        render(v, 32000, source)
        combinations++
      }
      for (const x of [NaN, Infinity, '1', d.min - 1, d.max + 1])
        assert.throws(() => m.readVintage({ Master: unit(u, { [d.key]: x }) }))
    }
  }
  console.log({ dialChecks: combinations })
  assert.throws(() => m.readVintage({ bogus: unit(models[0]) }))
  assert.throws(() => m.readVintage({ Master: unit(models[0], { bass: 61 }) }))
  const s = {
    ...base,
    vintageFX: { Master: { Peak: unit(models[0]) }, Field: { Drive: unit(models[7], { spread: 33, wear: 55 }) } },
    vintageEQ: { ...rack, Master: unit(models[0]), TapeA: unit(models[1]), TapeB: { ...unit(models[2]), on: false } },
  }
  const saved = m.sceneJSON(s, rig, sim, 0)
  const link = await m.shareURL(saved, 'https://example.org/')
  const slot = new m.Crossfader({ index: 0, settings: s })
  for (const other of [
    m.restoreScene(saved, rig, sim).settings,
    m.restoreScene(await m.readShare(new URL(link).hash), rig, sim).settings,
    m.Crossfader.restore(slot.serialize()).slot('A').settings,
  ])
    assert.deepEqual([other.vintageEQ, other.vintageFX], [s.vintageEQ, s.vintageFX])
})

// Exercise the public URL boundary. Keep ordinary links in their original
// form and prove the compact fallback does not rely on dial positions.
test('a dense vintage rack fits a shared scene and survives reordered link columns', async () => {
  const rig = new m.CameraRig(),
    simulation = new m.Simulation()
  const base = m.preset(0)
  const vintageEQ = {},
    vintageFX = {},
    effectChains = {}
  const ids = [...m.channelIds, 'Master']
  for (const [i, track] of ids.entries()) {
    vintageEQ[track] = unit(models[i % models.length], { spread: i })
    const names = m.availableEffects(track).filter(name => name !== 'EQ+').slice(0, 12)
    effectChains[track] = names
    vintageFX[track] = Object.fromEntries(
      names.map((name, j) => {
        const u = models[(i + j) % models.length]
        const control = u.id === 'programEx' ? 'sag' : 'bias'
        return [name, { ...unit(u, { [control]: i * 3, trim: -3.14376 + j / 10 }), on: (i + j) % 3 !== 0 }]
      }),
    )
  }
  const save = (patch) => m.shareURL(m.sceneJSON({ ...base, ...patch }, rig, simulation, 0), 'https://example.org/')
  const unpack = (url) => JSON.parse(inflateSync(Buffer.from(new URL(url).hash.split('.')[1], 'base64url')))
  const encode = (raw) => '#scene=1.' + deflateSync(JSON.stringify(raw)).toString('base64url')
  const one = { vintageEQ: { Master: unit(models[0]) } }
  assert.deepEqual(unpack(await save(one))[1].vintageEQ, one.vintageEQ)
  const edit = { vintageEQ, vintageFX, effectChains }
  const bytes = (data) => Buffer.byteLength(JSON.stringify(data))
  const full = bytes(m.presetPatch(0, { ...base, ...edit }))
  assert.ok(full > 65536)
  const url = await save(edit)
  const raw = unpack(url),
    patch = raw[1]
  assert.ok(bytes(raw) <= 65536)
  assert.equal(Object.keys(patch.$boardDials).length, models.length)
  console.log(
    'Vintage boards in shared scene',
    ids.length * 13,
    'patch bytes',
    full,
    'packed scene bytes',
    bytes(raw),
  )
  const check = async (hash) => {
    const restored = m.restoreScene(await m.readShare(hash), rig, simulation).settings
    for (const key of Object.keys(edit)) assert.deepEqual(restored[key], edit[key])
  }
  await check(new URL(url).hash)
  for (const names of Object.values(patch.$boardDials)) names.reverse()
  for (const row of [...Object.values(patch.vintageEQ), ...Object.values(patch.vintageFX).flatMap(Object.values)])
    row.splice(2, row.length - 2, ...row.slice(2).reverse())
  await check(encode(raw))
  const model = patch.vintageEQ.Master[0]
  for (const change of [
    (x) => delete x.$boardDials[model],
    (x) => x.$boardDials[model].fill('bias'),
    (x) => {
      x.vintageFX.Master.Tape[0] = 'unknown'
    },
    (x) => {
      x.vintageEQ.Master[1] = 1
    },
    (x) => x.vintageEQ.Master.pop(),
    (x) => {
      x.vintageEQ.Master[2] = 1e9
    },
    (x) => {
      x.vintageFX.Master.extra = x.vintageEQ.Master
    },
  ]) {
    const broken = structuredClone(raw)
    change(broken[1])
    await assert.rejects(m.readShare(encode(broken)))
  }
})

test('Master fader messages preserve the current circuit and the next queued model', () => {
  for (const rate of rates) {
    const plan = (i) => m.vintagePlan(unit(models[i], { color: 5, drive: 9 }), rate)
    const control = m.makeVintage(rate, plan(0))
    const moving = m.makeVintage(rate, plan(0))
    const input = Float32Array.from({ length: 128 }, (_, i) => 0.2 * Math.sin((i * Math.PI) / 64))
    const reference = new Float32Array(128),
      output = new Float32Array(128),
      right = new Float32Array(128)
    for (let i = 0; i < 44; i++) {
      if (i === 3 || i === 5) {
        const frame = { plan: plan(i), loudness: 1 }
        control.update(frame)
        moving.update(frame)
      }
      // The volume wrapper handles the gain. Nothing else in the EQ changes.
      moving.update({ loudness: 0.3 + i / 64 })
      control.process(0, input, input, reference, right)
      moving.process(0, input, input, output, right)
      assert.deepEqual(output, reference, rate + ' Hz, block ' + i)
    }
  }
})

test('fast changes and bypass-independent stereo state across rates', () => {
  for (const rate of rates) {
    const kernel = m.makeVintage(rate, m.vintagePlan(unit(models[0]), rate))
    const left = new Float32Array(127),
      right = left.slice(),
      silence = left.slice()
    for (let i = 0; i < 240; i++) {
      const v = unit(models[i % models.length])
      kernel.update({ plan: m.vintagePlan(v, rate), loudness: 1 })
      kernel.process(0, new Float32Array(127).fill(0.04), silence, left, right)
      assert.equal(peak(right), 0)
      assert.ok(peak(left) < 1)
    }
  }
})

test('beat display matches impulse arrivals including swing, spacing, alternating ears and decay limiting', () => {
  let count = 0
  for (const rate of rates)
    for (const tempo of [40, 113, 200])
      for (const grid of [0, 1, 2]) {
        const s = {
          ...m.multitap.defaults,
          audioTempo: tempo,
          audioReturnEchoGrid: grid,
          audioReturnEchoPingPong: 1,
          audioReturnEchoSwing: 36,
          audioReturnEchoRegen: 85,
        }
        for (const n of m.tapNumbers) s[m.tapKey(n, 'Level')] = n === 3 ? 80 : 0
        Object.assign(s, {
          audioReturnEchoTap3Pan: -100,
          audioReturnEchoTap3Timing: -12,
          audioReturnEchoTap3Tone: 18000,
        })
        const dsp = m.tapKernel(rate, m.tapVoices(s, rate))
        const l = new Float32Array(Math.ceil((rate * 8 * 60) / tempo) + 64),
          r = l.slice()
        dsp.process(Float32Array.of(1), undefined, l, r)
        const [{ marks }] = m.echoRoll(s, 8)
        for (const [i, p] of marks.entries()) {
          const sample = Math.round((p.at * 60 * rate) / tempo),
            tol = 1 + Math.ceil(i * 0.5)
          const hit = (p.pan < 0 ? l : r).subarray(sample - tol, sample + tol + 1)
          near(peak(hit), p.level, 2e-6)
          near(peak((p.pan < 0 ? r : l).subarray(sample - tol, sample + tol + 1)), 0)
          count++
        }
      }
  console.log({ arrivals: count })
  for (const tempo of [40, 96, 128, 200])
    for (const grid of [0, 1, 2]) {
      const state = { audioTempo: tempo, audioReturnEchoGrid: grid }
      const ms = 1000 * m.gridSeconds(state)
      for (let n = 1; n <= 8; n++) {
        assert.equal(m.tappedSpacing(state, ms * (n + 0.41)), n)
        assert.equal(m.tappedSpacing(state, ms * (n - 0.41)), n)
      }
      assert.equal(m.tappedSpacing(state, ms * 9), undefined)
      assert.equal(m.tappedSpacing(state, ms * 0.3), undefined)
    }
  const times = []
  for (const t of [0, 500, 1000, 1500, 1800, 2300]) m.tappedTempo(times, t)
  assert.equal(m.tappedTempo(times, 2800), 120)
  assert.equal(m.tappedTempo(times, 5100), undefined)
  assert.equal(m.tappedTempo(times, 5110), undefined)
  assert.equal(m.tappedTempo(times, 5700), undefined)
  assert.equal(m.tappedTempo(times, 6300), 100)
})

// Check the historical "LC" label independently of the new network solver.
// Match the digital center, then undo the bilinear frequency mapping.
test('legacy coils equal one loaded RLC shunt on cuts and its reciprocal on boosts', () => {
  let worst = 0,
    checks = 0
  for (const [center, L, R] of [
    [128, 0.82, 510],
    [310, 0.28, 630],
    [10500, 0.007, 590],
    [14200, 0.0048, 610],
  ]) {
    const omega = 2 * Math.PI * center,
      C = 1 / (omega * omega * L)
    for (const gain of [-9, -1, 1, 9])
      for (const rate of rates) {
        const source = R * (10 ** (Math.abs(gain) / 20) - 1)
        const drop = (w) => {
          const x = w * L - 1 / (w * C)
          return -Math.sign(gain) * db(Math.hypot(R, x) / Math.hypot(R + source, x))
        }
        const warped = (f) => drop((omega * Math.tan((Math.PI * f) / rate)) / Math.tan((Math.PI * center) / rate))
        const curve = m.toneCurve([m.coil('test', center, L, R, gain)], frequencies, rate)
        for (const [i, f] of frequencies.entries()) {
          worst = Math.max(worst, Math.abs(curve[i] - warped(f)))
          checks++
        }
        if (center === 14200 && gain === 9)
          console.log('Air coil at 12 kHz', { rate, warped: warped(12000), continuous: drop(24000 * Math.PI) })
      }
  }
  console.log({ checks, worst })
  assert.ok(worst < 1e-7)
})

test('loop tone applies one more pole per lap, preserving the initial strike and pan alternation', () => {
  let checks = 0
  for (const rate of rates)
    for (const tone of [800, 3200, 18000])
      for (const loop of [0, 1]) {
        const state = {
          ...m.multitap.defaults,
          audioTempo: 120,
          audioReturnEchoRegen: 70,
          audioReturnEchoLoopTone: loop,
          audioReturnEchoPingPong: 1,
          audioReturnEchoTap1Pan: -100,
          audioReturnEchoTap1Tone: tone,
          audioReturnEchoTap1Spacing: 2,
          audioReturnEchoTap1Feedback: 100,
        }
        for (const n of m.tapNumbers) state[m.tapKey(n, 'Level')] = n === 1 ? 100 : 0
        const dsp = m.tapKernel(rate, m.tapVoices(state, rate))
        const first = Math.round(rate / 8),
          period = Math.round(rate / 4)
        const l = new Float32Array(first + period * 6),
          r = l.slice()
        dsp.process(Float32Array.of(1), undefined, l, r)
        const pole = tone === 18000 ? 0 : Math.exp((-2 * Math.PI * tone) / rate)
        for (let lap = 0; lap < 6; lap++) {
          const start = first + lap * period
          const struck = (lap % 2 ? r : l).subarray(start, start + period)
          assert.equal(peak((lap % 2 ? l : r).subarray(start, start + period)), 0)
          for (const hz of [0, 250, 8000]) {
            const angle = (2 * Math.PI * hz) / rate
            const filter = (1 - pole) / Math.hypot(1 - pole * Math.cos(angle), pole * Math.sin(angle))
            const expected = 0.7 ** lap * filter ** (loop ? lap + 1 : 1)
            const h = fourier(struck, hz, rate)
            near(Math.hypot(h.re, h.im), expected, 3e-7)
            checks++
          }
          if (rate === 48000 && tone === 3200 && (lap === 0 || lap === 5)) {
            console.log('8 kHz relative to 250 Hz', {
              loop,
              lap,
              db: fourier(struck, 8000, rate).db - fourier(struck, 250, rate).db,
            })
          }
        }
      }
  assert.equal(checks, 432)
  const s = { ...m.preset(0), audioReturnEchoLoopTone: 1 }
  const rig = new m.CameraRig(),
    sim = new m.Simulation()
  assert.equal(m.restoreScene(m.sceneJSON(s, rig, sim, 0), rig, sim).settings.audioReturnEchoLoopTone, 1)
  delete s.audioReturnEchoLoopTone
  assert.equal(m.validateSettings(s).audioReturnEchoLoopTone, 0)
})

test('console laws distinguish stepped ranges, width, band switches, cut asymmetry and bus scale', () => {
  for (const rate of rates) {
    const at = (id, hz, patch) => {
      const u = models.find((unit) => unit.id === id)
      return m.vintageResponse(unit(u, { ...m.starting(u), color: 0, ...patch }), rate, [hz])[0].db
    }
    near(at('classic', 3500, { c: 12, ten: 1 }), 12)
    near(at('classic', 350, { c: 12, ten: 0 }), 12)
    assert.ok(at('classic', 2300, { c: 14, auto: 1 }) < at('classic', 2300, { c: 14, auto: 0 }))
    near(at('american', 80, { a: 9, aMode: 2, aRange: 1 }), 18)
    near(at('module', 1800, { b: 11 }), 11)
    near(at('tracking', 120, { a: 15, aIn: 0, bIn: 0, dIn: 0 }), 0)
    assert.ok(at('tracking', 14000, { d: -10, aIn: 0 }) < -6)
    assert.ok(at('tracking', 14000, { d: 10, aIn: 0 }) < 6)
    for (const id of ['bells', 'console', 'american']) {
      const u = models.find((m) => m.id === id),
        f = m.starting(u).bHz * 1.5
      assert.ok(at(id, f, { b: 10, bQ: 2 }) < at(id, f, { b: 10, bQ: 0 }))
    }
    assert.ok(at('bells', 800, { b: 10 }) > Math.abs(at('bells', 800, { b: -10 })))
    near(at('tilt', 850, { tilt: 10 }), 0)
    near(at('soft', 1500, { b: -12 }), -12)
    near(at('master', 650, { c: 20, scale: -50 }), -10)
    for (const slope of [12, 24, 36]) near(at('master', 60, { hp: 1, slope }), db(Math.SQRT1_2))
  }
})

import { probe, calibrate, foldProbe } from './vintage-measure.mjs'

test('Circuit keeps folded harmonics bounded at bright frequencies, including maximum Drive', () => {
  // Include the worst observed cases of a longer 2,236-render sweep.
  // Also bound gain so muting the highs cannot pass a distortion test.
  const boards = models.map((u) => unit(u, m.starting(u)))
  boards.push(extended('programEx', { tube: 1 }))
  for (const [rate, bin] of [
    [32000, 21],
    [32000, 11],
    [44100, 29],
    [48000, 27],
    [96000, 13],
  ]) {
    for (const board of boards) {
      for (const [drive, normal, high] of [
        [9, -45, -68],
        [24, -30, -53],
      ]) {
        for (const [oversample, limit] of [
          [2, normal],
          [4, high],
        ]) {
          const v = { ...board, values: { ...board.values, drive, oversample } }
          const { hz, gain, foldedDbc } = foldProbe(m, v, rate, bin)
          const context = [board.id, board.values.tube, rate, hz, drive, oversample, gain, foldedDbc].join(' ')
          assert.ok(Number.isFinite(foldedDbc) && foldedDbc < limit, context)
          assert.ok(gain > (drive === 9 ? -3 : -21) && gain < 1, context)
        }
      }
    }
  }
})

test('all EQ+ electronics paths have distinct gain, harmonics, supply memory and intermodulation', () => {
  const signatures = new Set()
  const rate = 48000,
    signal = Float32Array.from(
      { length: rate },
      (_, i) => 0.25 * (Math.sin((2 * Math.PI * 500 * i) / rate) + Math.sin((2 * Math.PI * 704 * i) / rate)),
    )
  const tail = signal.slice()
  tail.fill(0, 0, rate / 2)
  for (const u of models) {
    const v = unit(u, { ...m.starting(u), drive: 9 })
    assert.equal(v.values.color, 5)
    const clean = render({ ...v, values: { ...v.values, color: 0 } }, rate, signal).slice(rate / 2)
    const y = render(v, rate, signal),
      hot = y.slice(rate / 2)
    const imd = (x) => fourier(x, 296, rate).db - fourier(x, 500, rate).db
    assert.ok(imd(hot) > imd(clean) + 20, u.id)
    const h = probe(m, v, 500, -9)
    const quiet = probe(m, v, 500, -42)
    assert.ok(Math.max(h.h2, h.h3) > Math.max(quiet.h2, quiet.h3) + 8, u.id)
    signatures.add([h.gain, h.h2, h.h3, imd(hot)].map((x) => x.toFixed(2)).join('/'))
    const cold = render(v, rate, tail)
    const difference = hot.slice(2500, 4400).map((x, i) => x - cold[i + rate / 2 + 2500])
    assert.ok(peak(difference) > 1e-6, u.id)
    console.log(u.id, 'gain / H2 / H3 / IM3 dB', ...[h.gain, h.h2, h.h3, imd(hot)].map((x) => x.toFixed(2)))
  }
  assert.equal(signatures.size, models.length)
})
test('stereo tolerance is reproducible, matched channels null, and overload recovers at every rate', () => {
  for (const rate of rates)
    for (const u of models) {
      const n = rate / 2,
        input = Float32Array.from({ length: n }, (_, i) =>
          i < rate * 0.1 ? Math.sin(i * 0.12) + 0.61 * Math.sin(i * 0.011) : 0,
        )
      const run = (spread) => {
        const v = unit(u, { wear: 100, core: 100, spread, drive: 24, bias: -97 })
        const k = m.makeVintage(rate, m.vintagePlan(v, rate)),
          l = new Float32Array(n),
          r = l.slice()
        k.process(0, input, input, l, r)
        assert.ok(peak(l) < 5 && peak(r) < 5, u.id)
        assert.ok(peak(l.slice(-300)) < 0.001 && peak(r.slice(-300)) < 0.001, u.id)
        return peak(l.map((x, i) => x - r[i]))
      }
      assert.equal(run(0), 0)
      const mismatch = run(90)
      assert.ok(mismatch > 1e-7, u.id)
      assert.equal(run(90), mismatch)
    }
})
test('coil and iron controls alter a loaded transient and gain calibration can recover an independent trim', () => {
  const v = unit(models[0], { drive: 10, core: 95 })
  const x = Float32Array.from({ length: 18000 }, (_, i) => Math.sin(i * 0.008) * 0.4)
  const y = render(v, 48000, x)
  for (const key of ['bias', 'core', 'wear']) {
    const z = render(unit(models[0], { ...v.values, [key]: key === 'core' ? 0 : 96 }), 48000, x)
    assert.ok(peak(z.map((v, i) => v - y[i])) > 1e-4, key)
  }
  const target = unit(models[0], { ...v.values, trim: -3.7 })
  const rows = [80, 400, 1000, 7200].map((f) => probe(m, target, f, -18))
  const report = calibrate(m, v, rows)
  assert.equal(report.trim, -3.7)
  assert.ok(report.rms < 1e-5)
  const valve = extended('programEx', { color: 0 })
  assert.equal(calibrate(m, valve, rows.map((r) => ({ ...r, gain: -30 }))).trim, -15)
  const consoleEQ = extended('classicEx', { sat: 1 })
  const driven = calibrate(m, consoleEQ, rows.map((r) => ({ ...r, gain: 30 })))
  assert.equal(driven.trim, 20)
  near(driven.residuals[0].error, probe(m, extended('classicEx', { sat: 1, trim: 20 }), 80, -18).gain - 30)
  assert.throws(() => calibrate(m, v, []))
  assert.throws(() => probe(m, v, 30000, 0))
})
test('EQ+ moves independently of the strip, Equalizer, and attached circuits on every track', async () => {
  const tracks = [...m.channelIds, 'Master']
  let s = { ...m.preset(0), effectChains: {}, vintageFX: null, vintageEQ: null }
  for (const [index, id] of tracks.entries()) {
    const circuit = unit(models[index % models.length])
    const attached = unit(models[1])
    const added = m.editRack(s, id, { add: 'EQ+' })
    assert.deepEqual(Object.keys(added).sort(), ['effectChains', 'vintageFX'])
    assert.equal(added.vintageFX[id]['EQ+'].on, true)
    assert.equal(m.editRack({ ...s, ...added }, id, { add: 'EQ+' }), undefined)
    // Preserve the original legacy processor on load and on unrelated edits.
    const old = {
      ...s, vintageEQ: { [id]: circuit },
      vintageFX: { ...s.vintageFX, [id]: { EQ: attached } },
      effectChains: { ...s.effectChains, [id]: ['EQ'] },
    }
    assert.deepEqual(m.rackOrder(old, id), ['EQ+', 'EQ'])
    assert.deepEqual(m.effectOrder(old, id), ['EQ'])
    const longer = { ...old, ...m.editRack(old, id, { add: 'Gate' }) }
    assert.deepEqual(m.rackOrder(longer, id), ['EQ+', 'EQ', 'Gate'])
    assert.deepEqual(m.effectOrder(longer, id), ['EQ', 'Gate'])
    assert.equal(longer.vintageEQ[id], circuit)
    const moved = { ...longer, ...m.editRack(longer, id, { move: 'EQ+', to: 1 }) }
    assert.equal(moved.vintageEQ, null)
    assert.deepEqual(m.effectOrder(moved, id), ['EQ', 'EQ+', 'Gate'])
    assert.deepEqual(moved.vintageFX[id], { EQ: attached, 'EQ+': circuit })
    for (const source of [longer, moved]) {
      const removed = { ...source, ...m.editRack(source, id, { remove: 'EQ+' }) }
      assert.equal(removed.vintageEQ, null)
      assert.deepEqual(m.rackOrder(removed, id), ['EQ', 'Gate'])
      s = { ...removed, ...m.editRack(removed, id, { add: 'EQ+' }) }
      assert.deepEqual(m.effectOrder(s, id), ['EQ', 'Gate', 'EQ+'])
      assert.deepEqual(s.vintageFX[id], moved.vintageFX[id])
    }
  }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, rig, sim, 0)
  const link = await m.shareURL(saved, 'https://example.org/')
  const copy = m.restoreScene(await m.readShare(new URL(link).hash), rig, sim).settings
  assert.deepEqual(copy.effectChains, s.effectChains)
  assert.deepEqual(copy.vintageFX, s.vintageFX)
  assert.equal(copy.vintageEQ, null)
})

test('rack boards follow authored device addresses and reject invalid track, processor and dial names', () => {
  for (const id of ['Master', ...m.channelIds]) {
    const k = m.deviceKeys(id)
    for (const name of m.availableEffects(id)) {
      const [power, mix] = m.deviceControls(name)
      if (name === 'EQ+') assert.deepEqual([power, mix], [undefined, undefined])
      else {
        const wetOnly = name === 'Tape' && ['TapeA', 'TapeB'].includes(id)
        for (const control of mix && !wetOnly ? [power, mix] : [power]) {
          const address = k[control]
          assert.ok(address in m.defaults, `${id} ${control}`)
          assert.deepEqual(m.insertOwners.get(address), { id, device: name, key: control })
        }
      }
      const raw = { [id]: { [name]: unit(models[1]) } }
      assert.deepEqual(m.readVintageFX(raw), raw)
    }
  }
  const v = unit(models[0])
  for (const value of [
    { Nope: { EQ: v } },
    { Master: { foo: v } },
    { Master: null },
    { Field: { EQ: { ...v, values: { ...v.values, unknown: 1 } } } },
    [],
  ])
    assert.throws(() => m.readVintageFX(value))
  const old = unit(models[1], { color: 3 })
  for (const key of ['spread', 'wear', 'bias', 'core', 'oversample']) delete old.values[key]
  assert.deepEqual(m.readVintage({ Master: old }).Master, unit(models[1], { color: 3 }))
})
test('tape heads change the first transient, drift over time, and decay even with all feedback paths open', () => {
  for (const rate of rates) {
    const s = {
      ...m.tapPresets[0].patch,
      audioReturnEchoLoopTone: 2,
      audioTempo: 200,
      audioReturnEchoGrid: 0,
      audioReturnEchoRegen: 85,
    }
    for (const n of m.tapNumbers) {
      s[m.tapKey(n, 'Level')] = 100
      s[m.tapKey(n, 'Feedback')] = 100
      s[m.tapKey(n, 'Spacing')] = 1
    }
    const k = m.tapKernel(rate, m.tapVoices(s, rate))
    const n = rate * 3,
      l = new Float32Array(n),
      r = l.slice()
    k.process(Float32Array.of(1), undefined, l, r)
    const t0 = Math.round(rate * 0.0375)
    const t = l.findIndex((x) => Math.abs(x) > 0.0001)
    assert.ok(t > t0 && t < t0 + 0.002 * rate)
    assert.ok(peak(l) < 1.000001 && peak(r) < 1.000001)
    assert.ok(peak(l.slice(-rate / 4)) < 0.001)
    const one = Math.max(...l.subarray(t, t + Math.ceil(rate * 0.001)))
    assert.ok(one < 0.4 && one > 0.025)
  }
})

function flatBoard(id, values) {
  // Use the neutral positions, including the switches, instead of a listening
  // example. Read the same dial limits a file or a link would have to meet.
  const u = models.find((u) => u.id === id)
  return m.readVintage({ Master: { id, on: true, values: { ...m.starting(u), ...values } } }).Master
}

test('the two Red Room bass switches stay on the same contact and an unused coil keeps its tolerance', () => {
  const rate = 48000
  function levels(v, hz, length) {
    const dsp = m.makeVintage(rate, m.vintagePlan(v, rate))
    const x = Float32Array.from({ length }, (_, i) => 0.001 * Math.sin((2 * Math.PI * hz * i) / rate))
    const l = new Float32Array(length), r = new Float32Array(length)
    dsp.process(0, x, x, l, r)
    const power = (a) => a.subarray(length / 2).reduce((sum, y) => sum + y * y, 0)
    return [l, r].map((a) => db(Math.sqrt(power(a) / power(x))))
  }
  // The two drifted frequencies straddle 120. Choosing the shelf from
  // the drifted value used to put a bell in one ear and a shelf in the
  // other. A one percent spread gave more than 14 dB of separation.
  const tracking = flatBoard('tracking', { color: 5, a: -16, aHz: 120, spread: 1, wear: 0, bIn: 0, dIn: 0 })
  const [l, r] = levels(tracking, 40, 14400)
  assert.ok(Math.abs(l - r) < 0.01, String([l, r]))

  // Bring in a 35 Hz branch while watching a completely different
  // resonator. The two ears can disagree here. Each ear should keep
  // its own high-frequency parts when the low coil takes a socket.
  const high = (a) => levels(flatBoard('bridge', {
    color: 5, spread: 100, wear: 0, core: 0, drive: 0,
    a, aHz: 35, aQ: 1, d: 10, dHz: 10000, dQ: 4,
  }), 10000, 3840)
  const off = high(0), on = high(0.5)
  assert.ok(Math.abs(off[0] - off[1]) > 0.01)
  for (const ear of [0, 1]) assert.ok(Math.abs(on[ear] - off[ear]) < 0.04, String([off, on]))
})

test('trim rides a ringing note and parked dials leave its tail alone', () => {
  const rate = 48000
  const x = Float32Array.from({ length: rate / 5 }, (_, i) => 0.03 * Math.sin((2 * Math.PI * 50 * i) / rate))
  for (const color of [0, 5]) {
    const plan = (patch) => m.vintagePlan(flatBoard('master', { color, c: 20, cHz: 50, cQ: 12, ...patch }), rate)
    function tail(patch) {
      const dsp = m.makeVintage(rate, plan({}))
      dsp.process(0, x, x, new Float32Array(x.length), new Float32Array(x.length))
      // No new energy after the edit. A cold copy of this filter would
      // sound correct on a steady sine once it warmed up, yet erase the
      // rest of this note in the 16 ms crossfade.
      if (patch) dsp.update({ plan: plan(patch), loudness: 1 })
      const y = new Float32Array(4096)
      dsp.process(0.2, undefined, undefined, y, new Float32Array(y.length))
      return y
    }
    const held = tail()
    assert.ok(peak(held.subarray(1024)) > 0.001)
    assert.deepEqual(tail({ hpHz: 210 }), held)
    const moved = tail({ trim: -0.1 })
    const factor = 10 ** (-0.1 / 20)
    for (let i = 0; i < moved.length; i++) {
      const fade = Math.min(1, (i + 1) / 768)
      assert.ok(Math.abs(moved[i] - held[i] * (1 + fade * (factor - 1))) < 1e-6)
    }
  }
})

test('seven Clean boards can share the same maximum boost without losing a channel to Float32 overflow', () => {
  const rate = 48000
  const patch = { color: 0, trim: 12, aMode: 1, eMode: 1 }
  for (const key of 'abcde') Object.assign(patch, { [key]: 24, [key + 'Hz']: 997, [key + 'Q']: 0.7 })
  const board = flatBoard('master', patch)
  let x = Float32Array.from({ length: 8192 }, (_, i) => 0.24 * Math.sin((2 * Math.PI * 997 * i) / rate))
  for (let n = 1; n <= 7; n++) {
    x = render(board, rate, x)
    const hot = peak(x.subarray(4096))
    // Five coincident bells plus trim are +132 dB. Verify the linear
    // gain of one board as well as the finite handoff between boards.
    if (n === 1) assert.ok(Math.abs(db(hot / 0.24) - 132) < 0.01)
    assert.ok(hot > 1000 && hot <= Math.fround(1e12))
  }
})

test('the next scene can retry identical fixed and attached boards without a fader or knob edit', async () => {
  const original = globalThis.AudioWorkletNode
  const boards = new Set()
  const plans = []
  class Wire {
    constructor(context) {
      this.context = context
      this.gain = { value: 1, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {} }
    }
    connect(to) { return to }
    disconnect() {}
  }
  globalThis.AudioWorkletNode = class extends Wire {
    constructor(ctx, name, options) {
      super(ctx)
      if (options.processorOptions.plan) {
        boards.add(this)
        plans.push(options.processorOptions.plan)
      }
      this.port = { postMessage() {}, close: () => boards.delete(this) }
      if (options.processorOptions.plan && options.processorOptions.confirm) {
        assert.ok(options.processorOptions.vintageModule instanceof WebAssembly.Module)
        queueMicrotask(() => this.port.onmessage?.({ data: { activated: true } }))
      }
    }
  }
  try {
    for (const slot of ['fixed', 'EQ', 'Gate']) for (const failure of ['module', 'processor']) {
      plans.length = 0
      let loads = 0
      const ctx = {
        currentTime: 0, sampleRate: 48000, state: 'running', createGain: () => new Wire(ctx),
        audioWorklet: { async addModule() { if (++loads === 1 && failure === 'module') throw Error('missing module') } },
      }
      const id = slot === 'Gate' ? 'Master' : 'Field'
      const rack = m.createInsert(id, new Wire(ctx), new Wire(ctx))
      // A flat EQ or a Gate at floor zero needs no worklet of its own.
      const s = { ...m.defaults, audioFxMasterGateFloor: 0, audioFxMasterGateBypass: 0, effectChains: { Field: ['EQ'] } }
      const board = flatBoard('tracking', { a: 4 })
      async function frame() {
        if (slot === 'fixed') s.vintageEQ = { Field: structuredClone(board) }
        else s.vintageFX = { [id]: { [slot]: structuredClone(board) } }
        if (id === 'Master') rack.updateMaster(s, ['Gate'], false, undefined, 1)
        else rack.update(s, 0, true, false)
        await rack.ready
      }
      if (failure === 'module') await assert.rejects(frame(), /missing module/)
      else await frame()
      if (failure === 'processor') {
        assert.equal(boards.size, 1)
        ;[...boards][0].onprocessorerror()
      }
      for (let i = 0; i < 8; i++) await assert.rejects(frame(), /EQ\+/)
      assert.equal(boards.size, 0)
      const initial = failure === 'module' ? 0 : 1
      assert.equal(plans.length, initial, 'no processor restart in the failed scene')
      assert.equal(loads, 1, 'one attempt in the failed scene')
      m.nextScene(ctx)
      await frame()
      assert.equal(boards.size, 1, `${slot} / ${failure}`)
      assert.equal(rack.processing, true)
      await frame()
      assert.equal(plans.length, initial + 1, 'one restart on the next scene')
      if (initial) assert.equal(plans[1], plans[0], 'the retry reuses the compiled plan')
      assert.equal(loads, failure === 'module' ? 2 : 1)
      rack.close()
      assert.equal(boards.size, 0)
    }
  } finally {
    if (original === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = original
  }
})
