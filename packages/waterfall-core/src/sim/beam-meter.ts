import { type CircuitClock, fixtureData } from '@waterfallsim/studio/scene/ballast'
import { lunarBeams } from '@waterfallsim/studio/scene/illumination'
import { fixtures, orbitalIrradiance } from '@waterfallsim/studio/scene/lighting'
import { manualSky, orreryAt } from '@waterfallsim/studio/scene/orrery'
import type { Lamp, LightPatch } from '@waterfallsim/studio/scene/light-edit'
import { waterMark } from '@waterfallsim/studio/scene/shot'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const clamp = (n: number) => Math.min(1, Math.max(0, n))

function sheetPoint(lip: ReturnType<typeof waterMark>, impact: ReturnType<typeof waterMark>, t: number) {
  // Here t is the fraction of the drop. With steady horizontal speed and vertical
  // distance proportional to elapsed time squared, a quarter of the drop takes
  // half the flight and covers half the horizontal span.
  const point = lip.clone().lerp(impact, Math.sqrt(t))
  point.y = lip.y + t * (impact.y - lip.y)
  return point
}

// A single gesture aims both axes. Keep the previous horizontal angle
// if the lamp is directly above its target, and keep power independent.
export function aimCurtain(s: Settings, id: Lamp, u: number, depth: number): LightPatch {
  return aimPoint(s, id, sheetPoint(waterMark(s, 'Lip', u), waterMark(s, 'Impact', u), clamp(depth)))
}

type Point = { x: number, y: number, z: number }
export function aimPoint(s: Settings, id: Lamp, point: Point): LightPatch {
  const dx = point.x - s[`${id}X`], dy = point.y - s[`${id}Y`], dz = point.z - s[`${id}Z`]
  const span = Math.hypot(dx, dz)
  if (span < .0001 && Math.abs(dy) < .0001) return {}
  return {
    [`${id}Azimuth`]: span < .0001 ? s[`${id}Azimuth`] : Math.round(Math.atan2(dx, -dz) * 180 / Math.PI),
    [`${id}Tilt`]: Math.round(Math.atan2(dy, span) * 180 / Math.PI),
  }
}

// Incident light on the mean sheet before materials, shadowing or lens
// effects. Use exactly the renderer's closest-strip, angle and distance
// terms. Sample from the physical lip to impact, in world coordinates.
export function beamMeter(s: Settings, seconds: number, clock: CircuitClock, reduced: boolean,
  sample?: (u: number) => (t: number) => Point | undefined) {
  const orbit = s.orreryEnabled ? orreryAt(s, seconds) : undefined
  const { star, moon } = orbit ?? manualSky(s, seconds)
  const solar = orbit?.sunlight ?? s.sunlight
  const bounce = orbit?.moon.bounce ?? orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight)
  const beams = lunarBeams(s, bounce, moon.altitude, moon.phase)
  const data = fixtureData(s, clock, reduced)
  function read(index: number) {
    const n = data[index]
    if (n === undefined) throw Error('Incomplete light uniforms')
    return n
  }
  const lights = fixtures.map((id, i) => {
    const base = i * 12, bar = 48 + i * 4, color = 36 + i * 4
    const ax = read(bar), ay = read(bar + 1), az = read(bar + 2)
    const length2 = Math.max(1e-8, ax * ax + ay * ay + az * az)
    const ox = read(base), oy = read(base + 1), oz = read(base + 2)
    const aimX = read(base + 4), aimY = read(base + 5), aimZ = read(base + 6)
    const power = read(base + 3), edge = read(base + 7)
    const radius2 = read(base + 10) ** 2, feather = read(base + 11) * (1 - edge)
    return {
      id, power, peak: 0, x: 0, t: .5, color: [read(color), read(color + 1), read(color + 2)] as const,
      incident(x: number, y: number, z: number) {
        if (!power) return 0
        const u = x - ox, v = y - oy, w = z - oz
        // Project the point onto the tube’s half-axis. Clamping k to ±1 picks the
        // nearer end once the perpendicular falls beyond it. A point moving
        // parallel to the tube at fixed depth sees a flat reading between the
        // ends.
        const k = Math.max(-1, Math.min(1, (u * ax + v * ay + w * az) / length2))
        const dx = u - k * ax, dy = v - k * ay, dz = w - k * az
        const d2 = Math.max(.0001, dx * dx + dy * dy + dz * dz)
        const cos = (dx * aimX + dy * aimY + dz * aimZ) / Math.sqrt(d2)
        // The cubic reaches half gain halfway through the feather in cosine space.
        // At full softness on a 60° cone that is acos((1 + cos 60°)/2) ≈ 41.4°.
        const a = edge < -.99999 ? 1 : clamp((cos - edge) / feather)
        return power * a * a * (3 - 2 * a) / (d2 + radius2)
      },
    }
  })
  const lanes = Array.from({ length: 11 }, (_, i) => {
    const u = (i - 5) / 5
    const trace = sample?.(u)
    const lip = trace ? undefined : waterMark(s, 'Lip', u)
    const impact = trace ? undefined : waterMark(s, 'Impact', u)
    return Array.from({ length: 7 }, (_, row) => {
      // Rows are evenly spaced in flight time. Squaring gives successive vertical
      // gaps of 1, 3, 5, 7, 9 and 11 parts in 36 of the drop.
      const t = row / 6
      const point = lip && impact ? sheetPoint(lip, impact, t * t) : trace?.(t)
      if (!point) return [0, 0, 0] as const
      let r = 0, g = 0, b = 0
      for (const light of lights) {
        const gain = light.incident(point.x, point.y, point.z)
        if (gain > light.peak) {
          light.peak = gain
          light.x = u
          light.t = t * t
        }
        r += light.color[0] * gain
        g += light.color[1] * gain
        b += light.color[2] * gain
      }
      return [r, g, b] as const
    })
  })
  return { star, solar, moon, bounce, beams, lights, lanes }
}
export type BeamMeter = ReturnType<typeof beamMeter>
