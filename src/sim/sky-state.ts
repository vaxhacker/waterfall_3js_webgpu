import { manualSky, orreryAt, separation, type Axis, type OrreryFrame } from './orrery'
import type { Settings } from './settings'
import { bodyIds, type Body } from './sky-edit'
import { companionAt } from './suns'
import { greatMoonAt } from './veil'

const rad = Math.PI / 180

export interface SkyBody {
  id: Body
  axis: Axis
  azimuth: number
  altitude: number
  /** Apparent radius in degrees. */
  radius: number
  /** Uncovered part of a sun, or lit part of a disc, from zero to one. */
  light: number
  /** The scene draws it: a sun has power or a disc has a radius. */
  on: boolean
}

/** All six bodies as seen from the pool, placed by hand or by the orbits. */
export function skyAt(s: Settings, seconds: number) {
  const orbit: OrreryFrame | undefined = s.orreryEnabled ? orreryAt(s, seconds) : undefined
  const frame = orbit ?? manualSky(s, seconds)
  const { star, moon, planet } = frame
  const b = companionAt(s, 'B', orbit), c = companionAt(s, 'C', orbit)
  const lunar = greatMoonAt(s, orbit)
  const bodies: Record<Body, SkyBody> = {
    sun: { ...star, id: 'sun', light: 1 - frame.hidden, on: s.sunlight > 0 },
    moon: { ...moon, id: 'moon', light: moon.phase, on: moon.radius > 0 },
    planet: { ...planet, id: 'planet', light: planet.phase, on: (orbit ? s.orreryPlanetRadius : s.planet) > 0 },
    B: { ...b, id: 'B', light: b.daylight, on: s.sunBPower > 0 },
    C: { ...c, id: 'C', light: c.daylight, on: s.sunCPower > 0 },
    lunar: { ...lunar, id: 'lunar', light: .5 + .5 * Math.cos(s.lunarPhase * rad), on: s.lunarRadius > 0 },
  }
  return { frame, orbit, bodies }
}
export type Sky = ReturnType<typeof skyAt>

/** Name what a change of motion did to the picture. Directions within a
 * twentieth of a degree are below one pixel of the scene. */
export function skyMoves(before: Sky, after: Sky) {
  return bodyIds.flatMap(id => {
    const a = before.bodies[id], b = after.bodies[id]
    if (!a.on && !b.on) return []
    const degrees = separation(a.axis, b.axis) / rad
    const size = b.radius - a.radius
    return degrees > .05 || Math.abs(size) > .01 || a.on !== b.on ? [{ id, degrees, size }] : []
  })
}

/** The part of Three's camera that decides what is in the picture. */
export interface SkyCamera {
  readonly matrixWorld: { readonly elements: ArrayLike<number> }
  readonly projectionMatrix: { readonly elements: ArrayLike<number> }
}
const at = (m: ArrayLike<number>, i: number) => m[i] ?? 0

/** Whether any of a distant disc falls inside the camera frame. Cliffs,
 * cloud and lens distortion are left to the picture itself. */
export function inFrame({ matrixWorld, projectionMatrix }: SkyCamera, axis: Axis, radius: number) {
  const m = matrixWorld.elements, p = projectionMatrix.elements
  const along = (i: number) => axis[0] * at(m, i) + axis[1] * at(m, i + 1) + axis[2] * at(m, i + 2)
  const depth = -along(8)
  if (depth <= 0) return false
  const margin = Math.tan(Math.min(80, radius) * rad)
  const x = at(p, 0) * along(0) / depth - at(p, 8), y = at(p, 5) * along(4) / depth - at(p, 9)
  return Math.abs(x) <= 1 + margin * at(p, 0) && Math.abs(y) <= 1 + margin * at(p, 5)
}

/** The outline of the picture on the sky, in bearing and altitude. */
export function frameOutline({ matrixWorld, projectionMatrix }: SkyCamera, steps = 8) {
  const m = matrixWorld.elements, p = projectionMatrix.elements
  const corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]] as const
  return corners.flatMap(([x, y], i) => {
    const [u, v] = corners[(i + 1) % 4] ?? corners[0]
    return Array.from({ length: steps }, (_, j) => {
      const a = (x + (u - x) * j / steps + at(p, 8)) / at(p, 0)
      const b = (y + (v - y) * j / steps + at(p, 9)) / at(p, 5)
      const world = [0, 1, 2].map(k => a * at(m, k) + b * at(m, 4 + k) - at(m, 8 + k))
      const [wx = 0, wy = 0, wz = 0] = world
      return {
        azimuth: Math.atan2(wx, -wz) / rad,
        altitude: Math.asin(wy / Math.hypot(wx, wy, wz)) / rad,
      }
    })
  })
}
