import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['multitap-design', 'multitap-processor', 'multitap', 'return-design', 'return-stage',
      'settings', 'config', 'share', 'camera', 'dynamics']
      .map(file => `export * from './src/sim/${file}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const key = m.tapKey
const empty = { ...m.tapPresets.find(p => p.name === 'Single tap').patch, audioReturnEchoTap1Level: 0, audioTempo: 120 }
const near = (value, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(value - expected) < tolerance, `${value} ≠ ${expected}`)

function render(patch, length, rate = 48000, right = -0.25, left = 1) {
  const s = { ...empty, ...patch }
  const dsp = m.tapKernel(rate, m.tapVoices(s, rate))
  const l = new Float32Array(length), r = new Float32Array(length)
  // Test arbitrary quanta, mono upmix and disconnected input after a strike.
  dsp.process(Float32Array.of(left), right === null ? undefined : Float32Array.of(right),
    l.subarray(0, 1), r.subarray(0, 1))
  dsp.process(undefined, undefined, l.subarray(1), r.subarray(1))
  return { l, r, bytes: dsp.bytes }
}

test('all 16 taps are independent stereo one-shots with no dry strike', () => {
  const all = { ...empty }
  for (const n of m.tapNumbers) {
    all[key(n, 'Level')] = n * 6
    const { l, r } = render({ [key(n, 'Level')]: 100 }, 97000)
    assert.equal(l.findIndex(Boolean), n * 6000)
    assert.equal(r.findIndex(Boolean), n * 6000)
    assert.equal(l[n * 6000], 1)
    assert.equal(r[n * 6000], -0.25)
    assert.equal(l.filter(Boolean).length, 1)
  }
  const { l, r, bytes } = render(all, 97000)
  assert.ok(bytes < 20 * 1024 ** 2)
  assert.equal(l.filter(Boolean).length, 16)
  for (const n of m.tapNumbers) {
    near(l[n * 6000], n * 0.06)
    near(r[n * 6000], n * -0.015)
  }
})

test('hard Balance taps isolate each ear and preserve inverted stereo at the same gain as mono', () => {
  const pair = { audioReturnEchoStereo: 1, audioReturnEchoTap1Level: 100, audioReturnEchoTap1Pan: -100,
    audioReturnEchoTap2Level: 100, audioReturnEchoTap2Pan: 100 }
  for (const [left, right] of [[1, null], [1, 1], [1, -1], [1, 0], [0, 1], [-0.5, 0.25]]) {
    const { l, r } = render(pair, 13000, 48000, right, left)
    assert.equal(l[6000], left)
    assert.equal(r[12000], right ?? left)
    assert.equal(l.filter(Boolean).length, Number(!!left))
    assert.equal(r.filter(Boolean).length, Number(!!(right ?? left)))
  }
  const half = render({ ...pair, audioReturnEchoTap1Pan: -50, audioReturnEchoTap2Pan: 50 }, 13000)
  assert.deepEqual([half.l[6000], half.r[6000], half.l[12000], half.r[12000]], [1, -0.125, 0.5, -0.25])
  for (const audioReturnEchoStereo of [0, undefined]) {
    const old = render({ ...pair, audioReturnEchoStereo }, 13000)
    assert.deepEqual([old.l[6000], old.r[6000], old.l[12000], old.r[12000]], [0.375, 0, 0, 0.375])
  }
})

test('new stereo patterns retain their channel timing, saved scenes and legacy defaults', () => {
  const base = m.preset(0), rig = new m.CameraRig(), sim = new m.Simulation()
  const legacy = { ...base, audioReturnEchoMode: 1, audioReturnEchoTap1Pan: -100 }
  delete legacy.audioReturnEchoStereo
  assert.equal(m.validateSettings(legacy).audioReturnEchoStereo, 0)
  assert.ok(!m.sceneJSON(base, rig, sim, 0).includes('audioReturnEchoStereo'))
  assert.equal(m.tapPresets.slice(0, 8).every(p => p.patch.audioReturnEchoStereo === 0), true)
  for (const [name, firstL, firstR] of [['Split current', 18000, 24000], ['Glass steps', 6000, 3000]]) {
    const { patch } = m.tapPresets.find(p => p.name === name)
    const saved = m.sceneJSON({ ...base, ...patch, audioTempo: 120 }, rig, sim, 0)
    const restored = m.restoreScene(saved, rig, sim).settings
    assert.equal(restored.audioReturnEchoStereo, 1)
    const { l, r } = render(restored, 96000, 48000, -1)
    assert.equal(l.findIndex(Boolean), firstL)
    assert.equal(r.findIndex(Boolean), firstR)
    near(l[firstL], -r[firstR])
    const mono = render(restored, 96000, 48000, null)
    assert.deepEqual(mono.l, l)
    assert.ok(r.every((value, i) => value === -mono.r[i]))
  }
})

test('the bundled worklet fades pan mode changes without reopening the delay line', () => {
  let Processor
  runInNewContext(m.tapSource(), {
    sampleRate: 48000, AudioWorkletProcessor: class { port = {} },
    registerProcessor(name, ctor) { assert.equal(name, m.tapProcessor); Processor = ctor },
  })
  const voices = audioReturnEchoStereo => m.tapVoices({ ...empty, audioReturnEchoStereo,
    audioReturnEchoTap1Level: 100, audioReturnEchoTap1Pan: -100 }, 48000)
  const processor = new Processor({ processorOptions: voices(0) })
  const audio = value => new Float32Array(128).fill(value)
  const input = [[audio(1), audio(-1)]], output = [[audio(0), audio(0)]]
  for (let i = 0; i < 50; i++) processor.process(input, output)
  let previous = 0
  for (const mode of [1, 0]) {
    processor.port.onmessage({ data: voices(mode) })
    for (let i = 0; i < 50; i++) {
      assert.ok(processor.process(input, output))
      assert.ok(!output[0][1].some(Boolean))
      for (const sample of output[0][0]) {
        assert.ok(Math.abs(sample - previous) < 0.005)
        previous = sample
      }
    }
    near(previous, mode)
  }
})

test('first arrival is independent of feedback spacing at four rates and across ring wrap', () => {
  for (const rate of [32000, 44100, 48000, 96000]) {
    for (const spacing of [2, 4]) {
      const { l, r } = render({ audioReturnEchoTap3Level: 100, audioReturnEchoTap3Spacing: spacing,
        audioReturnEchoTap3Feedback: 100 }, rate * 7, rate)
      const start = Math.round(0.375 * rate), interval = Math.round(spacing * rate / 8)
      assert.equal(l.findIndex(Boolean), start)
      for (let n = 0; start + n * interval < l.length; n++) {
        near(l[start + n * interval], 0.5 ** n)
        near(r[start + n * interval], -0.25 * 0.5 ** n)
      }
    }
  }
})

test('ping-pong reverses each generation after panning, each loop runs at its own period', () => {
  const { l, r } = render({
    audioReturnEchoTap1Level: 70, audioReturnEchoTap1Pan: -100, audioReturnEchoTap1Feedback: 100,
    audioReturnEchoTap2Level: 100, audioReturnEchoTap2Pan: 100, audioReturnEchoTap2Feedback: 50,
    audioReturnEchoTap2Spacing: 2, audioReturnEchoPingPong: 1,
  }, 54100, 48000, null)
  for (const [step, left, right] of [[1, 0.7, 0], [2, 0, 1], [4, 0.25, 0], [5, 0, 0.35],
    [6, 0, 0.0625], [8, 0.015625, 0], [9, 0.175, 0]]) {
    near(l[step * 6000], left)
    near(r[step * 6000], right)
  }
})

test('swing delays only odd arrivals, timing stays ordered and the slowest loop is capped', () => {
  const s = { ...empty, audioReturnEchoTap3Level: 100, audioReturnEchoTap4Level: 100,
    audioReturnEchoSwing: 50, audioReturnEchoTap3Timing: 20, audioReturnEchoTap4Timing: -20 }
  const { l } = render(s, 25000)
  assert.equal(l.findIndex(Boolean), 22200)
  assert.equal(l.findLastIndex(Boolean), 22800)
  s.audioTempo = 40
  s.audioReturnEchoTap16Level = 100
  s.audioReturnEchoTap16Feedback = 100
  s.audioReturnEchoTap16Spacing = 8
  s.audioReturnEchoTap16Timing = 20
  s.audioReturnEchoRegen = 85
  const timing = m.tapTiming(s, 16)
  near(timing.first, 6.075)
  near(timing.period, 3)
  assert.equal(timing.limited, true)
  near(timing.feedback ** 4, 0.001)
  const slow = render(s, 48000 * 10)
  near(slow.l[291600], 1)
  near(slow.l[435600], timing.feedback)
  near(m.gridSeconds({ ...empty, audioReturnEchoGrid: 0 }), 0.0625)
  near(m.gridSeconds({ ...empty, audioReturnEchoGrid: 1 }), 1 / 12)
})

test('per-tap tone rolls off just its own line, before stereo-linked overload protection', () => {
  const { l, r } = render({ audioReturnEchoTap1Level: 100, audioReturnEchoTap1Tone: 400,
    audioReturnEchoTap2Level: 100 }, 13000)
  assert.ok(l[6000] > 0.04 && l[6000] < 0.06)
  near(l[12000], 1)
  near(r[12000], -0.25)
  const s = { ...empty, audioReturnEchoRegen: 85, audioTempo: 200, audioReturnEchoGrid: 0 }
  for (const n of m.tapNumbers) {
    s[key(n, 'Level')] = 100
    s[key(n, 'Feedback')] = 100
    s[key(n, 'Spacing')] = 1
  }
  const dsp = m.tapKernel(48000, m.tapVoices(s, 48000))
  const x = new Float32Array(128).fill(0.1), y = new Float32Array(128).fill(-0.05)
  const a = new Float32Array(128), b = new Float32Array(128)
  for (let i = 0; i < 400; i++) dsp.process(x, y, a, b)
  assert.ok(dsp.peaks[16] > 9 && a.every(v => v === 1))
  assert.ok(b.every(v => v === -0.5))
})

test('rapid spacing, pan and tempo changes crossfade while a sustained note is playing', () => {
  const s = { ...empty, audioReturnEchoTap1Level: 64, audioReturnEchoTap1Feedback: 45, audioTempo: 200 }
  const dsp = m.tapKernel(48000, m.tapVoices(s, 48000))
  const x = new Float32Array(173), a = new Float32Array(173), b = new Float32Array(173)
  let phase = 0, previous = 0, jump = 0
  for (let i = 0; i < 500; i++) {
    if (i > 150 && i <= 240) {
      s.audioTempo = 100 + i % 7
      s.audioReturnEchoTap1Pan = i % 2 ? -60 : 65
      s.audioReturnEchoTap1Spacing = 1 + i % 6
      dsp.update(m.tapVoices(s, 48000))
    }
    for (let k = 0; k < x.length; k++) x[k] = 0.2 * Math.sin(phase++ * 2 * Math.PI * 220 / 48000)
    dsp.process(x, x, a, b)
    for (const value of a) {
      jump = Math.max(jump, Math.abs(previous - value))
      previous = value
    }
  }
  assert.ok(jump < 0.01, jump)
  assert.ok(dsp.peaks[0] > 0.1)
})

test('no wet branch is allocated on a closed route, bypass or silent pattern', () => {
  const invalid = new Proxy({}, { get: (_, field) => assert.fail(`Unexpected graph access: ${String(field)}`) })
  const stage = m.returnStage('TapeA', invalid, invalid)
  const frame = { ...m.returnEcho.defaults, audioTempo: 120, audioReturnEchoMode: 1 }
  assert.equal(stage.update(frame, false), false)
  assert.equal(stage.update({ ...frame, audioReturnEchoBypass: 1 }, true), false)
  assert.equal(stage.update({ ...frame, ...empty }, true), true)
  assert.equal(stage.ready, undefined)
  assert.equal(stage.readTaps(), undefined)
  stage.close()
})

test('a held stereo send stays put and releases both delay paths after bypass', () => {
  const ctx = { sampleRate: 48000, currentTime: 0 }
  let glides = 0
  const param = () => ({ value: 0, setTargetAtTime() { glides++ } })
  const node = () => ({
    context: ctx, gain: param(), frequency: param(), Q: param(), delayTime: param(),
    links: new Set(),
    connect(to) { this.links.add(to); return to },
    disconnect(to) { if (to) this.links.delete(to); else this.links.clear() },
  })
  for (const name of ['Gain', 'ChannelSplitter', 'BiquadFilter', 'WaveShaper', 'Delay'])
    ctx['create' + name] = node
  const joins = []
  ctx.createChannelMerger = () => {
    const join = node()
    joins.push(join)
    return join
  }
  const stage = m.returnStage('TapeA', node(), node())
  const frame = { ...m.returnEcho.defaults, audioTempo: 120 }
  stage.update(frame, true)
  const started = glides
  for (let i = 1; i <= 60; i++) {
    ctx.currentTime = i / 60
    stage.update(frame, true)
  }
  assert.equal(glides, started)
  frame.audioReturnEchoFeedback = 62
  stage.update(frame, true)
  assert.equal(glides, started + 4)
  const bypass = { ...frame, audioReturnEchoBypass: 1 }
  stage.update(bypass, true)
  ctx.currentTime += 0.05
  stage.update(frame, true)
  assert.equal(joins.length, 1)
  assert.equal(joins[0].links.size, 2)
  stage.update(bypass, true)
  ctx.currentTime += 0.3
  stage.update(bypass, true)
  assert.equal(joins[0].links.size, 0)
  stage.update(frame, true)
  assert.equal(joins.length, 2)
  stage.close()
  assert.equal(joins[1].links.size, 0)
})

test('a dormant input uses the latest pattern when its first strike arrives', () => {
  const s = { ...empty, audioReturnEchoTap1Level: 100, audioTempo: 200, audioReturnEchoGrid: 0 }
  const dsp = m.tapKernel(48000, m.tapVoices(s, 48000))
  const l = new Float32Array(4096).fill(1), r = new Float32Array(4096).fill(-1)
  dsp.process(undefined, undefined, l, r)
  assert.ok(!l.some(Boolean) && !r.some(Boolean))
  dsp.update(m.tapVoices({ ...s, audioReturnEchoTap1Level: 0, audioReturnEchoTap2Level: 100 }, 48000))
  dsp.process(Float32Array.of(0), Float32Array.of(1), l, r)
  assert.ok(!l.some(Boolean))
  assert.equal(r.findIndex(Boolean), 3600)
  assert.equal(r[3600], 1)
})

test('a blocked processor leaves unrelated audio connections alone and reports the failure', async () => {
  let attempts = 0
  const ctx = { audioWorklet: { async addModule() { attempts++; throw Error('No worklet') } } }
  const input = { context: ctx, connect: assert.fail, disconnect: assert.fail }
  for (let i = 0; i < 2; i++) {
    const stage = m.createMultitap(input, {}, empty)
    await stage.ready
    assert.equal(stage.read().state, 'unavailable')
    assert.ok(!('ping' in stage))
    stage.close()
  }
  assert.equal(attempts, 1)
})

test('a bad send sample stays out of all sixteen feedback paths, including the tape filters', () => {
  const s = { ...empty, audioReturnEchoRegen: 85, audioReturnEchoPingPong: 1 }
  for (const n of m.tapNumbers) {
    s[key(n, 'Level')] = 65
    s[key(n, 'Feedback')] = 100
  }
  for (const audioReturnEchoLoopTone of [0, 1, 2]) {
    function strike(bad) {
      const dsp = m.tapKernel(8000, m.tapVoices({ ...s, audioReturnEchoLoopTone }, 8000))
      const x = new Float32Array(32000), y = x.slice(), l = x.slice(), r = x.slice()
      if (bad) x.set([NaN, Infinity, -Infinity], 12)
      y[12] = -.1
      x[64] = .125
      dsp.process(x, y, l, r)
      assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite) && dsp.peaks.every(Number.isFinite))
      assert.ok(l.some(Boolean) && r.some(Boolean))
      return [l, r]
    }
    // The other ear and the following note must stay sample-identical.
    assert.deepEqual(strike(true), strike(false))
  }
})
