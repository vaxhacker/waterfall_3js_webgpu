import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/audio-nodes.ts'],
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const { audioNodes, stereoAnalysers } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('a silent layer leaves the graph only after its fade, and returns at once', () => {
  const ctx = { currentTime: 0 }, cords = new Set(), sink = {}
  const from = { connect: to => cords.add(to), disconnect: to => cords.delete(to) }
  const heard = audioNodes(ctx).layer([from, sink])
  heard(false)
  assert.equal(cords.size, 0, 'a layer that starts silent never joins')
  heard(true)
  assert.ok(cords.has(sink))
  heard(false)
  ctx.currentTime = 0.4
  heard(false)
  assert.ok(cords.has(sink), 'the fade is still sounding')
  heard(true)
  ctx.currentTime = 0.8
  heard(false)
  assert.ok(cords.has(sink), 'coming back restarts the wait')
  ctx.currentTime = 1.3
  heard(false)
  assert.equal(cords.size, 0)
  heard(true)
  assert.ok(cords.has(sink))
})

test('a slow sweep updates once per block, and only where asked', () => {
  const node = { frequency: { automationRate: 'a-rate' }, detune: { automationRate: 'a-rate' } }
  assert.equal(audioNodes({}).slowly(node, 'detune'), node)
  assert.deepEqual([node.frequency.automationRate, node.detune.automationRate], ['a-rate', 'k-rate'])
})

test('a scene reads its levels with the analysers of one that has gone', () => {
  const made = [], cord = () => ({ connect() {}, disconnect() {} })
  const ctx = {
    sampleRate: 48000, createChannelSplitter: cord,
    createAnalyser: () => { const meter = { smoothingTimeConstant: 0.8 }; made.push(meter); return meter },
  }
  const first = stereoAnalysers(ctx, cord()), second = stereoAnalysers(ctx, cord(), 0.16)
  assert.equal(new Set([...first.meters, ...second.meters]).size, 4, 'nobody shares one that is in use')
  second.meters[0].smoothingTimeConstant = 0
  second.disconnect()
  second.disconnect()
  const third = stereoAnalysers(ctx, cord()), fourth = stereoAnalysers(ctx, cord())
  assert.equal(new Set([...first.meters, ...third.meters, ...fourth.meters]).size, 6)
  assert.ok(third.meters.every(meter => meter.fftSize === 2048 && meter.smoothingTimeConstant === 0.8))
  assert.equal(made.length, 6)
})
