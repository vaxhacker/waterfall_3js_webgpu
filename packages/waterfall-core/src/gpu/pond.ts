import { landedShare } from '@waterfallsim/studio/scene/boil-away'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { landingShape } from '@waterfallsim/studio/scene/whitewater'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'

const homes = 6
const pads = 48
const blooms = 10
const header = 6
const sites = pads + blooms
const tau = Math.PI * 2
const deg = tau / 360
const cap = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => cap(x) ** 2 * (3 - 2 * cap(x))

export const pondDetail = (s: Settings) => (s.quality === 'Ultra' ? 2 : s.quality === 'High' ? 1 : 0)
const leafArcs = (level: number) => 40 + 36 * level

// Each strip contributes its own vertices at both edges. Keep the two
// edges of the lily's cleft separate, and never join adjacent petals.
function grids(...parts: [count: number, columns: number, rows: number][]) {
  const indices: number[] = []
  let base = 0
  for (const [count, columns, rows] of parts) {
    for (let strip = 0; strip < count; strip++) {
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          const a = base + i * (rows + 1) + j
          const b = a + rows + 1
          indices.push(a, a + 1, b + 1, a, b + 1, b)
        }
      }
      base += (rows + 1) * (columns + 1)
    }
  }
  return new Uint32Array(indices)
}

export const padGrid = (level: number) => grids([1, leafArcs(level), 6 + level * 3])
export const blossomGrid = (level: number) =>
  grids([24, 4 + 2 * level, 6 + 4 * level], [24, 3 + level, 2 + level], [1, 12, 2], [1, 12, 4])

export const emptyPond = new Float32Array(4 * (header + sites + homes))

// Use the steady footprint from landing.wgsl rather than its individual
// pressure pulses. A long throw or a twisted lip can reach the near shore.
function plunge(s: Settings) {
  const flow = riverFlow(s) * landedShare(s)
  if (flow <= 0) return
  const [span, arc, broad, gather, dx, dz, depth, reach] = landingShape(s)
  const speed = Math.sqrt(flow / 10.5)
  const width = Math.max(
    0.19,
    span * (1 + 0.87 * (speed - 1) * (1 - s.freeze / 100)) + 0.48 * broad + 0.41 * arc + 0.11,
  )
  const x = -0.53 + 0.38 * sheetWind(s)
  const z = -3.14 + (1 - gather) * reach * (1.48 + 0.75 * speed) + 3.02 * gather
  const margin = 0.37 + 0.86 * depth
  const bend = 0.62 * Math.abs(arc) + 0.13 * Math.abs(broad)
  if (z + margin + Math.abs(dz) * width + bend < 1.55) return
  return { x, z, dx, dz, width, margin, arc, broad }
}

