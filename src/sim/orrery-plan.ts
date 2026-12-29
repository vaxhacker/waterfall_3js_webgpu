import { advance, observer, orbitAt, wrapDegrees, type Axis } from '@waterfallsim/studio/scene/orrery'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bearings, moveBody, type Body, type SkyEdit } from '@waterfallsim/studio/scene/sky-edit'
import type { Sky } from '@waterfallsim/studio/scene/sky-state'

const rad = Math.PI / 180
const round = (value: number, digits = 6) => Number(value.toFixed(digits))

/** Undo the observer's rotation. The result is measured from the equinox
 * in the plane of the year, with +z towards its north pole. */
export function eclipticAxis(s: Settings, day: number, axis: Axis): Axis {
  const { horizontal } = observer(s, day)
  const along = ([x, y, z]: Axis) => axis[0] * x + axis[1] * y + axis[2] * z
  return [along(horizontal([1, 0, 0])), along(horizontal([0, 1, 0])), along(horizontal([0, 0, 1]))]
}

const tracks = { moon: 'Moon', planet: 'Planet' } as const

/** The point of a path under one bearing. The path is `base` plus an ellipse
 * around the focus, all in the plane of the year. Setting its sideways part
 * to zero leaves one sine, so the answer is exact. A path that never passes
 * under the bearing gives its nearest place. */
function meet(side: Axis, facing: Axis, now: number, base: Axis, size: number, e: number, near: Axis, ahead: Axis) {
  const dot = (a: Axis, b: Axis) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const at = (v: number): Axis => {
    const r = size * (1 - e * e) / (1 + e * Math.cos(v)), c = r * Math.cos(v), k = r * Math.sin(v)
    return [base[0] + c * near[0] + k * ahead[0], base[1] + c * near[1] + k * ahead[1], base[2] + c * near[2] + k * ahead[2]]
  }
  const offset = dot(side, base), reach = size * (1 - e * e)
  const a = offset * e + reach * dot(side, near), b = reach * dot(side, ahead)
  const span = Math.hypot(a, b)
  if (span < 1e-12) return now
  const middle = Math.atan2(b, a), swing = Math.acos(Math.max(-1, Math.min(1, -offset / span)))
  const apart = (v: number) => Math.abs(wrapDegrees((v - now) / rad))
  const [first, second] = [middle + swing, middle - swing].sort((x, y) => apart(x) - apart(y)) as [number, number]
  return dot(facing, at(first)) >= 0 || dot(facing, at(second)) < 0 ? first : second
}

/** Turn one body to a bearing around the pool. By hand only its bearing
 * changes. In orbit the Moon and planet move in time along their own
 * ellipse, the Sun moves through the year and a distant star turns at its
 * height. No path changes, and no other body moves except with the year. */
export function turnTo(s: Settings, id: Body, sky: Sky, azimuth: number, seconds: number): SkyEdit {
  const { orbit } = sky
  const turn = wrapDegrees(azimuth - sky.bodies[id].azimuth)
  if (Math.abs(turn) < 1e-9) return {}
  if (!orbit) return { [bearings[id]]: round(wrapDegrees(s[bearings[id]] + turn), 1) }
  if (id !== 'sun' && id !== 'moon' && id !== 'planet') return moveBody(s, id, seconds, turn, 0)
  const { day } = orbit, a = azimuth * rad
  const side = eclipticAxis(s, day, [Math.cos(a), 0, Math.sin(a)]), facing = eclipticAxis(s, day, [Math.sin(a), 0, -Math.cos(a)])
  const year = orbit.equinox * rad
  if (id === 'sun') {
    const goal = meet(side, facing, year, [0, 0, 0], 1, 0, [1, 0, 0], [0, 1, 0])
    return { orrerySeason: round(advance(goal / rad, -day / s.orreryYear)) }
  }
  const name = tracks[id], e = s[`orrery${name}Ecc`]
  const n = s[`orrery${name}Node`] * rad, i = s[`orrery${name}Inclination`] * rad, w = s[`orrery${name}Peri`] * rad
  const along = (u: number): Axis => [Math.cos(n) * Math.cos(u) - Math.sin(n) * Math.sin(u) * Math.cos(i),
    Math.sin(n) * Math.cos(u) + Math.cos(n) * Math.sin(u) * Math.cos(i), Math.sin(u) * Math.sin(i)]
  const { mean, anomaly } = orbitAt(s, name, day)
  const solar = id === 'planet' && s.orrerySolar
  const v = meet(side, facing, anomaly * rad, solar ? [Math.cos(year), Math.sin(year), 0] : [0, 0, 0],
    solar ? (s.orreryPlanetPeriod / s.orreryYear) ** (2 / 3) : 1, e, along(w), along(w + Math.PI / 2))
  const E = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(v), e + Math.cos(v))
  const key = `orrery${name}Mean` as const
  return { [key]: round(wrapDegrees(s[key] + wrapDegrees((E - e * Math.sin(E)) / rad - mean))) }
}

/** Put a body at a point in the sky. By hand and for a tracked star this
 * is exact. In orbit the Moon and planet tilt their path through the point.
 * The Sun can only follow the year, so it takes the nearest place on it. */
export function placeInSky(s: Settings, id: Body, sky: Sky, azimuth: number, altitude: number, seconds: number): SkyEdit {
  const { orbit } = sky
  if (orbit && id === 'sun') {
    const a = azimuth * rad, h = altitude * rad
    const [x, y] = eclipticAxis(s, orbit.day, [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)])
    if (Math.hypot(x, y) < 1e-9) return {}
    return { orrerySeason: round(advance(Math.atan2(y, x) / rad, -orbit.day / s.orreryYear)) }
  }
  const body = sky.bodies[id]
  return moveBody(s, id, seconds, wrapDegrees(azimuth - body.azimuth), altitude - body.altitude)
}
