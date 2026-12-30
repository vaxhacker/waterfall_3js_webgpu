import { rocksPlaced } from '@waterfallsim/studio/scene/rock-placement'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

// Use the first placed boulder from the same mesh as the shoreline.
// Its center and full width in metres, followed by the wake strength.
export type LabWake = readonly [number, number, number, number]
const off: LabWake = [0, 0, 0, 0]

export function labWake(s: Settings, terrain?: Terrain, stage = 0): LabWake {
  const amount = s.labWake ?? 0
  const rock = terrain?.rocks?.[0]
  if (!(amount > 0) || !terrain || !rock || s.freeze >= 100 || !rocksPlaced(s)) return off
  if (!(rock.top > stage && Math.min(...rock.under) < stage)) return off
  const width = rock.right - rock.left
  if (width < 4 * terrain.spacing) return off
  return [(rock.left + rock.right) / 2, rock.z, width, Math.min(1, amount)]
}

// See lab-wake.wgsl. Two compact counter-rotating corrections one width
// downstream. Local velocity gives both heading and scale, so the wake
// reverses with the current and cannot start a flow in still water.
export function wakeVelocity(x: number, z: number, vx: number, vz: number, wake: LabWake) {
  const width = wake[2]
  const dx = x - wake[0]
  const dz = z - wake[1]
  const speed2 = vx * vx + vz * vz
  if (!(width > 0 && speed2 > 1e-10) || dx * dx + dz * dz > 4.5 * width * width) return { vx, vz }
  const scale = 1 / (width * Math.sqrt(speed2))
  const across = (dx * vz - dz * vx) * scale
  const along = (dx * vx + dz * vz) * scale - 1
  const left = across + .5
  const right = across - .5
  const a = Math.max(0, 1 - along * along - left * left)
  const b = Math.max(0, 1 - along * along - right * right)
  const lateral = wake[3] * along * (a * a - b * b)
  const forward = 1 + wake[3] * (right * b * b - left * a * a)
  return { vx: vx * forward + vz * lateral, vz: vz * forward - vx * lateral }
}
