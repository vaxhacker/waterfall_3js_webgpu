import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

// Use the minified bundle for the numerical probes as well as the worklet.
// A missing import inside a stringified helper can otherwise pass in Node
// and silently drop the effect on the browser's dry fallback path.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/glue-design'
      export * from './packages/waterfall-core/src/sim/glue-cell'
      export * from './packages/waterfall-core/src/sim/glue-models'
      export * from './packages/waterfall-core/src/sim/glue-processor'
      export * from './packages/waterfall-core/src/ui/glue-response'
      export * from './packages/waterfall-core/src/ui/glue-probes'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', minify: true, target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const models = m.glueModels
const block = (n = 128, level = 0) => new Float32Array(n).fill(level)
const amplitude = db => 10 ** (db / 20)
const near = (x, y, error = 1e-5) => assert.ok(Math.abs(x - y) < error, `${x} != ${y} ± ${error}`)
const patch = {
  ...m.glue.defaults, audioGlueMix: 100, audioGlueThreshold: -24, audioGlueRatio: 4,
  audioGlueHPF: 0, audioGlueRange: 36, audioGlueKnee: 0, audioGlueAuto: 0, audioGlueRelease: 100,
}

// Step the *key* independently of the audio. This lets us measure attack
// and recovery down to a single sample without waiting for a sine's peak.
function probe(model, overrides = {}, rate = 48000) {
  const dsp = m.glueKernel(rate)
  const settings = { ...patch, audioGlueModel: model, audioGlueSource: 1, ...overrides }
  return (ms, over, program = .25) => {
    const n = Math.round(rate * ms / 1000)
    const l = block(n, program), r = block(n, -program / 2), dl = block(n), dr = block(n)
    dsp.process(settings, over === null ? 0 : amplitude(over + settings.audioGlueThreshold), l, r, dl, dr)
    return { ...dsp.meter, l: l.at(-1) + dl.at(-1), r: r.at(-1) + dr.at(-1) }
  }
}

test('seven circuit indices, independent preset voices and the same silent pulse on every menu row', () => {
  assert.deepEqual(models, ['Clean', 'Opto', 'FET', 'VCA', 'Vari-Mu', 'Vintage tube', 'Diode bridge'])
  assert.equal(m.glue.defaults.audioGlueModel, 0)
  assert.deepEqual(new Set(m.gluePresets.map(p => p.patch.audioGlueModel)), new Set(models.keys()))
  const traces = m.glueDiagrams()
  assert.equal(new Set(traces.map(([path]) => path)).size, models.length)
  for (const [i, name] of models.entries()) {
    assert.ok(m.glueNotes[name].length)
    const s = { ...patch, audioGlueModel: i }
    const shape = m.glueResponse(s)
    assert.doesNotMatch(shape.path, /NaN|Infinity/)
    near(shape.peak, probe(i, { audioGlueSource: 0 }, 12000)(160, 12, amplitude(-12)).reduction, .001)
    assert.deepEqual(m.glueResponse({ ...s, audioGlueColor: 0, audioGlueMakeup: 9 }), shape)
  }
})

test('control voltages distinguish FET attack, optical persistence, console knee and the rising valve ratio', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    const response = models.map((_, i) => probe(i, {}, rate)(1, 12).reduction)
    assert.ok(response[2] > 8 && response[1] < .6 && response[5] < .2, response.join(','))
    const hold = (ms, auto) => {
      const play = probe(1, { audioGlueAuto: auto }, rate)
      play(ms, 12)
      return play(150, null).reduction
    }
    assert.ok(hold(1200, 100) > hold(50, 100) + 2.5)
    assert.ok(hold(1200, 0) < .15)
    const release = id => {
      const play = probe(id, { audioGlueAuto: 100 }, rate)
      play(1000, 12)
      return play(100, null).reduction
    }
    assert.ok(Math.abs(release(0) - release(3)) > .25)
    const ratio = over => probe(4, {}, rate)(100, over).reduction / over
    assert.ok(ratio(21) > ratio(3) + .15)
    const knee = i => probe(i, { audioGlueRatio: 2, audioGlueKnee: 8 }, rate)(400, 0).reduction
    assert.ok(knee(3) > knee(0) && knee(3) < knee(5))
    // The partial feedback path must converge to the requested ratio.
    // It must not apply that ratio a second time to the reduced key.
    for (const i of [2, 6]) for (const audioGlueRatio of [2, 4, 20])
      near(probe(i, { audioGlueRatio }, rate)(200, 12).reduction, 12 * (1 - 1 / audioGlueRatio))
  }
})

