/**
 * How far the shrubs on the banks have grown and how much water they hold, for
 * each plant and from weather, mist and time. Drawing is in renderer/plants/branches/branch-draw.ts.
 */
import { landedShare } from '../../water/boiling/boil-away'
import { gustAtOrigin, liquidFraction, rainStrikes } from '../../air/weather/weather-input'
import { riverFlow } from '../../water/discharge'
import { forecastSample } from '../../air/weather/forecast-cycle'
import { growthAt } from '../growth'
import { hasMacroRoute } from '../../modulation/macros/macro-dials'
import type { Simulation } from '../../core/dynamics'
import type { Settings } from '../../settings/settings'

// The first plants in the batch are also a representative low-detail stand.
// Each site occupies a pair of floats in `g.shoots`. The terrain worker
// only shares immutable descriptions, never the current envelope or clock.
export const branchLimit = 128
export const lowBranchLimit = 48
export const branchBudget = (s: Settings) => (s.quality === 'Low' ? lowBranchLimit : branchLimit)

export interface BranchSite {
  x: number
  y: number
  z: number
  nx: number
  ny: number
  nz: number
  prop: boolean
  root: boolean
  priority: number
  phase: number
  depth: number
  /** Mesh depth and water demand, then the number of joints in this fork. */
  forks: Uint16Array
}

export function hasBranches(s: Settings) {
  return s.branchCover > 0 || !!s.routes.branchCover || hasMacroRoute(s, (key) => key === 'branchCover')
}

/** A routed zero still needs a prepared mesh, but it cannot play a note. */
export function branching(s: Settings) {
  return s.foliage && s.branchCover > 0 && s.vineReach > 0 && (s.vineRock > 0 || s.vineWall > 0)
}

export const branchRecipes = {
  Maidenhair: {
    foliage: true,
    branchCover: 0.94,
    branchRoots: 0.07,
    branchForks: 0.81,
    branchThirst: 0.54,
    branchPulse: 0.42,
    branchMemory: 8,
    vineRock: 1,
    vineWall: 0.92,
    vineReach: 1,
    vineDensity: 0,
    vineDrop: 0,
    vineSize: 1.17,
    vineHue: 92,
    vineWind: 0.82,
    vineFruit: 0.12,
    bloomHue: 49,
    vineGlow: 0,
    plantAge: 100,
    growSeconds: 0,
    growCycle: 0,
    growWave: 0.34,
    growFront: 0,
  },
  'Fig roots': {
    foliage: true,
    branchCover: 1,
    branchRoots: 1,
    branchForks: 0.84,
    branchThirst: 0.51,
    branchPulse: 0.65,
    branchMemory: 15,
    vineRock: 0.97,
    vineWall: 1,
    vineReach: 1,
    vineDensity: 0,
    vineDrop: 0,
    vineSize: 1,
    vineHue: 110,
    vineWind: 0.4,
    vineFruit: 0,
    bloomHue: 33,
    vineGlow: 0,
    plantAge: 100,
    growSeconds: 0,
    growCycle: 0,
    growWave: 0.16,
    growFront: -0.47,
  },
  'Rain bells': {
    foliage: true,
    branchCover: 1,
    branchRoots: 0.24,
    branchForks: 0.78,
    branchThirst: 0.67,
    branchPulse: 1,
    branchMemory: 5.6,
    vineRock: 1,
    vineWall: 1,
    vineReach: 1,
    vineDensity: 0,
    vineDrop: 0,
    vineSize: 1.32,
    vineHue: 123,
    vineWind: 0.96,
    vineFruit: 0.9,
    bloomHue: 28,
    vineGlow: 0.53,
    plantAge: 100,
    growSeconds: 12,
    growStart: 0,
    growCycle: 1,
    growWave: 0.85,
    growFront: 0.28,
  },
  'Lamp garden': {
    foliage: true,
    branchCover: 1,
    branchRoots: 0.13,
    branchForks: 0.9,
    branchThirst: 0.48,
    branchPulse: 0.74,
    branchMemory: 7,
    vineRock: 0.18,
    vineWall: 1,
    vineReach: 1,
    vineDensity: 0,
    vineDrop: 0,
    vineSize: 1.48,
    vineHue: 119,
    vineWind: 0.54,
    vineFruit: 0.56,
    bloomHue: 36,
    vineGlow: 0.22,
    plantAge: 100,
    growSeconds: 16,
    growStart: 0,
    growCycle: 0.32,
    growWave: 0.46,
    growFront: 0.23,
    propGrowth: 0.72,
    mossCover: 0.56,
    mossHue: 85,
    mossScale: 0.54,
    mossPile: 0.72,
    lichen: 0.24,
    lichenSize: 0.24,
    lichenHue: 54,
    growthWet: 0.52,
  },
} satisfies Record<string, Partial<Settings>>

