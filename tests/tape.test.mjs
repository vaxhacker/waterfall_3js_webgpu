import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'effects/tape/tape-design', 'effects/tape/tape-kernel', 'effects/tape/tape', 'sound/mixer/mixer', 'settings/settings', 'modulation/modulation', 'scenes/sharing/config', 'scenes/sharing/share', 'camera/camera', 'core/dynamics',
    ].map((name) => `export * from './src/simulation/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = {
  ...m.headDials.defaults,
  Mix: 100, TubePre: 0, TubePost: 0, Saturation: 0, Bump: 0, Wow: 0, Flutter: 0,
}
const db = (n) => 20 * Math.log10(n)
const rms = (a) => Math.sqrt(a.reduce((power, x) => power + x * x, 0) / a.length)
const near = (a, b, delta) => assert.ok(Math.abs(a - b) < delta, `${a} vs ${b} ± ${delta}`)

function print(settings, hz = 1000, rate = 48000, seconds = 0.5, volume = 0.25) {
  const { process, meter } = m.tapeKernel(rate, false, 1973)
  const frame = { ...base, ...settings }
  const n = Math.round(rate * seconds)
  const input = Float32Array.from({ length: n }, (_, j) => volume * Math.sin(2 * Math.PI * hz * j / rate))
  const left = new Float32Array(n), right = new Float32Array(n)
  const pitch = []
  for (let j = 0; j < n; j += 128) {
    const x = input.subarray(j, j + 128)
    process(frame, x, x, left.subarray(j, j + 128), right.subarray(j, j + 128))
    pitch.push(meter.cents)
  }
  const l = left.subarray(n / 2), r = right.subarray(n / 2)
  const harmonic = (k) => {
    let real = 0, imaginary = 0
    for (let i = 0; i < l.length; i++) {
      const phase = 2 * Math.PI * i * k * hz / rate
      real += Math.cos(phase) * l[i]
      imaginary += Math.sin(phase) * l[i]
    }
    return db(2 * Math.hypot(real, imaginary) / l.length / volume)
  }
  return { l, r, harmonic, meter, pitch, gain: db(Math.SQRT2 * rms(l) / volume) }
}

test('tape speed moves the head resonance and high cut while leaving midband pitch intact', () => {
  const air = m.tapeSpeeds.map((Speed) => print({ Speed }, 10000).gain)
  assert.ok(air[0] < -12 && air[4] > -0.6 && air.every((x, i) => !i || x > air[i - 1]), JSON.stringify(air))
  for (const rate of [32000, 44100, 48000, 96000]) {
    for (const Speed of [1.875, 15, 30]) {
      const { gain, pitch } = print({ Speed }, 1000, rate)
      near(gain, 0, 0.15)
      assert.ok(pitch.every((p) => p === 0))
    }
  }
  const bump = (speed, hz) => print({ Speed: speed, Bump: 6 }, hz).gain - print({ Speed: speed }, hz).gain
  assert.ok(bump(3.75, 44) > 5.8 && bump(30, 44) < 2.2 && bump(30, 116) > 5.8)
})

test('magnetic saturation favors odd harmonics, valves add even harmonics and placement changes the result', () => {
  const clean = print({})
  const hot = print({ Saturation: 75 })
  assert.ok(clean.harmonic(3) < -100)
  assert.ok(hot.harmonic(3) > -30 && hot.harmonic(2) < -100 && hot.gain < -4)
  for (const stage of ['TubePre', 'TubePost']) {
    const valve = print({ [stage]: 12 })
    assert.ok(valve.harmonic(2) > -30 && valve.harmonic(2) > valve.harmonic(3))
    near(valve.l.reduce((sum, x) => sum + x, 0) / valve.l.length, 0, 0.00001)
  }
  const a = print({ Saturation: 75, TubePre: 18 })
  const b = print({ Saturation: 75, TubePost: 18 })
  assert.ok(Math.abs(a.harmonic(2) - b.harmonic(2)) > 1)
  assert.ok(print({ Bias: -75 }, 9400).gain > print({ Bias: 75 }, 9400).gain + 2)
  near(print({ Trim: -7 }).gain - clean.gain, -7, 0.001)
})

test('pitch, oxide loss and noise are reproducible, stereo-linked motion preserves mono and hiss respects silence', () => {
  for (const name of ['Wow', 'Warble', 'Flutter']) {
    const { l, r, pitch } = print({ [name]: 85 }, 1000, 48000, 2)
    assert.deepEqual(l, r)
    assert.ok(Math.min(...pitch) < -5 && Math.max(...pitch) > 5)
    assert.ok(Math.max(...pitch.map(Math.abs)) < 160)
  }
  const wear = print({ Wear: 100 }, 500, 48000, 3)
  const windows = Array.from({ length: 75 }, (_, i) => rms(wear.l.subarray(i * 960, (i + 1) * 960)))
  assert.ok(Math.min(...windows) < 0.12 && Math.max(...windows) > 0.17)
  const patch = { Hiss: 100, Wow: 46, Warble: 28, Wear: 82 }
  const first = print(patch), second = print(patch)
  assert.deepEqual(first.l, second.l)
  const side = rms(first.l.map((x, i) => x - first.r[i]))
  assert.ok(side > 0.005 && side < 0.04)
  assert.equal(rms(print(patch, 500, 48000, 0.5, 0).l), 0)
})

test('worn oxide does not turn residual flux into clicks between notes', () => {
  for (const rate of [32000, 48000, 96000]) {
    const { process } = m.tapeKernel(rate, false, 123456)
    const s = { ...base, Bias: -100, Saturation: 100, Wear: 100, Trim: 6, Hiss: 100 }
    const x = new Float32Array(128), l = new Float32Array(128), r = new Float32Array(128)
    let peak = 0
    for (let n = 0; n < 2 * rate; n += x.length) {
      if (n < 0.16 * rate) {
        for (let i = 0; i < x.length; i++) x[i] = 0.5 * Math.sin((n + i) * 2 * Math.PI * 360 / rate)
      } else x.fill(0)
      process(s, x, x, l, r)
      if (n > 1.2 * rate) for (const value of l) peak = Math.max(peak, Math.abs(value))
    }
    assert.ok(peak < 1e-6, `Residual ${db(peak)} dBFS at ${rate} Hz`)
  }
})

test('a bypassed or unavailable tape worklet leaves the original audio graph intact', async () => {
  let attempts = 0
  const source = {
    context: { audioWorklet: { async addModule() { attempts++; throw Error('No worklet') } } },
    connect: () => assert.fail('Unexpected worklet connection'),
    disconnect: () => assert.fail('Unexpected disconnection'),
  }
  const head = m.tapeStage(source, {}, 'Tape')
  head.update(m.defaults, 0)
  assert.equal(attempts, 0)
  head.update(m.defaults, 100)
  await head.ready
  assert.equal(head.meter.state, 'unavailable')
  head.update(m.defaults, 50)
  assert.equal(attempts, 1)
  head.close()
  assert.equal(head.meter, undefined)
})

test('all tape dials and sends support both modulation systems, legacy scenes, presets and exact saved links', async () => {
  const keys = [...m.tapeKeys, ...m.mixerKeys.filter((k) => /Tape[AB]$/.test(k))]
  assert.equal(m.tapeKeys.length, 62)
  assert.equal(new Set(keys).size, 62 + 2 * m.mixerBuses.length)
  for (const { id } of m.mixerBuses) {
    assert.ok(keys.includes(`audioMix${id}TapeA`))
    assert.ok(keys.includes(`audioMix${id}TapeB`))
  }
  const legacy = { ...m.defaults }
  let s = { ...m.defaults, audioTapeBypass: 0, audioTapeTubePre: 6.125, audioTapeBSpeed: 3.775, audioMixDrumsTapeA: -12.28 }
  for (const key of keys) {
    assert.ok(m.assignable(key))
    delete legacy[key]
    s = { ...s, ...m.editMapping(s, { key, bit: 8, amount: 0.06 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, lane: 2, amount: -0.52 }) }
  }
  const old = m.validateSettings(legacy)
  for (const key of keys) assert.equal(old[key], m.defaults[key])
  assert.equal(old.audioTapeBypass, 1)
  for (const id of m.tapeIds) {
    const original = m.resetTape(id)
    for (const key of Object.keys(original)) assert.equal(m.tapeLane(key), id)
    for (const { patch } of m.tapePresets) {
      const update = m.tapePatch(id, patch)
      assert.ok(Object.keys(update).every((key) => key in original))
      m.validateSettings({ ...s, ...update })
    }
  }
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const scene = await m.readShare(new URL(link).hash)
  const result = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
  for (const key of keys) {
    assert.equal(result[key], s[key])
    assert.equal(result.chainLanes[key], 2)
    assert.equal(result.routes[key], 24)
  }
  const frame = m.modulate(result, 0, { value: 0, lane: (i) => i === 2 ? 0.5 : 0 })
  assert.ok(frame.audioTapeTubePre < result.audioTapeTubePre)
  assert.ok(frame.audioMixDrumsTapeA < result.audioMixDrumsTapeA)
})

test('the tape keeps every sample of the kernel that saved scenes were mixed with', () => {
  const settings = { Speed: 7.5, Bias: 20, Saturation: 60, TubePre: 9, TubePost: 5, Bump: 4, Trim: -2,
    Hiss: 35, Wow: 40, Flutter: 55, Warble: 30, Wear: 60, Mix: 70 }
  for (const [rate, insert, print] of [
    [44000, false, 'f67eadeb7e83d87f'], [44000, true, '48c7775c5f17efd2'],
    [48000, false, '48189c76d8112f24'], [48000, true, 'c26add4d3399a8ea'],
  ]) {
    const { process } = m.tapeKernel(rate, insert, 1973)
    let x = 77
    const input = Float32Array.from({ length: rate / 2 }, (_, i) => {
      x = Math.imul(x, 48271) % 2147483647
      return i % 9000 < 6000 ? 0.4 * x / 2147483647 : 0
    })
    const left = new Float32Array(input.length), right = new Float32Array(input.length)
    for (let i = 0; i < input.length; i += 125) {
      const part = a => a.subarray(i, i + 125)
      process(settings, part(input), part(input), part(left), part(right))
    }
    const hash = createHash('sha256')
    for (const ear of [left, right]) for (const y of ear) hash.update(`${Math.round(y * 2 ** 20)},`)
    assert.equal(hash.digest('hex').slice(0, 16), print)
  }
})
