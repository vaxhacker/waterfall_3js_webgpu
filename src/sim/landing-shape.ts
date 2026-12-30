import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { gorgeImpact } from '@waterfallsim/studio/scene/gorge-flow'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { slideLanding } from '@waterfallsim/studio/scene/slide-flow'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { besideFalls } from '@waterfallsim/studio/scene/side-springs'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { jetReach } from '@waterfallsim/studio/scene/nappe'
import { syrupDraw } from '@waterfallsim/studio/scene/syrup'

// Reduced form of sculptFall at the pool. For a twisted jet, rotate
// the impact axes and compress the span with the same bounded z travel.
export function landingShape(s: Settings, shape = designerUniforms(s)) {
  if (slides(s)) return slideLanding(s)
  if (hasGorge(s)) {
    // The lower fall lands here at any flow. The last number stays above 0,
    // which would mean water that runs down a slide.
    const [half, step] = gorgeImpact(s)
    return [half, 0, 0, step, 1, 0, s.impactWidth, 0.0001] as const
  }
  const mix = shape[0]
  const turn = shape[6] * Math.PI * 2
  // Blending the two direction vectors also changes width. For weight m and turn
  // θ, the squared length is 1 − 4m(1−m)sin²(θ/2). A half turn at m = ½ cancels
  // the span and leaves no direction to normalize.
  const dx = 1 + mix * (Math.cos(turn) - 1)
  const dz = mix * Math.sin(turn)
  const length = Math.hypot(dx, dz)
  const scale = 1 + (Math.min(2.5, shape[1]) - 1) * mix
  const reach = jetReach(s) * (1 - 0.48 * Math.sqrt(s.freeze / 100))
  const draw = syrupDraw(s, reach * (1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5)))
  const half = (s.riverEnabled ? 1.95 : 1.815) * s.lip * (0.94 + s.fallSpread) * scale * draw
  return [
    half * length,
    shape[12] * mix,
    shape[13] * mix,
    shape[14] * mix,
    length < 0.001 ? 1 : dx / length,
    length < 0.001 ? 0 : dz / length,
    s.impactWidth,
    reach,
  ] as const
}
export function primaryOnly(s: Settings, shape = designerUniforms(s)) {
  return shape[0] * shape[11] >= 0.87 || !besideFalls(s)
}
