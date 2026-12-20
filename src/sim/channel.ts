import { Vector3, type Ray } from 'three'
import { riverFlow, riverVelocity } from './discharge'
import type { Settings } from './settings'

// Keep the mean surface registered to channel.wgsl and falls.wgsl. Geometry
// upstream is deformed in the vertex stage, after terrain rasterization.
const x0 = -0.72
const y0 = 6.48
const z0 = -3.26
const saturate = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => {
  const u = saturate(n)
  return u * u * (3 - 2 * u)
}
const lerp = (a: number, b: number, t: number) => a + t * (b - a)

function center(s: Settings, d: number) {
  const t = saturate(d / s.riverLength)
  const head = smooth((t - 0.71) / 0.29)
  return x0 + s.meander * Math.min(1, s.riverLength / 12) * (Math.sin(5 * t) * smooth(t / 0.3) - 0.41 * head)
}

function section(s: Settings, d: number) {
  const head = smooth((d / s.riverLength - 0.71) / 0.29)
  const taper = smooth(d / Math.min(4.5, s.riverLength * 0.51))
  const width = lerp(
    3.9 * s.lip,
    s.riverWidth * (1 + 0.052 * Math.sin(d * 1.45) + 0.033 * Math.sin(d * 2.7)),
    taper,
  )
  return {
    x: center(s, d),
    half: width * (0.5 - 0.21 * head),
    y: y0 + s.riverGrade * d + 0.11 * smooth(d / 1.35),
  }
}

function sill(x: number, d: number) {
  return z0 - d + (0.115 * Math.sin(x * 2.11) + 0.053 * Math.sin(x * 5.18)) * (1 - smooth(d / 1.45))
}

function relief(s: Settings, d: number, u: number) {
  const ledge = Math.sin(4.6 * u + d * 0.67)
  const bar = Math.cos(5.1 * u - d * 1.32)
  const across = d + 0.48 * ledge + u * 0.65 + 0.24 * bar
  const peak = Math.max(0, Math.cos(across * 2.23 + 0.73 * Math.sin(d * 0.89 - 2.7 * u)))
  const shoal = smooth((0.69 + bar * 0.67 + Math.sin(8.7 * u + d * 0.96) * 0.51) / 1.27)
  return s.riverRiffles * peak * peak * lerp(0.08, 1, shoal) * smooth((d - 0.66) / 1.58)
}

// At the narrowest section a disappearing shoulder could double back and
// give one (x,z) two water heights. A 30% shoulder keeps dx/du positive
// even where the crest fades into a one-metre channel. Match channel.wgsl.
function shift(s: Settings, d: number, u: number) {
  const amount = s.fallStrength * 0.01 * (1 - smooth(d / Math.min(5, s.riverLength)))
  if (s.waterfallShape === 'Victoria') return 3.1 * u * amount
  if (s.waterfallShape !== 'Horseshoe') return 0
  return 3.7 * amount * (Math.sin(2.73 * u) - 1.75 * u + 17.6 * u ** 5 * (1 - 0.7 * smooth(d / 3)))
}

// Solve the strictly increasing transverse map with a bounded Newton step.
// Outside the bed, clamp only the parameter used to sample the edge.
// All acceptance and collision distances use the actual bank in metres.
function acrossAt(s: Settings, d: number, offset: number, width: number) {
  const amount = s.fallStrength * 0.01 * (1 - smooth(d / Math.min(5, s.riverLength)))
  if (s.waterfallShape === 'Victoria') return offset / (width + 3.1 * amount)
  if (s.waterfallShape !== 'Horseshoe' || !amount) return offset / width
  const reach = 3.7 * amount
  const shoulder = 17.6 * (1 - 0.7 * smooth(d / 3))
  let u = Math.max(-0.5, Math.min(0.5, offset / (width + 0.98 * reach)))
  for (let i = 0; i < 5; i++) {
    const side = shoulder * u ** 4
    const error = width * u + reach * (Math.sin(2.73 * u) + u * (side - 1.75)) - offset
    if (Math.abs(error) < 1e-10) break
    const derivative = width + reach * (2.73 * Math.cos(2.73 * u) - 1.75 + 5 * side)
    u = Math.max(-0.5, Math.min(0.5, u - error / derivative))
  }
  return u
}

