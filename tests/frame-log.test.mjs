import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  entryPoints: ['packages/waterfall-core/src/sim/benchmark.ts'],
  bundle: true,
  write: false,
  format: 'esm',
})
const { FrameLog, summarize, traceCapacity, simScore } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`
)

function draw(log, raf, cpu = 1, start = raf) {
  const sample = { kind: 'submit', atMs: start + cpu, pending: 1, limit: 3 }
  log.push(raf, start, sample)
  return sample
}

test('a fast, 10 FPS, blocked and recovered sequence is visible without waiting for the next draw', () => {
  const log = new FrameLog()
  for (let t = 0; t < 1000; t += 10) draw(log, t)
  assert.equal(log.snapshot(1000, false).fps, 100)
  for (let t = 1000; t < 2200; t += 100) draw(log, t)
  const slow = log.snapshot(2200, false)
  assert.equal(slow.fps, 10)
  assert.equal(slow.callbackMs.p95, 100)
  assert.equal(slow.queueSkips, 0)
  for (let t = 2200; t < 3500; t += 10) log.skip(t, 3, 3)
  const blocked = log.snapshot(3500, false)
  assert.equal(blocked.fps, 0)
  assert.equal(blocked.age, 1399)
  assert.equal(blocked.queueSkips, 130)
  assert.equal(blocked.pacedSkips, 0)
  assert.equal(blocked.cpuMs.count, 112)
  assert.equal(blocked.gpuMs, null)
  assert.equal(blocked.completionMs, null)
  for (let t = 3500; t < 4500; t += 10) draw(log, t)
  const recovered = log.snapshot(4500, false)
  assert.equal(recovered.fps, 100)
  assert.equal(recovered.frameMs.max, 1400)
  assert.equal(recovered.gaps100ms, 12)
  assert.equal(log.snapshot(13000, false).fps, 0)
  assert.equal(log.snapshot(13000, true).fps, 100)
})

test('CPU, callback and queue timings stay distinct from sampled GPU duration and the v1 score clock', () => {
  const log = new FrameLog()
  const scoreFrames = []
  log.onFrame = (_, delta) => {
    if (delta > 0) scoreFrames.push(delta)
  }
  const first = draw(log, 0)
  log.skip(8, 1, 3)
  const second = draw(log, 1000 / 60, 10, 20)
  first.completionMs = 105
  first.gpuMs = 4
  assert.equal(second.frameMs, 29)
  assert.equal(second.callbackMs, 12)
  const result = summarize(log.recent())
  assert.equal(result.pacedSkips, 1)
  assert.equal(result.queueSkips, 0)
  assert.equal(result.cpuMs.mean, 5.5)
  assert.equal(result.gpuMs.count, 1)
  assert.equal(result.gpuMs.mean, 4)
  assert.equal(result.completionMs.mean, 105)
  assert.equal(result.lowFps, 1000 / 29)
  assert.equal(simScore([scoreFrames, scoreFrames, scoreFrames]), 1000)
})

test('discarded warmup and late readbacks cannot contaminate the next scene', () => {
  const log = new FrameLog()
  const warmup = draw(log, 10)
  log.drawNumber = 2
  log.clearSamples()
  assert.equal(log.drawNumber, 0)
  const measured = draw(log, 30)
  warmup.gpuMs = 90
  assert.equal(measured.frameMs, 20)
  const previous = log.recent()
  assert.equal(summarize(previous).gpuMs, null)
  log.reset()
  const next = draw(log, 800)
  measured.gpuMs = 5
  assert.equal(summarize(previous).gpuMs.mean, 5)
  assert.equal(next.frameMs, undefined)
  assert.equal(summarize(log.recent()).gpuMs, null)
})

test('intentional pauses break the timeline and preserve old data without a fictitious stall', () => {
  const log = new FrameLog()
  draw(log, 10)
  draw(log, 20)
  log.suspend()
  const resumed = draw(log, 5000)
  assert.equal(resumed.callbackMs, undefined)
  assert.equal(resumed.frameMs, undefined)
  const current = log.snapshot(5001, false)
  assert.equal(current.gaps100ms, 0)
  assert.equal(current.frameMs.count, 1)
  assert.equal(current.submissions, 3)
})

test('ring buffer keeps only the newest callbacks in chronological order', () => {
  const log = new FrameLog()
  const old = draw(log, 0)
  for (let t = 1; t <= traceCapacity + 10; t++) log.skip(t, 4, 4)
  old.gpuMs = 40
  const samples = log.recent()
  assert.equal(samples.length, traceCapacity)
  assert.equal(samples[0].atMs, 11)
  assert.equal(samples.at(-1).atMs, traceCapacity + 10)
  assert.equal(log.recent(traceCapacity + 6).length, 5)
  assert.equal(summarize(samples).gpuMs, null)
})