// The first six leaves are perches. Each has a close landing site in
// the next six. An absent leaf leaves open water at the same position.
// Stalks and the smaller satellites fill in around those pairs.
function settle(s: Settings, terrain: Terrain, data: Float32Array, jet: ReturnType<typeof plunge>) {
  const clearance = Math.max(0.032, terrain.spacing * 0.47)
  const roots = new Float32Array(sites * 4)
  const step = 2.39996323
  let state = Math.round(s.pondSeed)
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const turn = random() * tau
  const arms = Array.from(
    { length: 10 },
    (_, i) => [Math.sin((i * tau) / 10), Math.cos((i * tau) / 10)] as const,
  )
  const open = (x: number, z: number, radius: number) => {
    if (z < 1.55 + radius || z > 11.7 - radius || Math.abs(x) > 11.7 - radius) return false
    if (jet) {
      const px = x - jet.x,
        pz = z - jet.z
      const along = (px * jet.dx + pz * jet.dz) / jet.width
      const arc = 0.62 * jet.arc * (1 - Math.cos(1.365 * Math.min(1, Math.abs(along))))
      const across = pz * jet.dx - px * jet.dz - arc - 0.13 * jet.broad * Math.sin(6 * along)
      if (Math.hypot(Math.max(0, (Math.abs(along) - 1) * jet.width), across) < radius + jet.margin)
        return false
    }
    if (terrain.at(x, z) > -0.048) return false
    for (const [dx, dz] of arms) {
      if (terrain.at(x + radius * dx, z + radius * dz) > -0.038) return false
    }
    return true
  }
  // Preserve the body envelope even under the smallest leaf. Reserve
  // all six pairs independently of the population and length controls
  // so a live edit cannot move the other frogs, blossoms or pads.
  const reserve = 0.234 // 32 cm × 1.10 individual scale × .66 to the toes
  const footprint = (i: number, r: number) => (i < 2 * homes ? Math.max(reserve, r) : r)
  const cell = terrain.spacing
  const cells = Math.ceil(reserve / cell)
  function perch(x: number, z: number) {
    // A rock can hide between the spokes of the leaf outline. Visit
    // every terrain cell the smaller, solid footprint might touch.
    const sample = terrain.samplePosition?.(x, z) ?? { x, z }
    for (let a = -cells; a <= cells; a++) {
      const u = sample.x + a * cell
      const dx = Math.max(0, Math.abs(u - x) - cell * 0.5)
      if (dx > reserve) continue
      for (let b = -cells; b <= cells; b++) {
        const v = sample.z + b * cell
        const dz = Math.max(0, Math.abs(v - z) - cell * 0.5)
        if (dx * dx + dz * dz <= reserve * reserve && terrain.at(u, v) > -0.038) return false
      }
    }
    return true
  }
  function clear(i: number, x: number, z: number, radius: number) {
    const r = footprint(i, radius)
    for (let j = 0; j < roots.length; j += 4) {
      const other = roots[j + 2]!
      if (other && (x - roots[j]!) ** 2 + (z - roots[j + 1]!) ** 2 < (r + footprint(j / 4, other)) ** 2)
        return false
    }
    return open(x, z, 1.04 * r + clearance) && (i >= 2 * homes || perch(x, z))
  }
  function add(i: number) {
    const main = i < homes
    const pair = i >= homes && i < homes * 2
    const flower = i >= pads
    const seed = random()
    const radius = flower
      ? s.lilySize * 0.005 * (0.72 + random() * 0.43)
      : s.lilyDiameter *
        0.005 *
        (main ? 0.93 + random() * 0.26 : pair ? 0.86 + random() * 0.24 : 0.42 + random() * 0.58)
    const cluster = 4 * (i % homes)
    const parent = roots[cluster + 2]!
    const angle = turn + step * i + 0.79 * random()
    const reach = i === 0 ? 0 : (1.68 + random() * 1.79) * s.pondSpread
    const x = main ? s.pondX + reach * Math.sin(angle) : roots[cluster]!
    const z = main ? s.pondZ + 0.74 * reach * Math.cos(angle) : roots[cluster + 1]!
    if (!main && !parent) return
    const margin = (Math.max(parent, reserve) + footprint(i, radius)) * (pair ? 1.14 : 1.02 + 0.32 * random())
    const n = pair ? 24 : 56
    for (let k = 0; k < n; k++) {
      const a = angle + k * step
      const r = main ? k * 0.064 : margin * (1 + k * (pair ? 0.016 : 0.046))
      const u = x + Math.sin(a) * r,
        v = z + Math.cos(a) * r
      if (!clear(i, u, v, radius)) continue
      // A stone in the middle of an otherwise open pair can obstruct a hop.
      if (pair) {
        if (!open((u + x) / 2, (v + z) / 2, 0.12)) continue
        let blocked = false
        const steps = Math.ceil(r / 0.19)
        for (let j = 1; j < steps && !blocked; j++)
          blocked = !perch(x + ((u - x) * j) / steps, z + ((v - z) * j) / steps)
        if (blocked) continue
      }
      roots.set([u, v, radius, seed], i * 4)
      return
    }
  }
  // Keep the sequence independent of the population faders. Restoring,
  // modulating counts or scrubbing time must never reshuffle the bed.
  for (let i = 0; i < homes * 2; i++) add(i)
  for (let i = pads; i < sites; i++) add(i)
  for (let i = homes * 2; i < pads; i++) add(i)
  data.set(roots, header * 4)
}

function turnToward(from: number, to: number, amount: number) {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smooth(amount)
}

