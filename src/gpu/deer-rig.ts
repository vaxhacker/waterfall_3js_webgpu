import type { DeerKind } from '@waterfallsim/studio/scene/deer'
import type { DeerRole } from '@waterfallsim/studio/scene/placed-deer'

/** Nine animals: each kind has a male, a female and a fawn of its own build. */
export interface Animal {
  kind: DeerKind
  role: DeerRole
}
export type Point3 = readonly [x: number, y: number, z: number]

/** Metres. X is the animal's left, Y up, Z forward. The origin is on the
 * ground, midway between shoulders and hips. Jaw, ears and eyes belong to the
 * head and move in deer-head.wgsl. */
export const joints = [
  'pelvis',
  'loin',
  'chest',
  'neck1',
  'neck2',
  'neck3',
  'head',
  'tail1',
  'tail2',
  'bladeL',
  'armL',
  'forearmL',
  'cannonL',
  'pasternL',
  'hoofL',
  'bladeR',
  'armR',
  'forearmR',
  'cannonR',
  'pasternR',
  'hoofR',
  'thighL',
  'gaskinL',
  'shankL',
  'fetlockL',
  'clawL',
  'thighR',
  'gaskinR',
  'shankR',
  'fetlockR',
  'clawR',
] as const
export type Joint = (typeof joints)[number]
export const jointIndex = Object.fromEntries(joints.map((name, i) => [name, i])) as Record<Joint, number>

/** Where head and neck meet. Its middle is relative to the atlas, the joint
 * `head`; `axis` points from the neck into the skull. */
export interface NeckRing {
  middle: Point3
  axis: Point3
  wide: number
  nape: number
  throat: number
}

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
  spine: readonly [
    pelvis: Point3,
    loin: Point3,
    chest: Point3,
    neck1: Point3,
    neck2: Point3,
    neck3: Point3,
    atlas: Point3,
  ]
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
  bone: number
  muscle: number
  /** Metres of hair on the neck. A stag in the rut has a mane. */
  mane: number
  /** Against the doe, across, up and along: the trunk with its upper legs, and
   * the legs below knee and hock. */
  upper: Point3
  lower: Point3
}
export type Barrel = readonly [z: number, y: number, wide: number, above: number, below: number]

const doe: Build = {
  spine: [
    [0, 0.83, -0.3],
    [0, 0.83, -0.08],
    [0, 0.8, 0.16],
    [0, 0.755, 0.375],
    [0, 0.87, 0.5],
    [0, 0.995, 0.58],
    [0, 1.11, 0.635],
  ],
  tail: [
    [0, 0.835, -0.465],
    [0, 0.735, -0.505],
  ],
  switch: 1,
  fore: [
    [0.055, 0.865, 0.25],
    [0.096, 0.655, 0.41],
    [0.092, 0.555, 0.255],
    [0.083, 0.315, 0.272],
    [0.082, 0.092, 0.268],
    [0.082, 0.036, 0.296],
  ],
  hind: [
    [0.085, 0.785, -0.325],
    [0.112, 0.575, -0.212],
    [0.085, 0.368, -0.398],
    [0.083, 0.1, -0.388],
    [0.083, 0.036, -0.358],
  ],
  skull: 0.3,
  ring: [0.054, 0.062, 0.088],
  trunk: [
    [-0.485, 0.765, 0.035, 0.045, 0.06],
    [-0.42, 0.765, 0.088, 0.098, 0.12],
    [-0.3, 0.755, 0.122, 0.143, 0.165],
    [-0.14, 0.735, 0.13, 0.16, 0.172],
    [0.03, 0.72, 0.142, 0.157, 0.19],
    [0.17, 0.71, 0.138, 0.172, 0.202],
    [0.29, 0.705, 0.112, 0.186, 0.192],
    [0.385, 0.7, 0.08, 0.145, 0.152],
    [0.45, 0.7, 0.042, 0.08, 0.09],
  ],
  neck: [
    [0.072, 0.095, 0.125],
    [0.057, 0.073, 0.097],
    [0.052, 0.064, 0.088],
  ],
  bone: 1,
  muscle: 1,
  mane: 0.013,
  upper: [1, 1, 1],
  lower: [1, 1, 1],
}

/** How another animal is built, against the doe. A fawn has long legs under a
 * short trunk, a stag a deep breast and a heavy neck: no two are one shape. */
