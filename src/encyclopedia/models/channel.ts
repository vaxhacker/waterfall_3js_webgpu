import { gravity } from '@waterfallsim/studio/encyclopedia/models/falling'

// A river in a plain rectangular bed, and the sheet that leaves its edge.

/** Q = width × depth × speed, in cubic meters a second. */
export const discharge = (width: number, depth: number, speed: number) => width * depth * speed
/** Above 1 the river outruns its own waves and nothing can travel up it. */
export const froude = (speed: number, depth: number) => speed / Math.sqrt(gravity * depth)
/** Depth at which a flow per meter of width carries the least energy. A
 * calm river passes through it just before the edge: (q²/g)^⅓. */
export const criticalDepth = (perMeter: number) => Math.cbrt(perMeter ** 2 / gravity)
/** End-depth ratio for a rectangular free overfall, after Rouse (1936). */
const endDepthRatio = 0.715
export const brinkDepth = (perMeter: number) => endDepthRatio * criticalDepth(perMeter)
/** Inverse of brinkDepth, flow per meter of wet width. */
export const brinkFlow = (depth: number) => Math.sqrt(gravity * (depth / endDepthRatio) ** 3)
export const brinkSpeed = (perMeter: number) => perMeter / brinkDepth(perMeter)
/** How far out the sheet lands, leaving level and falling freely. */
export const reach = (speed: number, height: number) => speed * Math.sqrt((2 * height) / gravity)
/** Edge of a cube that holds a volume. */
export const cubeEdge = (volume: number) => Math.cbrt(volume)
