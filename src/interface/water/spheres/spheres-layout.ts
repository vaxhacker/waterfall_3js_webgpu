import type { Simulation } from '../../../simulation/core/dynamics'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { headerLength, sphereAnchor, sphereStride, SuspendedField, suspension } from '../../../simulation/water/spheres/suspended'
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

interface Point { x: number; y: number }
/** `aside` is how far from the middle of the sleeve the group was put. */
export interface Frame extends Point { scale: number; aside: Point }
interface Bounds { left: number; right: number; top: number; bottom: number }
const probe = new SuspendedField()
const middling: Point = { x: 0, y: 0 }
const none: Bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Above this many turns a second the frame takes in the whole orbit. A slower
 * group is followed round. */
const brisk = .03

/** Fit the group to the sleeve, with every orb in full. The frame follows the
 * settings and a slow orbit. Drift, pulse and wobble move the orbs inside it,
 * so the picture holds still around them. A group put aside stays there, and
 * stops at the edges of the sleeve. */
export function frameOf(s: Settings, at: Sleeve, time = 0, travel = 0, put: Point = middling): Frame {
  const { spine, side, width, phone } = at, inset = phone ? 10 : 16
  const area = { left: spine + inset, right: width - inset, top: side * .14, bottom: side * .95 }
  const middle = { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 }
  const orbs = { ...none }, all = { ...none }
  // Read the rest through the scene's own settings. A copy of thousands would cost more than the frame.
  const still = Object.assign(Object.create(s) as Settings, { orbElastic: 0, orbPulse: 0, orbMerge: 0, orbDrift: 0, orbRate: 0 })
  const a = sphereAnchor(s, travel), lead = Math.round(s.orbCount), whole = Math.abs(s.orbOrbit) > brisk
  for (let turn = 0; turn < (whole ? 12 : 1); turn++) {
    if (whole) still.orbPhase = s.orbPhase + turn * 30
    probe.update(still, whole ? 0 : time, true, undefined, travel)
    for (let n = 0; n < probe.count; n++) {
      const k = headerLength + n * sphereStride, d = probe.data, x = d[k]! - a.x, y = a.y - d[k + 1]!
      const swell = 1 + s.orbPulse, r = d[k + 3]! * swell + s.orbDrift, h = d[k + 4]! * swell + s.orbDrift
      for (const box of n < lead ? [orbs, all] : [all]) {
        box.left = Math.min(box.left, x - r)
        box.right = Math.max(box.right, x + r)
        box.top = Math.min(box.top, y - h)
        box.bottom = Math.max(box.bottom, y + h)
      }
    }
  }
  if (orbs.left > orbs.right) return { ...middle, scale: 1, aside: middling }
  const room = (box: Bounds) => Math.min((area.right - area.left) / (box.right - box.left), (area.bottom - area.top) / (box.bottom - box.top))
  // Beads may leave the sleeve when room for them would make the orbs small.
  const t = Math.min(1, Math.max(0, (room(all) / room(orbs) - .6) / .2))
  const box: Bounds = { left: mix(orbs.left, all.left, t), right: mix(orbs.right, all.right, t), top: mix(orbs.top, all.top, t), bottom: mix(orbs.bottom, all.bottom, t) }
  const largest = 196 * side / 480 * (s.orbRadius / 3.6) ** .33 / s.orbRadius, scale = Math.min(largest, room(box))
  const wide = scale * (box.right - box.left) / 2, high = scale * (box.bottom - box.top) / 2
  const within = (by: number, low: number, high: number) => Math.max(Math.min(0, low), Math.min(Math.max(0, high), by))
  const aside = {
    x: within(put.x, spine + wide - middle.x, width - wide - middle.x),
    y: within(put.y, high - middle.y, side - high - middle.y),
  }
  return { x: middle.x + aside.x - scale * (box.left + box.right) / 2, y: middle.y + aside.y - scale * (box.top + box.bottom) / 2, scale, aside }
}
const places: readonly string[] = ['orbX', 'orbY', 'orbAcross', 'orbClear']
/** Where a new position moves the group on the sleeve. Several other changes
 * at once are a new scene or preset, and its group belongs in the middle. */
export function nudge(frame: Frame, was: Settings, now: Settings, at: Sleeve): Frame {
  if (sphereKeys.filter(key => now[key] !== was[key] && !places.includes(key)).length > 1) return { ...frame, aside: middling }
  const keys = placeKeys(now), unit = at.side / 480
  if (placeKeys(was)[0] !== keys[0]) return frame
  const [x = 0, y = 0] = keys.map(key => unit * (reach(key, now[key]) - reach(key, was[key])))
  return { ...frame, x: frame.x + x, y: frame.y + y, aside: { x: frame.aside.x + x, y: frame.aside.y + y } }
}
/** One look closer to the target. The last fraction of a pixel is a step, so
 * a picture that has arrived is still. */
export function ease(from: Frame, to: Frame, share: number): Frame {
  if (Math.abs(to.x - from.x) + Math.abs(to.y - from.y) + 9 * Math.abs(to.scale - from.scale) < .15) return to
  return { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share), scale: mix(from.scale, to.scale, share), aside: to.aside }
}

export interface Spot { x: number; y: number; r: number; h: number }
/** Middle, half width and half height of one form on the sleeve. */
export function spotOf(field: SuspendedField, index: number, s: Settings, travel: number, { x, y, scale }: Frame): Spot | undefined {
  if (index >= field.count) return
  const a = sphereAnchor(s, travel), k = headerLength + index * sphereStride, d = field.data
  return { x: x + (d[k]! - a.x) * scale, y: y - (d[k + 1]! - a.y) * scale, r: d[k + 3]! * scale, h: d[k + 4]! * scale }
}
