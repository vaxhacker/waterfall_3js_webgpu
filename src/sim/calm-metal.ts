import { shareOf } from './liquid-mix'
import { airTime } from './nappe'
import { uprightness, type PictureCamera } from './scene-crop'
import type { Settings } from './settings'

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

/** How many flights the beads are behind the falling water, and what is
 * missing from its speed. The distance adds up, so a picture that changes its
 * shape changes only their speed and no bead jumps. */
export interface MetalTrail { behind: number, held: number }
export const freeMetal: MetalTrail = { behind: 0, held: 0 }

/** The flights of the beads and what is missing from the speed of the water,
 * for the shader. Subtracted here, where numbers are exact for years. The beads
 * have then never flown further than the water, and are as exact as it is. */
export const metalUniforms = (cycles: number, { behind, held }: MetalTrail) => [cycles - behind, held, 0, 0]
