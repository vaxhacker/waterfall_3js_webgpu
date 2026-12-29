import { Matrix4, Quaternion, Vector3 } from 'three'
import { jointIndex, joints, type Joint, type Point3, type Rig } from '@waterfallsim/studio/graphics/deer-rig'

/** One hoof: where the middle of its sole is in the world, how far the toe
 * tips down, how far knee and hock fold beyond what the reach asks for, and
 * how much weight it carries. */
export interface Foot {
  x: number
  y: number
  z: number
  tip: number
  fold: number
  load: number
}

/** Everything that moves. Metres and radians, at the size the animal was modelled. */
export interface DeerPose {
  /** The spot on the ground under the middle of the body, and where it heads: 0 is +Z, a left turn is positive. */
  x: number
  y: number
  z: number
  heading: number
  /** The trunk: above its natural height, chest up, leaning to the left, bent to the left. */
  rise: number
  pitch: number
  roll: number
  bend: number
  /** The trunk over its hooves: to the left and ahead, in metres. */
  sway?: readonly [left: number, ahead: number]
  /** Hips and shoulders against the trunk between them, leaning to the left. */
  hips?: number
  shoulders?: number
  /** Neck up and to the left, from where it was modelled, and how much longer it reaches. */
  neck: readonly [up: number, left: number, stretch?: number]
  /** How much farther up its upper half points, while it is still on its way. */
  crook?: number
  /** How far the neck is steadied against the sideways lean of the breast. */
  steady?: number
  /** The skull against the horizon: nose up, turned to the left of the body, tilted. */
  head: readonly [up: number, left: number, tilt: number]
  /** A sip, from drawing water at the lips to swallowing down the throat. */
  sip?: { phase: number; strength: number }
  jaw: number
  /** Sideways angle of the lower jaw during a chew. */
  grind?: number
  /** Left and right ear: turned about its length, and laid back. */
  ears: readonly [left: readonly [turn: number, back: number], right: readonly [turn: number, back: number]]
  /** Eyes: looking up and to the left, and how far the lids are shut. */
  gaze: readonly [up: number, left: number]
  blink: number
  /** Tail raised (0 hangs, 1.9 is the white flag) and swung to the left. */
  tail: readonly [up: number, left: number]
  breath: number
  /** Left fore, right fore, left hind, right hind. */
  feet: readonly [Foot, Foot, Foot, Foot]
  /** The legs lie folded under the body, and no hoof carries it. */
  folded?: boolean
}

/** What follows from a rig alone, worked out once. */
const once = <T>(work: (rig: Rig) => T) => {
  const known = new WeakMap<Rig, T>()
  return (rig: Rig) => {
    let own = known.get(rig)
    if (own === undefined) {
      own = work(rig)
      known.set(rig, own)
    }
    return own
  }
}
export const feetOf = once(({ at }) =>
  (['hoofL', 'hoofR', 'clawL', 'clawR'] as const).map((name): Point3 => {
    const [x, , z] = at[name]
    return [x, 0, z + 0.4 * at[name][1]]
  }),
)

/** How much of the neck's bend each of its joints has taken. Raised, it bends
 * most in the middle; lowered, at the withers. */
const raised = [0.4, 0.8, 1] as const,
  lowered = [0.65, 0.79, 1] as const
const bends = (up: number) => (up > 0 ? raised : lowered)

// The upright model already bends between vertebrae. Spread a bow across
// that curve so all three lengths point down the neck, even at full reach.
const segments = once(({ at }) => {
  const chain = [at.neck1, at.neck2, at.neck3, at.head]
  return chain.slice(1).map((p, i) => [p[1] - chain[i]![1], p[2] - chain[i]![2]] as const)
})
const lift = (dy: number, dz: number, up: number) => dy * Math.cos(up) + dz * Math.sin(up)
const ahead = (dy: number, dz: number, up: number) => dz * Math.cos(up) - dy * Math.sin(up)
const turned = (pitch: number, up: number, nose: number, i: number) =>
  i < 2 ? pitch + up * bends(up)[i]! : 0.7 * (pitch + up) + 0.3 * nose

