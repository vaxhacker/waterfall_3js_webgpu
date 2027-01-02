import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { plan, render } from './the-squirts/lab.mjs'
import { source } from './the-squirts/probes.mjs'
import { prepare } from './the-squirts/rack.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: ['settings', 'hardware', 'converter-design', 'converter-kernel', 'glue-design', 'glue-processor',
      'audiowarmer-catalog', 'audiowarmer-processor', 'tape-processor', 'tape-design', 'tape-kernel', 'config', 'share',
      'camera', 'dynamics', 'crossfader', 'insert-design', 'modulation', 'route-value'].map(k => `export * from './src/sim/${k}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, target: 'es2022', format: 'esm', platform: 'node', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('hardware selections are integral and unique on strips and both returns, and travel with scenes', async () => {
  const keys = Object.keys(m.controls).filter(m.hardwareField)
  const tracks = [...m.channelIds, 'Master']
  assert.ok(tracks.includes('NoiseMachine'))
  const fields = [
    'ConverterMachine', 'ConverterPitch', 'ConverterReplay', 'WarmMachine', 'WarmBleed', 'WarmNoise', 'WarmHP',
    'GlueMachine', 'GlueColor', 'EchoMachine', 'EchoPitch', 'EchoFlutter', 'TapeMachine', 'TapeDigital', 'VentMachine',
  ].map(name => 'audio' + name).sort()
  assert.equal(keys.length, tracks.length * fields.length)
  for (const id of tracks) {
    const local = keys.filter(key => m.insertOwners.get(key)?.id === id)
    assert.deepEqual(local.map(key => m.insertOwners.get(key).key).sort(), fields, id)
  }
  const locations = readFileSync('src/ui/setting-locations.ts', 'utf8')
  const s = m.preset(0)
  for (const key of keys) {
    assert.ok(m.assignable(key), key)
    assert.ok(locations.includes(key), key)
    assert.ok(Object.hasOwn(m.defaults, key), key)
    if (m.hardwareChoice(key)) {
      assert.throws(() => m.readAppPatch({ [key]: .25 }, new Set([key])), /hardware/)
      s[key] = m.controls[key][2]
    } else s[key] = m.controls[key][1]
  }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const text = m.sceneJSON(s, rig, sim, 0)
  const address = await m.shareURL(text, 'https://example.org/')
  const slots = new m.Crossfader({ index: 0, settings: s })
  for (const copy of [m.restoreScene(text, rig, sim).settings,
    m.restoreScene(await m.readShare(new URL(address).hash), rig, sim).settings,
    m.Crossfader.restore(slots.serialize()).slot('A').settings]) {
    for (const key of keys) assert.equal(copy[key], s[key], key)
  }
})

test('DAT has independent 16-bit words at native rate and no magnetic leakage', () => {
  const n = 16384, input = Float32Array.from({ length: n }, (_, i) => .26132 * Math.sin(i * .21))
  for (const rate of [44100, 48000]) {
    const s = { ...m.headDials.defaults, Mix: 100, Machine: 6, Digital: +(rate === 44100),
      Hiss: 100, Wow: 100, Wear: 100, Saturation: 100, Stock: 1, Trim: 0 }
    const dsp = m.tapeKernel(rate, false, 21), l = new Float32Array(n), r = new Float32Array(n)
    dsp.process(s, input, new Float32Array(n), l, r)
    assert.ok(r.every(x => x === 0))
    assert.equal(dsp.meter.cents, 0)
    for (let i = n - 1024; i < n; i++) assert.equal(l[i], Math.round(input[i - 8] * 32768) / 32768)
  }
})

test('a rack Tape processor sums the correction in the same block and silences both ears on failure', () => {
  let Unit
  const replies = []
  runInNewContext(m.tapeSource(), {
    sampleRate: 48000, AudioWorkletProcessor: class { port = { postMessage(value) { replies.push(value) } } },
    registerProcessor(_, value) { Unit = value },
  })
  const create = sumInput => new Unit({ processorOptions: { seed: 13, insert: true, live: true, sumInput } })
  const rack = create(true), external = create(false)
  rack.port.onmessage({ data: 'prepare' })
  assert.deepEqual(replies, ['prepared'])
  const s = { ...m.headDials.defaults, Mix: 61, Machine: 6, Trim: 0 }
  const params = Object.fromEntries(Unit.parameterDescriptors.map(({ name }) => [name, Float32Array.of(s[name])]))
  const stereo = () => [new Float32Array(128), new Float32Array(128)]
  const input = stereo(), correction = stereo(), out = stereo()
  input[0].fill(.25)
  input[1].fill(-.125)
  for (let n = 0; n < 8; n++) {
    external.process([input], [correction], params)
    rack.process([input], [out], params)
    for (let c = 0; c < 2; c++) for (let i = 0; i < 128; i++)
      assert.equal(out[c][i], Math.fround(input[c][i] + correction[c][i]))
  }
  // Fault after both channels were written, just before returning the block.
  rack.port.onmessage({ data: 'watch' })
  rack.port.postMessage = () => { throw Error('lost meter port') }
  assert.throws(() => rack.process([input], [out], params), /lost meter port/)
  for (const channel of out) assert.ok(channel.every(value => value === 0))
})

test('minified tape worklet swaps between DAT formats without passing a noisy analog stage', () => {
  let Unit
  runInNewContext(m.tapeSource(), {
    sampleRate: 48000, AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(_, value) { Unit = value },
  })
  const render = hiss => {
    const p = new Unit({ processorOptions: { seed: 13, insert: false, live: false } })
    const s = { ...m.headDials.defaults, Mix: 100, Machine: 6, Hiss: hiss, Wow: hiss, Wear: hiss, Trim: 0 }
    const params = Object.fromEntries(Unit.parameterDescriptors.map(({ name }) => [name, Float32Array.of(s[name])]))
    const out = new Float32Array(128 * 72)
    for (let i = 0; i < 72; i++) {
      const input = Float32Array.from({ length: 128 }, (_, j) => .25 * Math.sin((128*i+j) * .072))
      params.Digital[0] = Math.floor(i / 7) % 3
      p.process([[input]], [[out.subarray(i*128, (i+1)*128), new Float32Array(128)]], params)
    }
    return out
  }
  const a = render(0)
  assert.deepEqual(render(100), a)
  assert.ok(a.every((v, i) => Math.abs(v - (a[i-1] ?? 0)) < .05))
  assert.ok(a.some(x => x > .2))
})

for (const lockControls of [false, true]) {
  const profile = lockControls ? 'identical controls' : 'individual presets'
  test(`TheSquirts measures distinct responses in every bank with ${profile}`, async () => {
    const bench = await prepare({ lockControls }), signatures = new Map()
    for (const trial of plan(bench.banks, 'quick', 1973)) {
      if (trial.chain.length !== 1) continue
      const [[family]] = trial.chain
      // Give every model the same waveform and clock jitter for a fair comparison.
      const [row] = render(bench, { ...trial, seed: 1973 }).rows
      assert.ok(row[1] > .001 && row[0] < 1, family)
      if (family === 'room' || family === 'echo') assert.ok(row[8] > .0001)
      if (!signatures.has(family)) signatures.set(family, new Set())
      signatures.get(family).add(row.slice(0, 4).join())
    }
    assert.equal(signatures.size, 7)
    for (const [family, set] of signatures) {
      const expected = family === 'tape' ? 12 : 6
      assert.equal(bench.banks[family].length, expected)
      assert.equal(set.size, expected, family)
    }
  })
}

test('TheSquirts compares both device orders with matching signals', async () => {
  const bench = await prepare()
  const pairs = new Map()
  for (const trial of plan(bench.banks, 'deep', 1973)) {
    if (trial.chain.length !== 2) continue
    const { chain, id, ...signal } = trial
    const key = chain.join('/'), reverse = pairs.get([chain[1], chain[0]].join('/'))
    if (reverse?.has(signal.probe)) assert.deepEqual(signal, reverse.get(signal.probe), `matched pair at trial ${id}`)
    if (!pairs.has(key)) pairs.set(key, new Map())
    assert.ok(!pairs.get(key).has(signal.probe))
    pairs.get(key).set(signal.probe, signal)
    if (chain.some(([name]) => name === 'echo')) assert.ok(signal.seconds > .5)
  }
  for (const pair of pairs.values()) assert.equal(pair.size, 7)
  assert.equal(pairs.size, 48 ** 2)
})

// Steady-state sweeps won't visit the sample at which processor memory is
// exchanged. Hold the source constant so only the switch can create an edge.
test('native Bitcrusher keeps the rail across a hardware swap at positive trim', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    const unit = m.converterKernel(rate, m.converterTables(rate), true)
    const input = new Float32Array(2048).fill(.75)
    const l = new Float32Array(input.length), r = new Float32Array(input.length)
    for (const id of [2, 3, 1, 5, 6, 4]) {
      unit.process({ ...m.converter.defaults, audioConverterMachine: id, audioConverterBypass: 0,
        audioConverterClock: 1, audioConverterMix: 100, audioConverterQuantizer: 0, audioConverterDrive: 0,
        audioConverterTrim: 12 }, input, input, l, r)
      assert.ok(l.every(x => Math.abs(x + .75) <= 1.250001), `${rate} Hz · sampler ${id}`)
    }
  }
})

const step = a => a.reduce((max, x, i) => Math.max(max, Math.abs(x - (a[i-1] ?? x))), 0)
test('switching away from an asymmetric Glue circuit discharges its DC correction', () => {
  for (const id of [4, 6]) {
    const unit = m.glueKernel(48000)
    const s = { ...m.glue.defaults, audioGlueMachine: id, audioGlueColor: 100,
      audioGlueMix: 100, audioGlueRatio: 1, audioGlueMatch: 0, audioGlueMakeup: 0 }
    const input = new Float32Array(16384).fill(.65)
    const l = new Float32Array(input.length), r = new Float32Array(input.length)
    unit.process(s, -1, input, input, l, r)
    unit.process({ ...s, audioGlueMachine: 0 }, -1, input, input, l, r)
    assert.ok(step(l) < .01, `circuit ${id} · step ${step(l)}`)
    assert.ok(Math.abs(l.at(-1)) < .00001)
  }
})

test('bypassing the console low cut releases the previous bass estimate', () => {
  const settings = { ...m.audiowarmer.defaults, audioWarmMachine: 2, audioWarmHP: 180,
    audioWarmDrive: 0, audioWarmMix: 100, audioWarmBypass: 0 }
  const unit = m.makeWarmth(48000, settings)
  const input = new Float32Array(8192).fill(.2)
  const l = new Float32Array(input.length), r = new Float32Array(input.length)
  unit.process(0, input, input, l, r)
  unit.update({ ...settings, audioWarmHP: 0 })
  unit.process(input.length / 48000, input, input, l, r)
  assert.ok(step(l) < .01, `low cut step ${step(l)}`)
  // The downstream 6 Hz blocker removes DC again. Check the opening
  // transient during the release, then confirm it settles.
  assert.ok(Math.max(...l.subarray(128, 768)) > .03)
  assert.ok(Math.abs(l.at(-1)) < .01)
})

test('the stereo probe completes the delayed right release before the silence window', () => {
  const { l, r, stop } = source({ rate: 48000, seed: 1973, probe: 'zipper', field: 'stereo', seconds: 1, active: .71 })
  for (let i = 34080; i < stop; i++) assert.equal(r[i], Math.fround(.38 * l[i - 17]))
  assert.ok(Math.abs(r[34080]) > .001)
  assert.ok(Math.abs(r[stop - 1]) <= .38 * .37 / 96)
  assert.ok(r.subarray(stop).every(x => x === 0))
})

test('the first attack goes through the selected console even after a silent change', () => {
  for (const waking of [true, false]) {
    const s = { ...m.audiowarmer.defaults, audioWarmMachine: 2, audioWarmBleed: 100, audioWarmDrive: 0,
      audioWarmMix: 100, audioWarmHP: 0, audioWarmBypass: 0 }
    const unit = m.makeWarmth(48000, waking ? { ...s, audioWarmMachine: 0 } : s)
    const l = new Float32Array(1024), r = l.slice(), a = l.slice(), b = l.slice()
    if (waking) {
      unit.process(0, l, r, a, b)
      unit.update(s)
    }
    l[0] = .75
    unit.process(0, l, r, a, b)
    assert.ok(Math.max(...b.map(Math.abs)) > .001, 'missing right channel attack')
  }
})

const native = { ...m.converter.defaults, audioConverterClock: 1, audioConverterQuantizer: 0,
  audioConverterBypass: 0, audioConverterMix: 100, audioConverterDrive: 0, audioConverterTrim: 0 }

test('enabling or releasing native pitch ramps the overload guard too', () => {
  const unit = m.converterKernel(48000, m.converterTables(48000), true)
  const x = new Float32Array(8192).fill(.75), y = x.slice()
  let previous = 0
  for (const pitch of [0, .1, 0]) {
    unit.process({ ...native, audioConverterTrim: 12, audioConverterPitch: pitch }, x, x, y, x.slice())
    if (previous) assert.ok(Math.max(Math.abs(previous - y[0]), step(y)) < .01, 'guard discontinuity')
    previous = y.at(-1)
  }
})

test('Auto interpolation follows the sampler on its swap frame, independent of block size', () => {
  function render(size) {
    const unit = m.converterKernel(48000, m.converterTables(48000), true)
    const x = Float32Array.from({ length: 9216 }, (_, i) => .2 * Math.sin(i * Math.PI / 4))
    const y = new Float32Array(x.length), s = { ...native, audioConverterReplay: 0, audioConverterPitch: -12 }
    for (let i = 0; i < x.length; i += size) {
      const input = x.subarray(i, i + size)
      unit.process({ ...s, audioConverterMachine: i < 8192 ? 4 : 3 }, input, input, y.subarray(i, i+size), input.slice())
    }
    return y
  }
  const a = render(128), b = render(1024)
  assert.ok(a.every((value, i) => Math.abs(value - b[i]) < 1e-6))
})

test('analog to DAT primes the new clock before fading up on inserts and wet returns', () => {
  for (const insert of [false, true]) for (const Digital of [0, 1, 2]) {
    const unit = m.tapeKernel(48000, insert, 21)
    const s = { ...m.headDials.defaults, Machine: 0, Mix: 100, Trim: 0, Digital, Hiss: 0, Stock: 0,
      TubePre: 0, TubePost: 0, Saturation: 0, Wear: 0, Wow: 0, Flutter: 0, Warble: 0 }
    const x = new Float32Array(128).fill(.75), y = x.slice(), z = x.slice()
    for (let i = 0; i < 375; i++) unit.process(s, x, x, y, z)
    const previous = y.at(-1)
    unit.process({ ...s, Machine: 6 }, x, x, y, z)
    assert.ok(Math.max(step(y), Math.abs(y[0] - previous)) < .004, `DAT ${Digital} step ${step(y)}`)
  }
})

for (const [field, newest] of [['audioEchoMachine', 7], ['audioTapeMachine', 12]]) test(`saved relative sweeps keep the first seven of ${field} and explicit ranges reach the last`, () => {
  for (const id of [...m.channelIds, 'Master']) {
    const key = m.deviceKeys(id)[field]
    assert.deepEqual(m.assignedRange(key), [0, 6])
    assert.equal(m.controls[key][2], newest)
    for (let start = 0; start <= 6; start++) {
      for (const delta of [-1, -.75, -.25, 0, .25, .75, 1]) {
        const old = Math.max(0, Math.min(6, Math.round(start + 6 * delta)))
        assert.equal(m.combineRoutes(key, start, 0, 0, delta, false), old)
      }
    }
    assert.equal(m.combineRoutes(key, 2, newest, 1, 0, true), newest)
    assert.equal(m.combineRoutes(key, newest, 0, 0, -.5, false), Math.round(newest / 2))
  }
})
