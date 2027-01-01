import assert from 'node:assert/strict'
import { test } from 'node:test'
import { studio } from './moving-graph.mjs'
import { modules, rate } from './music-dsp.mjs'

const { graph, eq, dynamic, spectral } = await modules({
  graph: '@waterfallsim/sdk/audio/eq/graph',
  eq: '@waterfallsim/sdk/audio/eq/bands',
  dynamic: '@waterfallsim/sdk/audio/dynamic-eq',
  spectral: '@waterfallsim/sdk/audio/spectral-eq',
})

const base = {
  ...eq.outputEQDefaults, audioEqMode: 1, audioEqCRange: -6, audioEqSideCRange: -6,
  audioEqCSpectral: 1, audioEqSideCSpectral: 1, audioEqCThreshold: 0, audioEqSideCThreshold: 0,
}
const left = .125, right = -.0625
const mid = (left + right) / 2, side = (left - right) / 2

async function live(t, settings, solo) {
  const original = globalThis.AudioWorkletNode
  // Double any audio leaking through the static bank so the test also
  // catches a surviving ear or a failed worklet playing a second copy.
  const { ctx, created, play } = studio(rate, () => [2, 0, 0, 0, 0])
  delete ctx.startRendering
  const path = graph.createEqualizer(ctx, 'audio')
  t.after(() => {
    path.disconnect()
    if (original) globalThis.AudioWorkletNode = original
    else delete globalThis.AudioWorkletNode
  })
  if (solo !== undefined) path.scope.monitor({ lane: solo })
  path.update(settings)
  await path.ready
  const listen = (n = 4096) => play(path.input, path.output, [left, right].map(v => new Float32Array(n).fill(v)))
  listen()
  return { path, created, listen, delay: Math.round(path.seconds * rate) }
}

function check(sound, frame, l, r) {
  for (const [i, expected] of [l, r].entries()) {
    const got = sound[i][frame]
    assert.ok(Math.abs(got - expected) < 1e-6, [frame, i, got, expected].join(' '))
  }
}

for (const delayed of [0, 1]) for (const [mode, width, solo, trim] of [
  [1, 0, undefined, -24], [1, 160, undefined, 12], [1, 160, 1, 12], [1, 100, 0, -24], [2, 100, 0, 12], [2, 100, 1, -24],
]) {
  const label = [delayed ? 'spectral' : 'dynamic', eq.eqModes[mode], 'width', width, 'solo', solo ?? 'off', trim, 'dB'].join(' ')
  test('losing a lane preserves the wet mix for ' + label, async t => {
    const settings = { ...base, audioEqMode: mode, audioEqMix: 40, audioEqTrim: trim, audioEqWidth: width,
      audioEqCSpectral: delayed, audioEqSideCSpectral: delayed, audioEqFGain: 24, audioEqSideFGain: 24 }
    const { created, listen, delay } = await live(t, settings, solo)
    assert.equal(!!delay, !!delayed)
    const node = created.findLast(n => n.name === (delayed ? spectral.spectralProcessor : dynamic.dynamicProcessor))
    node.closed = true
    node.onprocessorerror()
    const sound = listen()
    const gain = 10 ** (trim / 20), dry = solo === undefined ? .6 : 0, wet = solo === undefined ? .4 * gain : Math.min(1, gain)
    const a = solo === 1 ? 0 : mode === 1 ? mid : left
    const b = solo === 0 ? 0 : mode === 1 ? side * width / 100 : right
    check(sound, 3072, dry * left + wet * (mode === 1 ? a + b : a), dry * right + wet * (mode === 1 ? a - b : b))
  })
}

test('an EQ failure leaves future Mix, Trim and Width changes on the delayed clock', async t => {
  const settings = { ...base, audioEqTrim: -24, audioEqWidth: 0 }
  const { path, created, listen, delay } = await live(t, settings)
  assert.ok(delay > 256)
  const node = created.find(n => n.name === spectral.spectralProcessor)
  path.update({ ...settings, audioEqMix: 40, audioEqTrim: 12, audioEqWidth: 160 })
  node.closed = true
  node.onprocessorerror()
  const sound = listen(delay * 2)
  const before = mid * 10 ** (-24 / 20), wet = .4 * 10 ** (12 / 20)
  check(sound, delay - 128, before, before)
  check(sound, delay + 128, .6 * left + wet * (mid + side * 1.6), .6 * right + wet * (mid - side * 1.6))
})

test('a caught fault never doubles a lane or forces a retry on every frame, and bypass revokes the retry', async t => {
  const settings = { ...base, audioEqWidth: 0, audioEqTrim: -24 }
  const { path, created, listen } = await live(t, settings)
  const node = created.find(n => n.name === spectral.spectralProcessor)
  const stale = node.onprocessorerror, count = created.length
  node.processor.eq.process = () => { throw Error('injected spectral fault') }
  const before = mid * 10 ** (-24 / 20)
  check(listen(), 3072, before, before)
  for (let i = 0; i < 10; i++) path.update({ ...settings })
  assert.equal(created.length, count)
  path.update(settings, true)
  assert.ok(created.length > count)
  path.update({ ...settings, audioEqBypass: 1 })
  stale()
  assert.equal(path.seconds, 0)
  check(listen(8192), 8064, left, right)
  assert.ok(created.every(worker => worker.sent.includes('close')))
})

test('old and warming filter banks both recover if their shared spectral processor stops', async t => {
  const settings = { ...base, audioEqEngine: 1, audioEqFGain: 1, audioEqWidth: 0, audioEqTrim: -24 }
  const { created, path, listen } = await live(t, settings)
  const processors = () => created.filter(n => n.name === spectral.spectralProcessor)
  const pair = processors()
  assert.equal(pair.length, 2)
  const wires = path.output.edges.length
  path.update({ ...settings, audioEqFGain: 1.2 })
  assert.equal(path.output.edges.length, wires + 1)
  assert.equal(processors().length, pair.length)
  pair[0].closed = true
  pair[0].onprocessorerror()
  const sound = listen(16384), expected = mid * 10 ** (-24 / 20)
  check(sound, 128, expected, expected)
  check(sound, 16256, expected, expected)
  assert.equal(path.output.edges.length, wires)
})
