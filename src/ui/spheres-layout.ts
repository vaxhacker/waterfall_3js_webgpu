import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { dripMoment, hangingDrop } from '@waterfallsim/studio/scene/drips'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { headerLength, sphereAnchor, sphereStride, SuspendedField, suspension } from '@waterfallsim/studio/scene/suspended'
import { sphereBank } from '@waterfallsim/studio/ui/suspended'

export const sphereKeys = Object.keys(suspension.controls) as (keyof typeof suspension.controls)[]
export type SphereKey = (typeof sphereKeys)[number]
/** Where the drawing reads the moving cluster. It never writes to it. */
export type SphereFeed = () => Pick<Simulation, 'time' | 'riverTravel' | 'spheres' | 'bodies' | 'terrain'>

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
  now.gravity !== was.gravity || now.viscosity !== was.viscosity || now.riverEnabled !== was.riverEnabled || now.density !== was.density || now.tension !== was.tension ||
  now.quality !== was.quality || sphereKeys.some(key => now[key] !== was[key]))

export interface Sleeve {
  width: number
  height: number
  phone: boolean
  /** The dark fold on the left. The printed square starts at its edge. */
  spine: number
  gridLeft: number
  side: number
  cell: number
}
export function sleeve(width: number, height: number): Sleeve {
  const phone = width < 570, spine = phone ? 54 : 66
  // The placement keys need 11 px on either side. Keep the printed
  // square centered over them even when the height limits its size.
  const gutter = phone ? 11 : 28
  const side = Math.round(Math.max(124, Math.min(width - spine - 2 * gutter, height - (phone ? 324 : 276))))
  const gridLeft = phone ? Math.round((width + spine - side) / 2) : spine
  return { width, height, phone, spine, gridLeft, side, cell: side / 8 }
}

interface Point { x: number; y: number }
/** Offset within the printed sleeve after fitting the group. */
export interface Frame extends Point { scale: number; aside: Point }
interface Bounds { left: number; right: number; top: number; bottom: number }
const probe = new SuspendedField()
const middling: Point = { x: 0, y: 0 }
/** The sleeve suggests the actual placement while leaving room for the entire orbit. */
function placement(s: Settings, side: number): Point {
  const unit = side * .14
  const offset = (v: number) => unit * Math.tanh(v)
  return s.orbAnchor >= 1 ? { x: offset(s.orbAcross / 60), y: offset(-.7 - s.orbAlong * .05) }
    : { x: offset((s.orbX + .5) / 3), y: offset((3 - s.orbY) / 2.5) }
}
const none: Bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Above this many turns a second the frame takes in the whole orbit. A slower
 * group is followed round. */
const brisk = .03

/** Frame the drop just before release. Sample the same few events every
 * time so a growing drop never makes the whole sleeve zoom in and out. */
function hangingRoom(s: Settings) {
  if (!s.orbDrip || s.orbCount < .5) return 0
  const parent = s.orbRadius * (1 + s.orbPulse)
  let reach = 0
  for (let event = 1; event <= 8; event++) {
    const drop = hangingDrop(s, event, dripMoment(s, event), parent)
    reach = Math.max(reach, drop.reach + 1.12 * drop.radius)
  }
  return reach
}

/** Fit the group to the sleeve, with every orb in full. The frame follows the
 * settings and a slow orbit. Drift, pulse and wobble move the orbs inside it,
 * so the picture holds still around them. */
export function frameOf(s: Settings, at: Sleeve, time = 0, travel = 0, put: Point = placement(s, at.side)): Frame {
  const { spine, side, width, phone } = at, inset = phone ? 10 : 16
  const area = { left: spine + inset, right: width - inset, top: Math.max(28, side * .12), bottom: side - (phone ? 27 : 36) }
  const middle = { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 }
  const orbs = { ...none }, all = { ...none }
  // Read the rest through the scene's own settings. A copy of thousands would cost more than the frame.
  const still = Object.assign(draftFrame(s), { orbElastic: 0, orbPulse: 0, orbMerge: 0, orbDrift: 0, orbRate: 0 })
  const a = sphereAnchor(s, travel), lead = Math.round(s.orbCount), whole = Math.abs(s.orbOrbit) > brisk
  const swell = 1 + s.orbPulse, stretch = Math.exp(.42 * s.orbElastic / Math.sqrt(.74 + .26 * s.orbTension))
  const across = swell * Math.sqrt(stretch), tall = swell * stretch
  for (let turn = 0; turn < (whole ? 12 : 1); turn++) {
    if (whole) still.orbPhase = s.orbPhase + turn * 30
    probe.update(still, whole ? 0 : time, true, undefined, travel)
    for (let n = 0; n < probe.count; n++) {
      const k = headerLength + n * sphereStride, d = probe.data, x = d[k]! - a.x, y = a.y - d[k + 1]!
      const r = d[k + 3]! * across + s.orbDrift, h = d[k + 4]! * tall + s.orbDrift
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
  box.bottom = Math.max(box.bottom, orbs.bottom + hangingRoom(s))
  const largest = 196 * side / 480 * (s.orbRadius / 3.6) ** .33 / s.orbRadius, scale = Math.min(largest, room(box))
  const wide = scale * (box.right - box.left) / 2, high = scale * (box.bottom - box.top) / 2
  const within = (by: number, low: number, high: number) => Math.max(Math.min(0, low), Math.min(Math.max(0, high), by))
  const aside = {
    x: within(put.x, area.left + wide - middle.x, area.right - wide - middle.x),
    y: within(put.y, area.top + high - middle.y, area.bottom - high - middle.y),
  }
  return { x: middle.x + aside.x - scale * (box.left + box.right) / 2, y: middle.y + aside.y - scale * (box.top + box.bottom) / 2, scale, aside }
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
