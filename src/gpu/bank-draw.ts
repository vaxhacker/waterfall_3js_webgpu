import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'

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

/**
 * Cache the fixed shadow spans, then draw the gaps for moving shadows.
 * Cameras also draw gaps to skip hidden banks. The caller finishes the
 * tail with its own pipeline.
 */
export function drawBankRanges(
  pass: GPURenderPassEncoder,
  spans: readonly number[] | undefined,
  draw: 'spans' | 'gaps',
) {
  if (!spans) return 0
  let first = 0
  for (let i = 0; i < spans.length; i += 2) {
    const start = spans[i]
    const end = spans[i + 1]
    if (start === undefined || end === undefined) throw new Error('Missing bank span endpoint')
    if (draw === 'spans') pass.draw(end - start, 1, start)
    else if (first < start) pass.draw(start - first, 1, first)
    first = end
  }
  return first
}
