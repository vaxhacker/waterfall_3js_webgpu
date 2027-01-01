import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { defaults } from './music-dsp.mjs'

// Load the same two devices with and without Wasm. Count real calls to the
// shared FFT so silently selecting the JS path cannot pass a cache test.
const manifest = dir => JSON.parse(readFileSync(dir + '/package.json', 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { prepareFourier } from '@waterfallsim/sdk/audio/fourier'
      export * as trail from '@waterfallmusic/sdk/constellation/trailglass'
      export * as stack from '@waterfallmusic/sdk/constellation/stackshack'
    `,
  },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'iife', globalName: 'attacks',
})
const load = new Function('WebAssembly', outputFiles[0].text + '\nreturn attacks')
let calls = 0
const backend = Object.create(WebAssembly)
// Keep this timing-independent even if the compiler thread is busy long
// enough for the optional preparation deadline to select the JS path.
backend.compile = async bytes => new WebAssembly.Module(bytes)
backend.Instance = class {
  constructor(module, imports) {
    const instance = new WebAssembly.Instance(module, imports)
    const { fft } = instance.exports
    if (!fft) return instance
    this.exports = { ...instance.exports, fft(...args) { calls++; return fft(...args) } }
  }
}
const fast = load(backend)
const plain = load(undefined)
await Promise.all([fast.prepareFourier(), plain.prepareFourier()])

// Record the samples and automation at the point Web Audio takes ownership.
function host(create) {
  const curves = []
  const param = () => ({
    value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {},
    setValueCurveAtTime(values, time, duration) { curves.push({ values, time, duration }) },
  })
  let start
  const node = () => ({
    gain: param(), frequency: param(), Q: param(), pan: param(),
    connect: next => next, disconnect() {}, stop() {},
    start(time) { start = { time, channels: this.buffer.channels } },
  })
  const ctx = {
    sampleRate: 48000, currentTime: 0,
    createBuffer(count, length, rate) {
      const channels = Array.from({ length: count }, () => new Float32Array(length))
      return { channels, duration: length / rate, getChannelData: i => channels[i] }
    },
    createBufferSource: node, createWaveShaper: node, createStereoPanner: node,
    createBiquadFilter: node, createGain: node,
  }
  const voice = create(ctx, node())
  return {
    close: () => voice.close(),
    strike(p, time, root, bpm = 120) {
      curves.length = 0
      start = undefined
      ctx.currentTime = time - .005
      voice.update(p, root, bpm)
      const frame = { root, time, step: 0, seconds: 15 / bpm }
      if (voice.noteOn) voice.noteOn(p, 60, 110, frame)
      else voice.trigger(p, frame, 60, 110)
      assert.equal(start?.time, time)
      return { ...start, curves: curves.slice() }
    },
  }
}

function edits(device, patch, root) {
  const live = host(fast[device].device.create)
  let time = 0
  return {
    close: live.close,
    play(edit, needsFFT, hz = root, bpm = 120) {
      Object.assign(patch, edit)
      time++
      const before = calls
      const hit = live.strike(patch, time, hz, bpm)
      assert.equal(calls > before, needsFFT, JSON.stringify(edit))
      const fresh = host(plain[device].device.create)
      assert.deepEqual(hit, fresh.strike(patch, time, hz, bpm))
      fresh.close()
      return hit
    },
  }
}

test('Trail Glass reuses a scan through filter and pan gestures and retraces edited X positions', () => {
  const { trail } = fast
  const points = [{ x: .03, y: .2 }, { x: .21, y: .7 }, { x: .14, y: .4 }]
  const draw = (x, y) => trail.writeTrail(1, [...points, { x, y }])
  const p = { ...defaults(trail.device), sourceCard: 0, mode1: 1, direction1: 0, duration1: 1, solo: 1 }
  const { play, close } = edits('trail', p, 131)
  const first = play(draw(.25, .4), true)
  assert.ok(first.channels[0].some(x => Math.abs(x) > .001))
  const height = play(draw(.25, .8), false)
  assert.equal(height.channels, first.channels)
  assert.notDeepEqual(height.curves[0].values, first.curves[0].values)
  const pan = play({ axis1: 1 }, false)
  const lower = play(draw(.25, .1), false)
  assert.equal(lower.channels, first.channels)
  assert.notDeepEqual(lower.curves[2].values, pan.curves[2].values)
  const moved = play(draw(.28, .1), true)
  assert.notDeepEqual(moved.channels, first.channels)
  play({ direction1: 1 }, true)
  play({ pitch1: -3 }, true)
  play({ offset1: 15 }, true)
  play({ sourceCard: 1 }, true)
  play({}, true, 147)
  play({}, true, 147, 140)
  const grain = play({ mode1: 0 }, false)
  assert.equal(play(draw(.28, .9), false).channels, grain.channels)
  assert.notEqual(play({ grain1: 120 }, false).channels, grain.channels)
  close()
})

test('Stack Shack refilters each layer from its original pass and leaves earlier hits intact', () => {
  const p = { ...defaults(fast.stack.device), gate: 80, release: 40 }
  for (const i of fast.stack.layers) {
    p['sample' + i] = i
    p['formant' + i] = i % 2 ? -5 : 6
  }
  const { play, close } = edits('stack', p, 110)
  const hit = play({}, true)
  const old = hit.channels.map(channel => channel.slice())
  assert.ok(old.every(channel => channel.some(x => Math.abs(x) > .001)))
  assert.equal(play({}, false).channels, hit.channels)
  const changed = play({ cutoff0: 24, cutoff1: 80, cutoff2: 47, cutoff3: 31 }, false)
  assert.notDeepEqual(changed.channels, old)
  play({ q0: 2.5 }, false)
  play({ filter0: 3 }, false)
  play({ filter0: 1 }, false)
  play({ pan0: -82, left1: 1, balance3: 93 }, false)
  play({ mute1: 1, sample1: 2 }, false)
  play({ mute1: 0 }, true)
  for (const change of [
    { sample0: 4 }, { pitch0: -2 }, { speed0: 85 }, { stretch0: 1 }, { start0: 12 },
    { reverse0: 1 }, { formant0: -7 }, { delay0: 4 }, { gate: 60 }, { release: 52 },
  ]) play(change, true)
  play({}, true, 123)
  play({ formant0: 0 }, false, 123)
  play({ filter0: 2 }, false, 123)
  assert.deepEqual(hit.channels, old)
  close()
})

test('Stack Shack bounds the four retained passes and matches an uncached render at maximum length', () => {
  const { stack } = fast
  const p = { ...defaults(stack.device), gate: 1000, release: 500 }
  const cache = []
  for (const i of stack.layers) {
    p['sample' + i] = i
    p['delay' + i] = 0
  }
  for (const pitch of [0, 1, -2]) {
    p.pitch0 = pitch
    assert.deepEqual(stack.renderStack(p, 110, cache), plain.stack.renderStack(p))
    assert.equal(cache.length, 4)
    for (const layer of cache) {
      assert.equal(layer.prepared.source.length, 48001)
      assert.notEqual(layer.data.buffer, layer.prepared.source.buffer)
    }
  }
})
