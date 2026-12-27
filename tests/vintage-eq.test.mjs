import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const files = [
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
  stdin: { contents: files.map((f) => 'export * from "./src/sim/' + f + '"').join('\n'), resolveDir: process.cwd() },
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
const db = (x) => 20 * Math.log10(Math.max(x, 1e-12))
const peak = (x) => x.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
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

import { probe, calibrate } from './vintage-measure.mjs'

test('all thirteen electronics paths have distinct gain, harmonics, supply memory and intermodulation', () => {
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
  assert.equal(signatures.size, 13)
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
  assert.throws(() => calibrate(m, v, []))
  assert.throws(() => probe(m, v, 30000, 0))
})
test('rack boards follow authored device addresses and reject invalid track, processor and dial names', () => {
  for (const id of ['Master', ...m.channelIds]) {
    const k = m.deviceKeys(id)
    for (const name of m.availableEffects(id)) {
      const [power, mix] = m.deviceControls(name)
      if (!(name === 'Tape' && ['TapeA', 'TapeB'].includes(id))) {
        assert.ok(k[power] in m.defaults, id + ' ' + power)
        if (mix) assert.ok(k[mix] in m.defaults, id + ' ' + mix)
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
  for (const key of ['spread', 'wear', 'bias', 'core']) delete old.values[key]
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
