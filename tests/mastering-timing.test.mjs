import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['audio-timing', 'converter-kernel', 'insert-design', 'insert']
      .map(name => `export * from './src/sim/${name}'`).join('\n'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', minify: true,
})
const { mixTiming, rackSeconds, deviceKeys, immediate, delayBank, localPatch, channelIds, converterDelay, createInsert } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('all strips reserve the active EQ kernel exactly once and release it on bypass or removal', () => {
  for (const id of channelIds) {
    const stage = id === 'TapeA' || id === 'TapeB' ? 'returns' : 'sources'
    const patch = localPatch(id, { audioEqEngine: 4 })
    for (const [rate, frames] of [[16000, 8192], [44100, 8192], [48000, 8192], [96000, 16384], [192000, 32768]]) {
      assert.equal(mixTiming(patch, immediate, rate)[stage], frames / rate, id)
    }
    for (const change of [{ audioEqMix: 0 }, { audioEqBypass: 1 }, { audioEqEngine: 1 }, { audioEqEngine: 0 }])
      assert.equal(mixTiming({ ...patch, ...localPatch(id, change) }), immediate, id)
    assert.equal(mixTiming({ ...patch, effectChains: { [id]: [] } }), immediate, id)
    const doubled = localPatch(id, { audioEqEngine: 1, audioEqOversample: 1 })
    assert.equal(mixTiming(doubled)[stage], 64 / 48000, id)
  }
  assert.equal(mixTiming({ audioEqEngine: 4 }), immediate, 'shared Master is downstream')
})

test('series waits add, parallel waits take a maximum and a retiring deck sets the floor', () => {
  const score = {
    ...localPatch('Falls', {
      audioEqEngine: 3, audioGlueMix: 100, audioGlueLookahead: 2,
      audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000, audioConverterClock: 0,
    }),
    ...localPatch('Drone', { audioEqEngine: 2 }),
    ...localPatch('TapeA', { audioEqEngine: 4 }),
    ...localPatch('TapeB', { audioEqEngine: 3 }),
    effectChains: { Falls: ['EQ', 'Glue', 'Converter'] },
  }
  const rate = 44100
  const timing = mixTiming(score, immediate, rate)
  assert.equal(Math.round(timing.sources * rate), 4096 + 441 + converterDelay(rate))
  assert.equal(timing.returns, 8192 / rate)
  assert.equal(mixTiming({}, timing, rate), timing)
  assert.deepEqual(mixTiming(score, immediate, rate, false), { sources: 4096 / rate, returns: 8192 / rate })
})

// A small control-thread model. It checks actual tap requests, rack timing
// and scheduled crossfades without interpreting audio samples in JavaScript.
function graph(rate) {
  const delays = [], ramps = []
  const param = () => ({
    value: 1, cancelScheduledValues() {}, setValueAtTime() {}, setTargetAtTime() {},
    linearRampToValueAtTime(value, at) { ramps.push({ value, at }) },
  })
  const node = () => ({
    context: ctx, connect(target) { return target }, disconnect() {},
  })
  const ctx = {
    sampleRate: rate, currentTime: 0, state: 'running',
    createGain: () => ({ ...node(), gain: param() }),
    createDelay(capacity) {
      const line = { ...node(), delayTime: param(), capacity }
      delays.push(line)
      return line
    },
    createBuffer: (_, frames) => ({ getChannelData: () => new Float32Array(frames) }),
    createConvolver: node,
    createConstantSource: () => ({ ...node(), offset: param(), start() {}, stop() {} }),
  }
  ctx.destination = node()
  return { ctx, delays, ramps, node }
}

test('long alignment taps finish filling before their fade, including a shorter residual', () => {
  const { ctx, delays, ramps, node } = graph(44100)
  const bank = delayBank(node())
  bank.move(0)
  ctx.currentTime = 1
  const stage = 8192 / ctx.sampleRate
  bank.move(stage)
  assert.ok(delays[0].capacity >= stage)
  assert.equal(delays[0].delayTime.value, stage)
  assert.ok(ramps.find(p => p.value === 1).at >= 1 + stage)
  ctx.currentTime = 2
  ramps.length = 0
  bank.move(.01, stage)
  assert.ok(ramps.find(p => p.value === 1).at >= 2 + stage)
  bank.close()
})

test('native rack subtracts its own EQ from sibling time with and without a Glue slot', () => {
  for (const order of [['EQ'], ['EQ', 'Glue'], ['Glue', 'EQ']]) {
    const { ctx, node } = graph(48000)
    const rack = createInsert('Falls', node(), ctx.destination)
    const patch = { ...localPatch('Falls', { audioEqEngine: 2 }), effectChains: { Falls: order } }
    rack.update(patch, 8192 / ctx.sampleRate)
    assert.equal(Math.round(rack.seconds * ctx.sampleRate), 8192)
    rack.align(4096 / ctx.sampleRate)
    assert.equal(Math.round(rack.seconds * ctx.sampleRate), 4096)
    rack.update({ ...patch, ...localPatch('Falls', { audioEqBypass: 1 }) }, 0)
    assert.equal(rack.seconds, 0)
    rack.close()
  }
})

test('master reports one delay and primes a replacement EQ before a live rack reorder', () => {
  const { ctx, node, ramps } = graph(48000)
  const master = createInsert('Master', node(), ctx.destination)
  const patch = { audioEqEngine: 4 }
  master.updateMaster(patch, ['EQ'])
  const seconds = 8192 / ctx.sampleRate
  assert.equal(master.seconds, seconds)
  ctx.currentTime = 1
  master.updateMaster(patch, ['Glue', 'EQ'])
  assert.equal(master.seconds, seconds)
  assert.ok(ramps.find(p => p.value === 1).at >= 1 + seconds)
  master.close()
})

test('a shared Master primes the full serial EQ, Glue and Converter delay in either order', () => {
  const s = {
    audioEqEngine: 4, audioGlueMix: 100, audioGlueLookahead: 2,
    audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000, audioConverterClock: 0,
  }
  const rate = 48000
  for (const order of [['Glue', 'EQ', 'Converter'], ['Converter', 'EQ', 'Glue']]) {
    const seconds = rackSeconds(s, deviceKeys('Master'), order, rate, true)
    assert.equal(Math.round(seconds * rate), 8192 + 480 + converterDelay(rate))
    assert.equal(rackSeconds(s, deviceKeys('Master'), order, rate, false), 8192 / rate)
  }
})
