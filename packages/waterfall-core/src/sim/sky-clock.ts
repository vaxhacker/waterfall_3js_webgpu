import {
  advance, orbitAt, orreryAt, orreryDefaults, separation, wrapDegrees, type Axis, type Orrery,
} from '@waterfallsim/studio/scene/orrery'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { skyAt } from '@waterfallsim/studio/scene/sky-state'

const rad = Math.PI / 180
const clamp = (x: number, limit: number) => Math.min(limit, Math.max(-limit, x))
const maxOffset = 365
const maxRate = .1
type ClockEdit = Partial<Record<Parameter, number>>

export const dayAt = (s: Orrery, seconds: number) => s.orreryDay + seconds * s.orreryRate

/** Start counting from today. Every start angle takes the distance covered
 * so far, so all six bodies stay where they are and only the count changes. */
function rewind(s: Settings, seconds: number, day: number): ClockEdit {
  const { bodies } = skyAt({ ...s, orreryDay: day, orreryRate: 0 }, seconds)
  const stars: ClockEdit = {}
  // An untracked star never left its dials. Far below the horizon a
  // tracked one stops at the lowest altitude its dial can hold.
  for (const [id, azimuth, altitude, track] of [
    ['B', 'sunBAzimuth', 'sunBAlt', 'sunBTrack'], ['C', 'sunCAzimuth', 'sunCAlt', 'sunCTrack'],
    ['lunar', 'lunarAzimuth', 'lunarElevation', 'orreryLunarTrack'],
  ] as const) {
    if (!s[track]) continue
    stars[azimuth] = wrapDegrees(bodies[id].azimuth)
    stars[altitude] = Math.max(controls[altitude][1], bodies[id].altitude)
  }
  return {
    ...stars,
    orrerySeason: advance(s.orrerySeason, day / s.orreryYear),
    orreryHour: advance(s.orreryHour, day * s.orrerySpin),
    orreryMoonMean: advance(s.orreryMoonMean, day / s.orreryMoonPeriod),
    orreryPlanetMean: advance(s.orreryPlanetMean, day / s.orreryPlanetPeriod),
  }
}

/** Show a chosen day now and continue from it at a chosen speed. The clock
 * is day offset plus scene seconds times rate, so a new rate alone would
 * throw the sky across the hours already played. The offset absorbs that.
 * Past its one year of travel, start the count again from the same sky. */
export function setClock(s: Settings, seconds: number, day: number, rate = s.orreryRate): ClockEdit {
  const speed = clamp(rate, maxRate)
  const offset = day - seconds * speed
  if (Math.abs(offset) <= maxOffset) return { orreryDay: Number(offset.toFixed(6)), orreryRate: speed }
  const slower = clamp(speed, maxOffset / Math.max(1, Math.abs(seconds)))
  return { ...rewind(s, seconds, day), orreryDay: -seconds * slower, orreryRate: slower }
}

/** Direction and speed for a held clock that is asked to run. */
export const cruise = orreryDefaults.orreryRate

const wholeSky = (s: Settings, day: number) => orreryAt({ ...s, orreryDay: day, orreryRate: 0 }, 0)

// Geocentric directions in the plane of the year. They do not depend on
// the observer, so an event search never needs to follow the spin.
function directions(s: Settings, day: number) {
  const a = advance(s.orrerySeason, day / s.orreryYear) * rad
  const sun: Axis = [Math.cos(a), Math.sin(a), 0]
  const moon = orbitAt(s, 'Moon', day).axis
  const track = orbitAt(s, 'Planet', day)
  if (!s.orrerySolar) return { sun, moon, planet: track.axis }
  const reach = track.distance * (s.orreryPlanetPeriod / s.orreryYear) ** (2 / 3)
  const [x, y, z] = track.axis
  const away: Axis = [sun[0] + reach * x, sun[1] + reach * y, reach * z]
  const length = Math.max(1e-12, Math.hypot(...away))
  return { sun, moon, planet: [away[0] / length, away[1] / length, away[2] / length] as Axis }
}

export type SkyEventKind = 'new' | 'full' | 'eclipse' | 'meeting'
export interface SkyEvent {
  kind: SkyEventKind
  day: number
  /** Degrees between the two centers, or from exact opposition. */
  gap: number
  name: string
  detail: string
}

const samples = 48
/** How far the search looks before it reports that it found nothing. */
export const searchDays = 730

