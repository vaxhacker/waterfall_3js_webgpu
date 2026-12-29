import { Quaternion, Vector3 } from 'three'
import { distantStar, observer, orreryAt, wrapDegrees, type OrreryFrame } from '@waterfallsim/studio/scene/orrery'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { companionAt } from '@waterfallsim/studio/scene/suns'
import { greatMoonAt } from '@waterfallsim/studio/scene/veil'

export const bodyIds = ['sun', 'B', 'C', 'planet', 'moon', 'lunar'] as const
export type Body = (typeof bodyIds)[number]
export const bearings = { sun: 'sun', B: 'sunBAzimuth', C: 'sunCAzimuth', planet: 'longitude', moon: 'moonX', lunar: 'lunarAzimuth' } as const
export const heights = { sun: 'elevation', B: 'sunBAlt', C: 'sunCAlt', planet: 'latitude', moon: 'moonY', lunar: 'lunarElevation' } as const
export type SkyEdit = Partial<Record<Parameter, number>>
const rad = Math.PI / 180
const round = (value: number) => Number(value.toFixed(6))
const angle = (value: number) => round(wrapDegrees(value))
const limit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const altitude = (value: number) => limit(value, -89.99, 89.99)
function direction(azimuth: number, elevation: number) {
  const a = azimuth * rad, h = altitude(elevation) * rad
  return new Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h))
}

// A planet on a solar orbit can be closer to the Sun than we are. Its
// apparent position is limited to the tangent cone. Keep the original
// near/far branch of the ray, the orbital distance and all clock settings.
function solarAxis(s: Settings, frame: OrreryFrame, sight: Vector3) {
  const sun = new Vector3(...frame.star.axis)
  const radius = (s.orreryPlanetPeriod / s.orreryYear) ** (2 / 3) * frame.planetOrbit.distance
  const facing = sight.dot(sun)
  const span = radius ** 2 + facing ** 2 - 1
  if (radius <= 1 && (facing <= 0 || span <= 0)) {
    const tangent = sight.addScaledVector(sun, -facing)
    if (tangent.lengthSq() < 1e-12) return
    return tangent.setLength(Math.sqrt(1 - radius ** 2)).addScaledVector(sun, -radius)
  }
  const planet = new Vector3(...frame.planetOrbit.axis)
  const current = new Vector3(...observer(s, frame.day).horizontal(planet.toArray()))
  const branch = radius < 1 && current.dot(sun) + radius < 0 ? -1 : 1
  return sight.multiplyScalar(facing + branch * Math.sqrt(Math.max(0, span))).sub(sun).normalize()
}

// Reorient one orbit in the world's frame. Transport the pole by the
// shortest rotation from the old line of sight to the new one. Recover
// the ascending node, inclination and argument of periapsis in the rotated
// plane. Mean anomaly, eccentricity, distance, spin and phase lock survive.
function steerOrbit(s: Settings, id: 'planet' | 'moon', frame: OrreryFrame, sight: Vector3): SkyEdit {
  const body = id === 'planet' ? 'Planet' : 'Moon'
  const orbit = id === 'planet' ? frame.planetOrbit : frame.moonOrbit
  const aim = id === 'planet' && s.orrerySolar ? solarAxis(s, frame, sight) : sight
  if (!aim) return {}
  const { horizontal } = observer(s, frame.day)
  const goal = new Vector3(
    aim.dot(new Vector3(...horizontal([1, 0, 0]))),
    aim.dot(new Vector3(...horizontal([0, 1, 0]))),
    aim.dot(new Vector3(...horizontal([0, 0, 1]))),
  ).normalize()
  const node = `orrery${body}Node` as const
  const inclination = `orrery${body}Inclination` as const
  const peri = `orrery${body}Peri` as const
  const n = s[node] * rad, i = s[inclination] * rad
  const pole = new Vector3(Math.sin(n) * Math.sin(i), -Math.cos(n) * Math.sin(i), Math.cos(i))
  pole.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(...orbit.axis), goal))
  const tilt = Math.hypot(pole.x, pole.y)
  const next = tilt > 1e-9 ? Math.atan2(pole.x, -pole.y) : n
  const x = new Vector3(Math.cos(next), Math.sin(next), 0)
  const y = new Vector3().crossVectors(pole, x)
  const u = Math.atan2(goal.dot(y), goal.dot(x))
  return { [node]: angle(next / rad), [inclination]: round(Math.atan2(tilt, pole.z) / rad), [peri]: angle(u / rad - orbit.anomaly) }
}

/** Screen deltas in degrees at the grabbed instant. Never switch motion
 * modes, unhide a body or move the observer as a side effect of placement. */
export function moveBody(s: Settings, id: Body, seconds: number, turn: number, lift: number): SkyEdit {
  const az = bearings[id], el = heights[id]
  const [, min, max] = controls[el]
  if (!s.orreryEnabled) {
    // Relative changes preserve the accumulated manual drift and exact
    // typed values on an untouched axis.
    const patch: SkyEdit = {}
    if (turn) patch[az] = angle(s[az] + turn)
    if (lift) patch[el] = round(limit(s[el] + lift, min, max))
    return patch
  }
  if (id === 'sun') return { orrerySeason: angle(s.orrerySeason + turn + lift) }
  const frame = orreryAt(s, seconds)
  if (id === 'planet' || id === 'moon') {
    const disc = frame[id]
    return steerOrbit(s, id, frame, direction(disc.azimuth + turn, disc.altitude + lift))
  }
  const track = id === 'lunar' ? s.orreryLunarTrack : s[`sun${id}Track`]
  const disc = id === 'lunar' ? greatMoonAt(s, frame) : companionAt(s, id, frame)
  // A tracked star's dials are its day-zero angles. Invert the spin before
  // writing either angle. The next simulation tick continues the track.
  const source = distantStar(s, disc.azimuth + turn, altitude(disc.altitude + lift), disc.radius, -track, frame)
  return { [az]: angle(source.azimuth), [el]: round(limit(source.altitude, min, max)) }
}
