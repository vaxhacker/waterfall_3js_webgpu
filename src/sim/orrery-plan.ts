import { advance, observer, orbitAt, wrapDegrees, type Axis } from './orrery'
import type { Settings } from './settings'
import { bearings, moveBody, type Body, type SkyEdit } from './sky-edit'
import type { Sky } from './sky-state'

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
/** Above 90° an orbit runs backward when seen from the north. */
const sense = (inclination: number) => inclination > 90 ? -1 : 1

/** Place a body on the top-down dial. Zero is the top and angles grow
 * clockwise. Placed by hand this is the bearing around the pool. In orbit
 * it is the position along the body's own path from the equinox, seen from
 * the north, so forward motion is counterclockwise. A tilted path keeps
 * its full circle. That makes the dial a schematic, never a projection. */
export function planAngle(s: Settings, id: Body, sky: Sky) {
  const { orbit } = sky
  if (!orbit) return sky.bodies[id].azimuth
  if (id === 'sun') return wrapDegrees(-orbit.equinox)
  if (id === 'moon' || id === 'planet') {
    const name = tracks[id]
    const { anomaly } = id === 'moon' ? orbit.moonOrbit : orbit.planetOrbit
    const u = anomaly + s[`orrery${name}Peri`]
    return wrapDegrees(-(s[`orrery${name}Node`] + sense(s[`orrery${name}Inclination`]) * u))
  }
  const [x, y] = eclipticAxis(s, orbit.day, sky.bodies[id].axis)
  return wrapDegrees(-Math.atan2(y, x) / rad)
}

/** Turn one body to an angle on the dial and leave its path as it is.
 * By hand only its bearing changes. In orbit the Moon and planet move in
 * time along the ellipse, the Sun moves through the year and a distant
 * star turns about the pole of the year. */
export function steerPlan(s: Settings, id: Body, sky: Sky, angle: number, seconds: number): SkyEdit {
  const { orbit } = sky
  const turn = wrapDegrees(angle - planAngle(s, id, sky))
  if (!turn) return {}
  if (!orbit) return { [bearings[id]]: round(wrapDegrees(s[bearings[id]] + turn), 1) }
  const { day } = orbit
  if (id === 'sun') return { orrerySeason: round(advance(s.orrerySeason, -turn / 360)) }
  if (id === 'moon' || id === 'planet') {
    const name = tracks[id]
    const e = s[`orrery${name}Ecc`]
    const { mean, anomaly } = orbitAt(s, name, day)
    const v = (anomaly - sense(s[`orrery${name}Inclination`]) * turn) * rad
    const E = Math.atan2(Math.sqrt(1 - e * e) * Math.sin(v), e + Math.cos(v))
    const goal = (E - e * Math.sin(E)) / rad
    const key = `orrery${name}Mean` as const
    return { [key]: round(wrapDegrees(s[key] + wrapDegrees(goal - mean))) }
  }
  const body = sky.bodies[id]
  const [x, y, z] = eclipticAxis(s, day, body.axis)
  const c = Math.cos(turn * rad), k = -Math.sin(turn * rad)
  const [a, b, h] = observer(s, day).horizontal([c * x - k * y, k * x + c * y, z])
  const azimuth = Math.atan2(a, -h) / rad, altitude = Math.asin(Math.max(-1, Math.min(1, b))) / rad
  return moveBody(s, id, seconds, wrapDegrees(azimuth - body.azimuth), altitude - body.altitude)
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
