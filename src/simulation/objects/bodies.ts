/**
 * The things that float, fly and sink: drops, stones and what people throw in,
 * and how they are copied, saved and read back. How they move is in dynamics.ts.
 */
import type { Vector3 } from 'three'
import { checker, type CheckerDrive } from './checker'
import { capped, count, flag, number, record, xyz } from '../scenes/sharing/checks'
import { duckDensity } from './duck'
import type { Settings } from '../settings/settings'
import { skipControls } from '../water/skipping/skipping'
import { spinDial, stoneAtRelease, stoneColors, stoneShapes, type Stone } from './stone'

export const MAX_BODIES = 4096

export const solidDensity = {
  stone: 2650,
  Cork: 410,
  Rubber: 940,
  Steel: 7850,
  'Beach ball': 85,
  Wood: 670,
  Door: 530,
  Crate: 345,
  'Tennis ball': 380,
  Basketball: 92,
  Checkerball: 92,
  Ball: 750,
  'Oil drum': 425,
  'Rubber duck': duckDensity,
}
type Kind = 'drop' | keyof typeof solidDensity

export interface Body {
  kind: Kind
  p: Vector3
  v: Vector3
  radius: number
  age: number
  skips: number
  angle: number
  pitch?: number
  pitchRate?: number
  heat?: number
  overBrink?: boolean
  /** Originating suspended material hue offset for airborne droplets. */
  suspended?: number
  stone?: Stone
  drive?: CheckerDrive
}

/** The same thing at the same place, for a photo. */
export const copyBody = (b: Body): Body => ({
  ...b,
  p: b.p.clone(),
  v: b.v.clone(),
  ...(b.drive && { drive: { ...b.drive } }),
  ...(b.stone && { stone: { ...b.stone } }),
})

/** What a file holds of it. */
export const savedBody = (b: Body) => ({
  ...b,
  p: b.p.toArray(),
  v: b.v.toArray(),
  age: capped(b.age),
})

/** Check everything in the water of a file. */
export function readBodies(value: unknown, s: Settings) {
  if (!Array.isArray(value) || value.length > MAX_BODIES) throw Error('Invalid body count')
  const bodies = value.map((body) => readBody(body, s))
  if (bodies.filter((b) => b.drive).length > 1) throw Error('Duplicate checkerball')
  return bodies
}

const isKind = (x: unknown): x is Kind =>
  x === 'drop' || (typeof x === 'string' && Object.hasOwn(solidDensity, x))

function readBody(value: unknown, s: Settings): Body {
  const b = record(value)
  const { kind } = b
  if (!isKind(kind)) throw Error('Unknown body')
  const drive = kind === 'Checkerball' ? readDrive(b.drive) : undefined
  return {
    kind,
    p: xyz(b.p),
    v: xyz(b.v),
    // Only the checkerball stays for longer than 30 s.
    age: number(b.age, 0, drive ? 1e6 : 30),
    radius: drive
      ? number(b.radius, Number.MIN_VALUE, checker.controls.checkerBall[2])
      : number(b.radius, kind === 'drop' ? 1e-9 : 0.00001, 0.6),
    angle: number(b.angle),
    skips: count(b.skips),
    ...(drive && { drive }),
    // Files from before these existed do without them.
    ...(kind === 'Rubber duck' && {
      pitch: number(b.pitch ?? 0, -0.82, 0.82),
      pitchRate: number(b.pitchRate ?? 0, -50, 50),
    }),
    ...(kind === 'Oil drum' && { heat: number(b.heat ?? 1, 0, 1) }),
    ...(kind === 'drop' && b.suspended !== undefined && { suspended: number(b.suspended, -1, 1) }),
    ...(b.overBrink !== undefined && { overBrink: flag(b.overBrink) }),
    ...(kind === 'stone' && { stone: readStone(b.stone, s) }),
  }
}

function readDrive(value: unknown): CheckerDrive {
  const drive = record(value)
  const { checkerX, checkerZ } = checker.controls
  return {
    x: number(drive.x, checkerX[1], checkerX[2]),
    z: number(drive.z, checkerZ[1], checkerZ[2]),
    phase: number(drive.phase, 0, Math.PI * 2),
    compression: number(drive.compression, 0, 1),
  }
}

/** A stone in an old file has no shape of its own and takes the one in the settings. */
function readStone(value: unknown, s: Settings): Stone {
  if (value === undefined) return stoneAtRelease(s)
  const stone = record(value)
  const skipShape = stoneShapes.find((shape) => shape === stone.skipShape)
  const skipColor = stoneColors.find((color) => color === stone.skipColor)
  if (!skipShape || !skipColor) throw Error('Invalid stone')
  const { skipEnglish } = skipControls
  return {
    skipShape,
    skipColor,
    skipEnglish: number(stone.skipEnglish, skipEnglish[1], skipEnglish[2]),
    spin: number(stone.spin, spinDial[1], spinDial[2]),
  }
}