test('zero color leaves one linked gain, Limit caps every model and no key can create audio', () => {
  for (const i of models.keys()) {
    const play = probe(i, { audioGlueColor: 0, audioGlueRange: 5, audioGlueMix: 50, audioGlueMakeup: 2 })
    const step = play(500, 20)
    near(step.reduction, 5)
    near(step.l, .125 * (1 + amplitude(-3)))
    near(step.r, -.5 * step.l)
    const quiet = probe(i, { audioGlueColor: 100, audioGlueMakeup: 12 })(80, 24, 0)
    assert.equal(Math.abs(quiet.l) + Math.abs(quiet.r), 0)
    for (const bypass of [{ audioGlueBypass: 1 }, { audioGlueMix: 0 }]) {
      const dry = probe(i, { ...bypass, audioGlueColor: 100, audioGlueMakeup: 12 })(80, 24)
      assert.equal(dry.l, .25)
      assert.equal(dry.r, -.125)
    }
  }
})

// Take a whole number of cycles after the bias and coupling capacitor
// settle. With ratio 1, all harmonics here come from the circuit itself.
function harmonics(model, hz = 1000, color = 100) {
  const rate = 48000, dsp = m.glueKernel(rate)
  const s = { ...patch, ...selectors(model), audioGlueRatio: 1, audioGlueColor: color }
  const x = block(rate / 2), zero = block(x.length), dl = block(x.length), dr = block(x.length)
  const phase = 2 * Math.PI * hz / rate
  for (let i = 0; i < x.length; i++) x[i] = .5 * Math.cos(i * phase)
  dsp.process(s, -1, x, zero, dl, dr)
  assert.ok(dr.every(v => v === 0), 'color bled onto a silent channel')
  function bin(harmonic) {
    let a = 0, b = 0
    for (let i = x.length / 2; i < x.length; i++) {
      const wet = x[i] + dl[i]
      a += wet * Math.cos(harmonic * phase * i)
      b += wet * Math.sin(harmonic * phase * i)
    }
    return 4 * Math.hypot(a, b) / x.length
  }
  return [bin(0), bin(1), bin(2), bin(3)]
}

test('valve imbalance produces even harmonics, balanced stages reject them and the bridge responds to bass', () => {
  const spectra = models.map((_, i) => harmonics(i))
  for (const [i, [dc, fundamental, even, odd]] of spectra.entries()) {
    assert.ok(dc < .0001 && fundamental > .24 && fundamental < .56, JSON.stringify(spectra))
    if (i === 0) assert.ok(even + odd < 1e-6)
    else assert.ok(even + odd > .0005, models[i])
    if ([3, 4, 6].includes(i)) assert.ok(even < .00001, models[i])
    near(harmonics(i, 1000, 0)[1], .5)
  }
  assert.ok(spectra[5][2] > .01)
  assert.ok(spectra[2][3] > spectra[3][3] * 3)
  assert.ok(harmonics(6, 60)[1] < spectra[6][1] - .03)
})

test('rapid switching has bounded steps, queues the latest model and preserves the dry time reference', () => {
  for (const rate of [32000, 48000, 96000]) {
    const dsp = m.glueKernel(rate)
    const s = { ...patch, audioGlueColor: 100, audioGlueRatio: 1, audioGlueModel: 0 }
    const x = block(128, .55), dl = block(), dr = block()
    let last = .55, jump = 0
    for (let i = 0; i < 180; i++) {
      s.audioGlueModel = i < 32 || i >= 148 ? 0 : (i * 5) % 7
      dsp.process(s, -1, x, x, dl, dr)
      for (let j = 0; j < 128; j++) {
        const wet = x[j] + dl[j]
        assert.equal(dl[j], dr[j])
        jump = Math.max(jump, Math.abs(wet - last))
        last = wet
      }
    }
    assert.ok(jump < .01, 'maximum step ' + jump)
    near(last, .55)
    // No circuit may introduce one sample of unreported delay.
    for (const i of models.keys()) {
      const impulse = block()
      impulse[67] = .25
      m.glueKernel(rate).process({ ...s, audioGlueModel: i }, -1, impulse, impulse, dl, dr)
      assert.ok(dl.slice(0, 67).every(v => v === 0))
      assert.ok(impulse[67] + dl[67] > .2)
    }
  }
})

