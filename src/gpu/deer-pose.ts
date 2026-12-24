import { Matrix4, Quaternion, Vector3 } from 'three'
import { jointIndex, joints, type Joint, type Point3, type Rig } from './deer-rig'

/** One hoof: where the middle of its sole is in the world, how far the toe
 * tips down, how far knee and hock fold beyond what the reach asks for, and
 * how much weight it carries. */
export interface Foot { x: number; y: number; z: number; tip: number; fold: number; load: number }

/** Everything that moves. Metres and radians, at the size the animal was modelled. */
export interface DeerPose {
  /** The spot on the ground under the middle of the body, and where it heads: 0 is +Z, a left turn is positive. */
  x: number; y: number; z: number; heading: number
  /** The trunk: above its natural height, chest up, leaning to the left, bent to the left. */
  rise: number; pitch: number; roll: number; bend: number
  /** Neck up and to the left, from where it was modelled, and how much longer it reaches. */
  neck: readonly [up: number, left: number, stretch?: number]
  /** The skull against the horizon: nose up, turned to the left of the body, tilted. */
  head: readonly [up: number, left: number, tilt: number]
  jaw: number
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

export const feetOf = ({ at }: Rig) => (['hoofL', 'hoofR', 'clawL', 'clawR'] as const).map((name): Point3 => {
  const [x, , z] = at[name]
  return [x, 0, z + .4 * at[name][1]]
})

/** How much of the neck's bend each of its joints has taken. Raised, it bends
 * most in the middle; lowered, at the withers. */
const bends = (up: number) => up > 0 ? [.4, .8, 1] as const : [.66, .92, 1] as const

/** How far to lower the neck so that the mouth comes to a height, for a chest
 * that sank and tipped and a nose held at an angle. */
export function neckTo({ at, skull }: Rig, mouth: number, { rise, pitch, nose, stretch }: { rise: number; pitch: number; nose: number; stretch: number }) {
  const chain = (['neck1', 'neck2', 'neck3', 'head'] as const).map((name) => at[name]), [, y, z] = chain[0]!, middle = at.loin[1]
  // Up is a turn from +Z to +Y, as for the pose.
  const lift = (dy: number, dz: number, up: number) => dy * Math.cos(up) + dz * Math.sin(up)
  const base = middle + rise + lift(y - middle, z, pitch), chin = skull * lift(-.16, .86, nose)
  // The last joint turns part of the way with the skull, as in solvePose.
  const turned = (up: number, i: number) => i < 2 ? pitch + up * bends(up)[i]! : .7 * (pitch + up) + .3 * nose
  const height = (up: number) => chain.slice(1).reduce((sum, [, b, c], i) => sum + stretch * lift(b - chain[i]![1], c - chain[i]![2], turned(up, i)), base) + chin
  let low = -2.7, high = 0
  for (let i = 0; i < 18; i++) {
    const half = (low + high) / 2
    if (height(half) > mouth) high = half
    else low = half
  }
  return (low + high) / 2
}

/** Which way each bone of a folded leg points, and how far the leg turns out.
 * The hind quarters lie on one side, as those of every resting deer do. */
const folds = {
  fore: [[-.72, -.69], [-.1, .99], [-.12, -.99], [-.1, -.99], [.15, -.99]],
  hind: [[-.86, .5], [-.2, -.98], [-.08, .99], [-.1, .99], [-.35, .94]],
} as const

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const turn = (axis: Vector3, angle: number) => new Quaternion().setFromAxisAngle(axis, angle)
const v = (p: Point3) => new Vector3(...p)
const angle = (y: number, z: number) => Math.atan2(z, y)
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** The angle beside `b` in a triangle whose far side is `c`. */
const corner = (a: number, b: number, c: number) => Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - c * c) / (2 * a * b))))

/** How long a leg is when it is quite straight, down to the joint above its hoof. */
const straight = ({ at }: Rig, fore: boolean) => {
  const [a, b, c, d] = (fore ? ['armL', 'forearmL', 'forearmL', 'pasternL'] as const : ['thighL', 'gaskinL', 'shankL', 'fetlockL'] as const).map((name) => at[name]) as [Point3, Point3, Point3, Point3]
  const long = ([, y, z]: Point3, [, v, w]: Point3) => Math.hypot(v - y, w - z)
  return fore ? long(a, b) + long(c, d) : Math.hypot(b[1] - a[1] + d[1] - c[1], b[2] - a[2] + d[2] - c[2]) + long(b, c)
}

/** Numbers for one animal in the shader: a 3 by 4 matrix for each joint. */
export const poseFloats = joints.length * 12

/** Bends the rig into a pose. Hooves stay exactly where the pose puts them, as
 * far as the legs reach. Until its last step it works around the middle of
 * the body, at the size the animal was modelled. */