/** Walk to the next turning point of a separation, then close in on it. */
function* turningPoints(gap: (day: number) => number, from: number, direction: 1 | -1, step: number) {
  const reach = searchDays + step
  // Leave the event under the hand instead of finding it again.
  const start = from + direction * step * .02
  // One step back, or an event within the first step would have nothing
  // behind it to turn from.
  let a = gap(start - direction * step), b = gap(start)
  const budget = Math.min(6000, Math.ceil(reach / step))
  for (let i = 1; i < budget; i++) {
    const c = gap(start + direction * step * i)
    if (b <= a && b < c) {
      let lo = start + direction * step * (i - 2), hi = start + direction * step * i
      for (let j = 0; j < 40; j++) {
        const x = lo + (hi - lo) / 3, y = hi - (hi - lo) / 3
        if (gap(x) < gap(y)) hi = y
        else lo = x
      }
      const day = (lo + hi) / 2
      if (direction * (day - start) > 0) yield { day, gap: gap(day) }
    }
    a = b
    b = c
  }
}

const above = (altitude: number, radius: number) => altitude > -radius ? 'above horizon' : 'below horizon'

function solar(s: Settings, day: number, gap: number): SkyEvent | undefined {
  const f = wholeSky(s, day)
  if (!f.hidden || f.moon.radius + f.star.radius <= gap) return
  return { kind: 'eclipse', day, gap, name: 'Solar eclipse',
    detail: `${(f.hidden * 100).toFixed(0)}% covered, ${above(f.star.altitude, f.star.radius)}` }
}
function lunar(s: Settings, day: number, gap: number): SkyEvent | undefined {
  const f = wholeSky(s, day)
  if (f.eclipse <= 0) return
  return { kind: 'eclipse', day, gap, name: 'Lunar eclipse',
    detail: `${(f.eclipse * 100).toFixed(0)}% shaded, ${above(f.moon.altitude, f.moon.radius)}` }
}

/** The next or previous event of one kind. These are events of the model's
 * two-body orbits. They match no calendar date. */
export function findEvent(s: Settings, kind: SkyEventKind, from: number, direction: 1 | -1): SkyEvent | undefined {
  const near = (a: 'sun' | 'moon' | 'planet', b: 'sun' | 'moon' | 'planet') => (day: number) => {
    const sky = directions(s, day)
    return separation(sky[a], sky[b]) / rad
  }
  const conjunction = near('sun', 'moon')
  const opposition = (day: number) => 180 - conjunction(day)
  const month = Math.min(s.orreryMoonPeriod, s.orreryYear) / samples
  if (kind === 'new' || kind === 'full') {
    const found = turningPoints(kind === 'new' ? conjunction : opposition, from, direction, month).next().value
    if (!found) return
    // A steep orbit can pass far from the Sun. Call that by its distance.
    const close = found.gap < 15
    const name = kind === 'new' ? close ? 'New moon' : 'Moon nearest Sun' : close ? 'Full moon' : 'Moon opposite Sun'
    return { kind, ...found, name, detail: `${found.gap.toFixed(1)}° from exact` }
  }
  if (kind === 'meeting') {
    const withMoon = s.orreryMoonRadius > 0
    const step = Math.min(withMoon ? s.orreryMoonPeriod : s.orreryYear, s.orreryPlanetPeriod, s.orreryYear) / samples
    const found = turningPoints(near('planet', withMoon ? 'moon' : 'sun'), from, direction, step).next().value
    if (!found) return
    return { kind, ...found, name: `${withMoon ? 'Moon' : 'Planet'} ${found.gap < 15 ? 'meets' : 'nearest'} ${withMoon ? 'planet' : 'Sun'}`, detail: `${found.gap.toFixed(1)}° apart` }
  }
  // Only a passage close enough for the discs or the shadow to touch can
  // be an eclipse. Alternate the two searches in order of time.
  const hits: SkyEvent[] = []
  for (const [gap, test] of [[conjunction, solar], [opposition, lunar]] as const) {
    if (test === lunar && s.orreryPhaseLock) continue
    for (const found of turningPoints(gap, from, direction, month)) {
      if (found.gap > 60) continue
      const event = test(s, found.day, found.gap)
      if (event) { hits.push(event); break }
    }
  }
  return hits.sort((a, b) => direction * (a.day - b.day))[0]
}

/** Name the lit part of a disc. The orbit tells waxing from waning. */
export function phaseName(lit: number, waxing: boolean) {
  if (lit < .03) return 'New'
  if (lit > .97) return 'Full'
  if (Math.abs(lit - .5) < .04) return waxing ? 'First quarter' : 'Last quarter'
  return `${waxing ? 'Waxing' : 'Waning'} ${lit < .5 ? 'crescent' : 'gibbous'}`
}
/** The lit part grows for as long as the Moon moves away from the Sun. */
export function moonWaxing(s: Settings, day: number) {
  const step = s.orreryMoonPeriod / 2000
  const gap = (at: number) => {
    const { sun, moon } = directions(s, at)
    return separation(sun, moon)
  }
  return gap(day + step) > gap(day - step)
}