// Fix the lip's longitudinal displacement to world x instead of carrying it
// sideways with the meander. At a fixed x the bed now runs strictly upstream
// as d increases, even under a fully curved lip on the shortest river.
function brink(s: Settings, x: number) {
  const width = 3.9 * s.lip
  const u = Math.min(0.5, Math.max(-0.5, acrossAt(s, 0, x - x0, width)))
  const lateral = x - shift(s, 0, u)
  const reach = s.waterfallShape === 'Victoria'
    ? 0.23 * Math.sin(12 * u) + 0.17 * Math.sin(27 * u)
    : 3.7 * (1 - Math.cos(2.73 * u))
  return { offset: sill(lateral, 0) - z0, reach: reach * s.fallStrength * 0.01 }
}

function shaped(s: Settings) {
  return s.fallStrength > 0 && (s.waterfallShape === 'Horseshoe' || s.waterfallShape === 'Victoria')
}

function channelZ(s: Settings, x: number, d: number) {
  const length = Math.min(5, s.riverLength)
  if (d >= length || !shaped(s)) return sill(x, d)
  const rim = brink(s, x)
  return z0 - d + rim.offset * (1 - smooth(d / 1.45)) + rim.reach * (1 - smooth(d / length))
}

function level(s: Settings, d: number, base: number, shoal: number) {
  const standing =
    shoal * Math.min(0.18, 0.22 * s.riverDepth) * s.rapids * saturate(Math.abs(riverVelocity(s)))
  return base + standing - 0.22 * (1 - smooth(riverFlow(s) / 0.35)) * (1 - smooth(d / 0.96))
}

// Upstream of the shaped crest d is exactly z0 - z. Inside it the inverse
// search is bounded by 5 m. Allow the full 11 cm rise and 18 cm standing wave.
export function riverCeiling(s: Settings, z: number) {
  return y0 + s.riverGrade * Math.max(5, z0 - z) + 0.11 + 0.18
}

/** Distance between the shaped banks at one station in metres. */
export function stationWidth(s: Settings, d: number) {
  return 2 * (section(s, d).half + shift(s, d, .5))
}

/** A station in metres upstream, across in [-0.5, 0.5] from bank to bank. */
export function riverPoint(s: Settings, d: number, across = 0) {
  const { x, y, half } = section(s, d)
  const worldX = x + 2 * half * across + shift(s, d, across)
  return new Vector3(worldX, level(s, d, y, relief(s, d, 2 * across)), channelZ(s, worldX, d))
}

function upstreamDistance(station: number, length: number, offset: number, reach: number) {
  if (station + offset + reach < -1e-8) return -1
  let d = Math.max(0, station)
  for (let step = 0; step < 6; step++) {
    const a = saturate(d / 1.45)
    const b = d / length
    const error = station - d + offset * (1 - smooth(a)) + reach * (1 - smooth(b))
    if (Math.abs(error) < 1e-10) break
    const slope = 1 + (6 * offset * a * (1 - a)) / 1.45 + (6 * reach * b * (1 - b)) / length
    d = Math.max(0, Math.min(length, d + error / slope))
  }
  return d
}

/** Speed along the station axis. Bank shear and meander affect parcels and rigid bodies equally. */
export function stationVelocity(s: Settings, d: number, u: number, velocity = riverVelocity(s)) {
  const slope = (center(s, d - 0.05) - center(s, d + 0.05)) / 0.1
  const speed = velocity * (1 - s.riverShear * 0.79 * smooth((Math.abs(u) - 0.13) / 0.36))
  return { slope, vz: speed / Math.hypot(1, slope) }
}