const clamp = (u: number) => Math.max(0, Math.min(1, u))
const smooth = (u: number) => u * u * (3 - 2 * u)

// The rock layout is reusable when the weather or discharge changes.
// Use the pool line and the spray corridor as fixed attractor gradients.
export function waterAffinity(x: number, y: number, z: number) {
  const shore = clamp(1 - y / 3.1) * clamp(1.8 - Math.abs(x) / 7.5)
  const spray = clamp(1 - ((x + 0.72) ** 2 + (z + 2.64) ** 2) / 61) * clamp((8 - y) / 2)
  return Math.max(shore, spray)
}

export function rainSoak(s: Settings) {
  // Dry snow collects on the canopy. Thaw reaches the soil through
  // the same retained wetness used for rock and masonry shading.
  const liquid = liquidFraction(s)
  return s.branchPulse * clamp(rainStrikes(s, 1) * liquid / 96)
}

export function branchMist(s: Settings) {
  return clamp((riverFlow(s) * s.spray) / 820) * (1 - s.freeze / 100) * landedShare(s)
}

export function branchDrying(s: Settings, time: number, gusts?: number) {
  return 0.09 * clamp(Math.abs(s.wind * gustAtOrigin(s, time, gusts)) / 4) + 0.07 * clamp(s.airTemp / 35)
}

// A saved wake is a finite pulse, with a short wetting front and a slower
// retreat. Ignore future rings on a backwards seek. No history to replay.
function soak(site: BranchSite, s: Settings, time: number, rings: Float32Array) {
  let wet = 0
  for (let i = 0; i < rings.length; i += 4) {
    const size = rings[i + 3]!
    if (!size) continue
    const age = time - rings[i + 2]!
    if (age <= 0 || age >= s.branchMemory) continue
    const d2 = (site.x - rings[i]!) ** 2 + (site.z - rings[i + 1]!) ** 2 + 0.58 * site.y ** 2
    const radius = 2 + 4 * clamp(size)
    if (d2 >= radius * radius) continue
    const u = age / s.branchMemory
    const pulse = smooth(clamp(u * 6)) * smooth(1 - u)
    wet = Math.max(wet, pulse * clamp(2 * size) * (1 - d2 / (radius * radius)))
  }
  return wet
}

type Clock = Pick<Simulation, 'time' | 'rings' | 'terrain'> & Partial<Pick<Simulation, 'paces'>>

/** The sensor and all three rendering passes read the same two limits.
 * Joint j grows over [j, j+1]. A lateral must also clear its water demand.
 * Every child starts after its parent on both scales, including on retreat. */
