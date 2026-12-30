import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { source } from './the-squirts/probes.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: [
      "export { devices, ids, sources, fresh, destinations, routed } from '@waterfallmusic/sdk/constellation/bank'",
      "export { createRack } from '@waterfallmusic/sdk/constellation/host'",
    ].join('\n'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  footer: { js: '//# sourceURL=music-constellation-regression.js' },
})
const { devices, ids, sources, fresh, destinations, routed, createRack } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const rate = 48000
const { l, r } = source({ rate, seed: 1983, probe: 'blips', field: 'stereo', seconds: 1.3, active: 0.99 })
const finite = n => assert.ok(Number.isFinite(n), 'Invalid audio parameter ' + n)
// A straight-through replacement of one of these effects must fail even
// when the input still reaches the correct bus.
const buffered = new Set([
  'cavern', 'fogparlor', 'foreverfalls', 'fourotters', 'frosthold', 'highmist', 'icesieve',
  'looptavern', 'mangrove', 'opalfall', 'prismist', 'sluice', 'sluicebox', 'spillway',
  'sprayglass', 'threeweirs', 'wildrice',
])

class Param {
  constructor(value = 0) { this.value = value }
  set value(n) { finite(n); this.last = n }
  get value() { return this.last }
  setValueAtTime(n, time) { finite(time); this.value = n; return this }
  setTargetAtTime(n, time, decay) { finite(decay); return this.setValueAtTime(n, time) }
  linearRampToValueAtTime(n, time) { return this.setValueAtTime(n, time) }
  exponentialRampToValueAtTime(n, time) { return this.setValueAtTime(n, time) }
  cancelScheduledValues(time) { finite(time); return this }
  setValueCurveAtTime(curve, time, duration) {
    assert.ok(curve.length && curve.every(Number.isFinite))
    finite(duration)
    return this.setValueAtTime(curve.at(-1), time)
  }
}

function buffer(channels, length, sampleRate) {
  const planes = Array.from({ length: channels }, () => new Float32Array(length))
  return {
    planes, length, sampleRate, duration: length / sampleRate, numberOfChannels: channels,
    getChannelData: i => planes[i],
  }
}

