import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'

export type EchoView = 'Plan' | 'Height'

/** Orthographic views of the same reflection points used by the six delay
 * heads. Fit an outside listener too, keeping both axes in metres. */
export function echoProjection(area: AreaResponse, view: EchoView, width = 308, height = 152) {
  const horizontal = view === 'Plan' ? 0 : 2
  const vertical = view === 'Plan' ? 2 : 1
  const sign = view === 'Plan' ? 1 : -1
  const [min, max] = area.bounds
  const lo = (j: number) => Math.min(min[j]!, area.listener[j]!, area.source[j]!)
  const hi = (j: number) => Math.max(max[j]!, area.listener[j]!, area.source[j]!)
  const w = hi(horizontal) - lo(horizontal),
    h = hi(vertical) - lo(vertical)
  // Fit both the room and its two endpoints with 14 pixels on each side. A single
  // pixels-per-metre scale for both axes preserves angles even when the listener
  // stands outside the room.
  const factor = Math.min((width - 28) / Math.max(0.1, w), (height - 28) / Math.max(0.1, h))
  const point = (v: AreaResponse['source']) =>
    [
      width / 2 + (v[horizontal] - lo(horizontal) - w / 2) * factor,
      height / 2 + sign * (v[vertical] - lo(vertical) - h / 2) * factor,
    ] as const
  const [left, y] = point(min),
    [right, bottom] = point(max)
  return {
    frame: { x: left, y: Math.min(y, bottom), width: right - left, height: Math.abs(bottom - y) },
    source: point(area.source),
    listener: point(area.listener),
    hits: area.taps.map((tap) => point(tap.point)),
    factor,
  }
}