export function solvePose(rig: Rig, pose: DeerPose, out: Float32Array, start = 0, size = 1) {
  const { at } = rig, root = new Vector3(pose.x, pose.y, pose.z), spot = {} as Record<Joint, Vector3>, spin = {} as Record<Joint, Quaternion>
  const set = (name: Joint, parent: Joint, q: Quaternion, hinge: Vector3 = v(at[name])) => {
    // `hinge` is the point of the parent that the joint swings about.
    const p = hinge.clone().sub(v(at[parent])).applyQuaternion(spin[parent]).add(spot[parent])
    spot[name] = p.add(v(at[name]).sub(hinge).applyQuaternion(q))
    spin[name] = q
  }
  const facing = turn(Y, pose.heading)
  const body = facing.clone().multiply(turn(X, -pose.pitch)).multiply(turn(Z, pose.roll))
  spin.loin = body
  const middle = new Vector3(0, at.loin[1], 0)
  spot.loin = v(at.loin).sub(middle).applyQuaternion(body).add(middle)
  spot.loin.y += pose.rise
  const half = pose.bend / 2
  set('pelvis', 'loin', body.clone().multiply(turn(Y, -half)), v(at.loin))
  set('chest', 'loin', body.clone().multiply(turn(Y, half)), v(at.loin))
  /** One leg down to the joint above its hoof: from where it hangs, and how far. */
  const leg = (foot: Foot, i: number, more = 0) => {
    const side = i % 2 ? 'R' as const : 'L' as const, fore = i < 2, parent = fore ? 'chest' as const : 'pelvis' as const
    const hoof = fore ? `hoof${side}` as const : `claw${side}` as const, joint = fore ? `pastern${side}` as const : `fetlock${side}` as const
    const sole = v(feetOf(rig)[i]!), flat = facing.clone().multiply(turn(X, foot.tip))
    // It rolls over its toe, which keeps its place on the ground.
    const toe = new Vector3(0, 0, .77 * at[hoof][1]), h = new Vector3(foot.x, foot.y, foot.z).sub(root).divideScalar(size).add(toe.clone().applyQuaternion(flat))
    flat.multiply(turn(X, more))
    h.add(v(at[hoof]).sub(sole).sub(toe).applyQuaternion(flat))
    // The fetlock sinks under weight and folds back behind a lifted hoof.
    const slack = facing.clone().multiply(turn(X, .55 * (foot.tip + more) - .22 * (foot.load - .5)))
    const f = v(at[joint]).sub(v(at[hoof])).applyQuaternion(slack).add(h)
    const goal = f.sub(spot[parent]).applyQuaternion(spin[parent].clone().invert()).add(v(at[parent]))
    let slide = 0, from = v(at[`thigh${side}`])
    if (fore) {
      const top = v(at[`blade${side}`]), rest = v(at[joint]).sub(top), reach = goal.clone().sub(top)
      slide = .3 * near(angle(reach.y, reach.z) - angle(rest.y, rest.z))
      from = v(at[`arm${side}`]).sub(top).applyQuaternion(turn(X, slide)).add(top)
    }
    const d = goal.sub(from), [lean, y] = lateral(d, at[joint][0] - at[fore ? `arm${side}` as const : `thigh${side}` as const][0])
    return { side, fore, hoof, joint, flat, slack, slide, lean, y, z: d.z, short: Math.hypot(y, d.z) - .9995 * straight(rig, fore) }
  }
  /** The same leg. A hoof behind the body that it would lift off the ground too early rolls on over its toe instead, as far as it has to and no farther than a hoof does. */
  const roll = (foot: Foot, i: number) => {
    let now = leg(foot, i)
    if (now.short <= 0 || now.z > 0) return now
    // In the air it lets go of that again as the knee folds.
    let low = 0, high = .6 * Math.max(0, 1 - 1.5 * foot.fold)
    for (let n = 0; n < 9; n++) {
      const half = (low + high) / 2
      now = leg(foot, i, half)
      if (now.short > 0) low = half
      else high = half
    }
    return now
  }
  // The neck shares its turn between three joints, most of it low down.
  const [up, left, stretch = 1] = pose.neck, [low, middling, top] = bends(up)
  const lift = (share: number, turned: number) => spin.chest.clone().multiply(turn(Y, left * turned)).multiply(turn(X, -up * share))
  const longer = (name: Joint, from: Joint) => {
    const p = spot[name], q = spot[from]
    p.sub(q).multiplyScalar(stretch).add(q)
  }
  set('neck1', 'chest', lift(low, .4))
  set('neck2', 'neck1', lift(middling, .8))
  longer('neck2', 'neck1')
  const skull = facing.clone().multiply(turn(Y, pose.head[1])).multiply(turn(X, -pose.head[0])).multiply(turn(Z, pose.head[2]))
  set('neck3', 'neck2', lift(top, 1).slerp(skull, .3))
  longer('neck3', 'neck2')
  set('head', 'neck3', skull)
  longer('head', 'neck3')
  const [raise, swing] = pose.tail
  const wag = (share: number) => spin.pelvis.clone().multiply(turn(Y, -swing * share)).multiply(turn(X, raise * share))
  set('tail1', 'pelvis', wag(.75))
  set('tail2', 'tail1', wag(1))
  if (pose.folded) for (const side of ['L', 'R'] as const) for (const part of ['fore', 'hind'] as const) {
    const parent = part === 'fore' ? 'chest' : 'pelvis', sign = side === 'L' ? 1 : -1
    const chain = part === 'fore' ? [`arm${side}`, `forearm${side}`, `cannon${side}`, `pastern${side}`, `hoof${side}`] as const
      : [`thigh${side}`, `gaskin${side}`, `shank${side}`, `fetlock${side}`, `claw${side}`] as const
    if (part === 'fore') set(`blade${side}`, 'chest', spin.chest.clone())
    chain.forEach((name, k) => {
      const next = chain[k + 1], rest = next ? v(at[next]).sub(v(at[name])) : new Vector3(0, -1, .3), [y, z] = folds[part][k]!
      const out = part === 'fore' ? sign * [.1, .06, -.10, -.1, -.1][k]! : [.5, .42, .30, .3, .3][k]! * (side === 'L' ? 1 : .15)
      // The hips roll toward the left, so both hind legs come out on that side.
      set(name, k ? chain[k - 1]! : part === 'fore' ? `blade${side}` as const : parent,
        spin[parent].clone().multiply(turn(Z, out)).multiply(turn(X, near(angle(y, z) - angle(rest.y, rest.z)))))
    })
  } else for (const [i, foot] of pose.feet.entries()) {
    const { side, fore, hoof, joint, flat, slack, slide, lean, y, z } = roll(foot, i)
    if (fore) {
      const blade = `blade${side}` as const, arm = `arm${side}` as const, forearm = `forearm${side}` as const, cannon = `cannon${side}` as const
      const a = v(at[forearm]).sub(v(at[arm])), c = v(at[cannon]).sub(v(at[forearm]))
        .add(v(at[joint]).sub(v(at[cannon])).applyQuaternion(turn(X, foot.fold)))
      const la = Math.hypot(a.y, a.z), lc = Math.hypot(c.y, c.z), far = Math.min(Math.hypot(y, z), .9995 * (la + lc))
      const to = angle(y, z) + corner(la, far, lc), first = near(to - angle(a.y, a.z))
      const end = angle(y, z), ey = far * Math.cos(end) - la * Math.cos(to), ez = far * Math.sin(end) - la * Math.sin(to)
      const second = near(angle(ey, ez) - angle(c.y, c.z)), base = spin.chest.clone().multiply(turn(Z, lean))
      set(blade, 'chest', spin.chest.clone().multiply(turn(X, slide)))
      set(arm, blade, base.clone().multiply(turn(X, first)))
      set(forearm, arm, base.clone().multiply(turn(X, second)))
      set(cannon, forearm, base.clone().multiply(turn(X, second + foot.fold)))
      set(joint, cannon, slack)
    } else {
      const thigh = `thigh${side}` as const, gaskin = `gaskin${side}` as const, shank = `shank${side}` as const
      // Tendons tie the hock to the stifle: thigh and shank swing as one, and
      // the gaskin between them closes the triangle.
      const c = v(at[joint]).sub(v(at[shank])).applyQuaternion(turn(X, -foot.fold))
      const m = v(at[gaskin]).sub(v(at[thigh])).add(c), b = v(at[shank]).sub(v(at[gaskin]))
      const lm = Math.hypot(m.y, m.z), lb = Math.hypot(b.y, b.z), far = Math.min(Math.hypot(y, z), .9995 * (lm + lb))
      const end = angle(y, z), to = end - corner(lm, far, lb), first = near(to - angle(m.y, m.z))
      const ey = far * Math.cos(end) - lm * Math.cos(to), ez = far * Math.sin(end) - lm * Math.sin(to)
      const second = near(angle(ey, ez) - angle(b.y, b.z)), base = spin.pelvis.clone().multiply(turn(Z, lean))
      set(thigh, 'pelvis', base.clone().multiply(turn(X, first)))
      set(gaskin, thigh, base.clone().multiply(turn(X, second)))
      set(shank, gaskin, base.clone().multiply(turn(X, first - foot.fold)))
      set(joint, shank, slack)
    }
    set(hoof, joint, flat)
  }
  const m = new Matrix4()
  for (const name of joints) {
    // From the modelled place of a point to the world.
    m.makeRotationFromQuaternion(spin[name]).scale(new Vector3(size, size, size))
    const p = spot[name].clone().sub(v(at[name]).applyQuaternion(spin[name])).multiplyScalar(size).add(root)
    const e = m.elements, o = start + 12 * jointIndex[name]
    out.set([e[0]!, e[4]!, e[8]!, p.x, e[1]!, e[5]!, e[9]!, p.y, e[2]!, e[6]!, e[10]!, p.z], o)
  }
  return { spot, spin }
}

/** How far a leg leans sideways, and its reach down in its own plane. */
function lateral(d: Vector3, rest: number): [lean: number, y: number] {
  const y = -Math.sqrt(Math.max(1e-4, d.x * d.x + d.y * d.y - rest * rest))
  return [near(Math.atan2(d.y, d.x) - Math.atan2(y, rest)), y]
}