/** How far to lower the neck so that the mouth reaches a tuft of grass. */
export function neckTo(
  rig: Rig,
  mouth: number,
  { rise, pitch, nose, stretch }: { rise: number; pitch: number; nose: number; stretch: number },
) {
  const { at, skull } = rig,
    [, y, z] = at.neck1,
    middle = at.loin[1],
    chain = segments(rig)
  const base = middle + rise + lift(y - middle, z, pitch) + skull * lift(-0.16, 0.86, nose)
  return lowerUntil(
    -2.7,
    up =>
      base +
      stretch * chain.reduce((h, [dy, dz], i) => h + lift(dy, dz, turned(pitch, up, nose, i)), 0) -
      mouth,
  )
}

function lowerUntil(low: number, above: (up: number) => number) {
  let high = 0
  for (let i = 0; i < 16; i++) {
    const half = (low + high) / 2
    if (above(half) > 0) high = half
    else low = half
  }
  return (low + high) / 2
}

export const drinkingNose = -1.01

/** Drinking on a bank or in the shallows. In model metres, relative to the
 * standing spot. The same chain gives placement the patch the lips can reach
 * and motion the pose to reach it. The nostrils sit just above the upper lip
 * (row 0, point 5 of the head net). */
export function drinkAt(rig: Rig, water: number, slope: number, roll: number, rise: number) {
  const { at, skull } = rig,
    chain = segments(rig),
    tall = at.bladeL[1],
    middle = at.loin[1]
  const [, y, z] = at.neck1,
    dy = (y - middle) * Math.cos(roll),
    side = -(y - middle) * Math.sin(roll)
  const nose = drinkingNose,
    stretch = 1.1,
    lipY = -0.105 * skull,
    lipZ = 0.95 * skull
  // Take the last few centimetres with the shoulders. A fawn's legs are
  // proportionally longer so it needs more of this even on a level bank.
  const lean = (up: number) => Math.min(1, Math.max(0, (-up - 1.55) / 0.85))
  const pitchAt = (up: number) => slope - 0.07 - 0.11 * lean(up)
  const sink = (up: number) => tall * (0.055 + 0.11 * lean(up))
  const height = (up: number) => {
    const pitch = pitchAt(up)
    return (
      rise +
      middle -
      sink(up) +
      lift(dy, z, pitch) +
      lift(lipY, lipZ, nose) +
      stretch * chain.reduce((h, [v, w], i) => h + lift(v, w, turned(pitch, up, nose, i)), 0)
    )
  }
  const neck = lowerUntil(-2.55, up => height(up) - water + 0.009 * skull),
    pitch = pitchAt(neck)
  const forward = 0.04 * tall * lean(neck)
  const reach =
    forward +
    ahead(dy, z, pitch) +
    ahead(lipY, lipZ, nose) +
    stretch * chain.reduce((d, [v, w], i) => d + ahead(v, w, turned(pitch, neck, nose, i)), 0)
  return {
    neck,
    stretch,
    rise: -sink(neck),
    pitch: pitch - slope,
    forward,
    reach,
    side,
    height: height(neck),
  }
}

/** Which way each bone of a folded leg points, and how far the leg turns out.
 * The hind quarters lie on one side, as those of every resting deer do. */
const folds = {
  fore: [
    [-0.72, -0.69],
    [-0.1, 0.99],
    [-0.12, -0.99],
    [-0.1, -0.99],
    [0.15, -0.99],
  ],
  hind: [
    [-0.86, 0.5],
    [-0.2, -0.98],
    [-0.08, 0.99],
    [-0.1, 0.99],
    [-0.35, 0.94],
  ],
} as const

const X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  Z = new Vector3(0, 0, 1)
const turn = (axis: Vector3, angle: number) => new Quaternion().setFromAxisAngle(axis, angle)
const v = (p: Point3) => new Vector3(...p)
const angle = (y: number, z: number) => Math.atan2(z, y)
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** The angle beside `b` in a triangle whose far side is `c`. */
const corner = (a: number, b: number, c: number) =>
  Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - c * c) / (2 * a * b))))

/** How long a foreleg and a hind leg are when they are quite straight, down to the joint above the hoof. */
const straight = once(({ at }) =>
  [true, false].map(fore => {
    const [a, b, c, d] = (
      fore
        ? (['armL', 'forearmL', 'forearmL', 'pasternL'] as const)
        : (['thighL', 'gaskinL', 'shankL', 'fetlockL'] as const)
    ).map(name => at[name]) as [Point3, Point3, Point3, Point3]
    const long = ([, y, z]: Point3, [, v, w]: Point3) => Math.hypot(v - y, w - z)
    return fore
      ? long(a, b) + long(c, d)
      : Math.hypot(b[1] - a[1] + d[1] - c[1], b[2] - a[2] + d[2] - c[2]) + long(b, c)
  }),
)

