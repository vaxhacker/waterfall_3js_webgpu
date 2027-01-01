import type { BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import type { Boulder, RockMaterial } from '@waterfallsim/studio/scene/placed-rocks'
import type { Pose } from '@waterfallsim/studio/ui/boulder-painter'
import { clamp } from '@waterfallsim/studio/ui/boulder-view'

type Vec3 = [number, number, number]
/** What the bench needs to know of a boulder on its way. */
type Way = 'seat' | 'shelf'
export interface Pull { pull: number; damp: number; lean?: number; roll?: number }
const standing = () => ({ at: [0, 0, 0] as Vec3, by: [0, 0, 0] as Vec3, yaw: 0, cut: 0, lean: 0 })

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
  /** How fast it was when a neighbor stopped it. */
  hit = 0
  private speed = standing()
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

  /** Springs toward a pose: `pull` is how hard, `damp` how soon it is still.
   * A `firm` one is stopped dead where it belongs, as a stone is by the ground
   * and by the next stone, and never swings past. It rolls there with a pull
   * of its own, `roll`. */
  step(to: Pose, dt: number, { pull, damp, lean = 0, roll }: Pull) {
    if (this.calm()) {
      this.put(to)
      this.lean = 0
      this.speed = standing()
      return
    }
    const { speed, mass } = this, firm = roll !== undefined
    const go = (x: number, v: number, target: number, force: number, still: number) => {
      const k = force / mass, next = v + (k * (target - x) - 2 * still * Math.sqrt(k) * v) * dt, at = x + next * dt
      return Math.abs(target - at) < 5e-4 && Math.abs(next) < .02 ? [target, 0] as const : [at, next] as const
    }
    for (const i of [0, 1, 2] as const) {
      const was = this.at[i], up = i === 1
      const [at, v] = go(was, speed.at[i], to.at[i], firm && !up ? roll : pull, firm || up ? damp : Math.max(damp, .8))
      const stopped = firm && ((was - to.at[i]) * (at - to.at[i]) < 0 || up && was === to.at[i] && at < was);
      [this.at[i], speed.at[i]] = stopped ? [to.at[i], 0] : [at, v]
      if (stopped && !up) this.hit = Math.max(this.hit, Math.abs(v));
      [this.by[i], speed.by[i]] = go(this.by[i], speed.by[i], to.by[i], pull, .9)
    }
    // Degrees are small.
    const [yaw, turning] = go(this.yaw / 100, speed.yaw / 100, to.yaw / 100, pull, 1)
    this.yaw = yaw === to.yaw / 100 ? to.yaw : yaw * 100
    speed.yaw = turning * 100;
    [this.cut, speed.cut] = go(this.cut, speed.cut, to.cut, pull, 1);
    [this.lean, speed.lean] = go(this.lean, speed.lean, lean, pull, .75)
    this.cut = clamp(this.cut)
  }
  /** Whether it stands in this pose and nothing about it moves any more. */
  rests(to: Pose) {
    const { speed: v } = this
    return !this.air && !this.arc && !this.lean && this.yaw === to.yaw && this.cut === to.cut && to.at.every((x, i) => x === this.at[i]) && to.by.every((x, i) => x === this.by[i])
      && ![...v.at, ...v.by, v.yaw, v.cut, v.lean].some(Boolean)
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
  /** Off to another place, in a jump: higher the farther it is, longer
   * the heavier, and behind whatever is in the hand. */
  leap(to: Pose, behind = 1) {
    if (this.calm()) return
    const far = Math.hypot(to.at[0] - this.at[0], to.at[2] - this.at[2])
    this.air = true
    this.arc = { t: 0, long: (.19 + (this.going === 'shelf' ? 0 : .05 * Math.min(far, 3))) * Math.sqrt(this.mass), high: .24 + .12 * Math.min(far, 3), behind }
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
