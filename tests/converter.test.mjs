import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'converter-design', 'converter-kernel', 'converter-processor', 'converter', 'audio-design', 'settings',
      'config', 'share', 'camera', 'dynamics', 'crossfader', 'modulation',
    ].map(name => "export * from './packages/waterfall-core/src/sim/" + name + "'").concat(
      "export * from './packages/waterfall-core/src/ui/mix-programs'",
      "export { quadValve, valveTable } from './packages/waterfall-core/src/audio/quad-valve'",
      "export { triode } from './packages/waterfall-core/src/audio/triode'",
    ).join('\n'),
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

test('Original clock matches independent capture and reconstruction windows with and without jitter', () => {
  for (const [host, rate, jitter] of [[48000, 24000, 0], [44100, 24000, 0], [96000, 11025, 0],
    [48000, 12000, 74], [48000, 1000, 100]]) {
    const { delay, sinc, blackman } = m.converterTables(host)
    const period = host / rate
    const span = Math.min(12 * period, delay / 2 - 2 - .35 * period)
    const lookup = (table, x) => {
      const i = Math.floor(x)
      return table[i] + (table[i + 1] - table[i]) * (x - i)
    }
    const weight = dx => lookup(sinc, 256 / period * dx) * lookup(blackman, 3072 / span * dx)
    const x = Float32Array.from({ length: 4096 }, (_, i) => ((i * 163) % 521 - 260) / 512)
    const sum = new Float32Array(x.length), norm = new Float32Array(x.length)
    let phase = host - rate, seed = 972391
    for (let i = 0; i < x.length; i++) {
      phase += rate
      if (phase < host) continue
      phase -= host
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const at = i - delay / 2 - phase / rate
      const sample = at + jitter * .0035 * period * (seed / 2147483648 - 1)
      let value = 0, total = 0
      for (let j = Math.ceil(sample - span); j <= sample + span; j++) {
        const w = weight(Math.abs(j - sample))
        value += (x[j] ?? 0) * w
        total += w
      }
      const center = at + delay
      for (let j = Math.ceil(center - span); j <= center + span && j < x.length; j++) {
        const w = weight(Math.abs(j - center))
        sum[j] += value / total * w
        norm[j] += w
      }
    }
    const expected = x.map((v, i) => {
      const dry = x[i - delay] ?? 0
      const wet = sum[i] * (1 / Math.max(.5, norm[i]))
      return v + Math.fround(dry - v + (wet - dry))
    })
    const [actual] = render(kernel(host), { ...clean, audioConverterRate: rate, audioConverterJitter: jitter }, x)
    assert.deepEqual(actual, expected, [host, rate, jitter].join(' / '))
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

test('A transient stays on the compensated dry frame', () => {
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
  }
})

test('Old resonant filter values cannot color native or resampled audio', () => {
  const tone = wave(48000, 8000).subarray(0, 4096)
  for (const s of [native, { ...clean, audioConverterFold: 100 }]) {
    const expected = render(kernel(48000), s, tone)
    for (const position of [0, 1]) {
      const old = { ...s, audioConverterPosition: position, audioConverterFilter: 1,
        audioConverterCutoff: 1700, audioConverterResonance: 6 }
      assert.deepEqual(render(kernel(48000), old, tone), expected)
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


test('Only a display read subscribes the active converter to short bursts of meter traffic', async t => {
  const sent = []
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioWorkletNode')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'AudioWorkletNode', previous)
    else delete globalThis.AudioWorkletNode
  })
  globalThis.AudioWorkletNode = class {
    constructor(context) { this.context = context }
    port = { postMessage: msg => sent.push(msg), close() {} }
    parameters = { get() { return { setValueAtTime() {} } } }
    connect() {}
    disconnect() {}
  }
  const context = { sampleRate: 48000, currentTime: 0, audioWorklet: { async addModule() {} } }
  const stage = m.masterConverter({ context, connect: target => target, disconnect() {} }, {})
  stage.update(clean)
  await stage.ready
  for (let tick = 0; tick < 50; tick++) {
    context.currentTime = tick / 30
    stage.update(clean)
    assert.equal(stage.meter.state, 'active')
  }
  assert.deepEqual(sent, [])
  assert.equal(stage.readMeter(), stage.meter)
  stage.readMeter()
  assert.deepEqual(sent, ['watch'])
  context.currentTime += .25
  stage.readMeter()
  assert.deepEqual(sent, ['watch', 'watch'])
  stage.update({ ...clean, audioConverterMix: 0 })
  context.currentTime += .25
  assert.equal(stage.readMeter(), undefined)
  stage.close()
  assert.deepEqual(sent, ['watch', 'watch', 'close'])
})

const wide = { ...clean, audioConverterBank: 1 }
test('Wide clock spans 44 Hz to 44.1 kHz with fractional timing, no silent-channel noise or block dependence', () => {
  for (const hz of [44, 150, 9800, 11025, 44100]) {
    const s = { ...wide, audioConverterWideHz: hz, audioConverterNoise: 1, audioConverterDither: 95,
      audioConverterJitter: 100, audioConverterQuantizer: 2, audioConverterBits: 7 }
    const x = wave(48000, 1111), zero = new Float32Array(48000)
    const dsp = kernel(48000)
    const full = render(dsp, s, x, zero)
    assert.equal(dsp.ticks, hz)
    assert.equal(peak(full[1]), 0)
    const parts = kernel(48000)
    for (let j = 0; j < x.length; j += 137) {
      const out = render(parts, s, x.subarray(j, j + 137), zero.subarray(j, j + 137))
      assert.deepEqual(out[0], full[0].subarray(j, j + 137))
      assert.equal(peak(out[1]), 0)
    }
  }
})

test('Wide capture and playback filters independently admit aliases and images at four host rates', () => {
  for (const fs of rates) {
    const read = (hz, binHz, opts) => bin(render(kernel(fs), { ...wide, ...opts }, wave(fs, hz))[0], binHz)
    const alias = read(8000, 4000, { audioConverterCapture: 0 })
    const image = read(2000, 10000, { audioConverterRestore: 0 })
    assert.ok(alias > .60 && image > .15)
    assert.ok(read(8000, 4000, {}) < alias * .06)
    assert.ok(read(8000, 4000, { audioConverterDeviation: 100 }) > alias * .98)
    assert.ok(read(2000, 10000, {}) < image * .006)
    assert.ok(read(2000, 10000, { audioConverterImages: 100 }) > image * .99)
    assert.ok(read(1000, 1000, {}) > .98)
  }
})

test('each valve phase matches direct interpolation, four circuit solves and direct decimation across ring wraps', () => {
  for (const rate of [8000, 16000, 22050, 44100, 96000]) {
    const phases = m.valveTable(rate), n = phases.length / 3
    const h = new Float64Array(4 * n)
    h[2 * n] = 1
    for (let i = 0; i < n; i++) {
      for (let p = 1; p < 4; p++) h[4 * i + p] = phases[(p - 1) * n + i]
    }
    const fir = (x, t) => {
      let sum = 0
      for (let i = 0; i <= t && i < h.length; i++) sum += h[i] * x[t - i]
      return sum
    }
    for (const model of [1, 2]) {
      const socket = m.quadValve(rate, phases, m.triode)
      const stage = m.triode(4 * rate)
      socket.set(model, 18, 1.1, .7)
      stage.set(model, 18, 1.1, .7)
      // Also bring one socket out of silence partway through a ring.
      const first = model === 1 ? 0 : 4 * 173
      const x = new Float64Array(first + 4 * 512), y = new Float64Array(x.length)
      let error = 0
      for (let t = 0; t < x.length; t += 4) {
        if (t >= first) x[t] = t === first ? .63 : .1 * Math.sin(t * .18) + .06 * Math.cos(t * .41)
        for (let k = t; k < t + 4; k++) y[k] = stage.tick(fir(x, k))
        error = Math.max(error, Math.abs(socket.tick(x[t]) - fir(y, t) / 4))
      }
      assert.ok(error < 1e-12, [rate, model, error])
      assert.deepEqual(socket.meter, stage.meter)
      assert.equal(stage.meter.faults, 0)
    }
  }
})

test('Matched 4× sockets reproduce circuit harmonics, isolate ears and align the direct path at every position', () => {
  const fs = 48000, x = wave(fs, 1000).map(v => .6 * v), zero = new Float32Array(fs)
  for (const model of [1, 2]) for (const slot of [0, 1, 2]) {
    const dsp = kernel(fs)
    const s = { ...native, audioConverterValve: model, audioConverterGrid: 30, audioConverterSockets: slot }
    const [y, silence] = render(dsp, s, x, zero)
    assert.equal(peak(silence), 0)
    assert.equal(dsp.faults, 0)
    const harmonic = bin(y, 2000) / bin(y, 1000)
    if (slot === 2) assert.ok(harmonic > (model === 1 ? .88 : .64))
    else near(harmonic, model === 1 ? .836 : .515, .002)
    assert.deepEqual(render(kernel(fs), { ...s, audioConverterMix: 0 }, x.subarray(0, 500))[0], x.subarray(0, 500))
  }
  for (const host of [8000, ...rates, 192000]) {
    const delay = m.converterLatency(host, 0, 12000, 1, 6000, 1)
    assert.ok(delay <= .015 * host)
    const impulse = new Float32Array(2 * delay)
    impulse[0] = .1
    const [y] = render(kernel(host), { ...wide, audioConverterWideHz: 6000, audioConverterMix: 1, audioConverterValve: 1 }, impulse)
    assert.equal(y.indexOf(peak(y)), delay)
  }
})

test('A burst cannot reappear through an idle socket or frozen clock on a silent strip', () => {
  const fs = 48000
  const s = { ...wide, audioConverterWideHz: 125, audioConverterValve: 2, audioConverterSockets: 2,
    audioConverterDeviation: 45, audioConverterJitter: 30 }
  const dsp = kernel(fs), x = new Float32Array(3000).fill(.2), zero = new Float32Array(5000)
  render(dsp, s, x)
  render(dsp, native, zero)
  const [wake] = render(dsp, s, zero)
  assert.equal(peak(wake), 0)
})

test('Protect keeps low notes around the code staircase, and the two valve positions straddle the clock', () => {
  const quiet = wave(48000, 40).map(v => .08 * v)
  const two = { ...native, audioConverterBits: 2, audioConverterQuantizer: 1 }
  assert.equal(peak(render(kernel(48000), two, quiet)[0]), 0)
  const safe = render(kernel(48000), { ...two, audioConverterProtect: 350 }, quiet)[0]
  assert.ok(bin(safe, 40) > .078)
  const x = wave(48000, 2300).map(v => .4 * v)
  const s = { ...wide, audioConverterValve: 1, audioConverterGrid: 28, audioConverterWideHz: 6400 }
  const before = render(kernel(48000), s, x)[0], after = render(kernel(48000), { ...s, audioConverterSockets: 1 }, x)[0]
  assert.ok(bin(after, 4600) > 20 * bin(before, 4600))
})


test('Wide range, preamp and socket changes bound downstream levels during overload', () => {
  const fs = 48000, x = wave(fs, 750).subarray(0, 128)
  const dsp = kernel(fs)
  for (let j = 0; j < 120; j++) {
    const s = { ...wide, audioConverterFilter: 1, audioConverterResonance: 6, audioConverterCutoff: 750,
      audioConverterValve: j % 3, audioConverterSockets: j % 2, audioConverterBoost: 24,
      audioConverterDrive: 24, audioConverterTrim: 12, audioConverterGrid: 36, audioConverterWideHz: j % 2 ? 44 : 44000 }
    const [y] = render(dsp, s, x)
    assert.ok(peak(y) < 1.251)
  }
  assert.equal(dsp.faults, 0)
  assert.ok(dsp.meter.overload > .95)
})

const openWide = { ...wide, audioConverterCapture: 0, audioConverterRestore: 0, audioConverterWideHz: 3898 }
const smoothTables = host => m.converterTables(host, { bandlimitClock: true })
const smooth = host => m.converterKernel(host, smoothTables(host))

test('Packed gravel keeps the upper tone while Porous glass folds some of it below the clock', () => {
  const patch = name => m.converterPresets.find(p => p.name === name).patch
  for (const host of rates) {
    const tables = smoothTables(host)
    const x = wave(host, 80).map((v, i) => .35 * v + .26 * Math.sin(2 * Math.PI * 5280 * i / host))
    x[128] = .96
    const right = x.map(v => -v)
    const run = name => {
      const s = { ...m.converter.defaults, ...patch(name), audioConverterBypass: 0 }
      const out = render(m.converterKernel(host, tables), s, x, right)
      for (const channel of out) {
        assert.ok(peak(channel) < .9, name)
        assert.ok(bin(channel, 80) > .3, name)
      }
      return out[0]
    }
    const gravel = run('Packed gravel'), glass = run('Porous glass')
    assert.ok(bin(gravel, 5280) > 3 * bin(glass, 5280))
    // The Wide clock is 7350 Hz. Its capture filter admits a little of
    // the 5280 Hz tone, creating a 2070 Hz alias above the dither floor.
    assert.ok(bin(glass, 2070) > .01)
    assert.ok(bin(gravel, 2070) < .001)
  }
})

test('Rapid depth edits keep the quantizer fade continuous and settle at the last requested code', () => {
  const x = new Float32Array(128).fill(.23)
  for (const host of [48000, 96000]) {
    const dsp = kernel(host)
    const run = bits => render(dsp, { ...native, audioConverterQuantizer: 1, audioConverterBits: bits }, x)
    let last = run(2)[0].at(-1)
    for (const bits of [3, 2, 3, 4, 2, 4, 3, 2, 3, 3, 3, 3, 3, 3]) {
      const [l, r] = run(bits)
      assert.deepEqual(l, r)
      for (const sample of l) {
        // .23 codes as zero at two bits and .25 at three or four bits.
        assert.ok(Math.abs(sample - last) <= .25 / (.003 * host) + 1e-6, [host, bits, last, sample].join(' '))
        last = sample
      }
    }
    near(last, .25)
  }
})

test('Cycling low Wide rates and depths cannot turn a silent capture filter tail into new codes', () => {
  const host = 8000, zero = new Float32Array(64)
  for (const make of [kernel, smooth]) {
    const dsp = make(host)
    const s = { ...wide, audioConverterRestore: 0, audioConverterWideHz: 44,
      audioConverterQuantizer: 2, audioConverterBits: 2 }
    const x = new Float32Array(1024).fill(.09)
    const [l, r] = render(dsp, s, x, new Float32Array(x.length))
    near(l.at(-1), .25)
    assert.equal(peak(r), 0)
    for (let i = 0; i < 24; i++) {
      const state = { ...s, audioConverterBits: [3, 4, 2][i % 3], audioConverterWideHz: [70, 95, 44][i % 3] }
      const [a, b] = render(dsp, state, zero)
      assert.equal(peak(b), 0)
      assert.ok(peak(a) < .4)
      if (i >= 12) assert.equal(peak(a), 0)
    }
    const [back] = render(dsp, s, x)
    near(back.at(-1), .25)
    assert.deepEqual(render(dsp, { ...native, audioConverterBypass: 1 }, x)[0].subarray(-128), x.subarray(-128))
  }
})

test('A quiet quantizer preserves real filter tails and lets the Protect path cancel', () => {
  const host = 8000
  const slow = { ...wide, audioConverterWideHz: 44, audioConverterDeviation: -90,
    audioConverterRestore: 0, audioConverterBits: 16 }
  const x = new Float32Array(host * 1.2).fill(.5, 0, host)
  const tail = mode => render(kernel(host), { ...slow, audioConverterQuantizer: mode }, x)[0].subarray(8800)
  const continuous = tail(0)
  assert.ok(peak(continuous) > .1)
  for (const mode of [1, 2]) {
    const coded = tail(mode)
    assert.ok(peak(coded.map((v, i) => v - continuous[i])) < 1 / 32768)
  }
  const pulse = new Float32Array(4000).fill(.5, 0, 800)
  for (const s of [native, { ...clean, audioConverterRate: 1000 }, { ...wide, audioConverterWideHz: 2000 }]) {
    const play = mode => render(kernel(host), { ...s, audioConverterProtect: 1,
      audioConverterBits: 2, audioConverterQuantizer: mode }, pulse)[0].subarray(2000)
    const reference = play(1)
    // Residual crossover voltage alone must not keep a ±.25 code alive.
    assert.ok(peak(play(2).map((v, i) => v - reference[i])) < 1e-6)
  }
  const protectedTail = mode => render(kernel(host), { ...wide, audioConverterWideHz: 2400,
    audioConverterProtect: 5, audioConverterBits: 16, audioConverterQuantizer: mode }, pulse)[0].subarray(1600)
  const reference = protectedTail(0)
  assert.ok(peak(protectedTail(1).map((v, i) => v - reference[i])) < .00005)
})

test('A fresh input cannot reopen a stale Wide tick before capture', () => {
  const host = 8000
  const state = { ...wide, audioConverterRestore: 0, audioConverterWideHz: 44,
    audioConverterQuantizer: 2, audioConverterBits: 2 }
  const x = new Float32Array(2900).fill(.09, 0, 1024).fill(.09, 2170)
  for (const make of [kernel, smooth]) {
    const [out] = render(make(host), state, x)
    assert.equal(peak(out.subarray(2000, 2220)), 0)
    assert.ok(peak(out.subarray(2400)) >= .25)
  }
})

test('Band-limited Wide preserves the intended hold and rejects folded host images', () => {
  // 1 kHz tests the shape of the step. The high input also tests the
  // fractional read. Smoothing the step by itself fails the second case.
  for (const [host, hz, unwanted] of [[48000, 1000, 19714], [44100, 13471, 555]]) {
    const x = wave(host * 2, hz * 2).map(v => .5 * v)
    const measure = unit => {
      const [y] = render(unit, openWide, x)
      return f => 2 * bin(y, 2 * f)
    }
    const stock = measure(kernel(host)), clean = measure(smooth(host))
    assert.ok(stock(unwanted) > .01)
    assert.ok(clean(unwanted) < .0001)
    const folded = Math.abs(hz - 3898 * Math.round(hz / 3898))
    for (const f of [hz, folded, 3898 - folded, 3898 + folded]) {
      const a = Math.PI * f / 3898
      near(clean(f), Math.abs(Math.sin(a) / a), .0003)
    }
    if (hz === 1000) {
      // Relative to the retained fundamental, the 19,714 Hz spur should
      // drop by at least 80 dB when Music enables the band-limited clock.
      const spur = read => 20 * Math.log10(read(unwanted) / read(hz))
      assert.ok(spur(clean) < spur(stock) - 80)
      for (const f of [1000, 2898, 4898]) assert.ok(Math.abs(20 * Math.log10(clean(f) / stock(f))) < .3)
    }
  }
})

test('Wide signal tables survive worklet serialization, keeping other banks and the wire unchanged', () => {
  const host = 48000, tables = smoothTables(host)
  let Processor
  runInNewContext(m.converterSource(), {
    sampleRate: host,
    AudioWorkletProcessor: class { port = { postMessage() {} } },
    registerProcessor(_, type) { Processor = type },
  })
  const unit = new Processor({ processorOptions: { tables: structuredClone(tables), immediate: true } })
  const patch = { ...openWide, audioConverterJitter: 45, audioConverterBits: 9, audioConverterQuantizer: 1 }
  const params = Object.fromEntries(Processor.parameterDescriptors.map(p => [p.name, Float32Array.of(patch[p.name])]))
  const x = wave(host, 997).subarray(0, 4096), r = x.map(v => v ? -.4 * v : 0)
  const a = new Float32Array(x.length), b = a.slice()
  const expected = render(m.converterKernel(host, tables), patch, x, r)
  for (let i = 0; i < x.length; i += 128) {
    const block = q => q.subarray(i, i + 128)
    assert.ok(unit.process([[block(x), block(r)]], [[block(a), block(b)]], params))
  }
  assert.deepEqual(x.map((v, i) => v + a[i]), expected[0])
  assert.deepEqual(r.map((v, i) => v + b[i]), expected[1])
  for (const s of [native, clean, { ...openWide, audioConverterBypass: 1 }, { ...openWide, audioConverterMix: 0 }]) {
    const out = render(smooth(host), s, x, r)
    assert.deepEqual(out, render(kernel(host), s, x, r))
    if (s !== clean) assert.deepEqual(out, [x, r])
  }
})

test('Wide step lookahead fits both jitter extremes, leaves fixed latency and keeps constant codes', () => {
  for (const host of [8000, 16000, ...rates, 192000]) {
    const tables = smoothTables(host)
    const { wing } = tables.wide
    assert.ok(2 * wing + .5 + .35 * host / 44 <= tables.delay)
    const make = () => m.converterKernel(host, tables)
    const impulse = new Float32Array(tables.delay * 3)
    impulse[tables.delay] = .1
    const [pulse] = render(make(), { ...openWide, audioConverterMix: 50 }, impulse)
    assert.equal(pulse.indexOf(peak(pulse)), 2 * tables.delay)
    const dc = new Float32Array(tables.delay * 6).fill(.25)
    const s = { ...openWide, audioConverterQuantizer: 1, audioConverterBits: 2, audioConverterJitter: 100 }
    const [coded] = render(make(), s, dc)
    for (const sample of coded.subarray(3 * tables.delay)) near(sample, .5)
  }
})

test('Band-limited Wide preserves jitter, channel isolation and exact block independence across rate extremes', () => {
  const host = 48000, x = wave(host, 1111), zero = new Float32Array(host)
  const tables = smoothTables(host)
  for (const hz of [44, 150, 11025, 44100]) {
    const s = { ...openWide, audioConverterWideHz: hz, audioConverterNoise: 1, audioConverterDither: 95,
      audioConverterJitter: 100, audioConverterQuantizer: 2, audioConverterBits: 7 }
    const parts = m.converterKernel(host, tables), full = m.converterKernel(host, tables)
    const [expected, silence] = render(full, s, x, zero)
    assert.equal(full.ticks, hz)
    assert.equal(peak(silence), 0)
    assert.ok(peak(expected) > .5 && peak(expected) <= 1.25)
    for (let i = 0; i < host; i += 137) {
      const sub = a => a.subarray(i, i + 137)
      const [a, b] = render(parts, s, sub(x), sub(zero))
      assert.deepEqual(a, sub(expected))
      assert.equal(peak(b), 0)
    }
  }
})

test('Band-limited Wide clears pending steps on retirement with valves, filters and pitch active', () => {
  const host = 48000, unit = smooth(host), tone = wave(host, 703).subarray(0, 128)
  for (let j = 0; j < 95; j++) {
    const s = { ...wide, audioConverterValve: 1, audioConverterSockets: 2,
      audioConverterDrive: 24, audioConverterWideHz: j % 2 ? 44 : 44100,
      audioConverterProtect: 250, audioConverterPitch: 3, audioConverterJitter: 100 }
    const [y] = render(unit, s, tone)
    assert.ok(peak(y) <= 1.25)
  }
  assert.equal(unit.faults, 0)
  const zero = new Float32Array(8192)
  render(unit, native, zero)
  assert.equal(peak(render(unit, openWide, zero)[0]), 0)
})
