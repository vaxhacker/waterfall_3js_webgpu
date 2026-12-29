import { boils } from '@waterfallsim/studio/scene/boil-away'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { lowAutoEdge } from '@waterfallsim/studio/scene/scene-size'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'

interface View {
  width: number
  height: number
  quality: QualityLevel
  miniature: boolean
  film: CameraRig['film']
  rayLevel: number
}

/** Decide on the view before sizing any texture. The pool can use the
 * screen on small Low views, except when a deformed surface or a liquid
 * needs information from outside the camera. */
export function reflectionPlan(s: Settings, view: View) {
  const { width, height, quality, miniature, film, rayLevel } = view
  // A photo advances its own frozen sequence.
  const rays = film?.plan.pathTracing ? 4 + (film.offset.pathSample ?? 0) : s.trace ? rayLevel : 0
  const needsReflection =
    shareOf(s, 'Blood') > 0 ||
    (s.model === 'Physical' && (s.reflection > 0 || shareOf(s, 'Magma') > 0 || shareOf(s, 'Mud') > 0))
  // Keep the same pool pass as a Low view scales back up to its automatic ceiling.
  const compactReflection =
    needsReflection &&
    quality === 0 &&
    Math.max(width, height) <= lowAutoEdge &&
    !film &&
    !rays &&
    !boils(s) &&
    s.space === 'Gorge' &&
    s.model === 'Physical' &&
    !shareOf(s, 'Liquid metal')

  // Suspended forms are drawn after the screen depth becomes available.
  // Keep a small mirror for their undersides even when the bank can skip it.
  const formsOnly = compactReflection && !miniature && s.orbCount >= 0.5
  const reflect = needsReflection && (!compactReflection || formsOnly)
  const survey = rays >= 3 && !miniature ? (rays >= 4 ? 192 : 128) : 0
  return { rays, reflect, compactReflection, formsOnly, survey }
}

/** A local liquid sphere can lend its filtered cube to the sheet. */
export function curtainProbeSize(survey: number, photo: boolean, quality: QualityLevel) {
  if (survey) return photo ? 256 : 128
  return quality === 2 ? 128 : 64
}
