import type { DeerKind } from '../../../simulation/objects/deer/deer'
import type { DeerRole } from '../../../simulation/objects/deer/placed-deer'

/** Nine animals: each kind has a male, a female and a fawn of its own build. */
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
  /** Length of the loose hair beyond, against the doe. */
  switch: number
  fore: readonly [blade: Point3, shoulder: Point3, elbow: Point3, knee: Point3, fetlock: Point3, hoof: Point3]
  hind: readonly [hip: Point3, stifle: Point3, hock: Point3, fetlock: Point3, hoof: Point3]
  skull: number
  ring: readonly [wide: number, nape: number, throat: number]
  /** The trunk from tail to breast: forward, height of the middle, half width, reach up and down. */
  trunk: readonly Barrel[]
  /** Half sizes of the neck at its three joints: width, up to the nape, down to the throat. */
  neck: readonly [Point3, Point3, Point3]
  /** Against the doe: thickness of bones and joints, and of the muscles. */
  bone: number; muscle: number
  /** Metres of hair on the neck. A stag in the rut has a mane. */
  mane: number
  /** Against the doe, across, up and along: the trunk with its upper legs, and
   * the legs below knee and hock. */
  upper: Point3; lower: Point3
}
export type Barrel = readonly [z: number, y: number, wide: number, above: number, below: number]

const doe: Build = {
  spine: [[0, .83, -.30], [0, .83, -.08], [0, .80, .16], [0, .755, .375], [0, .87, .50], [0, .995, .58], [0, 1.11, .635]],
  tail: [[0, .835, -.465], [0, .735, -.505]], switch: 1,
  fore: [[.055, .865, .25], [.096, .655, .41], [.092, .555, .255], [.083, .315, .272], [.082, .092, .268], [.082, .036, .296]],
  hind: [[.085, .785, -.325], [.112, .575, -.212], [.085, .368, -.398], [.083, .10, -.388], [.083, .036, -.358]],
  skull: .30, ring: [.054, .062, .088],
  trunk: [
    [-.485, .765, .035, .045, .06], [-.42, .765, .088, .098, .12], [-.30, .755, .122, .143, .165], [-.14, .735, .13, .16, .172], [.03, .72, .142, .157, .19],
    [.17, .71, .138, .172, .202], [.29, .705, .112, .186, .192], [.385, .70, .08, .145, .152], [.45, .70, .042, .08, .09],
  ],
  neck: [[.072, .095, .125], [.057, .073, .097], [.052, .064, .088]],
  bone: 1, muscle: 1, mane: .013, upper: [1, 1, 1], lower: [1, 1, 1],
}

/** How another animal is built, against the doe. A fawn has long legs under a
 * short trunk, a stag a deep breast and a heavy neck: no two are one shape. */
interface Proportions {
  /** Length of the legs below elbow and knee cap, and depth, length and width of the trunk. */
  leg: number; deep: number; long: number; wide: number
  /** Length of the neck, radians that it is carried higher, and its girth from the breast to the head. */
  neck: { long: number; up: number; girth: Point3 }
  /** From the back of the skull to the nose, in metres. */
  skull: number
  bone: number; muscle: number
  mane?: number
  /** Length of the tail against a white-tail's of that size. */
  tail?: number
}
const elbow = doe.fore[2][1]
function built({ leg, deep, long, wide, neck, skull, bone, muscle, mane = doe.mane, tail = 1 }: Proportions): Build {
  const high = (y: number) => y < elbow ? y * leg : elbow * leg + (y - elbow) * deep
  const point = ([x, y, z]: Point3): Point3 => [x * wide, high(y), z * long]
  const all = (points: readonly Point3[]) => points.map(point)
  // The neck swings up and grows about the place where it leaves the breast.
  const [pelvis, loin, chest, ...rest] = doe.spine, [, by, bz] = doe.spine[3], [, ny, nz] = point(doe.spine[3])
  const necks = rest.map(([, y, z]): Point3 => {
    const up = neck.long * (y - by), out = neck.long * (z - bz), sin = Math.sin(neck.up), cos = Math.cos(neck.up)
    return [0, ny + up * cos + out * sin, nz + out * cos - up * sin]
  })
  const size = skull / doe.skull
  return {
    spine: [...all([pelvis, loin, chest]), ...necks] as unknown as Build['spine'], tail: [point(doe.tail[0]), point(doe.tail[1].map((v, i) => doe.tail[0][i]! + tail * (v - doe.tail[0][i]!)) as unknown as Point3)], switch: tail,
    fore: all(doe.fore) as unknown as Build['fore'], hind: all(doe.hind) as unknown as Build['hind'],
    // The heavier the neck, the more of it reaches the head.
    skull, ring: doe.ring.map((r) => r * size * (1 + .3 * (neck.girth[2] / size - 1))) as unknown as Build['ring'],
    trunk: doe.trunk.map(([z, y, w, above, below]) => [z * long, high(y), w * wide, above * deep, below * deep]),
    neck: doe.neck.map((sizes, i) => sizes.map((r) => r * neck.girth[i]!)) as unknown as Build['neck'],
    bone, muscle, mane, upper: [wide, deep, long], lower: [bone, leg, bone],
  }
}
const builds: Record<DeerKind, Record<DeerRole, Build>> = {
  'White-tailed deer': {
    male: built({ leg: 1.1, deep: 1.14, long: 1.12, wide: 1.14, neck: { long: 1.05, up: -.1, girth: [1.35, 1.5, 1.35] }, skull: .325, bone: 1.12, muscle: 1.16 }),
    female: doe,
    fawn: built({ leg: .66, deep: .47, long: .5, wide: .52, neck: { long: .52, up: .05, girth: [.5, .52, .56] }, skull: .19, bone: .62, muscle: .5 }),
  },
  'Red deer': {
    male: built({ leg: 1.34, deep: 1.42, long: 1.36, wide: 1.38, neck: { long: 1.26, up: -.06, girth: [2.1, 2.45, 2.1] }, skull: .45, bone: 1.36, muscle: 1.42, mane: .085, tail: .6 }),
    female: built({ leg: 1.24, deep: 1.22, long: 1.22, wide: 1.15, neck: { long: 1.28, up: .04, girth: [1.12, 1.15, 1.15] }, skull: .39, bone: 1.2, muscle: 1.14, tail: .6 }),
    fawn: built({ leg: .9, deep: .66, long: .68, wide: .66, neck: { long: .72, up: .04, girth: [.68, .7, .74] }, skull: .25, bone: .8, muscle: .66, tail: .6 }),
  },
  'Fallow deer': {
    male: built({ leg: .96, deep: 1.06, long: 1.02, wide: 1.08, neck: { long: .95, up: -.06, girth: [1.25, 1.35, 1.2] }, skull: .285, bone: .98, muscle: 1.1 }),
    female: built({ leg: .86, deep: .92, long: .9, wide: .92, neck: { long: .92, up: 0, girth: [.9, .92, .92] }, skull: .255, bone: .86, muscle: .92 }),
    fawn: built({ leg: .58, deep: .43, long: .46, wide: .46, neck: { long: .48, up: .05, girth: [.46, .48, .5] }, skull: .17, bone: .54, muscle: .45 }),
  },
}

const rigs = new Map<string, Rig>()
export function rigOf(animal: Animal): Rig {
  const key = `${animal.kind} ${animal.role}`
  let rig = rigs.get(key)
  if (!rig) {
    rig = makeRig(animal, builds[animal.kind][animal.role])
    rigs.set(key, rig)
  }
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
