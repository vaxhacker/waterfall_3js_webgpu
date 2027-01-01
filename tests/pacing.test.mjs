import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import './frame-log.test.mjs'
import { checkRecovery } from './pacing-recovery.mjs'

const bundle = await build({
  entryPoints: ['packages/waterfall-core/src/sim/frame-pacing.ts'],
  bundle: true,
  write: false,
  format: 'esm',
})
const { FramePacer } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`
)

checkRecovery(FramePacer)

// Deterministic rAF, queue and batched promise model. This tests scheduling,
// not the rendering speed of a particular graphics card.
function replay(ms, poll = 100, timestamps = true, hz = 120) {
  const pacer = new FramePacer()
  let done = 0
  const events = []
  let peak = 0
  const frames = []
  for (let i = 0; i <= 12 * hz; i++) {
    const time = (i * 1000) / hz
    while (events.length && events[0].reported <= time + 0.001) {
      const frame = events.shift()
      pacer.complete(frame.id, frame.reported)
      if (timestamps && frame.id % 5 === 1) pacer.measure(ms)
    }
    if (!pacer.allow(time, i > hz / 6)) continue
    done = Math.max(time, done) + ms
    events.push({ id: pacer.submit(time), reported: Math.ceil(done / poll) * poll })
    if (time >= 4000) {
      frames.push(time)
      peak = Math.max(peak, done - time)
    }
  }
  const gaps = frames.slice(1).map((time, i) => time - frames[i])
  return { fps: ((frames.length - 1) * 1000) / (frames.at(-1) - frames[0]), gap: Math.max(...gaps), peak }
}

test('100 ms completion batches do not force a 10 Hz burst for each 4K scene budget', () => {
  for (const ms of [31.54, 26.74, 24.8]) {
    const stats = replay(ms)
    assert.ok(stats.fps > (0.87 * 1000) / ms, JSON.stringify(stats))
    assert.ok(stats.gap < 51, JSON.stringify(stats))
    assert.ok(stats.peak < ms * 2.5, JSON.stringify(stats))
  }
})
test('fast graphics keep up with vsync even without timing features', () => {
  for (const hz of [60, 90, 120, 144]) {
    for (const poll of [1, 100]) {
      const stats = replay(5, poll, false, hz)
      assert.ok(stats.fps >= hz * 0.96, JSON.stringify(stats))
      assert.ok(stats.peak < 7)
    }
  }
})
test('unknown graphics time remains bounded under queue pressure', () => {
  for (const ms of [27, 50, 110]) {
    const stats = replay(ms, 100, false)
    assert.ok(stats.fps > (0.68 * 1000) / ms, JSON.stringify(stats))
    assert.ok(stats.peak < ms * 4.5, JSON.stringify(stats))
  }
})
test('blocked device, software and late notifications have bounded outstanding work', () => {
  for (const software of [true, false]) {
    const pace = new FramePacer()
    pace.software = software
    for (let t = 0; t < 5000; t += 5) if (pace.allow(t)) pace.submit(t)
    assert.ok(pace.pending <= (software ? 2 : 18))
    const n = pace.pending
    pace.complete(n, 5000)
    pace.complete(n - 1, 5002)
    assert.equal(pace.pending, 0)
    assert.ok(pace.allow(8000))
    for (const invalid of [NaN, 0, -1, Infinity, 247]) pace.measure(invalid)
    assert.equal(pace.gpuMs, 0)
  }
})
test('a long completion drought cannot trigger a burst on the first recovered callback', () => {
  const pace = new FramePacer()
  pace.measure(25)
  const accepted = []
  for (let t = 0; t < 3000; t += 8) {
    if (pace.allow(t)) accepted.push(pace.submit(t))
  }
  assert.ok(accepted.length > 1 && accepted.length <= 18)
  assert.ok(!pace.allow(3000))
  pace.complete(accepted.at(-1), 3000)
  assert.ok(pace.allow(3000))
  pace.submit(3000)
  assert.ok(!pace.allow(3008))
  assert.ok(pace.allow(3032))
})
test('alternating quick and 100 ms callbacks keep a 120 Hz view moving', () => {
  const pace = new FramePacer()
  const events = []
  let previous = 0
  let maxGap = 0
  let total = 0
  for (let i = 1; i <= 120 * 15; i++) {
    const time = (i * 1000) / 120
    const poll = time % 3000 < 1000 ? 1 : 100
    if (poll === 1 || i % 12 === 0) {
      while (events.length && events[0].done <= time) {
        const job = events.shift()
        pace.complete(job.id, time)
        if (job.id % 12 === 1) pace.measure(6)
      }
    }
    if (!pace.allow(time)) continue
    maxGap = Math.max(time - previous, maxGap)
    previous = time
    ++total
    events.push({ id: pace.submit(time), done: time + 6 })
  }
  assert.ok(total > 1770)
  assert.ok(maxGap < 17)
})

test('present a single queued software frame during boot and restore steady-state depth after reveal', () => {
  for (const software of [false, true]) {
    const pacer = new FramePacer()
    pacer.software = software
    assert.equal(pacer.capacity(false), software ? 1 : 2)
    assert.ok(pacer.allow(0, false))
    const first = pacer.submit(0)
    assert.equal(pacer.allow(17, false), !software)
    pacer.complete(first, 170)
    assert.ok(pacer.capacity(true) >= 2)
    assert.ok(pacer.allow(171, true))
  }
})
