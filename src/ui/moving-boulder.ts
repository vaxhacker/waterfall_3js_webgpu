import type { BoulderShape } from '../sim/boulder-shapes'
import type { Boulder, RockMaterial } from '../sim/placed-rocks'
import type { Pose } from './boulder-painter'
import { clamp } from './boulder-view'

type Vec3 = [number, number, number]
/** What the bench needs to know of a boulder on its way. */
type Way = 'seat' | 'shelf'

/** One boulder: what it is, and where it is on its way to its seat. Springs
 * carry it, so whatever interrupts it starts from where it is. */
export class MovingBoulder implements Boulder, Pose {
  shape: BoulderShape
  material: RockMaterial
  turn: number
  at: Vec3 = [0, 0, 0]
  by: Vec3 = [1, 1, 1]
  yaw = 0
  cut = 0
  /** How far it leans to the side as it is carried, in radians. */
  lean = 0
  fade = 1
  /** The place it stands in or jumps to, or -1. */
  bound = -1
  going: Way = 'seat'
  /** In a jump or falling, and whether it lands hard. */
  air = false
  thump = false
  pressed = false
  private readonly speed = { at: [0, 0, 0] as Vec3, by: [0, 0, 0] as Vec3, yaw: 0, cut: 0, lean: 0 }
  private arc: { t: number; long: number; high: number; behind: number } | undefined

  constructor({ shape, material, turn }: Boulder, pose: Pose, private readonly calm: () => boolean) {
    this.shape = shape
    this.material = material
    this.turn = turn
    this.put(pose)
  }
  put({ at, by, yaw, cut }: Pose) {
    this.at = [...at]
    this.by = [...by]
    this.yaw = yaw
    this.cut = cut
  }
  get mass() { return clamp(this.by[0] / .8, .62, 1.5) }
  get jumping() { return !!this.arc }
  /** Speed to the side and up. */
  get aside() { return this.speed.at[0] }
  get rising() { return this.speed.at[1] }

  /** Springs toward a pose: `pull` is how hard, `damp` how soon it is still. */
  step(to: Pose, dt: number, pull: number, damp: number, lean = 0) {
    if (this.calm()) return this.put(to)
    const k = pull / this.mass, { speed } = this
    const go = (x: number, v: number, target: number, share: number, still: number) => {
      const next = v + (share * k * (target - x) - 2 * still * Math.sqrt(share * k) * v) * dt
      return [x + next * dt, next] as const
    }
    for (const i of [0, 1, 2] as const) {
      [this.at[i], speed.at[i]] = go(this.at[i], speed.at[i], to.at[i], 1, i === 1 ? damp : Math.max(damp, .8));
      [this.by[i], speed.by[i]] = go(this.by[i], speed.by[i], to.by[i], 1, .82)
    }
    [this.yaw, speed.yaw] = go(this.yaw, speed.yaw, to.yaw, .7, .95);
    [this.cut, speed.cut] = go(this.cut, speed.cut, to.cut, 1.2, 1);
    [this.lean, speed.lean] = go(this.lean, speed.lean, lean, 1, .5)
    this.cut = clamp(this.cut)
  }
  hop(up: number) {
    if (this.calm()) return
    this.speed.at[1] += up
    this.air = true
  }
  /** Set down from the hand. */
  slam() {
    this.air = this.thump = true
    if (!this.calm()) this.speed.at[1] = Math.min(this.speed.at[1], -2.2)
  }
  /** Shoved aside by a neighbor. */
  shove(aside: number, lean: number) {
    this.speed.at[0] += aside
    this.speed.lean += lean
  }
  jolt(up: number) { this.speed.at[1] += up }
  /** Off to another place, in a jump: higher the farther it is, and behind
   * whatever is in the hand. */
  leap(to: Pose, behind = 1) {
    if (this.calm()) return
    const far = Math.hypot(to.at[0] - this.at[0], to.at[2] - this.at[2])
    this.air = true
    this.arc = { t: 0, long: .20 + .05 * Math.min(far, 3), high: .26 + .13 * Math.min(far, 3), behind }
  }
  /** What the jump adds to its seat just now: up and out. */
  bow(dt: number): readonly [number, number] {
    const { arc } = this
    if (!arc) return [0, 0]
    arc.t += dt
    const s = Math.sin(Math.PI * clamp(arc.t / arc.long))
    if (arc.t >= arc.long) this.arc = undefined
    return [s * arc.high, -.8 * s * arc.behind]
  }
  stay() {
    this.air = false
    this.arc = undefined
  }
}
