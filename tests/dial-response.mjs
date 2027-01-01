// node tests/dial-response.mjs
// Hold the stimulus and every other control fixed, including the state
// needed to hear conditional effects. The rack stress test covers hot edits.
import './background.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { audioStimuli } from './audio-stimuli.mjs'

const devices = ['undertow', 'riptide', 'fumarole', 'limiter']
const { outputFiles } = await build({
  stdin: {
    contents: devices.flatMap(name => ['design', 'processor']
      .map(part => `export * from './packages/waterfall-core/src/sim/${name}-${part}'`)).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, platform: 'node', format: 'esm', target: 'es2022', minify: true, write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const rates = (process.env.RATES ?? '48000').split(',').map(Number)
assert.ok(rates.every(rate => Number.isSafeInteger(rate) && rate >= 44100 && rate <= 192000))

function levels(out, reference) {
  let peak = 0, sum = 0, delta = 0
  const ears = []
  for (const [ear, samples] of out.entries()) {
    let high = 0
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i]
      high = Math.max(high, Math.abs(x))
      sum += x * x
      if (reference) delta = Math.max(delta, Math.abs(x - reference[ear][i]))
    }
    peak = Math.max(peak, high)
    ears.push(high)
  }
  return { peak, ears, rms: Math.sqrt(sum / (out.length * out[0].length)), delta }
}

function measure(name, rate) {
  const { controls, defaults, advice } = m[name]
  const frames = Math.ceil(rate * .17 / 128) * 128
  const wave = audioStimuli(rate, frames)
  // Lead with a low-level passage to let the gate close before a hit.
  const input = wave.map((ear, side) => ear.map((x, i) =>
    (i < frames / 8 ? .01 : 1) * (side ? .08 : .32) * x))
  const results = []
  let renders = 0, samples = 0, combinations = 0, nulls = 0
  const make = { undertow: m.makeUndertow, riptide: m.makeRiptide,
    fumarole: m.makeVents, limiter: m.limiterKernel }[name]
  const base = { ...defaults, ...{
    undertow: { audioTowMix: 100, audioTowCut: 8500, audioTow1Shape: 45 },
    riptide: { audioTempo: 120, audioRipCircuit: 1, audioRipStock: 1, audioRipFlux: 60,
      audioRipMix: 100, audioRipLimiter: 0 },
    fumarole: { beatStep: 3, beatTime: 0, beatSeconds: .125, audioVentFollow: 1, audioVentLength: 5 },
    limiter: { audioLimiterBypass: 0 },
  }[name] }
  const studio = ['Level', 'Attack', 'Link', 'Enhance', 'Masking', 'Transient', 'Order', 'Safe', 'Recovery']
    .map(field => 'audioLimiter' + field)
  function render(patch, source = input, morph = false, meter) {
    const s = { ...base, ...patch }
    const dsp = name === 'limiter' ? make(rate) : make(rate, s)
    if (morph) dsp.update({ ...s, audioTowInput: -18, audioTowPre: 25, audioTowTrim: -24 })
    const out = source.map(row => new Float32Array(row.length))
    for (let i = 0; i < source[0].length; i += 128) {
      const block = a => a.subarray(i, i + 128)
      dsp.process(name === 'limiter' ? s : i / rate, block(source[0]), block(source[1]), block(out[0]), block(out[1]))
    }
    if (meter) Object.assign(meter, dsp.meter)
    samples += 2 * out[0].length
    renders++
    const { peak } = levels(out)
    const ceiling = s.audioRipLimiter ? s.audioRipCeiling : s.audioLimiterBypass === 0 ? s.audioLimiterCeiling : undefined
    if (ceiling !== undefined && !s.audioRipBypass && s.audioRipMix !== 0) {
      assert.ok(peak <= 10 ** (ceiling / 20) + 1e-6, `${name} exceeded ${ceiling} dB at ${peak}`)
    }
    const bound = name === 'undertow' ? .980001 : name === 'fumarole' ? 1.5 : Infinity
    assert.ok(Number.isFinite(peak) && peak <= bound, `${name} peak ${peak} at ${JSON.stringify(patch)}`)
    return out
  }
  for (const [key, [label, min, max, step, unit]] of Object.entries(controls)) {
    // FUMAR0LE bypass lives on the strip's dry wire. bells-master.mjs
    // measures that switch through an actual OfflineAudioContext.
    if (key === 'audioVentBypass') continue
    const band = key.match(/^(audioTow[1-4])(.*)$/)
    const patch = {}
    if (band) {
      const [, id, field] = band
      if (field === 'Detector') patch[id + 'Strike'] = 14
      for (const [dial, value] of Object.entries({
        Solo: !['Solo', 'Mute'].includes(field) ? 1 : 0, Shape: 35, Type: 1, Bias: 14, Depth: 70,
        Threshold: -22, Release: 5, Feedback: 55, Pitch: 375, Spread: 50, Mix: 90,
      })) patch[id + dial] = value
    }
    if (/^audioRip(Grid|Cathode|Sag)$/.test(key)) patch.audioRipValve = 1
    if (/^audioRip(Limiter|Ceiling|Makeup)$/.test(key)) {
      patch.audioRipLimiter = 1
      patch.audioRipTrim = key === 'audioRipMakeup' ? -18 : 6
      patch.audioRipCeiling = key === 'audioRipMakeup' ? 0 : -18
    }
    // Classic has no Studio stage. Exercise it on asymmetric transients,
    // with enough enhancement for the masking and safety controls to act.
    if (studio.includes(key)) {
      Object.assign(patch, { audioLimiterAlgorithm: 3, audioLimiterHold: 1, audioLimiterEnhance: 125 })
      if (key === 'audioLimiterMasking') patch.audioLimiterSafe = 0
    }
    const meterOnly = key === 'audioLimiterInput' || key === 'audioLimiterRecon'
    if (key === 'audioLimiterRecon') patch.audioLimiterOversample = 2
    // All switch positions and all menu stops, plus both ends and the
    // factory value on continuous controls.
    const points = step === 1 && !unit && max <= 16
      ? Array.from({ length: max - min + 1 }, (_, i) => min + i)
      : [...new Set([min, defaults[key], max])].sort((a, b) => a - b)
    let previous
    const measurements = points.map(value => {
      const meter = meterOnly ? {} : undefined
      const out = render({ ...patch, [key]: value }, input, key === 'audioTowGlide', meter)
      const result = levels(out, previous)
      previous = out
      if (meterOnly) {
        assert.equal(result.delta, 0, key + ' changed audio')
        assert.ok(meter.input > 0 && Number.isFinite(meter.input), key)
        assert.equal(meter.factor, key === 'audioLimiterRecon' ? 4 : 1)
        return { value, ...result, input: meter.input, reconstruction: meter.meterFactor }
      }
      return { value, ...result }
    })
    const first = measurements[0], last = measurements.at(-1)
    if (key === 'audioLimiterInput') {
      const change = 20 * Math.log10(first.input / last.input)
      assert.ok(Math.abs(change - base.audioLimiterGain) < 1e-5, key)
    }
    if (key === 'audioLimiterRecon') {
      assert.deepEqual(measurements.map(row => row.reconstruction), [4, 1, 2, 4, 8])
      assert.equal(first.input, measurements[3].input) // Follow and explicit 4×
      assert.ok(last.input > measurements[1].input, 'reconstruction must resolve intersample peaks')
    }
    if (key === 'audioTowTrim' || key === 'audioRipTrim' || band?.[2] === 'Level') assert.equal(first.peak, 0, key)
    if (band?.[2] === 'Pan') {
      assert.equal(first.ears[1], 0, key)
      assert.equal(last.ears[0], 0, key)
    }
    if (['audioLimiterCeiling', 'audioLimiterGain', 'audioRipCeiling', 'audioRipMakeup', 'audioTowGlide',
      'audioTowCut', 'audioTowInput', 'audioVentFollow'].includes(key) || band?.[2] === 'Release') {
      assert.ok(last.rms > first.rms, key)
    }
    if (['audioLimiterRelease', 'audioRipLimiter'].includes(key) ||
      ['Threshold', 'Attack', 'Depth'].includes(band?.[2])) assert.ok(last.rms < first.rms, key)
    assert.ok(advice[key], key)
    results.push({ key, label, unit, intent: advice[key], patch, meterOnly, measurements })
  }
  // A responsive control can still be wrong. Check the opposite case:
  // when its parent stage is off the control must have NO effect.
  function nullPair(patch, field) {
    const [, min, max] = controls[field]
    const low = render({ ...patch, [field]: min })
    const high = render({ ...patch, [field]: max })
    assert.equal(levels(low, high).delta, 0, field)
    nulls++
  }
  if (name === 'undertow') {
    for (const n of m.towBands) {
      const id = `audioTow${n}`
      nullPair({ [`${id}Solo`]: 1 }, `${id}Mute`)
      nullPair({ [`${id}Mix`]: 0 }, `${id}Type`)
      for (const key of ['Bias', 'Gain', 'Alt', 'Family']) nullPair({ [`${id}Type`]: 0 }, id + key)
      for (const key of ['Spread', 'Pitch']) nullPair({ [`${id}Feedback`]: 0 }, id + key)
      for (const key of ['Attack', 'Release', 'Threshold']) nullPair({ [`${id}Depth`]: 0 }, id + key)
      nullPair({ [`${id}Shape`]: 0 }, `${id}Body`)
      nullPair({ [`${id}Strike`]: 0 }, `${id}Detector`)
      nullPair({ [`${id}Type`]: 0 }, `${id}Strike`)
      for (const f of ['Bass', 'Mid', 'Bite', 'Air']) nullPair({ [`${id}Mix`]: 0 }, id + f)
    }
  }
  if (name === 'riptide') {
    // Isolate each branch before a quiet linear part of the hard clipper.
    // A missing or mislabelled filter can change samples yet fail these
    // low, centre and high frequency checks.
    const isolated = { audioRipRoute: 0, audioRipAMode: 0, audioRipBMode: 0, audioRipCMode: 0,
      audioRipFlatten: 0, audioRipCurve: 2, audioRipCircuit: 0, audioRipThreshold: 0, audioRipPreamp: 0 }
    for (const id of 'ABC') {
      const prefix = `audioRip${id}`
      const measureAt = (mode, hz) => {
        const tone = Float32Array.from({ length: frames }, (_, i) => .01 * Math.sin(2 * Math.PI * hz * i / rate))
        const [out] = render({ ...isolated, [`${prefix}Mode`]: mode, [`${prefix}Hz`]: 1000,
          [`${prefix}Width`]: 25 }, [tone, tone])
        return levels([out.subarray(frames / 2)]).peak
      }
      for (const mode of [1, 2, 3, 4]) {
        const [low, mid, high] = [100, 1000, 10000].map(hz => measureAt(mode, hz))
        const label = [id, mode, low, mid, high].join(' ')
        if (mode === 1) assert.ok(low > 10 * high, label)
        if (mode === 2) assert.ok(mid > 2 * Math.max(low, high), label)
        if (mode === 3) assert.ok(high > 10 * low, label)
        if (mode === 4) assert.ok(Math.min(low, high) > 5 * mid, label)
      }
    }
    for (const k of ['Grid', 'Cathode', 'Sag']) nullPair({ audioRipValve: 0 }, `audioRip${k}`)
    for (const k of ['Bias', 'Stock', 'Flux']) nullPair({ audioRipCircuit: 0 }, `audioRip${k}`)
    for (const k of ['Makeup', 'Ceiling']) nullPair({ audioRipLimiter: 0 }, `audioRip${k}`)
    for (const id of 'ABC') for (const field of ['Hz', 'Width', 'Level']) {
      nullPair({ [`audioRip${id}Mode`]: 0 }, `audioRip${id}${field}`)
    }
  }
  if (name === 'fumarole') {
    for (const k of ['Length', 'Wave']) nullPair({ audioVentSweep: 0 }, `audioVent${k}`)
    nullPair({ audioVentFollow: 0 }, 'audioVentFall')
    for (const id of 'AB') for (const field of ['Hz', 'Peak']) {
      nullPair({ [`audioVentShape${id}`]: 0 }, `audioVent${field}${id}`)
    }
  }
  if (name === 'limiter') {
    for (const key of studio) nullPair({ audioLimiterAlgorithm: 0, audioLimiterEnhance: 125 }, key)
    for (const key of ['audioLimiterSafe', 'audioLimiterMasking'])
      nullPair({ audioLimiterAlgorithm: 3, audioLimiterEnhance: 0 }, key)
    for (const k of ['Gain', 'Ceiling', 'Release']) nullPair({ audioLimiterBypass: 1 }, `audioLimiter${k}`)
  }
  if (name === 'undertow' || name === 'riptide') {
    const prefix = name === 'undertow' ? 'audioTow' : 'audioRip'
    for (const patch of [{ [`${prefix}Bypass`]: 1 }, { [`${prefix}Mix`]: 0 }]) {
      assert.equal(levels(render(patch), input).delta, 0, `${prefix} dry path`)
    }
  }
  // Exhaust the routing and filter menus on a shorter stimulus. Preserve
  // a nonzero input on both ears, including for all-Off combinations.
  const probe = audioStimuli(rate, 2048)
  function combine(keys, patch = {}) {
    if (!keys.length) {
      const out = render(patch, probe)
      assert.ok(levels(out).ears.every(x => x > 0), JSON.stringify(patch))
      combinations++
      return
    }
    const [key, ...rest] = keys
    const [, min, max] = controls[key]
    for (let i = min; i <= max; i++) combine(rest, { ...patch, [key]: i })
  }
  if (name === 'riptide') combine(['audioRipRoute', 'audioRipAMode', 'audioRipBMode', 'audioRipCMode'])
  if (name === 'fumarole') combine(['audioVentRoute', 'audioVentShapeA', 'audioVentShapeB', 'audioVentLength'])
  const silent = results.filter(r => r.meterOnly
    ? !r.measurements.some(v => Math.abs(v.input - r.measurements[0].input) > 1e-7)
    : !r.measurements.some(v => v.delta > 1e-7)).map(r => r.key)
  const summary = { name, rate, dials: results.length, renders, samples, nulls, combinations, silent }
  console.log(JSON.stringify(summary))
  return { ...summary, base, results }
}

await mkdir('.cache', { recursive: true })
for (const rate of rates) {
  const reports = devices.map(name => measure(name, rate))
  await writeFile(`.cache/dial-response-${rate}.json`, JSON.stringify(reports, null, 2))
  assert.deepEqual(reports.flatMap(r => r.silent), [], `Unresponsive dials at ${rate} Hz`)
}
