import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'effects/converter/converter-design', 'effects/converter/converter-kernel', 'effects/converter/converter', 'sound/audio-design', 'settings/settings',
      'scenes/sharing/config', 'scenes/sharing/share', 'camera/camera', 'core/dynamics', 'scenes/crossfader/crossfader', 'modulation/modulation',
    ].map(name => "export * from './src/simulation/" + name + "'").join('\n') + "\nexport * from './src/interface/sound/mixer/mix-programs'",
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, minify: true, write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rates = [32000, 44100, 48000, 96000]
const clean = {
  ...m.converter.defaults, audioConverterBypass: 0, audioConverterMix: 100,
  audioConverterDrive: 0, audioConverterTrim: 0, audioConverterFold: 0, audioConverterImages: 0,
  audioConverterJitter: 0, audioConverterDither: 0, audioConverterQuantizer: 0,
}
const native = { ...clean, audioConverterClock: 1 }
const kernel = host => m.converterKernel(host, m.converterTables(host))
const near = (a, b, error = 1e-6) => assert.ok(Math.abs(a - b) < error, [a, b].join(' ≠ '))
const peak = samples => samples.reduce((value, sample) => Math.max(value, Math.abs(sample)), 0)

function render(dsp, s, l, r = l) {
  const dl = new Float32Array(l.length), dr = new Float32Array(r.length)
  dsp.process(s, l, r, dl, dr)
  return [l.map((x, i) => x + dl[i]), r.map((x, i) => x + dr[i])]
}
function bin(pcm, frequency) {
  // Exactly one second, excluding the initial settling interval.
  let sin = 0, cos = 0
  for (let i = pcm.length / 2; i < pcm.length; i++) {
    const angle = 2 * Math.PI * frequency * i / pcm.length
    sin += pcm[i] * Math.sin(angle)
    cos += pcm[i] * Math.cos(angle)
  }
  return 4 * Math.hypot(sin, cos) / pcm.length
}
const wave = (rate, hz) => Float32Array.from({ length: rate }, (_, i) => Math.sin(2 * Math.PI * hz * i / rate))

test('Converter values and routes survive scene links and A/B. Device recall keeps power independent', async () => {
  const { converterKeys: keys } = m
  assert.equal(m.defaults.audioConverterBypass, 1)
  let s = { ...m.preset(0), audioConverterBypass: 0, audioConverterRate: 11025, audioConverterTrim: -7.32 }
  for (const key of keys) {
    assert.ok(m.assignable(key) && m.audioAdvice[key], key)
    assert.deepEqual(m.controls[key], m.audioControls[key])
    s = { ...s, ...m.editMapping(s, { key, bit: 4, amount: 0.35 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, amount: -0.25, lane: 3 }) }
  }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(s, rig, sim, 0)
  const address = await m.shareURL(saved, 'https://example.org/')
  const copy = m.restoreScene(await m.readShare(new URL(address).hash), rig, sim).settings
  const slots = new m.Crossfader({ index: 0, settings: s })
  const a = m.Crossfader.restore(slots.serialize()).slot('A').settings
  for (const key of keys) {
    assert.equal(copy[key], s[key])
    assert.equal(a[key], s[key])
    assert.equal(copy.routes[key], 20)
    assert.equal(copy.chainLanes[key], 3)
  }
  assert.ok(m.modulate(copy, 0, { value: 0, lane: () => 0.72 }).audioConverterRate < s.audioConverterRate)
  assert.throws(() => m.validateSettings({ ...s, audioConverterRate: -1 }))
  for (const { patch } of m.converterPresets) {
    assert.deepEqual(Object.keys(patch).sort(), keys.filter(key => key !== 'audioConverterBypass').sort())
    m.validateSettings({ ...m.defaults, ...patch })
  }
  for (const { patch } of m.soundPrograms) for (const key of keys) assert.equal(patch[key], undefined)
  const legacy = JSON.parse(m.sceneJSON(m.preset(0), rig, sim, 0))
  for (const key of keys) delete legacy.settings[key]
  assert.equal(m.restoreScene(JSON.stringify(legacy), rig, sim).settings.audioConverterBypass, 1)
})

test('Native, zero mix and bypass are bit transparent. Two-bit converters use the specified four codes', () => {
  for (const rate of rates) {
    const x = Float32Array.of(-1.2, -0.72, -0.3, -0.001, 0.001, 0.3, 0.72, 1.2)
    for (const s of [native, { ...clean, audioConverterMix: 0 }, m.converter.defaults]) {
      const [y] = render(kernel(rate), s, x)
      assert.deepEqual(y, x)
    }
    for (const [mode, expected] of [
      [1, [-1, -0.5, -0.5, 0, 0, 0.5, 0.5, 0.5]],
      [2, [-0.75, -0.75, -0.25, -0.25, 0.25, 0.25, 0.75, 0.75]],
    ]) {
      const dsp = kernel(rate)
      const [y] = render(dsp, { ...native, audioConverterBits: 2, audioConverterQuantizer: mode }, x)
      for (const [i, v] of expected.entries()) near(y[i], v)
      assert.ok(dsp.meter.overload > 0.99)
    }
  }
})