// Track signal paths separately from control connections. Native Web Audio
// nodes record scheduling here. The browser lab renders their actual output.
function graph() {
  const nodes = []
  function node(kind, fields = {}) {
    const n = {
      kind, context: ctx, outputs: new Set(),
      connect(to) {
        assert.ok(to)
        if (!(to instanceof Param)) this.outputs.add(to)
        return to
      },
      disconnect(to) { if (to) this.outputs.delete(to); else this.outputs.clear() },
      start(...args) { args.forEach(finite); this.started = true },
      stop(time = 0) { finite(time); this.stopped = true },
      setPeriodicWave(wave) { this.wave = wave },
      ...fields,
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    sampleRate: rate, currentTime: 0,
    createBuffer: buffer,
    createPeriodicWave: (real, imag) => ({ real, imag }),
    createAnalyser: () => node('Analyser', {
      getFloatTimeDomainData(data) { data.set(l.subarray(0, data.length)) },
    }),
    createScriptProcessor: (size, inputs, outputs) => node('ScriptProcessor', { size, inputs, channels: outputs }),
  }
  const types = {
    Gain: { gain: 1 }, BufferSource: { playbackRate: 1, detune: 0 },
    BiquadFilter: { frequency: 350, Q: 1, gain: 0, detune: 0 },
    Oscillator: { frequency: 440, detune: 0 }, ConstantSource: { offset: 1 },
    StereoPanner: { pan: 0 }, Panner: { positionX: 0, positionZ: 0 },
    Delay: { delayTime: 0 }, WaveShaper: {}, Convolver: {}, ChannelMerger: {}, ChannelSplitter: {},
  }
  for (const [type, params] of Object.entries(types)) {
    ctx['create' + type] = () => node(type, Object.fromEntries(
      Object.entries(params).map(([key, initial]) => [key, new Param(initial)]),
    ))
  }
  return { ctx, nodes }
}

function reaches(start, target) {
  const seen = new Set([start])
  for (const from of seen) for (const to of from.outputs) seen.add(to)
  return seen.has(target)
}

function peak({ planes }) {
  let max = 0
  for (const plane of planes) for (let i = 0; i < plane.length; i++) max = Math.max(max, Math.abs(plane[i]))
  assert.ok(max <= 16, 'Invalid sample peak ' + max)
  return max
}

// Run the real offline callbacks, including startup silence before an effect
// gets a signal. Leave enough time for the longest default capture window.
function processBlocks(script, effect) {
  const { size, inputs, channels } = script
  const inputBuffer = buffer(inputs, size, rate)
  const outputBuffer = buffer(channels, size, rate)
  let level = 0
  for (let offset = 0; offset + size <= l.length; offset += size) {
    const start = offset - 4096
    if (effect && start >= 0) {
      inputBuffer.planes.forEach((data, i) => { data.set([l, r][i].subarray(start, start + size)) })
    }
    for (const data of outputBuffer.planes) data.fill(0)
    script.context.currentTime = offset / rate
    script.onaudioprocess({ inputBuffer, outputBuffer, playbackTime: (offset + size) / rate })
    const value = peak(outputBuffer)
    if (effect && start < 0) assert.ok(value <= 1e-7, 'Effect generated a signal on silence')
    else level = Math.max(level, value)
  }
  assert.ok(level > 1e-7, 'Silent default processor')
}

function checkSockets(id, slot) {
  const windows = new Map([[id, l.subarray(0, 2048)]])
  const routes = [...destinations].filter(([, d]) => d.id !== id).slice(0, slot.destinations.length)
  assert.ok(routes.length && routes.length === slot.destinations.length)
  const state = { [id]: { ...slot, destinations: routes.map(([key]) => key) } }
  for (const [, d] of routes) state[d.id] ??= { ...fresh(d.id), on: true }
  const original = structuredClone(state)
  for (let tick = 0; tick < 16; tick += 0.5) {
    const changed = routed(state, tick, windows)
    routes.forEach(([key, { id: target, dial }], i) => {
      const { min, max } = dial
      const initial = state[target].patch[dial.key]
      const current = (initial - min) / (max - min)
      const raw = devices[id].modulate(slot.patch, tick, i, windows.get(id), current)
      assert.ok(Number.isFinite(raw), key)
      if (raw !== current) assert.ok(changed[target], 'Missing modulation for ' + key)
      const value = changed[target]?.[dial.key] ?? initial
      assert.ok(Number.isFinite(value) && value >= min && value <= max, key)
    })
  }
  assert.deepEqual(state, original)
  state[id].on = false
  assert.deepEqual(routed(state, 0, windows), {})
}

test('Music Constellation includes the full device bank', () => assert.ok(ids.length >= 66))

for (const id of ids) {
  test('Music Constellation processes and releases ' + id, () => {
    const { ctx, nodes } = graph()
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, ctx.createGain()]))
    const strips = new Set(Object.values(buses))
    const rack = createRack(ctx, buses)
    const spec = devices[id]
    const slot = { ...fresh(id), source: 'Falls', on: true }
    const effect = spec.kind === 'effect'
    if (spec.modulate) checkSockets(id, slot)

    try {
      rack.update({ [id]: fresh(id) }, 0, 110, 150)
      assert.equal(nodes.length, strips.size, 'Disabled device allocated nodes')
      rack.update({ [id]: slot }, 0, 110, 150)
      for (let step = 0; step < 13; step++) rack.pulse(step, step / 10, 0.1, 110)
      const sends = nodes.filter(n => [...n.outputs].some(to => strips.has(to)))
      if (spec.kind === 'modulator') assert.equal(sends.length, 0)
      else {
        assert.equal(sends.length, 1)
        assert.ok(sends[0].outputs.has(effect ? buses.Grains : buses.Synth))
        assert.equal(sends[0].gain.value, slot.level / 100)
      }
      const scripts = nodes.filter(n => n.kind === 'ScriptProcessor')
      if (buffered.has(id)) assert.ok(scripts.length, 'Missing offline processor')
      for (const script of scripts) {
        assert.ok(reaches(script, effect ? buses.Grains : buses.Synth))
        if (effect) assert.ok(reaches(buses.Falls, script))
        processBlocks(script, effect)
      }
      const started = nodes.filter(n => n.started)
      if (effect) {
        assert.ok(reaches(buses.Falls, buses.Grains))
        assert.ok(!reaches(buses.Falls, buses.Synth))
        assert.ok(!started.some(n => reaches(n, buses.Grains)), 'Unprompted wet source')
        for (const { curve } of nodes) {
          if (!curve) continue
          const zero = (curve.length - 1) / 2
          assert.ok(Math.abs(curve[Math.floor(zero)] + curve[Math.ceil(zero)]) <= 2e-7, 'Shaper added DC')
        }
        rack.update({ [id]: { ...slot, source: 'Drums' } }, 13, 110, 150)
        assert.equal(buses.Falls.outputs.size, 0)
        assert.ok(reaches(buses.Drums, buses.Grains))
      } else if (spec.kind === 'instrument') {
        const playing = started.filter(n => reaches(n, buses.Synth))
        assert.ok(playing.length || scripts.length, 'No scheduled voice reaches Synth')
        const buffers = new Set(playing.filter(n => n.kind === 'BufferSource').map(n => n.buffer))
        if (buffers.size) assert.ok(Math.max(...Array.from(buffers, peak)) > 1e-7, 'Silent voice buffers')
      } else {
        assert.equal(typeof spec.modulate, 'function')
        assert.equal(buses.Falls.outputs.size, Number(!!spec.sense))
        assert.equal(started.length, 0)
      }
    } finally {
      rack.stop()
    }
    for (const n of nodes) {
      if (strips.has(n)) assert.equal(n.outputs.size, 0, 'Strip tap left behind')
      for (const to of n.outputs) assert.ok(!strips.has(to), 'Output left connected')
      if (n.kind === 'ScriptProcessor') assert.equal(n.onaudioprocess, null)
      if (n.started && (n.loop || n.kind === 'Oscillator' || n.kind === 'ConstantSource')) {
        assert.ok(n.stopped, 'Continuous voice still running')
      }
    }
    const count = nodes.length
    rack.pulse(0, 2, 0.1, 110)
    rack.stop()
    assert.equal(nodes.length, count)
  })
}
