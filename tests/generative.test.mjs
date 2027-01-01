import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles: [bundle] } = await build({
  stdin: { resolveDir: process.cwd(), contents: [
    'settings', 'modulation', 'config', 'camera', 'dynamics', 'share', 'tekher-pattern',
    'ir-processor', 'ir-lab', 'crossfader',
  ].map(id => `export * from './packages/waterfall-core/src/sim/${id}'`).join('\n') },
  platform: 'node', format: 'esm', target: 'es2022', write: false, bundle: true, minify: true,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64'))
const s = { ...m.defaults, audioTekherLength: 13, audioTekherGate: 82, audioTekherFills: 90 }

test('generative LFO paths are bounded, addressable and independent of scope sampling', () => {
  assert.deepEqual(m.shapes.slice(6), ['Brownian', 'Lorenz', 'Logistic map', 'Perlin noise', 'Probability gate', 'Clock pulse'])
  for (const shape of m.shapes.slice(6)) {
    const sample = (id, t) => m.waveform(shape, id, t, .8)
    const phases = Array.from({ length: 3000 }, (_, i) => (i - 300) / 16)
    const a = phases.map(t => sample('A', t))
    const b = phases.map(t => sample('B', t))
    assert.ok(a.every(x => Math.abs(x) <= .8) && Math.max(...a) > .15 && Math.min(...a) < -.15, shape)
    if (shape !== 'Clock pulse') assert.notDeepEqual(a, b)
    assert.deepEqual(a, phases.reverse().map(t => sample('A', t)).reverse())
    if (['Brownian','Lorenz','Perlin noise'].includes(shape))
      for (const when of [-1,0,1,2048,8192]) assert.ok(Math.abs(sample('D', when) - sample('D', when - 1e-7)) < .0001)
  }
})

test('probability gates close between pulses, keep independent chance and route into IR morph', () => {
  const gate = { ...s, shapeA: 'Probability gate', phaseA: 0, syncA: true, envelopeA: false,
    divisionA: .5, tempo: 120, depthA: 100, chanceA: 100, routes: { audioIRMorph: 1 } }
  assert.equal(m.frequency(gate, 'A'), 4)
  assert.equal(m.oscillator(gate, 'A', 1.01), 1)
  assert.equal(m.oscillator(gate, 'A', 1.16), -1)
  assert.equal(m.oscillator({ ...gate, chanceA: 0 }, 'A', 1.01), -1)
  assert.equal(m.modulate(gate, 1.01).audioIRMorph, 100)
  assert.equal(m.modulate(gate, 1.16).audioIRMorph, 0)
  const count = Array.from({ length: 1024 }, (_, i) => m.waveform(gate.shapeA, 'C', i, 1, 25))
    .filter(x => x > 0).length
  assert.ok(count > 200 && count < 310)
})

test('BAD MATH repeats rests, burst counts and pitches and gradually replaces remembered steps', () => {
  const run = memory => {
    const patch = { ...s, audioTekherMemory: memory }
    return Array.from({ length: 1300 }, (_, i) => m.tekherStep(patch, i))
  }
  const free = run(0), loop = run(100), evolving = run(75)
  assert.ok(free.some(x => x.count > 1) && free.some(x => x.count <= 0))
  assert.deepEqual(loop.slice(0, 13), free.slice(0, 13))
  assert.deepEqual(loop.slice(13), loop.slice(0,-13))
  const kept = evolving.slice(13).filter((x, i) => x.step === evolving[i].step)
  assert.ok(kept.length > 880 && kept.length < 1030)
  const prior = { at: 14, event: free[14], seed: s.audioTekherSeed }
  const locked = m.tekherStep({ ...s, audioTekherSeed: 956, audioTekherMemory: 100 }, 27, prior)
  assert.deepEqual(m.tekherTone({ ...s, audioTekherSeed: 956 }, locked), m.tekherTone(s, prior.event))
})

test('Freeze captures the recent phrase across the wrap and keeps its choices through links and A/B', async () => {
  const heard = Array.from({ length: 20 }, (_, i) => ({
    at: 51 + i, event: m.tekherStep(s, 51 + i), seed: s.audioTekherSeed,
  }))
  const loop = m.freezeTekher(s, heard)
  const scene = { ...s, audioTekherLoop: loop, audioTekherSeed: 991, chanceD: 23, shapeD: 'Lorenz',
    audioIRMode: 2, audioIRHold: 1, audioIRFreeze: 1, audioFxBirdsIRMode: 1, audioFxBirdsIRMorph: 28.5 }
  assert.throws(() => m.validateSettings({ ...scene, audioTekherLoop: '1:2:24' }))
  assert.throws(() => m.validateSettings({ ...scene, audioTekherLoop: Array(33).fill('1:2:3').join(',') }))
  const rig = new m.CameraRig(), sim = new m.Simulation()
  const saved = m.sceneJSON(scene, rig, sim, 0)
  const link = await m.shareURL(saved, 'https://example.org/')
  const copy = m.restoreScene(await m.readShare(new URL(link).hash), rig, sim).settings
  const slots = new m.Crossfader({ index: 0, settings: scene })
  for (const patch of [copy, m.Crossfader.restore(slots.serialize()).slot('A').settings]) {
    for (const field of ['chanceD','shapeD','audioTekherLoop','audioIRMode','audioIRHold','audioIRFreeze',
      'audioFxBirdsIRMode','audioFxBirdsIRMorph']) assert.equal(patch[field], scene[field], field)
    for (const { at, event } of heard.slice(-13)) {
      const replay = m.tekherStep(patch, at + 13)
      assert.equal(replay.count, event.count)
      assert.deepEqual(m.tekherTone(patch, replay), m.tekherTone(s, event))
    }
  }
})

test('IR cuts and grains share stereo placement without modifying the library buffer', () => {
  const ctx = { createBuffer(n, length, sampleRate) {
    const channels = Array.from({ length: n }, () => new Float32Array(length))
    return { numberOfChannels: n, length, sampleRate, getChannelData: i => channels[i] }
  } }
  const ir = ctx.createBuffer(2, 48000, 48000)
  const x = ir.getChannelData(0)
  for (let i = 0; i < x.length; i++) x[i] = Math.sin(.041 * i)
  ir.getChannelData(1).set(x)
  const before = x.slice()
  assert.equal(m.cutImpulse(ctx, ir, 0, 0, 4), ir)
  const grains = m.cutImpulse(ctx, ir, 0, 85, 4)
  assert.deepEqual(grains.getChannelData(0), grains.getChannelData(1))
  assert.ok(grains.getChannelData(0).every(v => Math.abs(v) <= 1.00001))
  assert.notDeepEqual(grains.getChannelData(0).slice(0, 100), m.cutImpulse(ctx, ir, 0, 85, 5).getChannelData(0).slice(0, 100))
  assert.equal(m.cutImpulse(ctx, ir, 100, 0, 4).length, 2400)
  assert.deepEqual(before, x)
})

test('minified worklet captures local input and sustains only wet spectral energy until released', () => {
  let Unit
  const chunks = []
  class Mock { port = { postMessage: data => chunks.push(structuredClone(data)) } }
  Function('registerProcessor','AudioWorkletProcessor','sampleRate', m.irSource())(
    (name, type) => { assert.equal(name, 'cascade-ir-lab'); Unit = type }, Mock, 32000)
  const processor = new Unit()
  const update = (hold, freeze) => processor.port.onmessage({ data: { live: true, hold, freeze } })
  const render = (blocks, sounding) => {
    const dry = new Float32Array(128).fill(.1)
    const out = [new Float32Array(128), new Float32Array(128)]
    let energy = 0
    for (let i = 0; i < blocks; i++) {
      const wet = Float32Array.from(dry, (_, j) => sounding ? .2 * Math.sin((128 * i + j) * Math.PI / 16) : 0)
      assert.ok(processor.process([[wet, wet], [dry, dry]], [out]))
      for (const x of out[0]) energy += x * x
      assert.deepEqual(out[0], out[1])
    }
    return energy
  }
  update(true, false)
  render(125, true)
  assert.equal(chunks[0][0].length, 16000)
  assert.ok(chunks[0][0].every(x => Math.abs(x - .1) < 1e-6))
  update(true, true)
  render(12, true)
  assert.ok(render(200, false) > 1)
  assert.equal(chunks.length, 1)
  update(false, false)
  render(100, false)
  assert.ok(render(80, false) < 1e-9)
  assert.equal(chunks.length, 2)
  processor.port.onmessage({ data: 'close' })
  assert.equal(processor.process([], [[]]), false)
})

test('frozen collision readout uses the recorded phrase, including skips and actual length', () => {
  const capture = { ...s, audioTekherGate: 100, audioTekherLength: 4 }
  const held = { ...s, audioTekherLoop: m.freezeTekher(capture), audioTekherLength: 32, audioTekherGate: 0 }
  assert.equal(m.nextCollision(held, 1), 4)
  assert.equal(m.nextCollision(held, 15), 16)
  assert.equal(m.nextCollision({ ...s, audioTekherLoop: m.freezeTekher({ ...s, audioTekherGate: 0 }) }, 1), undefined)
})

test('full Area blend silences the frozen return without clearing a held capture', async () => {
  const bus = () => ({ gain: {}, connect: node => node, disconnect() {} })
  const set = (param, value) => { param.value = value }
  const ctx = {
    currentTime: 0, sampleRate: 32000, audioWorklet: { addModule: async () => {} },
    createConstantSource: () => ({ ...bus(), offset: {}, start() {}, stop() {} }),
    createConvolver: bus,
    createBuffer: (channels, size) => {
      const data = Array.from({ length: channels }, () => new Float32Array(size))
      return { length: size, numberOfChannels: channels, getChannelData: i => data[i] }
    },
  }
  const previous = globalThis.AudioWorkletNode
  const messages = [], controller = new AbortController()
  let unit
  globalThis.AudioWorkletNode = class {
    constructor() { unit = this }
    port = { postMessage: msg => messages.push(msg), close() {} }
    connect(node) { this.output = node }
    disconnect() {}
  }
  try {
    const direct = bus(), primary = bus()
    const update = m.evolvingIR({ ctx, gain: bus, set, initialize: set }, bus(), primary, bus(),
      bus(), bus(), direct, bus(), () => assert.fail('expected live input'), controller.signal)
    const patch = { ...s, audioIRMode: 2, audioIRMorph: 100, audioIRHold: 1, audioIRFreeze: 1 }
    await update(patch, 1)
    unit.port.onmessage({ data: [Float32Array.of(.5), Float32Array.of(-.5)] })
    assert.equal(primary.gain.value, 0)
    await update(patch, 0)
    assert.equal(direct.gain.value, 1)
    assert.equal(unit.output.gain.value, 0)
    await update(patch, 1)
    assert.equal(primary.gain.value, 0, 'original captured impulse is still available')
    assert.equal(unit.output.gain.value, 1)
    assert.deepEqual(messages, [{ live: true, hold: true, freeze: true }])
    await update({ ...patch, audioIRMode: 0 }, 0)
    assert.deepEqual(messages.at(-1), { live: false, hold: false, freeze: false })
  } finally {
    controller.abort()
    if (previous === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = previous
  }
})
