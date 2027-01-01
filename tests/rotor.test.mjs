import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['rotor-design', 'rotor-kernel', 'strip-worklet', 'insert-design', 'effect-chains', 'rack-edit',
      'settings', 'camera', 'dynamics', 'config', 'share', 'modulation'].map(name =>
      `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const factory = Function(`return ${m.rotorFactory()}`)()
const { defaults } = m.rotor
const rms = a => Math.sqrt(a.reduce((total, x) => total + x * x, 0) / a.length)
const difference = (x, y) => rms(x.map((v, i) => v - y[i]))
const tone = (rate, hz, duration = 1) =>
  Float32Array.from({ length: Math.round(rate * duration) }, (_, i) => .1 * Math.sin(2 * Math.PI * i * hz / rate))

function pass(dsp, l, r = l) {
  const a = new Float32Array(l.length), b = new Float32Array(l.length)
  dsp.process(0, l, r, a, b)
  return [a, b]
}

test('ROT0R is opt-in, with independent controls on each strip and no changes to old files', async () => {
  const s = m.preset(0), cam = new m.CameraRig(), sim = new m.Simulation(), seen = new Set()
  assert.doesNotMatch(m.sceneJSON(s, cam, sim, 0), /audioFx\w+Rotor/)
  for (const track of [...m.channelIds, 'Master']) {
    assert.equal(m.rackOrder(s, track).includes('ROT0R'), false)
    assert.ok(m.availableEffects(track).includes('ROT0R'))
    const keys = m.deviceKeys(track)
    for (const field of m.rotorFields) {
      const key = keys[field]
      assert.ok(m.assignable(key) && m.insertAdvice[key] && !seen.has(key), key)
      seen.add(key)
      assert.equal(s[key], defaults[field])
      assert.deepEqual(m.insertOwners.get(key), { id: track, device: 'ROT0R', key: field })
    }
  }
  for (const [i, id] of ['Falls', 'TapeB', 'Master'].entries()) {
    Object.assign(s, m.editRack(s, id, { add: 'ROT0R' }), m.localPatch(id, { audioRotorSpeed: i, audioRotorDrift: 10 + i }))
  }
  const saved = m.sceneJSON(s, cam, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const text of [saved, await m.readShare(new URL(url).hash)]) {
    const copy = m.restoreScene(text, cam, sim).settings
    assert.deepEqual(copy.effectChains, s.effectChains)
    for (const key of seen) assert.equal(copy[key], s[key], key)
  }
})

test('the drum coasts longer, including a reversal during run-up, then parks without muting', () => {
  const rate = 48000
  const slow = { ...defaults, audioRotorHold: 0, audioRotorRamp: 1 }
  const fast = { ...slow, audioRotorSpeed: 2 }
  const brake = { ...slow, audioRotorSpeed: 0 }
  const dsp = factory(rate, slow)
  const x = tone(rate, 220)
  dsp.update(fast)
  pass(dsp, x)
  const [a, b, horn, drum] = dsp.meter
  assert.ok(Math.abs(horn - (402 - 360 * Math.exp(-3))) < .001)
  assert.ok(Math.abs(drum - (348 - 312 * Math.exp(-1))) < .001)
  dsp.update(brake)
  pass(dsp, x.subarray(0, 1))
  assert.ok(Math.abs(dsp.meter[0] - a) < .002 && Math.abs(dsp.meter[1] - b) < .002)
  assert.ok(dsp.meter[2] < horn && dsp.meter[3] < drum)
  for (let i = 0; i < 13; i++) pass(dsp, x)
  assert.deepEqual([...dsp.meter.slice(2)], [0, 0])
  const [l, r] = pass(dsp, x)
  assert.ok(rms(l) > .02)
  assert.deepEqual(l, r)
  assert.ok(difference(l, x) > .001)
})

test('Bass hold keeps the low end still while the horn moves, and coincident mics agree', () => {
  const rate = 32000
  function width(hz, patch) {
    const [a, b] = pass(factory(rate, { ...defaults, audioRotorMix: 100, ...patch }), tone(rate, hz))
    return difference(a, b)
  }
  assert.ok(width(2000) > .02)
  assert.ok(width(60) < .001)
  assert.ok(width(60, { audioRotorHold: 0 }) > .01)
  assert.equal(width(2000, { audioRotorSpread: 0 }), 0)
  assert.ok(width(2000, { audioRotorHornSlow: 0 }) === 0)
})

test('uneven tape travel changes pitch with a stopped cabinet and keeps silence silent', () => {
  const s = { ...defaults, audioRotorSpeed: 0, audioRotorMix: 100, audioRotorDrive: 0 }
  const x = tone(32000, 660)
  const [still] = pass(factory(32000, { ...s, audioRotorDrift: 0 }), x)
  const [worn] = pass(factory(32000, { ...s, audioRotorDrift: 100 }), x)
  assert.ok(difference(still, worn) > .04)
  for (const recipe of Object.values(m.rotorPresets)) {
    const blank = new Float32Array(512)
    const [l, r] = pass(factory(48000, { ...defaults, ...recipe }), blank)
    assert.deepEqual(l, blank)
    assert.deepEqual(r, blank)
  }
})

test('the bundled worklet runs across sample rates, keeps stereo dry and follows the master', () => {
  const source = m.volumeStripProcessor('cascade-strip-ROT0R', m.rotorFactory())
  for (const rate of [32000, 44100, 48000, 96000, 192000]) {
    let Processor
    const register = (name, P) => {
      assert.equal(name, 'cascade-strip-ROT0R')
      Processor = P
    }
    const worklet = Function('registerProcessor', 'AudioWorkletProcessor', 'sampleRate', 'currentTime', source)
    worklet(register, class { port = {} }, rate, 0)
    const x = tone(rate, 1400, .05), y = tone(rate, 113, .05)
    const render = (level, patch) => {
      const dsp = new Processor({ processorOptions: { ...defaults, loudness: level, ...patch } })
      const l = new Float32Array(x.length), r = new Float32Array(y.length)
      dsp.process([[x.map(v => v * level), y.map(v => v * level)]], [[l, r]])
      assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
      return [l, r]
    }
    for (const patch of [{ audioRotorMix: 0 }, { audioRotorBypass: 1 }]) {
      assert.deepEqual(render(1, patch), [x, y])
    }
    const hot = { audioRotorSpeed: 2, audioRotorDrive: 24, audioRotorMix: 100, audioRotorDrift: 100 }
    const loud = render(1, hot), quiet = render(.25, hot)
    for (const [i, channel] of loud.entries()) {
      assert.ok(difference(channel, i ? y : x) > .01)
      assert.deepEqual(quiet[i], channel.map(v => .25 * v))
    }
  }
})