/** Inverse coordinates for the moving channel. The fast path for most of
 * the bed is just z0 − z. Only the last five metres need a crest solve. */
export function riverAt(s: Settings, x: number, z: number, padding = 0) {
  if (
    !s.riverEnabled ||
    z > z0 + (s.waterfallShape === 'Horseshoe' ? 3.2 : 0.58) ||
    z < z0 - s.riverLength ||
    Math.abs(x - x0) > 14
  )
    return
  const station = z0 - z
  let d = station
  const length = Math.min(5, s.riverLength)
  const curved = d < length && shaped(s)
  if (curved) {
    const rim = brink(s, x)
    d = upstreamDistance(station, length, rim.offset, rim.reach)
  } else if (d < 1.45) {
    d = upstreamDistance(station, length, sill(x, 0) - z0, 0)
  }
  if (d < 0 || d > s.riverLength + 1e-8) return
  const { x: middle, y, half } = section(s, d)
  const margin = half + (curved ? shift(s, d, 0.5) : 0) - Math.abs(x - middle)
  if (margin < -padding - 1e-8) return
  const u = Math.min(0.5, Math.max(-0.5, acrossAt(s, d, x - middle, 2 * half)))
  const shoal = relief(s, d, 2 * u)
  const height = level(s, d, y, shoal)
  const bed = lerp(0.1, s.riverDepth, smooth(d / 2.9)) * (1 - 0.68 * shoal)
  const { slope, vz } = stationVelocity(s, d, u)
  return { d, u, height, margin, bed: y - bed, vx: slope * vz, vz }
}

/** Intersect the ray with the sloping river, including its standing waves.
 * Only descend through the near surface, so clicks below the brink still
 * reach the pool. Marching is confined to the river's narrow height band. */
export function pickRiver(ray: Ray, s: Settings): Vector3 | null {
  if (!s.riverEnabled || ray.direction.y >= 0 || ray.origin.y < y0 - 0.23) return null
  const maxY = y0 + 0.66 + s.riverLength * s.riverGrade
  const from = Math.max(0, (maxY - ray.origin.y) / ray.direction.y)
  const to = Math.min(140, (y0 - 0.23 - ray.origin.y) / ray.direction.y)
  const p = new Vector3()
  const step = Math.max(0.044, (to - from) / 480)
  let prev = from
  for (let t = from; t <= to; t += step) {
    ray.at(t, p)
    const surface = riverAt(s, p.x, p.z)
    if (surface && p.y <= surface.height) {
      if (p.y < surface.height - step - 0.005) return null
      let end = t
      for (let i = 0; i < 10; i++) {
        const half = (prev + end) * 0.5
        ray.at(half, p)
        const sample = riverAt(s, p.x, p.z)
        if (sample && p.y <= sample.height) end = half
        else prev = half
      }
      return ray.at(end, p)
    }
    prev = t
  }
  return null
}

export type RiverContact = NonNullable<ReturnType<typeof riverAt>>

/** Impacts on the upper river are independent from the pool wave grid.
 * Pool a short jet's many tiny droplets into a single travelling crest. */
export class RiverWakes {
  readonly data = new Float32Array(8 * 4)
  private cursor = 0
  copy(other: RiverWakes) {
    this.cursor = other.cursor
    this.data.set(other.data)
  }
  clear() {
    this.cursor = 0
    this.data.fill(0)
  }
  hit(p: Vector3, time: number, strength: number) {
    if (strength <= 0) return
    const a = this.data
    for (let j = 0; j < a.length; j += 4) {
      if (
        a[j + 3]! > 0 &&
        time - a[j + 2]! < 0.07 &&
        (p.x - a[j]!) ** 2 + (p.z - a[j + 1]!) ** 2 < 0.26 ** 2
      ) {
        a[j + 3] = Math.min(1.8, Math.hypot(a[j + 3]!, strength))
        return
      }
    }
    a.set([p.x, p.z, time, Math.min(1.8, strength)], this.cursor)
    this.cursor = (this.cursor + 4) % a.length
  }
}
