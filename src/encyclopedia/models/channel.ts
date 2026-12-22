import { gravity } from './falling'

// A river in a plain rectangular bed, and the sheet that leaves its edge.

/** Q = width × depth × speed, in cubic metres a second. */
export const discharge = (width: number, depth: number, speed: number) => width * depth * speed
/** Above 1 the river outruns its own waves and nothing can travel up it. */
export const froude = (speed: number, depth: number) => speed / Math.sqrt(gravity * depth)
/** Depth at which a flow per metre of width carries the least energy. A
 * calm river passes through it just before the edge: (q²/g)^⅓. */
export const criticalDepth = (perMetre: number) => Math.cbrt(perMetre ** 2 / gravity)
/** Depth at the edge itself, after Rouse (1936). */
export const brinkDepth = (perMetre: number) => 0.715 * criticalDepth(perMetre)
export const brinkSpeed = (perMetre: number) => perMetre / brinkDepth(perMetre)
/** How far out the sheet lands, leaving level and falling freely. */
export const reach = (speed: number, height: number) => speed * Math.sqrt((2 * height) / gravity)
/** Edge of a cube that holds a volume. */
export const cubeEdge = (volume: number) => Math.cbrt(volume)