test('minified worklet runs all seven paths with a separate lookahead detector and a disconnected key', () => {
  let Processor
  runInNewContext(m.processorSource(), {
    sampleRate: 48000,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(_, p) { Processor = p },
  })
  const params = Object.fromEntries(Processor.parameterDescriptors.map(({ name, defaultValue }) =>
    [name, Float32Array.of(patch[name] ?? defaultValue)]))
  const program = block(128, .25), key = block(128, -.75), silent = block(), l = block(), r = block()
  const worklet = new Processor()
  for (const i of models.keys()) {
    params.audioGlueModel[0] = i
    params.audioGlueSource[0] = 0
    for (let j = 0; j < 75; j++) assert.ok(worklet.process([[program, silent], [silent, key]], [[l, r]], params))
    assert.ok(program[127] + l[127] < .12, models[i])
    assert.ok(r.every(x => x === 0))
    params.audioGlueSource[0] = 1
    params.detector[0] = -1
    for (let j = 0; j < 48; j++) worklet.process([[program, silent]], [[l, r]], params)
    near(l[127], 0)
  }
})

test('power matching hears the color stage and never changes the reduction reading', () => {
  // A strong sine through the bridge at 1:1 loses power to the junctions
  // alone. If the matcher estimates energy from its control voltage, it
  // will miss the loss entirely and return exactly zero compensation.
  const rate = 48000
  const s = { ...patch, audioGlueModel: 6, audioGlueRatio: 1, audioGlueColor: 100, audioGlueMatch: 100 }
  const dsp = m.glueKernel(rate), x = block(), dl = block(), dr = block()
  let before = 0, after = 0
  for (let i = 0; i < rate * 2; i += x.length) {
    for (let j = 0; j < x.length; j++) x[j] = .7 * Math.sin((i + j) * Math.PI / 24)
    dsp.process(s, -1, x, x, dl, dr)
    if (i < rate * 1.8) continue
    for (let j = 0; j < x.length; j++) {
      before += x[j] ** 2
      after += (x[j] + dl[j]) ** 2
    }
  }
  assert.equal(dsp.meter.reduction, 0)
  assert.ok(dsp.meter.match > 1 && dsp.meter.match < 6)
  near(10 * Math.log10(after / before), 0, .02)
})

test('the detector, color and circuit fade follow samples across arbitrary render boundaries', () => {
  // An automation event splits a block at the same sample in each run.
  // Disable Match here because its power meter updates once per block.
  const input = block(8000)
  for (let i = 0; i < input.length; i++) input[i] = .4 * Math.sin(.05 * i) + .22 * Math.cos(.6 * i)
  function run(size) {
    const dsp = m.glueKernel(44100), s = { ...patch, audioGlueAuto: 100 }
    const output = block(input.length)
    for (const i of models.keys()) {
      s.audioGlueModel = i
      s.audioGlueColor = (17 * i) % 101
      for (let at = i * 1100; at < (i + 1) * 1100; at += size) {
        const to = Math.min(at + size, (i + 1) * 1100)
        const signal = input.subarray(at, to)
        dsp.process(s, -1, signal, signal, output.subarray(at, to), block(signal.length))
      }
    }
    return output
  }
  assert.deepEqual(run(128), run(61))
  assert.deepEqual(run(128), run(1100))
})

function selectors(id) {
  const s = id < models.length ? { audioGlueModel: id, audioGlueMachine: 0 }
    : { audioGlueModel: 3, audioGlueMachine: id - models.length + 1 }
  assert.equal(m.glueVoice(s.audioGlueModel, s.audioGlueMachine), id)
  return s
}

// Independent of the preview's detector loop, drive the stereo processor
// itself. Split exactly on the cursor samples and compare its meter to the
// chart. This catches treating the held key as an external envelope, which
// would lose the Self detector's crest decay at the start of release.
test('comparison points agree with the linked processor at both edges on every circuit', () => {
  assert.equal(m.probeRate, 48000)
  for (const id of m.glueVoices.keys()) {
    // Retain a different base choice while checking each hardware circuit.
    const s = { ...patch, ...selectors(id), audioGlueSource: 0, audioGlueAuto: 100, audioGlueKnee: 5 }
    const attack = m.measureEnvelope(s, id, { kind: 'Attack', hold: 0, above: 12 })
    const key = amplitude(s.audioGlueThreshold + 12)
    const advance = probe(id, s)
    assert.equal(attack.length, 241)
    assert.equal(attack[0], 0)
    near(attack[1], advance(4 / 48, null, key).reduction)
    near(attack[12], advance(44 / 48, null, key).reduction)
    near(attack[240], advance(19, null, key).reduction)
    for (const hold of [10, 160, 1000]) {
      const signal = probe(id, s)
      const tail = m.measureEnvelope(s, id, { kind: 'Release', hold, above: 12 })
      assert.equal(tail.length, 241)
      near(tail[0], signal(hold, null, key).reduction)
      near(tail[1], signal(5, null, 0).reduction)
      near(tail[60], signal(295, null, 0).reduction)
      near(tail[240], signal(900, null, 0).reduction)
    }
  }
})

