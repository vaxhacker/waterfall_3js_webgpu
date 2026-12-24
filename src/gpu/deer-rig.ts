import type { DeerKind } from '../sim/deer'

/** Nine animals: each kind has a male, a female and a fawn of its own build. */
export const deerRoles = ['male', 'female', 'fawn'] as const
export type DeerRole = (typeof deerRoles)[number]
export interface Animal { kind: DeerKind; role: DeerRole }
export type Point3 = readonly [x: number, y: number, z: number]

/** Metres. X is the animal's left, Y up, Z forward. The origin is on the
 * ground, midway between shoulders and hips. */
export const joints = [
  'pelvis', 'loin', 'chest', 'neck1', 'neck2', 'neck3', 'head', 'jaw', 'earL', 'earR', 'eyeL', 'eyeR',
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
}

/** The left side and the spine. The right side mirrors it. */
interface Build {
  spine: readonly [pelvis: Point3, loin: Point3, chest: Point3, neck1: Point3, neck2: Point3, neck3: Point3, atlas: Point3]
  tail: readonly [Point3, Point3]
  fore: readonly [blade: Point3, shoulder: Point3, elbow: Point3, knee: Point3, fetlock: Point3, hoof: Point3]
  hind: readonly [hip: Point3, stifle: Point3, hock: Point3, fetlock: Point3, hoof: Point3]
  skull: number
  ring: readonly [wide: number, nape: number, throat: number]
}

const doe: Build = {
  spine: [[0, .83, -.33], [0, .83, -.08], [0, .80, .16], [0, .755, .40], [0, .86, .515], [0, .98, .595], [0, 1.09, .655]],
  tail: [[0, .845, -.485], [0, .745, -.54]],
  fore: [[.062, .865, .265], [.098, .655, .425], [.092, .555, .275], [.083, .305, .29], [.082, .088, .287], [.082, .034, .318]],
  hind: [[.085, .79, -.335], [.118, .575, -.215], [.088, .378, -.452], [.084, .098, -.432], [.084, .034, -.398]],
  skull: .30, ring: [.054, .062, .088],
}

/** A stand-in for the builds that are still to be measured. */
const grow = (b: Build, k: number, girth: number, skull: number): Build => {
  const all = (points: readonly Point3[]) => points.map(([x, y, z]): Point3 => [x * k * girth, y * k, z * k])
  return {
    spine: all(b.spine) as unknown as Build['spine'], tail: all(b.tail) as unknown as Build['tail'],
    fore: all(b.fore) as unknown as Build['fore'], hind: all(b.hind) as unknown as Build['hind'],
    skull, ring: b.ring.map((r) => r * skull / b.skull * girth) as unknown as Build['ring'],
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
  // The head's own joints are placed relative to the skull until HEAD measures them.
  const s = b.skull, skull = (x: number, y: number, z: number): Point3 => [head[0] + x * s, head[1] + y * s, head[2] + z * s]
  Object.assign(at, {
    jaw: skull(0, -.08, .2), earL: skull(.17, .2, .06), earR: skull(-.17, .2, .06), eyeL: skull(.19, .1, .38), eyeR: skull(-.19, .1, .38),
  })
  for (const [side, sign] of [['L', 1], ['R', -1]] as const) {
    const name = (names: readonly string[], points: readonly Point3[]) =>
      names.forEach((n, i) => { const [x, y, z] = points[i]!; at[(n + side) as Joint] = [sign * x, y, z] })
    name(['blade', 'arm', 'forearm', 'cannon', 'pastern', 'hoof'], b.fore)
    name(['thigh', 'gaskin', 'shank', 'fetlock', 'claw'], b.hind)
  }
  const [wide, nape, throat] = b.ring
  return { animal, at, skull: s, ring: { middle: [0, -.09 * s, -.06 * s], axis: [0, .78, .626], wide, nape, throat } }
}