interface Proportions {
  /** Length of the legs below elbow and knee cap, and depth, length and width of the trunk. */
  leg: number
  deep: number
  long: number
  wide: number
  /** Length of the neck, radians that it is carried higher, and its girth from the breast to the head. */
  neck: { long: number; up: number; girth: Point3 }
  /** From the back of the skull to the nose, in metres. */
  skull: number
  bone: number
  muscle: number
  mane?: number
  /** Length of the tail against a white-tail's of that size. */
  tail?: number
}
const elbow = doe.fore[2][1]
function built({
  leg,
  deep,
  long,
  wide,
  neck,
  skull,
  bone,
  muscle,
  mane = doe.mane,
  tail = 1,
}: Proportions): Build {
  const high = (y: number) => (y < elbow ? y * leg : elbow * leg + (y - elbow) * deep)
  const point = ([x, y, z]: Point3): Point3 => [x * wide, high(y), z * long]
  const all = (points: readonly Point3[]) => points.map(point)
  // The neck swings up and grows about the place where it leaves the breast.
  const [pelvis, loin, chest, ...rest] = doe.spine,
    [, by, bz] = doe.spine[3],
    [, ny, nz] = point(doe.spine[3])
  const necks = rest.map(([, y, z]): Point3 => {
    const up = neck.long * (y - by),
      out = neck.long * (z - bz),
      sin = Math.sin(neck.up),
      cos = Math.cos(neck.up)
    return [0, ny + up * cos + out * sin, nz + out * cos - up * sin]
  })
  const size = skull / doe.skull
  return {
    spine: [...all([pelvis, loin, chest]), ...necks] as unknown as Build['spine'],
    tail: [
      point(doe.tail[0]),
      point(doe.tail[1].map((v, i) => doe.tail[0][i]! + tail * (v - doe.tail[0][i]!)) as unknown as Point3),
    ],
    switch: tail,
    fore: all(doe.fore) as unknown as Build['fore'],
    hind: all(doe.hind) as unknown as Build['hind'],
    // The heavier the neck, the more of it reaches the head.
    skull,
    ring: doe.ring.map(r => r * size * (1 + 0.3 * (neck.girth[2] / size - 1))) as unknown as Build['ring'],
    trunk: doe.trunk.map(([z, y, w, above, below]) => [
      z * long,
      high(y),
      w * wide,
      above * deep,
      below * deep,
    ]),
    neck: doe.neck.map((sizes, i) => sizes.map(r => r * neck.girth[i]!)) as unknown as Build['neck'],
    bone,
    muscle,
    mane,
    upper: [wide, deep, long],
    lower: [bone, leg, bone],
  }
}
const builds: Record<DeerKind, Record<DeerRole, Build>> = {
  'White-tailed deer': {
    male: built({
      leg: 1.1,
      deep: 1.14,
      long: 1.12,
      wide: 1.14,
      neck: { long: 1.05, up: -0.1, girth: [1.35, 1.5, 1.35] },
      skull: 0.325,
      bone: 1.12,
      muscle: 1.16,
    }),
    female: doe,
    fawn: built({
      leg: 0.66,
      deep: 0.47,
      long: 0.5,
      wide: 0.52,
      neck: { long: 0.52, up: 0.05, girth: [0.5, 0.52, 0.56] },
      skull: 0.19,
      bone: 0.62,
      muscle: 0.5,
    }),
  },
  'Red deer': {
    male: built({
      leg: 1.34,
      deep: 1.42,
      long: 1.36,
      wide: 1.38,
      neck: { long: 1.26, up: -0.06, girth: [2.1, 2.45, 2.1] },
      skull: 0.45,
      bone: 1.36,
      muscle: 1.42,
      mane: 0.085,
      tail: 0.6,
    }),
    female: built({
      leg: 1.24,
      deep: 1.22,
      long: 1.22,
      wide: 1.15,
      neck: { long: 1.28, up: 0.04, girth: [1.12, 1.15, 1.15] },
      skull: 0.39,
      bone: 1.2,
      muscle: 1.14,
      tail: 0.6,
    }),
    fawn: built({
      leg: 0.9,
      deep: 0.66,
      long: 0.68,
      wide: 0.66,
      neck: { long: 0.72, up: 0.04, girth: [0.68, 0.7, 0.74] },
      skull: 0.25,
      bone: 0.8,
      muscle: 0.66,
      tail: 0.6,
    }),
  },
  'Fallow deer': {
    male: built({
      leg: 0.96,
      deep: 1.06,
      long: 1.02,
      wide: 1.08,
      neck: { long: 0.95, up: -0.06, girth: [1.25, 1.35, 1.2] },
      skull: 0.285,
      bone: 0.98,
      muscle: 1.1,
    }),
    female: built({
      leg: 0.86,
      deep: 0.92,
      long: 0.9,
      wide: 0.92,
      neck: { long: 0.92, up: 0, girth: [0.9, 0.92, 0.92] },
      skull: 0.255,
      bone: 0.86,
      muscle: 0.92,
    }),
    fawn: built({
      leg: 0.58,
      deep: 0.43,
      long: 0.46,
      wide: 0.46,
      neck: { long: 0.48, up: 0.05, girth: [0.46, 0.48, 0.5] },
      skull: 0.17,
      bone: 0.54,
      muscle: 0.45,
    }),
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
  for (const [side, sign] of [
    ['L', 1],
    ['R', -1],
  ] as const) {
    const name = (names: readonly string[], points: readonly Point3[]) =>
      names.forEach((n, i) => {
        const [x, y, z] = points[i]!
        at[(n + side) as Joint] = [sign * x, y, z]
      })
    name(['blade', 'arm', 'forearm', 'cannon', 'pastern', 'hoof'], b.fore)
    name(['thigh', 'gaskin', 'shank', 'fetlock', 'claw'], b.hind)
  }
  const [wide, nape, throat] = b.ring,
    s = b.skull
  return {
    animal,
    build: b,
    at,
    skull: s,
    ring: { middle: [0, -0.09 * s, -0.06 * s], axis: [0, 0.78, 0.626], wide, nape, throat },
  }
}