test('the chart isolates control voltage from coloration, output gain and routing', () => {
  const test = { kind: 'Release', above: 12, hold: 1000 }
  const fixed = { ...patch, audioGlueAuto: 100, audioGlueRelease: 300 }
  const full = m.measureEnvelope(fixed, 1, test)
  const short = m.measureEnvelope(fixed, 1, { ...test, hold: 10 })
  assert.ok(full[60] > short[60] + 2)
  assert.deepEqual(m.measureEnvelope({ ...fixed, audioGlueColor: 0, audioGlueMakeup: 12, audioGlueMix: 0,
    audioGlueSource: 2, audioGlueHPF: 550 }, 1, test), full)
  for (const id of models.keys()) {
    const flat = m.measureEnvelope({ ...fixed, audioGlueRatio: 1 }, id, test)
    assert.ok(flat.every(n => n === 0))
    const limited = m.measureEnvelope({ ...fixed, audioGlueRange: 2 }, id, { ...test, above: 24 })
    assert.ok(limited.every(n => n >= 0 && n <= 2))
  }
})

test('the scope draws the actual wet cycle at both frequencies and reports harmonics relative to H1', () => {
  for (const id of m.glueVoices.keys()) {
    const s = { ...patch, ...selectors(id), audioGlueColor: 100, audioGlueRatio: 1, audioGlueSource: 0 }
    for (const frequency of [80, 1000]) {
      const tone = { kind: 'Tone', peak: .5, frequency }
      const { wave, harmonics: bins } = m.measureTone({ ...s, audioGlueRatio: 20 }, id, tone)
      const n = 48000 / frequency, warm = 12000
      const x = block(warm + n + 1), dl = block(x.length), dr = block(x.length)
      for (let i = 0; i < x.length; i++) x[i] = tone.peak * Math.sin(i * 2 * Math.PI / n)
      m.glueKernel(48000).process(s, -1, x, x, dl, dr)
      assert.equal(wave.length, n + 1)
      for (let i = 0; i <= n; i++) near(wave[i], x[warm + i] + dl[warm + i], 2e-6)
      assert.equal(bins.length, 8)
      assert.ok(bins.every(v => Number.isFinite(v) && v >= -100 && v <= 0))
      const dry = m.measureTone({ ...s, audioGlueColor: 0 }, id, tone)
      assert.ok(dry.harmonics.every(v => v === m.harmonicFloor))
      if (frequency === 1000) {
        // Cross-check against the longer cosine measurement used for the
        // listening guide. Changing the starting phase must preserve level.
        const [, fundamental, even, odd] = harmonics(id)
        for (const [i, level] of [even, odd].entries()) {
          const expected = Math.max(-100, 20 * Math.log10(level / fundamental))
          near(bins[i], expected, .15)
        }
      }
    }
  }
})

test('comparison cache follows only relevant edits and cannot leak between racks', () => {
  const read = m.probeBank()
  const tone = { kind: 'Tone', peak: .25, frequency: 80 }
  const a = read(patch, 6, tone)
  assert.notEqual(read(patch, 5, tone), a)
  assert.equal(read({ ...patch, audioGlueAttack: 88 }, 6, tone), a)
  assert.notEqual(m.probeBank()(patch, 6, tone), a)
  assert.notEqual(read({ ...patch, audioGlueColor: 90 }, 6, tone), a)
  const step = { kind: 'Attack', hold: 160, above: 12 }
  const b = read(patch, 6, step)
  assert.equal(read({ ...patch, audioGlueColor: 20 }, 6, step), b)
  assert.notEqual(read({ ...patch, audioGlueAttack: 90 }, 6, step), b)
  assert.deepEqual(read(patch, 6, tone), a)
})


test('a hardware cell restored to the base bank detects exactly like a fresh copy', () => {
  const make = () => m.glueCell(48000, m.glueAttack, m.glueRelease)
  const run = (cell, id) => {
    cell.reset(id, 0)
    cell.configure({ ...patch, ...selectors(id) })
    return Array.from({ length: 1200 }, (_, i) => {
      const x = i > 191 ? 0 : .55 * Math.cos(i / 6)
      cell.process(x, 0, Math.abs(x), true, 36, .8)
      return [cell.input, cell.reduction, cell.left, cell.right]
    })
  }
  const recycled = make()
  for (const base of models.keys()) {
    run(recycled, m.glueVoice(0, 1))
    assert.deepEqual(run(recycled, base), run(make(), base), models[base])
  }
})