test('Stereo triangular dither preserves quiet detail, silence, mono and deterministic replay', () => {
  const s = { ...native, audioConverterBits: 8, audioConverterQuantizer: 1, audioConverterDither: 100 }
  const x = new Float32Array(48000).fill(0.001)
  const [left, right] = render(kernel(48000), s, x)
  assert.deepEqual(left, right)
  assert.deepEqual(render(kernel(48000), s, x)[0], left)
  near(left.reduce((a, b) => a + b) / x.length, 0.001, 0.00008)
  assert.ok(peak(left) > 0.007)
  const dsp = kernel(48000)
  const silence = new Float32Array(x.length)
  const [a, b] = render(dsp, { ...s, audioConverterQuantizer: 2 }, x, silence)
  assert.equal(peak(b), 0)
  assert.ok(peak(a.subarray(-300)) > 0.003)
  const [end] = render(dsp, { ...s, audioConverterQuantizer: 2 }, silence)
  assert.equal(peak(end.subarray(2500)), 0)
  assert.deepEqual(render(kernel(48000), { ...s, audioConverterQuantizer: 0 }, x)[0], x)
})

test('Fractional 11,025 Hz clock holds its stereo phase across uneven blocks for ten seconds', () => {
  for (const rate of rates) {
    const dsp = kernel(rate)
    const s = { ...clean, audioConverterRate: 11025, audioConverterJitter: 68 }
    const x = wave(rate, 400), a = new Float32Array(rate), b = new Float32Array(rate)
    for (let i = 0; i < 10; i++) {
      for (let offset = 0; offset < rate; offset += 173) {
        const input = x.subarray(offset, offset + 173)
        dsp.process(s, input, input, a.subarray(offset, offset + 173), b.subarray(offset, offset + 173))
      }
      assert.deepEqual(a, b)
      assert.equal(dsp.ticks, (i+1) * 11025)
    }
  }
})

test('Fold controls aliases, Images controls spectral copies and both filters preserve the passband', () => {
  for (const rate of rates) {
    const read = (hz, binHz, patch = {}) => bin(render(kernel(rate), { ...clean, ...patch }, wave(rate, hz))[0], binHz)
    const alias = read(8000, 4000, { audioConverterFold: 100 })
    const image = read(2000, 10000, { audioConverterImages: 100 })
    assert.ok(alias > 0.90 && image > 0.10, [rate, alias, image].join(' '))
    assert.ok(read(8000, 4000) < alias / 1000)
    assert.ok(read(2000, 10000) < image / 1000)
    for (const hz of [100, 2000, 4000]) near(20 * Math.log10(read(hz, hz)), 0, 0.25)
  }
})

test('A transient stays on the compensated dry frame and the resonant filter moves across conversion', () => {
  for (const rate of rates) {
    const x = new Float32Array(Math.floor(rate / 4))
    const at = 3000
    x[at] = 0.44
    const [wet] = render(kernel(rate), clean, x)
    const [mix] = render(kernel(rate), { ...clean, audioConverterMix: 50 }, x)
    const center = at + m.converterDelay(rate)
    assert.equal(mix.indexOf(peak(mix)), center)
    assert.ok(peak(wet) > 0.045)
    near(mix[center], (wet[center] + x[at]) / 2)
    near(peak(mix.subarray(center + m.converterDelay(rate))), 0)
    const s = { ...clean, audioConverterFold: 100, audioConverterFilter: 1, audioConverterCutoff: 1700 }
    const tone = wave(rate, 8000)
    const [before] = render(kernel(rate), s, tone)
    const [after] = render(kernel(rate), { ...s, audioConverterPosition: 1 }, tone)
    assert.ok(bin(after, 4000) > 3 * bin(before, 4000))
    for (const mode of [2, 3, 4]) {
      const [filtered] = render(kernel(rate), { ...native, audioConverterCutoff: 8000, audioConverterFilter: mode }, tone)
      near(bin(filtered, 8000), [0, 0, 0.7, 1, 0][mode], 0.001)
    }
  }
})

test('Live rate, clock, bit and bypass changes retain DC gain and settle to exact dry', () => {
  const x = new Float32Array(256).fill(0.25)
  for (const rate of rates) {
    const dsp = kernel(rate)
    const state = { ...clean, audioConverterJitter: 100 }
    for (let i = 0; i < 240; i++) {
      if (i === 30) state.audioConverterRate = 1000
      if (i === 65) state.audioConverterRate = 32000
      if (i === 94) state.audioConverterClock = 1
      if (i === 119) Object.assign(state, { audioConverterClock: 0, audioConverterRate: 13579 })
      if (i === 155) Object.assign(state, { audioConverterQuantizer: 1, audioConverterBits: 2 })
      if (i === 200) state.audioConverterBypass = 1
      const [y] = render(dsp, state, x)
      if (i > 8 && i < 155) assert.ok(peak(y.map(v => v - 0.25)) < 0.001, [rate, i, peak(y)].join(' '))
      if (i >= 155) assert.ok(y.every(v => Number.isFinite(v) && Math.abs(v) < 0.7))
      if (i > 208) assert.deepEqual(y, x)
    }
  }
})

test('An unavailable worklet or zero mix preserves the permanent wire without retrying every frame', async () => {
  let attempts = 0, wire
  const input = {
    context: { audioWorklet: { async addModule() { attempts++; throw Error('no worklet') } } },
    connect: target => { wire = target }, disconnect: () => { wire = undefined },
  }
  const target = {}
  const stage = m.masterConverter(input, target)
  stage.update(m.defaults)
  stage.update({ ...clean, audioConverterMix: 0 })
  assert.equal(attempts, 0)
  stage.update(clean)
  await stage.ready
  stage.update(clean)
  assert.equal(attempts, 1)
  assert.equal(stage.meter.state, 'unavailable')
  assert.equal(stage.seconds, 0)
  assert.equal(wire, target)
  stage.close()
  assert.equal(wire, undefined)
})
