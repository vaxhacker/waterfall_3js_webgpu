/**
 * The example basin of Mr. BOILS: where each vent of a scene lies in the
 * picture, how far its bubble has come, and what a hand on a vent means for
 * the settings. The vents themselves are those of thermal.ts.
 */
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { boiling } from '@waterfallsim/studio/scene/thermal'

export const mostVents = 48
/** Meters of the basin for one meter of the scene: across and into the picture
 * for the reach of the vents, and into it for their middle. The picture is a
 * close-up, so the bubbles keep more of their size than the distances do. */
const scale = { across: .5, deep: .37, middle: .2, bubble: .8 } as const
/** The middle that lies in the middle of the basin. */
const home = 4
/** Half of the basin that the picture shows, in meters. */
const half = 2.62, away = 6

export type Three = readonly [x: number, y: number, z: number]
/** The eye and the picture before it: a ray is `forward + across * right + up * up`,
 * with both from -1 to 1. */
export interface MudView { eye: Three, right: Three, up: Three, forward: Three }

const radians = Math.PI / 180
/** Looks down on the basin from the near bank. A tall picture looks down steeper
 * and comes closer, so the mud still fills it. */
export function mudView(shape: number): MudView {
  const tall = Math.min(1, Math.max(0, (2.1 - shape) / 1.1)), pitch = (37 + 17 * tall) * radians
  const sin = Math.sin(pitch), cos = Math.cos(pitch), wide = half * (1 - .22 * tall) / away, high = wide / shape
  // Low in the picture is near. The far bank stands a little above the middle.
  const target = -.32 + .1 * tall
  return {
    eye: [0, away * sin, target + away * cos],
    right: [wide, 0, 0],
    up: [0, high * cos, -high * sin],
    forward: [0, -sin, -cos],
  }
}
/** Where a point of the picture, right and up from -1 to 1, meets the level mud. */
export function mudAt({ eye, right, up, forward }: MudView, across: number, rise: number): readonly [x: number, z: number] {
  const ray = (axis: 0 | 1 | 2) => forward[axis] + across * right[axis] + rise * up[axis]
  // Nothing in the picture looks up, but a drag can leave the picture.
  const far = Math.min(40, eye[1] / Math.max(.01, -ray(1)))
  return [eye[0] + far * ray(0), eye[2] + far * ray(2)]
}
/** The other way: right and up from -1 to 1. */
export function mudPoint({ eye, right, up, forward }: MudView, x: number, z: number, y = 0): readonly [across: number, rise: number] {
  const to = [x - eye[0], y - eye[1], z - eye[2]] as const
  const along = (axis: Three) => (to[0] * axis[0] + to[1] * axis[1] + to[2] * axis[2]) / (axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2)
  const depth = along(forward)
  return [along(right) / depth, along(up) / depth]
}

type Layout = Pick<Settings, 'ventCount' | 'ventSpread' | 'ventZ'>
/** The bearing of a vent and its distance from the middle, as in thermal.ts. */
const arm = (vent: number, count: number) => {
  const turn = vent * 2.39996323, reach = Math.sqrt((vent + .5) / count)
  return { turn, across: 3.7 * scale.across * Math.sin(turn) * reach, deep: 4.4 * scale.deep * Math.cos(turn) * reach }
}
const middle = (ventZ: number) => (ventZ - home) * scale.middle
export function ventAt(vent: number, s: Layout): readonly [x: number, z: number] {
  const { across, deep } = arm(vent, s.ventCount)
  return [across * s.ventSpread, middle(s.ventZ) + deep * s.ventSpread]
}
const held = (key: 'ventSpread' | 'ventZ', value: number) => {
  const [, low, high, step] = controls[key], digits = String(step).split('.')[1]?.length ?? 0
  return Number(Math.min(high, Math.max(low, value)).toFixed(digits))
}
/** What puts this vent at a point of the basin. All vents move as one group:
 * sideways sets how far they spread and the rest is their middle. A vent near
 * the middle line hardly answers to the spread, so it only moves the group. */
export function pullVent(vent: number, s: Layout, x: number, z: number): Pick<Settings, 'ventSpread' | 'ventZ'> {
  const { across, deep } = arm(vent, s.ventCount)
  const ventSpread = Math.abs(across) < .3 ? s.ventSpread : held('ventSpread', x / across)
  return { ventSpread, ventZ: held('ventZ', home + (z - deep * ventSpread) / scale.middle) }
}
/** The vent under a point of the picture, with some room for a finger. `shape` is
 * the picture's width over its height, and `room` is in halves of its width. */
export function ventNear(view: MudView, shape: number, s: Layout, radius: number, across: number, rise: number, room: number) {
  let best = -1, least = 1
  for (let vent = 0; vent < Math.min(mostVents, Math.round(s.ventCount)); vent++) {
    const [x, z] = ventAt(vent, s), [right, up] = mudPoint(view, x, z, .3 * radius), edge = mudPoint(view, x + radius, z)[0]
    const away = Math.hypot(across - right, (rise - up) / shape) / Math.max(room, Math.abs(edge - right))
    if (away < least) [best, least] = [vent, away]
  }
  return best
}

/** The most bubbles of a vent in one picture, so large ones never flicker, and
 * the bubbles a second that the basin comes near but never passes. The scene keeps its own pace. */
const calm = .1, fast = 2.2
/** Moves toward a value: most of the way in `seconds`. */
const toward = (from: number, to: number, seconds: number, dt: number) => {
  const next = to + (from - to) * Math.exp(-3 * dt / seconds)
  return Math.abs(next - to) < .002 ? to : next
}
/** The bubbles of the basin over time. In a scene every bubble is worked out
 * from the time, so a slider that changes their pace throws them all about.
 * Here each one goes on from where it is. */
export class MudBoil {
  /** For each vent: across, into the picture, the radius of its bubble, and the
   * bubbles it has made. The part after the point is the age of this one. */
  readonly vents = new Float32Array(mostVents * 4)
  /** Seconds that a bubble of each vent takes. */
  readonly spans = new Float32Array(mostVents)
  /** From 0, resting, to 1. They follow the settings a moment later. */
  heat = 0
  ice = 0
  /** Meters per second at which a burst throws the mud. */
  kick = 0
  count = 0
  private turns = 0

  /** A scene that rests has no time to wait for, so everything is there at once. */
  advance(s: Settings, dt: number) {
    const now = boiling(s), ice = s.freeze / 100, frequency = now.frequency / Math.hypot(1, now.frequency / fast)
    this.heat = dt ? toward(this.heat, now.heat, 1.1, dt) : now.heat
    this.ice = dt ? toward(this.ice, ice, 1.3, dt) : ice
    this.turns += Math.min(dt * frequency, calm)
    this.kick = now.velocity
    this.count = Math.min(mostVents, Math.round(s.ventCount))
    const layout = { ventCount: this.count, ventSpread: s.ventSpread, ventZ: s.ventZ }
    for (let vent = 0; vent < this.count; vent++) {
      const [x, z] = ventAt(vent, layout), { turn } = arm(vent, this.count), pace = .74 + .38 * Math.cos(turn * 11)
      // It opens on a basin that has been at it for a while. The whole part starts
      // over long before the shader would miss the fractions.
      const bubbles = 8 + (this.turns * pace + vent * .676) % 1024
      this.vents.set([x, z, scale.bubble * now.radius * (.76 + .23 * Math.sin(turn * 2.1)), bubbles], vent * 4)
      // Thrown mud flies for this long, so it has to be the time that the picture shows.
      this.spans[vent] = frequency ? 1 / (frequency * pace) : 0
    }
  }
}
