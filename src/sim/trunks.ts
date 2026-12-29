import { Vector3 } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'

/** A trunk at the height of the eye, as round as it is wide there. */
export interface Trunk { x: number; z: number; radius: number }
/** The trunks near an eye. */
export type Trunks = (s: Settings, eye: Readonly<Vector3>) => readonly Trunk[]

/** Metres before the bark in which the eye begins to give way. */
const soft = .8

/** Lead an eye around every trunk that it would be in. Where it goes depends on
 * nothing but where it was, so a picture that is drawn again is the same, and
 * the eye glides along the bark as it is dragged through. */
export function aroundTrunks(eye: Vector3, target: Readonly<Vector3>, trunks: readonly Trunk[]) {
  // Two that stand close together pass it on to each other.
  for (let round = 0; round < 6; round++) for (const trunk of trunks) aside(eye, target, trunk)
}

function aside(eye: Vector3, target: Readonly<Vector3>, { x, z, radius }: Trunk) {
  if (Math.hypot(eye.x - x, eye.z - z) >= radius + soft) return
  // Everything moves away from one point, and only there it cannot be smooth. It lies near the
  // back of the trunk, so that the eye nearly always comes around the front and still sees the falls.
  const far = Math.hypot(x - target.x, z - target.z) || 1, back = Math.min(.7, far / radius / 3) * radius
  const bx = back * (x - target.x) / far, bz = back * (z - target.z) / far
  const dx = eye.x - x - bx, dz = eye.z - z - bz, away = Math.hypot(dx, dz)
  const ux = away ? dx / away : -bx / back, uz = away ? dz / away : -bz / back
  const along = bx * ux + bz * uz, edge = Math.sqrt(along * along + radius * radius - back * back) - along
  const ease = Math.min(soft, edge), over = away - edge
  if (over >= ease) return
  const out = edge + (over > -ease ? (over + ease) ** 2 / (4 * ease) : 0)
  eye.x = x + bx + ux * out
  eye.z = z + bz + uz * out
}

/** Seconds in which the eye follows when its way around a trunk changes sides. */
const glide = .16

/** The way of one camera through a grove. */
export class BesideTrunks {
  private readonly goal = new Vector3()
  private readonly shift = new Vector3()
  private readonly last = new Vector3(NaN)
  private elapsed = 0
  /** Whether the eye is still on its way. */
  advance(dt: number) {
    this.elapsed += dt
    return this.shift.distanceToSquared(this.goal) > 1e-6
  }
  /** Move the eye out of the trunks, and not into the bank beside them. */
  lead(eye: Vector3, target: Readonly<Vector3>, trunks: readonly Trunk[], ground: Pick<Terrain, 'sightHeight'> | undefined) {
    const { goal, shift, last, elapsed } = this, start = eye.clone()
    aroundTrunks(eye, target, trunks)
    const aside = Math.min(1, 2 * Math.hypot(eye.x - start.x, eye.z - start.z))
    if (aside && ground) eye.y += aside * Math.max(0, ground.sightHeight(eye.x, eye.z) + .4 - eye.y)
    goal.subVectors(eye, start)
    this.elapsed = 0
    // A picture that no time has led up to is where it should be at once. One that is drawn twice stays.
    if (elapsed && !Number.isNaN(last.x)) shift.lerp(goal, 1 - Math.exp(-elapsed / glide))
    else if (!goal.equals(last)) shift.copy(goal)
    if (shift.distanceToSquared(goal) < 1e-6) shift.copy(goal)
    last.copy(goal)
    eye.addVectors(start, shift)
  }
}