/** Each joint where it was modelled, to calculate with and never to change. */
const modelled = once(
  ({ at }) => Object.fromEntries(joints.map(name => [name, v(at[name])])) as Record<Joint, Vector3>,
)
const solesOf = once(rig => feetOf(rig).map(v))
const scratch = new Vector3(),
  matrix = new Matrix4()

/** Numbers for one animal in the shader: a 3 by 4 matrix for each joint. */
export const poseFloats = joints.length * 12

/** Bends the rig into a pose. Hooves stay exactly where the pose puts them, as
 * far as the legs reach. Until its last step it works around the middle of
 * the body, at the size the animal was modelled. */
export function solvePose(rig: Rig, pose: DeerPose, out: Float32Array, start = 0, size = 1) {
  const { at } = rig,
    rest = modelled(rig),
    root = new Vector3(pose.x, pose.y, pose.z),
    spot = {} as Record<Joint, Vector3>,
    spin = {} as Record<Joint, Quaternion>
  const set = (name: Joint, parent: Joint, q: Quaternion, hinge?: Vector3) => {
    // `hinge` is the point of the parent that the joint swings about.
    const p = (hinge ?? rest[name]).clone().sub(rest[parent]).applyQuaternion(spin[parent]).add(spot[parent])
    spot[name] = hinge ? p.add(scratch.copy(rest[name]).sub(hinge).applyQuaternion(q)) : p
    spin[name] = q
  }
  const facing = turn(Y, pose.heading)
  const body = facing.clone().multiply(turn(X, -pose.pitch)).multiply(turn(Z, pose.roll))
  spin.loin = body
  const middle = new Vector3(0, at.loin[1], 0)
  spot.loin = rest.loin.clone().sub(middle).applyQuaternion(body).add(middle)
  spot.loin.y += pose.rise
  const half = pose.bend / 2,
    { sway: [aside, ahead] = [0, 0], hips = 0, shoulders = 0, crook = 0 } = pose
  spot.loin.add(new Vector3(aside, 0, ahead).applyQuaternion(facing))
  set('pelvis', 'loin', body.clone().multiply(turn(Y, -half)).multiply(turn(Z, hips)), rest.loin)
  set('chest', 'loin', body.clone().multiply(turn(Y, half)).multiply(turn(Z, shoulders)), rest.loin)
  /** One leg down to the joint above its hoof: from where it hangs, and how far. */
  const leg = (foot: Foot, i: number, more = 0) => {
    const side = i % 2 ? ('R' as const) : ('L' as const),
      fore = i < 2,
      parent = fore ? ('chest' as const) : ('pelvis' as const)
    const hoof = fore ? (`hoof${side}` as const) : (`claw${side}` as const),
      joint = fore ? (`pastern${side}` as const) : (`fetlock${side}` as const)
    const sole = solesOf(rig)[i]!,
      flat = facing.clone().multiply(turn(X, foot.tip))
    // It rolls over its toe, which keeps its place on the ground.
    const toe = new Vector3(0, 0, 0.77 * at[hoof][1]),
      h = new Vector3(foot.x, foot.y, foot.z)
        .sub(root)
        .divideScalar(size)
        .add(toe.clone().applyQuaternion(flat))
    flat.multiply(turn(X, more))
    h.add(rest[hoof].clone().sub(sole).sub(toe).applyQuaternion(flat))
    // The fetlock sinks under weight and folds back behind a lifted hoof.
    const slack = facing.clone().multiply(turn(X, 0.55 * (foot.tip + more) - 0.22 * (foot.load - 0.5)))
    const f = rest[joint].clone().sub(rest[hoof]).applyQuaternion(slack).add(h)
    const goal = f.sub(spot[parent]).applyQuaternion(spin[parent].clone().invert()).add(rest[parent])
    let slide = 0,
      from = rest[`thigh${side}`]
    if (fore) {
      const top = rest[`blade${side}`],
        hangs = rest[joint].clone().sub(top),
        reach = goal.clone().sub(top)
      slide = 0.3 * near(angle(reach.y, reach.z) - angle(hangs.y, hangs.z))
      from = rest[`arm${side}`].clone().sub(top).applyQuaternion(turn(X, slide)).add(top)
    }
    const d = goal.sub(from),
      [lean, y] = lateral(d, at[joint][0] - at[fore ? (`arm${side}` as const) : (`thigh${side}` as const)][0])
    return {
      side,
      fore,
      hoof,
      joint,
      flat,
      slack,
      slide,
      lean,
      y,
      z: d.z,
      short: Math.hypot(y, d.z) - 0.9995 * straight(rig)[fore ? 0 : 1]!,
    }
  }
  /** The same leg. A hoof behind the body that it would lift off the ground too early rolls on over its toe instead, as far as it has to and no farther than a hoof does. */
  const roll = (foot: Foot, i: number) => {
    const flat = leg(foot, i)
    if (flat.short <= 0 || flat.z > 0) return flat
    // In the air it lets go of that again as the knee folds.
    let low = 0,
      high = 0.6 * Math.max(0, 1 - 1.5 * foot.fold),
      under = flat.short,
      now = leg(foot, i, high),
      over = now.short
    if (over >= 0) return now
    for (let n = 0; n < 6 && Math.abs(now.short) > 1e-4; n++) {
      const more = low + ((high - low) * under) / (under - over)
      now = leg(foot, i, more)
      // The end that stays counts half, so that both close in.
      if (now.short > 0) {
        low = more
        under = now.short
        over /= 2
      } else {
        high = more
        over = now.short
        under /= 2
      }
    }
    return now
  }
  // The neck shares its turn between three joints, most of it low down.
  const [up, left, stretch = 1] = pose.neck,
    [low, middling, top] = bends(up)
  const collar = pose.steady
    ? spin.chest.clone().multiply(turn(Z, -pose.steady * (pose.roll + shoulders)))
    : spin.chest
  const lift = (share: number, turned: number) =>
    collar
      .clone()
      .multiply(turn(Y, left * turned))
      .multiply(turn(X, -up * share - crook * turned * turned))
  const longer = (name: Joint, from: Joint) => {
    const p = spot[name],
      q = spot[from]
    p.sub(q).multiplyScalar(stretch).add(q)
  }
  set('neck1', 'chest', lift(low, 0.4))
  set('neck2', 'neck1', lift(middling, 0.8))
  longer('neck2', 'neck1')
  const skull = facing
    .clone()
    .multiply(turn(Y, pose.head[1]))
    .multiply(turn(X, -pose.head[0]))
    .multiply(turn(Z, pose.head[2]))
  set('neck3', 'neck2', lift(top, 1).slerp(skull, 0.3))
  longer('neck3', 'neck2')
  set('head', 'neck3', skull)
  longer('head', 'neck3')
  const [raise, swing] = pose.tail
  const wag = (share: number) =>
    spin.pelvis
      .clone()
      .multiply(turn(Y, -swing * share))
      .multiply(turn(X, raise * share))
  set('tail1', 'pelvis', wag(0.75))
  set('tail2', 'tail1', wag(1))
  if (pose.folded)
    for (const side of ['L', 'R'] as const)
      for (const part of ['fore', 'hind'] as const) {
        const parent = part === 'fore' ? 'chest' : 'pelvis',
          sign = side === 'L' ? 1 : -1
        const chain =
          part === 'fore'
            ? ([`arm${side}`, `forearm${side}`, `cannon${side}`, `pastern${side}`, `hoof${side}`] as const)
            : ([`thigh${side}`, `gaskin${side}`, `shank${side}`, `fetlock${side}`, `claw${side}`] as const)
        if (part === 'fore') set(`blade${side}`, 'chest', spin.chest.clone())
        chain.forEach((name, k) => {
          const next = chain[k + 1],
            hangs = next ? rest[next].clone().sub(rest[name]) : new Vector3(0, -1, 0.3),
            [y, z] = folds[part][k]!
          const out =
            part === 'fore'
              ? sign * [0.1, 0.06, -0.1, -0.1, -0.1][k]!
              : [0.5, 0.42, 0.3, 0.3, 0.3][k]! * (side === 'L' ? 1 : 0.15)
          // The hips roll toward the left, so both hind legs come out on that side.
          set(
            name,
            k ? chain[k - 1]! : part === 'fore' ? (`blade${side}` as const) : parent,
            spin[parent]
              .clone()
              .multiply(turn(Z, out))
              .multiply(turn(X, near(angle(y, z) - angle(hangs.y, hangs.z)))),
          )
        })
      }
  else
    for (const [i, foot] of pose.feet.entries()) {
      const { side, fore, hoof, joint, flat, slack, slide, lean, y, z } = roll(foot, i)
      if (fore) {
        const blade = `blade${side}` as const,
          arm = `arm${side}` as const,
          forearm = `forearm${side}` as const,
          cannon = `cannon${side}` as const
        const a = rest[forearm].clone().sub(rest[arm]),
          c = rest[cannon]
            .clone()
            .sub(rest[forearm])
            .add(rest[joint].clone().sub(rest[cannon]).applyQuaternion(turn(X, foot.fold)))
        const la = Math.hypot(a.y, a.z),
          lc = Math.hypot(c.y, c.z),
          far = Math.min(Math.hypot(y, z), 0.9995 * (la + lc))
        const to = angle(y, z) + corner(la, far, lc),
          first = near(to - angle(a.y, a.z))
        const end = angle(y, z),
          ey = far * Math.cos(end) - la * Math.cos(to),
          ez = far * Math.sin(end) - la * Math.sin(to)
        const second = near(angle(ey, ez) - angle(c.y, c.z)),
          base = spin.chest.clone().multiply(turn(Z, lean))
        set(blade, 'chest', spin.chest.clone().multiply(turn(X, slide)))
        set(arm, blade, base.clone().multiply(turn(X, first)))
        set(forearm, arm, base.clone().multiply(turn(X, second)))
        set(cannon, forearm, base.clone().multiply(turn(X, second + foot.fold)))
        set(joint, cannon, slack)
      } else {
        const thigh = `thigh${side}` as const,
          gaskin = `gaskin${side}` as const,
          shank = `shank${side}` as const
        // Tendons tie the hock to the stifle: thigh and shank swing as one, and
        // the gaskin between them closes the triangle.
        const c = rest[joint].clone().sub(rest[shank]).applyQuaternion(turn(X, -foot.fold))
        const m = rest[gaskin].clone().sub(rest[thigh]).add(c),
          b = rest[shank].clone().sub(rest[gaskin])
        const lm = Math.hypot(m.y, m.z),
          lb = Math.hypot(b.y, b.z),
          far = Math.min(Math.hypot(y, z), 0.9995 * (lm + lb))
        const end = angle(y, z),
          to = end - corner(lm, far, lb),
          first = near(to - angle(m.y, m.z))
        const ey = far * Math.cos(end) - lm * Math.cos(to),
          ez = far * Math.sin(end) - lm * Math.sin(to)
        const second = near(angle(ey, ez) - angle(b.y, b.z)),
          base = spin.pelvis.clone().multiply(turn(Z, lean))
        set(thigh, 'pelvis', base.clone().multiply(turn(X, first)))
        set(gaskin, thigh, base.clone().multiply(turn(X, second)))
        set(shank, gaskin, base.clone().multiply(turn(X, first - foot.fold)))
        set(joint, shank, slack)
      }
      set(hoof, joint, flat)
    }
  // Blend the skin rotation at each hinge after placing the joints.
  // Each cross-section turns as a whole, preserving depth at the withers.
  spin.neck3.slerp(spin.neck2, 0.45)
  spin.neck2.slerp(spin.neck1, 0.22)
  spin.neck1.slerp(spin.chest, 0.28)
  // From the modelled place of a point to the world.
  for (const name of joints) {
    const e = matrix.makeRotationFromQuaternion(spin[name]).elements,
      { x, y, z } = scratch
        .copy(rest[name])
        .applyQuaternion(spin[name])
        .sub(spot[name])
        .multiplyScalar(-size)
        .add(root),
      o = start + 12 * jointIndex[name]
    for (let row = 0; row < 3; row++)
      for (let column = 0; column < 3; column++) out[o + 4 * row + column] = size * e[4 * column + row]!
    out[o + 3] = x
    out[o + 7] = y
    out[o + 11] = z
  }
  return { spot, spin }
}

/** How far a leg leans sideways, and its reach down in its own plane. */
function lateral(d: Vector3, rest: number): [lean: number, y: number] {
  const y = -Math.sqrt(Math.max(1e-4, d.x * d.x + d.y * d.y - rest * rest))
  return [near(Math.atan2(d.y, d.x) - Math.atan2(y, rest)), y]
}
