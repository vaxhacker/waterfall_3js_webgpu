import type { LandscapeData } from './preparation'

// displace() collapses each hidden fan to one point. Skip only
// those whole runs. Keep firstVertex and wire coordinates intact for
// visible plants, trailing vines and the separately shaded buildings.
export function drawBankVertices(
  pass: GPURenderPassEncoder,
  hemp: LandscapeData['hemp'],
  limit: number,
  density: number,
  start = 0,
) {
  if (density < 1) {
    for (const fan of hemp) {
      if (fan.first >= limit) break
      if (fan.threshold < density) continue
      if (fan.first > start) pass.draw(fan.first - start, 1, start)
      start = fan.end
    }
  }
  if (start < limit) pass.draw(limit - start, 1, start)
}

/** Draw the spans before and between holes. Return the start of the open
 * tail so the caller can switch pipelines before drawing the rest. */
export function drawGaps(pass: GPURenderPassEncoder, hidden?: readonly number[]) {
  let first = 0
  if (hidden) {
    for (let i = 0; i < hidden.length; i += 2) {
      const stop = hidden[i]!
      if (first < stop) pass.draw(stop - first, 1, first)
      first = hidden[i + 1]!
    }
  }
  return first
}
