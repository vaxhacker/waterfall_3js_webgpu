import assert from 'node:assert/strict'
import { SliceClock } from './clock.mjs'

for (const length of [1, 7, 96, 1009, 48001, 2 ** 40 - 1, 2 ** 40]) {
  const period = BigInt(length)
  let steps = 8
  const clock = new SliceClock(length, steps)

  // Integrate the active rate over each elapsed interval. Keep the full
  // numerator, even when the product of frame and step count exceeds 53 bits.
  let accumulated = 0n, last = 0
  const continuous = frame => accumulated + BigInt(frame - last) * BigInt(steps)

  function check(frame, repeats) {
    const ticks = BigInt(frame) * BigInt(steps)
    const step = 1 + Number(ticks / period % BigInt(steps))
    const repeatPhase = Number(ticks * BigInt(repeats) % period) / length
    const quarters = repeats % 5
    const gate = quarters / 4
    const held = 1 + (repeats - 1) % steps

    function expect(options, sourceStep, laneStep, numerator) {
      const remainder = numerator % period
      assert.deepEqual(clock.read(frame, { ...options, repeats, gate }), {
        step, sourceStep, laneStep, repeatPhase,
        phase: Number(remainder) / length,
        open: 4n * remainder < BigInt(quarters) * period,
      }, JSON.stringify({ length, frame, steps, repeats, ...options }))
    }

    expect({ link: true }, step, step, ticks)
    expect({ held }, held, step, ticks)
    expect({ held, link: true, relock: true }, held, held, ticks)
    expect({ held, link: true }, held, held, continuous(frame))
  }

  function edit(frame, next) {
    clock.queueSteps(next === 2 ? 32 : 2)
    clock.queueSteps(next)
    check(frame, 32)
    clock.pulse(frame)
    accumulated = continuous(frame)
    last = frame
    steps = next
    check(frame, 32)
  }

  // Visit every rate in a nonmonotonic order and straddle both wrap and step edges.
  for (let i = 0; i < 32; i++) {
    const start = 3 * i * length
    edit(start + Math.floor(i * length / 32), 2 + (13 * i) % 31)
    const wrap = start + length
    clock.pulse(wrap - 1) // No pending edit.
    for (const edge of [wrap, wrap + Math.ceil(length / steps)]) {
      for (const delta of [-1, 0, 1]) check(edge + delta, i + 1)
    }
  }

  const end = Number.MAX_SAFE_INTEGER
  edit(end - 1, 31)
  edit(end - 1, 32)
  check(end, 32)
}
