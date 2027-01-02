import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Inject a scalar reference only in the comparison bundle. Production stereo
// stages never select this implementation on a cold start or a denied compile.
const reference = {
  name: 'scalar-tube-reference',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallmusic\/sdk\/guitar\/tubes$/ }, () => ({
      path: 'tubes', namespace: 'scalar',
    }))
    builder.onLoad({ filter: /.*/, namespace: 'scalar' }, () => ({
      resolveDir: resolve('examples/mixer'),
      contents: `
        import { tubeStage as mono, prepareTubes } from './waterfallmusic/guitar/tubes.ts'
        export { prepareTubes }
        export function tubeStage(left, right) {
          const a = mono(left), b = right && mono(right)
          return (l, r, length) => {
            if (b && length > r.length) throw new RangeError('Invalid tube block length')
            a(l, r, length)
            if (b) b(r, l, length)
          }
        }
      `,
    }))
  },
}

async function bundle(plugins = []) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { ampStage } from '@waterfallmusic/sdk/guitar/amp'
        export { rigFilter } from '@waterfallmusic/sdk/guitar/filter'
        export { beginPhrase, createProcessor, readPatch, renderEffect } from '@waterfallmusic/sdk/guitar/kernel'
        export { cascade } from '@waterfallmusic/sdk/guitar/preamp'
        export { reactiveOutput } from '@waterfallmusic/sdk/guitar/reactive'
        export { rigPrograms } from '@waterfallmusic/sdk/guitar/design'
        export { triode } from '@waterfallmusic/sdk/guitar/triode'
        export { prepareTubes, tubeStage } from '@waterfallmusic/sdk/guitar/tubes'
        export { onAudioKernelFailure, resetFailedAudioKernels } from '@waterfallsim/sdk/audio/kernel'
      `,
      resolveDir: resolve('examples/mixer'),
    },
    plugins, bundle: true, write: false, platform: 'neutral', format: 'iife', globalName: 'guitar',
  })
  return new Function('WebAssembly', outputFiles[0].text + '\nreturn guitar')
}
const load = await bundle()
const script = (await bundle([reference]))(undefined)
const simd = load(WebAssembly)

const { rigPrograms } = script
// Two tubes of the Original amp one behind the other, and the Pedal's own tube.
const sockets = { ...rigPrograms.Amp.Daylight, audioAmpPreamp: 2, audioAmpValve2: 2, audioAmpCascade: 60 }
const rigs = [
  ...Object.entries(rigPrograms.Amp).map(([name, patch]) => [name, 'Amp', patch]),
  ['two sockets', 'Amp', sockets],
  ['mono', 'Amp', { ...rigPrograms.Amp['Copper chime'], audioAmpMono: 1 }],
  ['fast recovery, no sag', 'Amp', { ...rigPrograms.Amp['Hot iron'], audioAmpRecovery: 100, audioAmpSag: 0 }],
  ['12AX7 pedal', 'Pedal', { audioPedalValve: 1, audioPedalRecovery: 40 }],
  ['12AU7 pedal', 'Pedal', { audioPedalValve: 2 }],
]

/** Silence, a plucked chord, an overload with a click in it, and silence. The right
 * ear hears other notes and falls silent early, so the ears are never in step. */
function phrase(rate, ear) {
  const sound = new Float32Array(rate * 0.12)
  for (let i = 0; i < sound.length; i++) {
    const t = i / rate - 0.01, k = ear ? 1.5 : 1
    if (t < 0 || t > (ear ? 0.07 : 0.1)) continue
    const level = t > 0.04 && t < 0.06 ? 3 : 0.5 * Math.exp(-9 * t)
    sound[i] = level * (Math.sin(691 * k * t) + 0.6 * Math.sin(1740 * k * t + 1) + 0.3 * Math.sin(8230 * k * t))
  }
  sound[Math.round(0.05 * rate)] = ear ? -8 : 8
  return sound
}

function play({ createProcessor }, [, effect, patch], rate, blocks = [Infinity]) {
  const sound = [phrase(rate, 0), phrase(rate, 1)]
  const { process } = createProcessor(effect, patch, rate)
  for (let at = 0, i = 0; at < sound[0].length; i++) {
    const end = Math.min(sound[0].length, at + blocks[i % blocks.length])
    process(...sound.map(ear => ear.subarray(at, end)))
    at = end
  }
  return sound
}

function decibelsApart(a, b) {
  let most = 0, peak = 0
  for (const ear of [0, 1]) for (let i = 0; i < a[ear].length; i++) {
    most = Math.max(most, Math.abs(a[ear][i] - b[ear][i]))
    peak = Math.max(peak, Math.abs(a[ear][i]))
  }
  assert.ok(peak > 0.001, 'the phrase is heard')
  return 20 * Math.log10(most / peak)
}

test('cold stereo rigs use SIMD immediately while a single ear uses its own tick', () => {
  const calls = []
  const tube = { tick: x => (calls.push(x), x), circuit: () => ({ kernel: 'cascade', fixed: [], rest: [] }) }
  const ticks = (engine, ...tubes) => {
    calls.length = 0
    engine.tubeStage(...tubes)(new Float64Array(4), new Float64Array(4), 4)
    return calls.length
  }
  assert.equal(ticks(simd, tube, tube), 0)
  assert.equal(ticks(script, tube, tube), 8)
  assert.equal(ticks(simd, tube), 4)
})

// 16-bit sound ends at −96 dB. One unit in the last place of a 32-bit sample is at −144 dB.
for (const rate of [44100, 48000, 96000, 192000])
  test(`every amp and both tubes of the pedal sound the same in WebAssembly at ${rate} Hz`, () => {
    for (const rig of rigs) {
      const apart = decibelsApart(play(script, rig, rate), play(simd, rig, rate))
      assert.ok(apart < -140, `${rig[0]}: ${apart.toFixed(1)} dB`)
    }
  })

test('the public Amp tick follows the same sockets and skips malformed samples without changing state', () => {
  const rate = 192000
  for (const patch of [{ audioAmpCircuit: 0 }, sockets, { audioAmpCircuit: 1, audioAmpPreamp: 0 }]) {
    const make = () => script.ampStage(rate, script.rigFilter(rate), script.readPatch('Amp', patch))
    const { tick } = make()
    const split = make()
    for (let i = 0; i < 512; i++) {
      if (i === 127) for (const bad of [NaN, Infinity, -Infinity, Number.MAX_VALUE]) assert.equal(tick(bad), 0)
      const x = 0.4 * Math.sin(i * 0.173)
      let y = split.before(x)
      for (const socket of split.tubes) y = socket.tick(y)
      assert.equal(tick(x), split.after(y))
    }
  }
})

test('wrapping a driven vintage preamp preserves the tail during silent input', () => {
  const render = engine => {
    const make = () => engine.cascade(192000, 0, 0, 18, 1, 0.6, 0.6)
    const left = make(), right = make()
    for (let i = 0; i < 128; i++) left.tick(0.4)
    const a = new Float64Array(128), b = new Float64Array(128)
    engine.tubeStage(left, right)(a, b, a.length)
    return [a, b]
  }
  const expected = render(script)
  assert.ok(expected[0].some(x => Math.abs(x) > 1e-8))
  assert.deepEqual(render(simd), expected)
})

test('the length of the blocks does not change a sample', () => {
  for (const rig of [rigs[0], rigs[1], rigs.find(([name]) => name === 'two sockets')])
    assert.deepEqual(play(simd, rig, 48000, [1, 127, 128, 333]), play(simd, rig, 48000), rig[0])
})

test('two amps at once keep their own circuits', () => {
  const [a, b] = [rigs[0], rigs[1]].map(([, effect, patch]) => ({
    sound: [phrase(48000, 0), phrase(48000, 1)], ...simd.createProcessor(effect, patch, 48000),
  }))
  for (let at = 0; at < a.sound[0].length; at += 128)
    for (const { sound, process } of [a, b]) process(...sound.map(ear => ear.subarray(at, at + 128)))
  assert.deepEqual(a.sound, play(simd, rigs[0], 48000))
  assert.deepEqual(b.sound, play(simd, rigs[1], 48000))
})

test('an amp without sound stays exactly silent, and a broken sample does not stop it', () => {
  for (const [name, effect, patch] of rigs) {
    const silent = [new Float32Array(4000), new Float32Array(4000)]
    simd.createProcessor(effect, patch, 48000).process(...silent)
    assert.ok(silent.every(ear => ear.every(x => x === 0)), name)
    const broken = [phrase(48000, 0), phrase(48000, 1)]
    broken[0][1000] = NaN
    broken[1][1200] = Infinity
    simd.createProcessor(effect, patch, 48000).process(...broken)
    assert.ok(broken.every(ear => ear.every(Number.isFinite)), name)
  }
})

test('a missing, refused or invalid stereo kernel fails before the first sample and never switches solvers', async () => {
  const blocked = Object.create(WebAssembly)
  blocked.Module = class { constructor() { throw new WebAssembly.CompileError('blocked by policy') } }
  const malformed = Object.create(WebAssembly)
  malformed.Instance = class {
    exports = { memory: new WebAssembly.Memory({ initial: 1 }), cascade: (from, to) => to - from }
  }
  for (const [backend, kind] of [
    [undefined, 'compilation failed'], [blocked, 'compilation failed'], [malformed, 'setup failed'],
  ]) {
    const engine = load(backend), failures = []
    engine.onAudioKernelFailure(error => failures.push(error))
    let ticks = 0
    const tube = { tick: x => (ticks++, x), circuit: () => ({ kernel: 'cascade', fixed: [], rest: [] }) }
    const fail = new RegExp('Guitar tubes.*WebAssembly ' + kind)
    assert.throws(() => engine.tubeStage(tube, tube), fail)
    await assert.rejects(engine.prepareTubes(), fail)
    assert.throws(() => engine.tubeStage(tube, tube), fail)
    assert.throws(() => engine.createProcessor('Amp', { audioAmpMono: 0, audioAmpCircuit: 1 }, 48000), fail)
    assert.throws(() => engine.createProcessor('Pedal', { audioPedalValve: 1 }, 48000), fail)
    assert.equal(failures.length, 1)
    assert.equal(ticks, 0)
    engine.tubeStage(tube)(Float64Array.of(1), new Float64Array(0), 1)
    assert.equal(ticks, 1, 'an independent mono stage is still usable')
  }
})

test('an explicit audio kernel reset lets a new stereo request retry a refused compile', async () => {
  const backend = Object.create(WebAssembly)
  let attempts = 0
  backend.Module = class extends WebAssembly.Module {
    constructor(bytes) {
      if (++attempts === 1) throw new WebAssembly.CompileError('temporarily blocked')
      super(bytes)
    }
  }
  const engine = load(backend), failures = []
  engine.onAudioKernelFailure(error => failures.push(error))
  await assert.rejects(engine.prepareTubes(), /Guitar tubes.*WebAssembly compilation failed/)
  assert.match(failures[0].cause.message, /temporarily blocked/)
  const pedal = ['12AX7', 'Pedal', { audioPedalValve: 1 }]
  assert.throws(() => play(engine, pedal, 48000), error => error === failures[0])
  assert.equal(attempts, 1)
  engine.resetFailedAudioKernels()
  assert.equal(attempts, 1, 'reset alone must not start a compile')
  await engine.prepareTubes()
  for (const rig of [rigs[0], pedal]) assert.deepEqual(play(engine, rig, 48000), play(simd, rig, 48000))
  assert.equal(attempts, 2)
  assert.equal(failures.length, 1)
})

test('setup refusal is terminal even while a diagnostic listener runs', async () => {
  const backend = Object.create(WebAssembly)
  let attempts = 0, nested
  backend.Instance = class {
    constructor() {
      attempts++
      throw new Error('cannot create instance')
    }
  }
  const engine = load(backend), failures = []
  engine.onAudioKernelFailure(error => {
    failures.push(error)
    if (failures.length === 1) nested = engine.prepareTubes()
  })
  await assert.rejects(engine.prepareTubes(), error => error === failures[0])
  await assert.rejects(nested, error => error.cause === failures[0].cause)
  await assert.rejects(engine.prepareTubes(), error => error === failures[0])
  assert.equal(failures.length, 1)
  assert.equal(attempts, 1)
})

test('a damaged mono phrase stays mono while real stereo still requires SIMD', () => {
  const engine = load(undefined), patch = { audioPedalValve: 1 }
  const run = (left, right) => {
    engine.renderEffect('Pedal', patch, { left, right, rate: 48000 })
    return [left, right]
  }
  const mono = phrase(48000, 0)
  mono.fill(0, 711, 714)
  const clean = run(mono.slice(), mono.slice())
  const broken = mono.slice()
  broken.set([NaN, -Infinity, Infinity], 711)
  for (const right of [broken.slice(), mono.slice()]) assert.deepEqual(run(broken.slice(), right), clean)
  const shared = mono.slice()
  shared[712] = NaN
  assert.deepEqual(run(shared, shared), clean)
  const other = mono.slice()
  other[714] += 0.2
  assert.throws(() => run(mono, other), /WebAssembly compilation failed/)
})

test('a SIMD trap stops that stage without publishing the first part of a long call', async () => {
  const backend = Object.create(WebAssembly)
  let attempts = 0, compiled = 0
  backend.Instance = class {
    constructor(module) {
      compiled++
      const { memory, cascade, triode, reactive } = new WebAssembly.Instance(module).exports
      this.exports = { memory, triode, reactive, cascade(from, end) {
        cascade(from, end)
        if (++attempts === 2) throw new WebAssembly.RuntimeError('failed second slice')
      } }
    }
  }
  const engine = load(backend), failures = []
  engine.onAudioKernelFailure(error => failures.push(error))
  await engine.prepareTubes()
  const socket = () => engine.cascade(192000, 0, 0, 18, 1, 0.6, 0.6)
  const broken = engine.tubeStage(socket(), socket())
  const good = engine.tubeStage(socket(), socket())
  assert.equal(compiled, 1)
  const signal = () => [new Float64Array(4000).fill(0.3), new Float64Array(4000).fill(-0.2)]
  const buffer = signal()
  let nested
  engine.onAudioKernelFailure(() => {
    try { broken(...buffer, 4000) } catch (error) { nested = error }
  })
  assert.throws(() => broken(...buffer, 4000), /Guitar tubes.*WebAssembly processing failed/)
  assert.equal(nested?.cause, failures[0].cause)
  assert.deepEqual(buffer, signal())
  engine.resetFailedAudioKernels() // A compile reset cannot revive a trapped stage.
  assert.throws(() => broken(...buffer, 4000), error => error === failures[0])
  assert.equal(attempts, 2)
  assert.equal(failures.length, 1)
  assert.match(failures[0].cause.message, /second slice/)
  const fresh = () => simd.cascade(192000, 0, 0, 18, 1, 0.6, 0.6)
  const expected = signal()
  simd.tubeStage(fresh(), fresh())(...expected, 4000)
  good(...buffer, 4000)
  assert.deepEqual(buffer, expected)
})

test('identical inputs share conversion across blocks without losing a partial dry blend', () => {
  const render = (engine, effect, patch, twins) => {
    const signal = phrase(48000, 0)
    const left = signal.slice()
    const right = signal.slice()
    const processor = engine.createProcessor(effect, patch, 48000, twins)
    for (let at = 0; at < left.length; at += 113)
      processor.process(left.subarray(at, at + 113), right.subarray(at, at + 113))
    return [left, right]
  }
  for (const engine of [script, simd]) {
    for (const [effect, config] of [
      ['Amp', sockets],
      ['Amp', { audioAmpCircuit: 1, audioAmpOutputModel: 1 }],
      ['Pedal', { audioPedalValve: 1 }],
      ['Pedal', { audioPedalValve: 0 }],
      ['Cabinet', { audioCabCapture: 1, audioCabBlend: 40 }],
    ]) {
      const prefix = effect === 'Cabinet' ? 'audioCab' : 'audio' + effect
      for (const quality of effect === 'Cabinet' ? [{}] : [0, 1, 2].map(q => ({ [prefix + 'Quality']: q }))) {
        const patch = { ...config, ...quality, [prefix + 'Mix']: 39 }
        const independent = render(engine, effect, patch, false)
        const shared = render(engine, effect, patch, true)
        assert.deepEqual(shared[0], shared[1], effect)
        // Only the independent stereo tube path can change solvers.
        const hasTubes = effect === 'Amp' || (effect === 'Pedal' && patch.audioPedalValve)
        if (engine === simd && hasTubes) {
          assert.deepEqual(shared, render(script, effect, patch, true), effect)
          assert.ok(decibelsApart(independent, shared) < -140, effect)
        } else assert.deepEqual(shared, independent, effect)
      }
    }
  }
})

test('an empty SIMD block leaves tube history alone and a long SDK block fits in slices', () => {
  const render = (size, empty) => {
    const tubes = [0, 1].map(() => {
      const tube = simd.triode(192000)
      tube.set(1, 12, 1, 0.6)
      return tube
    })
    const play = simd.tubeStage(...tubes)
    const sound = [0, 1].map(ear => Float64Array.from(phrase(48000, ear)))
    for (let i = 0; i < sound[0].length; i += size) {
      const parts = sound.map(ear => ear.subarray(i, i + size))
      if (empty) play(...parts, 0)
      play(...parts, parts[0].length)
    }
    return sound
  }
  const expected = render(128, false)
  assert.deepEqual(render(128, true), expected)
  assert.deepEqual(render(Infinity, false), expected)
})

test('a rejected SDK block changes neither channel nor the next valid tube block', () => {
  for (const engine of [script, simd]) {
    for (const stereo of [false, true]) {
      const make = () => engine.cascade(192000, 0, 0, 18, 1, 0.6, 0.6)
      const fresh = () => engine.tubeStage(make(), stereo ? make() : undefined)
      const play = fresh(), reference = fresh()
      const signal = () => [Float64Array.of(0.7, -0.2, 0.4), Float64Array.of(-0.3, 0.5, 0.1)]
      play(...signal(), 3)
      reference(...signal(), 3)
      for (const length of [-1, 0.5, NaN, 4]) {
        const sound = signal()
        assert.throws(() => play(...sound, length), RangeError)
        assert.deepEqual(sound, signal())
      }
      const [a, b] = signal()
      if (stereo) {
        assert.throws(() => play(a, b.subarray(0, 2), 3), RangeError)
        assert.deepEqual([a, b], signal())
      }
      play(a, stereo ? b : new Float64Array(0), 2)
      const expected = signal()
      reference(...expected, 2)
      assert.deepEqual([a, b], expected)
    }
  }
})

test('raw tube blocks replace damaged frames with silence without losing the tail', () => {
  for (const engine of [script, simd]) {
    const vintage = () => engine.cascade(192000, 0, 0, 18, 1, 0.6, 0.6)
    const studio = () => {
      const tube = engine.triode(192000)
      tube.set(1, 12, 1, 0.6)
      return tube
    }
    for (const make of [vintage, studio]) {
      const run = damaged => {
        const play = engine.tubeStage(make(), make())
        const left = new Float64Array(3990), right = new Float64Array(3990)
        left[0] = 0.4
        right[3] = -0.5
        if (damaged) {
          left[1] = NaN
          right[7] = Infinity
          left[3967] = -Infinity
          right[3968] = Number.MAX_VALUE
        }
        play(left, right, left.length)
        const tail = [new Float64Array(64), new Float64Array(64)]
        play(...tail, 64)
        return [left, right, ...tail]
      }
      const clean = run(false)
      assert.ok(clean.every(channel => channel.every(Number.isFinite)))
      assert.deepEqual(run(true), clean)
    }
  }
})

test('overlapping active tube inputs reject before either ear advances', () => {
  for (const stereo of [true, false]) {
    const build = () => {
      const make = () => simd.cascade(192000, 0, 0, 18, 1, 0.6, 0.6)
      const left = make(), right = make()
      if (!stereo) right.tick(0.1) // A live socket selects the independent tick path.
      return simd.tubeStage(left, right)
    }
    const play = build(), control = build()
    const buffer = new Float64Array(3971).fill(0.2)
    play(buffer, buffer, 0)
    for (const n of [3968, 3969]) for (const offset of [-1, 0, 1]) {
      const saved = buffer.slice()
      assert.throws(() => play(buffer.subarray(1), buffer.subarray(1 + offset), n), /Overlapping/)
      assert.deepEqual(buffer, saved)
    }
    const left = buffer.subarray(0, 200), right = buffer.subarray(128, 256)
    const a = left.slice(0, 128), b = right.slice()
    play(left, right, 128)
    control(a, b, 128)
    assert.deepEqual([left.subarray(0, 128), right], [a, b])
  }
})

test('triode current reuse matches a fresh Newton evaluation on each sample', () => {
  // Each call starts with empty Wasm locals. One-frame calls exercise
  // exactly the same circuit without reusing the previous slopes.
  const run = size => {
    const socket = (kind, gain) => {
      const t = simd.triode(192000, 0.5)
      t.set(kind, gain, 1, 0.6)
      return t
    }
    const stage = simd.tubeStage(socket(1, 36), socket(2, 9))
    const signal = [0, 1].map(ear => Float64Array.from({ length: 4301 }, (_, i) => {
      if ((ear && i < 129) || i >= 4000) return 0
      if (i % (ear ? 31 : 19) === 0) return i % 2 ? -8 : 8
      return 0.31 * Math.sin(i * (ear ? 0.13 : 0.19))
    }))
    for (let i = 0; i < signal[0].length; i += size) {
      const [left, right] = signal.map(channel => channel.subarray(i, i + size))
      stage(left, right, left.length)
    }
    return signal
  }
  const expected = run(1)
  assert.ok(expected.every(ear => ear.every(Number.isFinite) && ear.some(x => x !== 0)))
  for (const size of [127, 128, 3968, 3969, 4301]) assert.deepEqual(run(size), expected)
})

test('Amp and Pedal refuse partial overlap before a whole phrase or a streaming block', () => {
  for (const effect of ['Amp', 'Pedal']) {
    const patch = effect === 'Amp' ? { audioAmpMono: 0, audioAmpQuality: 2 } : { audioPedalValve: 1 }
    const make = () => simd.createProcessor(effect, patch, 48000)
    const actual = make(), reference = make()
    const signal = () => Float32Array.from({ length: 514 }, (_, i) => 0.4 * Math.sin(i * 0.18))
    const next = () => {
      const a = signal(), b = a.slice()
      actual.process(a.subarray(0, 257), a.subarray(257))
      reference.process(b.subarray(0, 257), b.subarray(257))
      assert.deepEqual(a, b)
    }
    next()
    for (const [a, b] of [[0, 1], [1, 0], [0, 256], [256, 0]]) {
      const source = signal(), saved = source.slice()
      const left = source.subarray(a, a + 257), right = source.subarray(b, b + 257)
      assert.throws(() => actual.process(left, right), /Overlapping/)
      assert.throws(() => simd.beginPhrase(effect, patch, { left, right, rate: 48000, loop: true }), /Overlapping/)
      assert.deepEqual(source, saved)
      next()
    }
    const mono = signal(), copy = mono.slice()
    simd.renderEffect(effect, patch, { left: mono, right: mono.subarray(0), rate: 48000 })
    simd.renderEffect(effect, patch, { left: copy, right: copy.slice(), rate: 48000 })
    assert.deepEqual(mono, copy)
  }
})

test('the paired reactive solve preserves each speaker through independent clipping and decay', () => {
  const stiffness = 0.03 * (2 * Math.PI * 100) ** 2
  for (const rate of [32000, 192000, 768000]) {
    for (let tube = 0; tube < 4; tube++) {
      const make = ear => simd.reactiveOutput(rate, ear ? 3 : 0, ear ? 3 - tube : tube,
        ear ? 0 : 0.85, ear ? 0.1 : 6, stiffness)
      const fresh = [make(0), make(1)]
      for (const stage of fresh) {
        assert.equal(stage.circuit().kernel, 'reactive')
        stage.tick = () => assert.fail('expected the paired output solver')
      }
      const play = simd.tubeStage(...fresh)
      const actual = [0, 1].map(ear => Float64Array.from({ length: 4353 }, (_, i) => {
        if (i >= 3200 || (ear && i < 512)) return 0
        if (i >= 1500 && i < 2400) return (i + ear) % 2 ? 20 : -20
        return 3 * Math.sin(i * (ear ? 0.13 : 0.031))
      }))
      const reference = [make(0), make(1)]
      const expected = actual.map((a, ear) => a.map(reference[ear].tick))
      // Cross the 3968-frame scratch limit, then continue on the same tail.
      for (const [from, end] of [[0, 1], [1, 130], [130, 4099], [4099, 4353]]) {
        play(...actual.map(a => a.subarray(from, end)), end - from)
      }
      assert.deepEqual(actual, expected)
      for (const stage of reference) {
        assert.equal(stage.inspect().faults, 0)
        assert.equal(stage.circuit(), undefined)
      }
    }
  }
})

test('only stereo Reactive sends its power stage to WebAssembly', () => {
  const backend = Object.create(WebAssembly)
  let calls = 0
  backend.Instance = class {
    constructor(module) {
      const { memory, cascade, triode, reactive } = new WebAssembly.Instance(module).exports
      this.exports = { memory, cascade, triode, reactive(from, end) {
        calls++
        reactive(from, end)
      } }
    }
  }
  const engine = load(backend)
  for (const [audioAmpCircuit, audioAmpOutputModel, audioAmpMono, expected] of [
    [0, 1, 0, 0], [1, 0, 0, 0], [3, 1, 1, 0], [4, 1, 0, 2],
  ]) {
    calls = 0
    const amp = engine.createProcessor('Amp', { audioAmpCircuit, audioAmpOutputModel, audioAmpMono }, 48000)
    amp.process(new Float32Array(129), new Float32Array(129))
    assert.equal(calls, expected)
  }
})
