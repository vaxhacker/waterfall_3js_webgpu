import type { Simulation } from '../sim/dynamics'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { headerLength, sphereAnchor, sphereStride, SuspendedField, suspension } from '../sim/suspended'
import { sphereBank } from './suspended'

export const sphereKeys = Object.keys(suspension.controls) as (keyof typeof suspension.controls)[]
export type SphereKey = (typeof sphereKeys)[number]
/** Where the drawing reads the moving cluster. It never writes to it. */
export type SphereFeed = () => Pick<Simulation, 'time' | 'riverTravel' | 'spheres' | 'bodies'>

/** Settings that count whole things get a pair of switches. */
export const counted: ReadonlySet<string> =
  new Set<SphereKey>(['orbCount', 'orbRibbons', 'orbSatellites', 'orbSeed', 'orbHalfTurns', 'orbDripSites'])

const inOrder = (fields: readonly SphereKey[]) => [...fields.filter(key => counted.has(key)), ...fields.filter(key => !counted.has(key))]

export interface SpherePage { title: string; fields: readonly SphereKey[] }
/** The printed index: the bank's own settings first, then its ten groups. */
export const spherePages: readonly SpherePage[] = [
  { title: 'Suspended spheres', fields: sphereBank.fields! }, ...sphereBank.groups!,
].map(({ title, fields }) => ({ title, fields: inOrder(fields as readonly SphereKey[]) }))
export const pageOf = (key: string) => spherePages.findIndex(({ fields }) => (fields as readonly string[]).includes(key))

/** A value to the last digit of its step, so numbers keep their width. */
export function valueText(key: Parameter, value: number) {
  const [, , , step, unit] = controls[key]
  return value.toFixed(String(step).split('.')[1]?.length ?? 0) + (unit === '%' || unit === '×' || unit === '°' ? '' : ' ') + unit
}

/** Everything the drawing depends on. Others may change without a repaint. */
export const spheresChanged = (now?: Settings, was?: Settings) => now !== was && (!now || !was || now.routes !== was.routes ||
  now.riverEnabled !== was.riverEnabled || now.density !== was.density || now.tension !== was.tension ||
  now.quality !== was.quality || sphereKeys.some(key => now[key] !== was[key]))

export interface Sleeve {
  width: number
  height: number
  phone: boolean
  /** The dark fold on the left. The printed square starts at its edge. */
  spine: number
  side: number
  cell: number
}
export function sleeve(width: number, height: number): Sleeve {
  const phone = width < 500, spine = phone ? 50 : 58
  // Seven rows of controls and the strip fit under the square.
  const side = phone
    ? Math.round(Math.min(width - spine - 38, height * .47))
    : Math.round(Math.max(300, Math.min(width - spine - 74, height - 272)))
  return { width, height, phone, spine, side, cell: side / 8 }
}

/** A range on a short line: true to scale near the middle, closer together
 * towards the ends, so a drag is fine where the scenes are. */
interface Reach { mid: number; end: number; half: number; room: number }
const reaches: Partial<Record<Parameter, Reach>> = {
  orbX: { mid: 0, end: 12, half: 3.5, room: 84 },
  orbY: { mid: 3, end: 9, half: 3, room: -84 },
  orbAcross: { mid: 0, end: 100, half: 40, room: 84 },
  orbClear: { mid: 1.9, end: 10.1, half: 3, room: -84 },
}
/** Pixels from the middle of the group's field, at a sleeve 480 wide. */
export function reach(key: Parameter, value: number) {
  const { mid, end, half, room } = reaches[key]!, d = value - mid
  return room * d / (Math.abs(d) + half) * (end + half) / end
}
export function unreach(key: Parameter, pixels: number) {
  const { mid, end, half, room } = reaches[key]!, u = pixels / (room * (end + half) / end)
  return mid + half * u / Math.max(1e-3, 1 - Math.min(.999, Math.abs(u)))
}
/** At the lip and in the river the pool position rests, and the group is
 * placed across the channel and over its water instead. */
export const placeKeys = (s: Settings): readonly [Parameter, Parameter] =>
  s.orbAnchor >= 1 ? ['orbAcross', 'orbClear'] : ['orbX', 'orbY']

export interface Frame { x: number; y: number; scale: number }
const probe = new SuspendedField()
/** Fit the whole cluster to the sleeve. The size of the frame follows the
 * settings and never the motion, so the picture holds still around the orbs. */
export function frameOf(s: Settings, at: Sleeve): Frame {
  const unit = at.side / 480, [across, up] = placeKeys(s)
  const x = at.spine + at.side * .6 + unit * reach(across, s[across]), y = at.side * .47 + unit * reach(up, s[up])
  let wide = .1, high = .1
  const still: Settings = { ...s, orbStretch: 1, orbElastic: 0, orbSatellites: 0, orbMerge: 0, orbAnchor: 0, orbY: 40, orbDrift: 0 }
  for (let i = 0; i < 12 && s.orbCount >= .5; i++) {
    still.orbPhase = s.orbPhase + i * 30
    probe.update(still, 0, true)
    for (let n = 0; n < probe.count; n++) {
      const k = headerLength + n * sphereStride, r = probe.data[k + 3]!
      wide = Math.max(wide, Math.abs(probe.data[k]! - s.orbX) + r)
      high = Math.max(high, Math.abs(probe.data[k + 1]! - 40) + r)
    }
  }
  wide += s.orbDrift
  high += s.orbDrift
  const largest = 196 * (s.orbRadius / 3.6) ** .33 / s.orbRadius
  return { x, y, scale: unit * Math.min(largest, 350 / wide, 250 / high) }
}

export interface Spot { x: number; y: number; r: number; h: number }
/** Middle, half width and half height of one form on the sleeve. */
export function spotOf(field: SuspendedField, index: number, s: Settings, travel: number, { x, y, scale }: Frame): Spot | undefined {
  if (index >= field.count) return
  const a = sphereAnchor(s, travel), k = headerLength + index * sphereStride, d = field.data
  return { x: x + (d[k]! - a.x) * scale, y: y - (d[k + 1]! - a.y) * scale, r: d[k + 3]! * scale, h: d[k + 4]! * scale }
}