// A full trip consists of two independent arcs separated by long rests.
// The sign of the height identifies the launch site. A signed pulse marks
// the last splash, so the surface and the landing leaf can react together.
function leap(s: Settings, time: number, i: number, data: Float32Array) {
  const a = 4 * (header + i)
  const b = a + homes * 4
  const offset = 4 * (header + sites + i)
  const seed = data[a + 3]!
  const x = data[b]! - data[a]!,
    z = data[b + 1]! - data[a + 1]!
  const gravity = Math.max(0.2, s.gravity)
  const rise = 0.31 * Math.hypot(x, z)
  const flight = Math.sqrt((8 * rise) / gravity)
  const still = (seed - 0.5) * 2.06
  let t = 0,
    yaw = still,
    height = 0,
    pulse = 0
  if (s.frogHops && data[b + 2]! > 0 && flight > 0) {
    const period = Math.max(1.2, s.frogHops * (0.78 + seed * 0.47)) + flight
    const clock = time + (0.23 + 0.61 * ((seed + i * 0.618) % 1)) * (period - flight)
    const age = clock % period
    const away = Math.floor(clock / period) % 2 === 1
    const sign = away ? -1 : 1
    const remaining = period - flight - age
    const u = cap(-remaining / flight)
    const direction = Math.atan2(sign * x, sign * z)
    const facing = away ? -still + 1.15 : still
    // Finish turning after landing. At the wrap this starts from the
    // previous take-off azimuth, even when the frog crosses ±pi.
    yaw = turnToward(facing, direction + Math.PI, 1 - (age - 0.115) / 0.465)
    yaw = turnToward(yaw, direction, 1 - remaining / 0.38)
    t = away ? 1 - u : u
    height = sign * 4 * u * (1 - u) * rise
    if (clock >= period) pulse = sign * cap(1 - age / 1.08)
  }
  data[offset] = t
  data[offset + 1] = yaw
  data[offset + 2] = height
  data[offset + 3] = pulse
}

export class PondLayout {
  private readonly data = new Float32Array(emptyPond.length)
  private terrain?: Terrain
  private layout = ''

  uniforms(s: Settings, terrain: Terrain, time: number) {
    const jet = plunge(s)
    const key = [
      s.pondSeed,
      s.pondX,
      s.pondZ,
      s.pondSpread,
      s.lilyDiameter,
      s.lilySize,
      ...(jet ? Object.values(jet) : []),
    ].join('/')
    const data = this.data
    if (terrain !== this.terrain || key !== this.layout) {
      settle(s, terrain, data, jet)
      this.terrain = terrain
      this.layout = key
    }
    const level = pondDetail(s)
    data.set([
      Math.round(s.lilyPads),
      Math.round(s.lilyBlooms),
      Math.round(s.frogs),
      Math.round(s.pondSeed),
      s.pondX,
      s.pondZ,
      s.pondSpread,
      s.pondDrift,
      s.lilyHue * deg,
      s.lilyCurl,
      s.lilyAge,
      s.lilyDew,
      s.lilyPetalHue * deg,
      s.lilyBlush,
      s.lilyOpen,
      level,
      s.pondScum / 100,
      s.duckweed / 100,
      s.algaeHue * deg,
      s.duckweedSize / 1000,
      s.frogLength / 100,
      s.frogHue * deg,
      s.frogBreath,
      leafArcs(level),
    ])
    for (let i = 0; i < homes; i++) leap(s, time, i, data)
    return data
  }
}

/** The same bed with every plant cut down to the share that `left` gives it.
 * At zero it is gone, with its rings and its frog. */
export function thinPond(bed: Float32Array, left: (x: number, z: number, radius: number) => number) {
  const data = bed.slice()
  for (let i = header; i < header + sites; i++) {
    const [x = 0, z = 0, radius = 0] = data.subarray(4 * i),
      site = i - header
    if (radius <= 0) continue
    const share = left(x, z, radius)
    // A leaf goes at once when it is too small for the frog on it.
    const frog = site < 2 * homes && site % homes < data[2]!
    data[4 * i + 2] = frog && share < 0.6 ? 0 : radius * share
  }
  // A frog stays at home while its other leaf is gone.
  for (let i = 0; i < homes; i++) {
    const leap = 4 * (header + sites + i)
    if (!data[4 * (header + homes + i) + 2]) data.set([0, data[leap + 1]!, 0, 0], leap)
  }
  return data
}