export function branchFrame(s: Settings, sim: Clock, frame: Float32Array) {
  const sites = sim.terrain?.branches
  if (!sites?.length || !branching(s)) return 0
  const age = growthAt(s, sim.time)
  if (age <= 0) return 0
  const width = Math.min(0.89, 0.62 * s.growWave + 0.61 * Math.abs(s.growFront))
  const weight = Math.max(0.0001, s.growWave + Math.abs(s.growFront))
  const degree = Math.PI / 180
  const el = s.elevation * degree
  const sx = Math.sin(s.sun * degree) * Math.cos(el)
  const sy = Math.sin(el)
  const sz = -Math.cos(s.sun * degree) * Math.cos(el)
  const dry = branchDrying(s, sim.time, sim.paces?.apart(s, sim.time).gusts)
  const mist = branchMist(s)
  const rain = rainSoak(s)
  const retained = forecastSample(s)?.moisture ?? 0
  const limit = Math.min(branchBudget(s), sites.length)
  for (let i = 0; i < limit; i++) {
    const p = sites[i]!
    const type = p.root ? s.branchRoots : 1 - s.branchRoots
    const cover = s.branchCover * (p.prop ? s.vineWall : s.vineRock) * Math.min(1, 2 * type)
    if (cover <= p.priority) {
      frame[2 * i] = frame[2 * i + 1] = 0
      continue
    }
    const distance = smooth(clamp((Math.sqrt(p.x * p.x + (p.z - 2) ** 2) - 0.4) / 13.6))
    const front = s.growFront < 0 ? 1 - distance : distance
    const delay = (width * (s.growWave * p.phase + Math.abs(s.growFront) * front)) / weight
    const progress = smooth(clamp((age - delay) / (1 - width)))
    const exposure = sy > 0 ? clamp(s.sunlight * (p.nx * sx + p.ny * sy + p.nz * sz)) : 0
    const damp = waterAffinity(p.x, p.y, p.z) * (0.44 + 0.56 * mist)
    const water = clamp(s.wetness * 0.01 * (0.53 + 0.72 * damp + .47 * retained) - 0.23 * exposure - dry)
    const pulse = rain + (s.branchPulse ? s.branchPulse * soak(p, s, sim.time, sim.rings) : 0)
    const supply = s.branchForks * (1 - s.branchThirst * (1 - water) + pulse)
    frame[2 * i] = (p.depth + 0.9) * Math.min(s.vineReach, progress)
    frame[2 * i + 1] = 64 * clamp(supply)
  }
  return limit
}

/** Only allocated while a branch lane is routed. Each bit belongs to one
 * real side shoot. Loading a mature forest or seeking never plays a backlog. */
export class BranchSensor {
  private readonly state = new Float32Array(branchLimit * 2)
  private readonly buds = new Uint32Array(branchLimit)
  private previous: readonly BranchSite[] | undefined
  private time = -Infinity
  private budget = 0
  level = 0
  hit = 0

  sample(s: Settings, sim: Clock, dt: number) {
    const sites = sim.terrain?.branches
    const limit = branchFrame(s, sim, this.state)
    const continuous = this.previous === sites && Math.abs(sim.time - this.time - dt) < 1e-7
    // Mature plants that reappear when detail rises stay silent.
    const audible = continuous ? this.budget : 0
    this.budget = branchBudget(s)
    this.time = sim.time
    this.previous = sites
    this.hit = 0
    let total = 0
    let live = 0
    for (let i = 0; i < limit; i++) {
      const site = sites![i]!
      const stage = this.state[2 * i]!
      const feed = this.state[2 * i + 1]!
      let active = 0
      for (let j = 0; j < site.forks.length; j++) {
        const bud = site.forks[j]!
        const size = clamp(Math.min(stage - (bud & 31), feed - ((bud >> 5) & 63)))
        if (size >= 0.5) {
          active |= 1 << j
          if (i < audible && !(this.buds[i]! & (1 << j))) this.hit += (bud >> 11) / 18
        }
        live += size
      }
      this.buds[i] = active
      total += site.forks.length
    }
    this.buds.fill(0, limit)
    this.hit = Math.min(1, this.hit)
    this.level = total ? live / total : 0
    return continuous
  }
}
