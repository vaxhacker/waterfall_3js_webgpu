import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { inBlocks } from '@waterfallsim/studio/scene/long-clock'
import { airTime } from '@waterfallsim/studio/scene/nappe'
import { uprightness, type PictureCamera } from '@waterfallsim/studio/scene/scene-crop'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Beads of liquid metal that may pass one spot in a second on an upright
 * picture. Bright beads between dark gaps make whole parts of a phone flicker
 * when they come faster. */
const calm = 2.6
/** The beads that pass in one flight of the falling water, on average over the
 * threads. See silverWidth in silver.wgsl. */
const beads = 1.18 * 6.57

/** How fast the beads in liquid metal move, as a share of the speed of the
 * falls. It is a cap and not a factor, so a faster fall never has slower beads.
 * A picture at least as wide as it is high keeps them as fast as the falls. */
export function metalPace(camera: PictureCamera, s: Settings) {
  const upright = uprightness(camera)
  if (!upright) return 1
  // Those in a mixture stand out less.
  const passing = beads * Math.abs(s.fallDirection) / airTime(s) * s.timeScale * shareOf(s, 'Liquid metal')
  return 1 - upright * Math.max(0, 1 - calm / passing)
}

/** How far the beads are behind the falling water, in flights and in seconds,
 * and what is missing from its speed. The distance adds up, so a picture that
 * changes its shape changes only their speed and no bead jumps. The seconds add
 * up on their own, or a change of gravity would move all of them at once. */
export interface MetalTrail { behind: number, late: number, held: number }
export const freeMetal: MetalTrail = { behind: 0, late: 0, held: 0 }

/** The flights of the beads, what is missing from the speed of the water, and
 * the seconds of the beads, for the shader. The curtain that they hang in sways
 * with them. Subtracted here, where numbers are exact for years. The beads have
 * then never flown further than the water, and are as exact as it is. */
export function metalUniforms(cycles: number, seconds: number, { behind, late, held }: MetalTrail) {
  const [flights, whole] = inBlocks(cycles - behind), [over, blocks] = inBlocks(seconds - late)
  return [flights, held, over, 0, whole, blocks]
}
