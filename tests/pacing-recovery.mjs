import { test } from 'node:test'
import assert from 'node:assert/strict'

/** Allow a rare 130ms timestamp, e.g. command compilation, among 5ms
 * steady frames. Fences still retire on the original monitor cadence. */
export function checkRecovery(FramePacer) {
  const run = (startup, second, frequency = 12) => {
    const pace = new FramePacer()
    let time = 0
    let cost = startup
    let done = 0
    const events = []
    let sequence = 0
    const frames = []
    for (let frame = 0; frame < 240 * 8; frame++) {
      time = (frame * 1000) / 120
      while (events.length && events[0].done <= time) {
        const job = events.shift()
        pace.complete(job.id, job.done)
        if (job.measure) pace.measure(job.ms)
      }
      if (!pace.allow(time)) continue
      frames.push(time)
      const measure = sequence % frequency === 0
      if (sequence === 48) cost = second
      const id = pace.submit(time)
      done = Math.max(done, time) + cost
      events.push({ id, done, measure, ms: cost })
      cost = sequence < 48 ? 5 : second
      sequence++
    }
    const first = frames.findIndex((t) => t > startup)
    let normal = 0
    const delays = []
    for (const [i, t] of frames.entries()) {
      if (i <= first || t >= 1000) continue
      const gap = t - frames[i - 1]
      if (gap > 16.67) delays.push(gap)
      else normal++
    }
    return {
      normal,
      slow: delays.length,
      largest: Math.max(0, ...delays),
      firstHalf: frames.filter((t) => t < 1000).length,
    }
  }
  test('one lazy pipeline cannot drag fast frames down for several seconds', () => {
    const stats = run(135, 5)
    assert.ok(stats.normal >= 81 && stats.largest < 52, JSON.stringify(stats))
  })
  test('one bad timestamp does not lock a healthy queue to 10 Hz', () => {
    const pace = new FramePacer()
    for (let i = 0; i < 15; i++) pace.measure(5)
    pace.measure(143)
    assert.ok(tempo(pace) > 91, JSON.stringify({ interval: pace.interval }))
    pace.measure(128)
    pace.measure(130)
    assert.ok(tempo(pace) < 17)
    pace.measure(7)
    pace.measure(6)
    assert.ok(tempo(pace) > 55)
  })
  function tempo(pace) {
    return 1000 / pace.interval
  }
}
