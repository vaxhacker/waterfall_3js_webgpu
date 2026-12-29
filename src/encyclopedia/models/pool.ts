import { freeSpeed, gravity } from '@waterfallsim/studio/encyclopedia/models/falling'

// A flat sheet of water diving into a deep pool. It is treated as a jet
// from a slot: a core that keeps its speed for 5.2 thicknesses, then a
// steady loss as it drags the pool along (Albertson and others 1950, as
// given in Reclamation's REC-ERC-80-8). Real falls arrive broken and full
// of air and slow down sooner, so these speeds are upper limits.

const coreLengths = 5.2
/** Thickness of the sheet where it strikes, from flow per meter of width. */
export const sheetThickness = (perMeter: number, height: number) => perMeter / freeSpeed(height)
export const coreDepth = (thickness: number) => coreLengths * thickness
/** Greatest speed in the jet at a depth. Momentum is kept, so once the core
 * is gone the speed falls with the square root of depth. */
export function jetSpeed(depth: number, thickness: number, entry: number) {
  return depth <= coreDepth(thickness) ? entry : entry * Math.sqrt(coreDepth(thickness) / depth)
}
const density = 2.65
/** Largest loose stone the flow can shift, m, by the Isbash relation with
 * the constant for violent flow: V = 0.86√(2g(S − 1)D). */
export const stoneMoved = (speed: number) => speed ** 2 / (0.86 ** 2 * 2 * gravity * (density - 1))

export interface Pool {
  entry: number
  thickness: number
  core: number
  bed: number
  stone: number
}
export function pool(height: number, perMeter: number, depth: number): Pool {
  const entry = freeSpeed(height)
  const thickness = sheetThickness(perMeter, height)
  const bed = jetSpeed(depth, thickness, entry)
  return { entry, thickness, core: coreDepth(thickness), bed, stone: stoneMoved(bed) }
}
/** Pool depth at which the jet can no longer shift a stone of a size. */
export function restingDepth(height: number, perMeter: number, stone: number) {
  const entry = freeSpeed(height)
  const speed = 0.86 * Math.sqrt(2 * gravity * (density - 1) * stone)
  const thickness = sheetThickness(perMeter, height)
  return speed >= entry ? 0 : coreDepth(thickness) * (entry / speed) ** 2
}
