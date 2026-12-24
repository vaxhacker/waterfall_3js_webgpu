/**
 * The things that float, fly and sink: drops, stones and what people throw in.
 * How they move is in dynamics.ts.
 */
import type { Vector3 } from 'three'
import type { CheckerDrive } from './checker'
import { duckDensity } from './duck'
import type { Stone } from './stone'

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
