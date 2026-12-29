import type { DeviceLimits } from '@waterfallsim/studio/scene/device-budget'

export const materialSides = [2048, 1024, 512] as const
export type MaterialSide = (typeof materialSides)[number]

/** Use input capabilities and physical screen layout. A small studio window
 * or split-screen desktop should not change the texture allocation. */
export function touchScreen(width: number, height: number, coarse: boolean, hover: boolean) {
  const shortEdge = Math.min(width, height)
  return coarse && shortEdge > 0 && (shortEdge <= 600 || (!hover && shortEdge <= 1024))
}

/** Select before the first upload. An explicitly saved Unrestricted profile
 * lets a tablet opt into the full desktop texture set at its next start. */
export function materialSide(touch: boolean, limits?: DeviceLimits, dynamicHardware = false): MaterialSide {
  // A hardware adapter can climb back to full resolution during the session.
  if (dynamicHardware) return touch ? 1024 : 2048
  if (limits?.edge && limits.edge <= 960) return 512
  if (limits?.quality === 'Low') return 1024
  if (limits?.quality === 'Ultra' && !limits.edge) return 2048
  return touch ? 1024 : 2048
}
