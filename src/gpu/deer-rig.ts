import type { DeerKind } from '../sim/deer'

/** Nine animals: each kind has a male, a female and a fawn of its own build. */
export const deerRoles = ['male', 'female', 'fawn'] as const
export type DeerRole = (typeof deerRoles)[number]
export interface Animal { kind: DeerKind; role: DeerRole }
export type Point3 = readonly [x: number, y: number, z: number]

/** Metres. X is the animal's left, Y up, Z forward. The origin is on the
 * ground, midway between shoulders and hips. Jaw, ears and eyes belong to the
 * head and move in deer-head.wgsl. */
export const joints = [
  'pelvis', 'loin', 'chest', 'neck1', 'neck2', 'neck3', 'head',
  'tail1', 'tail2',
  'bladeL', 'armL', 'forearmL', 'cannonL', 'pasternL', 'hoofL',
  'bladeR', 'armR', 'forearmR', 'cannonR', 'pasternR', 'hoofR',
  'thighL', 'gaskinL', 'shankL', 'fetlockL', 'clawL',
  'thighR', 'gaskinR', 'shankR', 'fetlockR', 'clawR',
] as const
export type Joint = (typeof joints)[number]
export const jointIndex = Object.fromEntries(joints.map((name, i) => [name, i])) as Record<Joint, number>

/** Where head and neck meet. Its middle is relative to the atlas, the joint
 * `head`; `axis` points from the neck into the skull. */
export interface NeckRing { middle: Point3; axis: Point3; wide: number; nape: number; throat: number }

export interface Rig {
  animal: Animal
  /** Every joint while the animal stands as it was modelled: neck raised, head level. */
  at: Record<Joint, Point3>
  /** From the back of the skull to the nose. */
  skull: number
  ring: NeckRing
  build: Build
}

/** The left side and the spine. The right side mirrors it. */
export interface Build {
  spine: readonly [pelvis: Point3, loin: Point3, chest: Point3, neck1: Point3, neck2: Point3, neck3: Point3, atlas: Point3]
  tail: readonly [Point3, Point3]
  fore: readonly [blade: Point3, shoulder: Point3, elbow: Point3, knee: Point3, fetlock: Point3, hoof: Point3]
  hind: readonly [hip: Point3, stifle: Point3, hock: Point3, fetlock: Point3, hoof: Point3]
  skull: number
  ring: readonly [wide: number, nape: number, throat: number]
  /** The trunk from tail to breast: forward, height of the middle, half width, reach up and down. */
  trunk: readonly Barrel[]
  /** Half sizes of the neck at its three joints: width, up to the nape, down to the throat. */
  neck: readonly [Point3, Point3, Point3]
  /** Thickness of bones and joints, and of the muscles, against the doe's. */
  bone: number; muscle: number
}
export type Barrel = readonly [z: number, y: number, wide: number, above: number, below: number]

const doe: Build = {
  spine: [[0, .83, -.30], [0, .83, -.08], [0, .80, .16], [0, .755, .375], [0, .87, .50], [0, .995, .58], [0, 1.11, .635]],
  tail: [[0, .835, -.465], [0, .735, -.505]],
  fore: [[.055, .865, .25], [.096, .655, .41], [.092, .555, .255], [.083, .315, .272], [.082, .092, .268], [.082, .036, .296]],
  hind: [[.085, .785, -.325], [.112, .565, -.225], [.085, .385, -.432], [.083, .10, -.417], [.083, .036, -.387]],
  skull: .30, ring: [.054, .062, .088],
  trunk: [
    [-.485, .765, .035, .045, .06], [-.42, .765, .088, .098, .12], [-.30, .755, .122, .143, .165], [-.14, .735, .13, .16, .172], [.03, .72, .142, .157, .19],
    [.17, .71, .138, .172, .202], [.29, .705, .112, .186, .192], [.385, .70, .08, .145, .152], [.45, .70, .042, .08, .09],
  ],
  neck: [[.072, .095, .125], [.057, .073, .097], [.052, .064, .088]],
  bone: 1, muscle: 1,
}

/** A stand-in for the builds that are still to be measured. */
const grow = (b: Build, k: number, girth: number, skull: number): Build => {
  const all = (points: readonly Point3[]) => points.map(([x, y, z]): Point3 => [x * k * girth, y * k, z * k])
  return {
    spine: all(b.spine) as unknown as Build['spine'], tail: all(b.tail) as unknown as Build['tail'],
    fore: all(b.fore) as unknown as Build['fore'], hind: all(b.hind) as unknown as Build['hind'],
    skull, ring: b.ring.map((r) => r * skull / b.skull) as unknown as Build['ring'],
    trunk: b.trunk.map(([z, y, w, u, d]) => [z * k, y * k, w * k * girth, u * k, d * k]),
    neck: b.neck.map((p) => p.map((x) => x * k * girth)) as unknown as Build['neck'],
    bone: k * girth, muscle: k * girth,
  }
}
const builds: Record<DeerKind, Record<DeerRole, Build>> = {
  'White-tailed deer': { male: grow(doe, 1.1, 1.14, .325), female: doe, fawn: grow(doe, .55, 1, .185) },
  'Red deer': { male: grow(doe, 1.36, 1.2, .45), female: grow(doe, 1.2, 1.05, .39), fawn: grow(doe, .72, 1, .24) },
  'Fallow deer': { male: grow(doe, 1.01, 1.12, .295), female: grow(doe, .87, 1, .265), fawn: grow(doe, .5, 1, .175) },
}

const rigs = new Map<string, Rig>()
export function rigOf(animal: Animal): Rig {
  const key = `${animal.kind} ${animal.role}`
  let rig = rigs.get(key)
  if (!rig) rigs.set(key, rig = makeRig(animal, builds[animal.kind][animal.role]))
  return rig
}

function makeRig(animal: Animal, b: Build): Rig {
  const at = {} as Record<Joint, Point3>
  const [pelvis, loin, chest, neck1, neck2, neck3, head] = b.spine
  Object.assign(at, { pelvis, loin, chest, neck1, neck2, neck3, head, tail1: b.tail[0], tail2: b.tail[1] })
  for (const [side, sign] of [['L', 1], ['R', -1]] as const) {
    const name = (names: readonly string[], points: readonly Point3[]) =>
      names.forEach((n, i) => { const [x, y, z] = points[i]!; at[(n + side) as Joint] = [sign * x, y, z] })
    name(['blade', 'arm', 'forearm', 'cannon', 'pastern', 'hoof'], b.fore)
    name(['thigh', 'gaskin', 'shank', 'fetlock', 'claw'], b.hind)
  }
  const [wide, nape, throat] = b.ring, s = b.skull
  return { animal, build: b, at, skull: s, ring: { middle: [0, -.09 * s, -.06 * s], axis: [0, .78, .626], wide, nape, throat } }
}
