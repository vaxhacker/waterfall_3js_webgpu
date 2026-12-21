import { worksFrame } from './headworks'
import { basinLimit, worksRunning } from './headworks-design'
import { defineDials } from './dials'
import type { Settings } from './settings'

export const flood = defineDials({
  floodBase: [
    0.18, 'Pool rise', 0, 1.4, 0.01, 'm',
    'Set the low waterline above the original pool. At 1.40 m the pool is full. The lunar tide adds to the whole cycle.',
  ],
  floodPulse: [
    38, 'Flood pulse', 0, 100, 1, '%',
    'Fill this fraction of the space up to 1.40 m on each cycle. Set to zero for a steady pool or ride Pool rise by hand.',
  ],
  floodPeriod: [
    38, 'Flood period', 4, 300, 0.1, 's',
    'Length of the complete flood cycle in simulation seconds. The tide follows its own orbit.',
  ],
  floodHold: [
    18, 'Crest hold', 0, 70, 1, '%',
    'Fraction of each cycle at high water. A longer hold lets the stone soak through.',
  ],
  floodSoak: [
    0.62, 'Soak time', 0.05, 20, 0.01, 's',
    'Time to fill half the remaining dry pores while the surface is under water.',
  ],
  floodDry: [
    11, 'Drying time', 0.1, 180, 0.1, 's',
    'Time for exposed stone to lose half its moisture. Turn down to watch the high-water stain fade.',
  ],
  floodPocket: [
    62, 'Pocket retention', 0, 100, 1, '%',
    'Keep glints on sheltered ledges after the water retreats. At maximum these pockets drain nine times more slowly.',
  ],
  floodStain: [
    84, 'High-water stain', 0, 100, 1, '%',
    'Darken pores and bring up the wet sheen on recently submerged banks. Leave the flood height alone.',
  ],
  floodMoss: [
    53, 'Wet moss', 0, 100, 1, '%',
    'Deepen the green on damp sheltered stone. The effect follows retained water and fades as the bank dries.',
  ],
})

export const floodDefaults = { ...flood.defaults, floodEnabled: false }
export const floodRecipes = {
  'Still pool': floodDefaults,
  'Spring thaw': { ...floodDefaults, floodEnabled: true },
  'Flash flood': { ...floodDefaults, floodEnabled: true, floodBase: 0, floodPulse: 93, floodPeriod: 8,
    floodHold: 4, floodSoak: 0.09, floodDry: 2.3, floodStain: 97, floodMoss: 5 },
  'Rain forest': { ...floodDefaults, floodEnabled: true, floodBase: 0.26, floodPulse: 51, floodPeriod: 68,
    floodHold: 34, floodSoak: 1.7, floodDry: 24, floodPocket: 95, floodMoss: 92 },
  'High water': { ...floodDefaults, floodEnabled: true, floodBase: 0.68, floodPulse: 0, floodSoak: 0.13 },
  'Drawdown': { ...floodDefaults, floodEnabled: true, floodBase: 0, floodPulse: 0, floodPocket: 86, floodStain: 100 },
} satisfies Record<string, typeof floodDefaults>

type Flood = typeof floodDefaults & Pick<Settings, 'hardFloor' | 'worksEnabled' | 'fallDirection'>

export function floodActive(s: Flood) {
  return !s.hardFloor && (s.floodEnabled || worksRunning(s))
}

export function floodLimit(s: Flood) {
  if (worksRunning(s) && !s.hardFloor) return basinLimit
  return s.floodEnabled && !s.hardFloor ? s.floodBase + (1.4 - s.floodBase) * (s.floodPulse / 100) : 0
}

/** Prescribed inflow and drawdown. The rectangular hard floor has a separate
 * volume solver. A C1 curve avoids a discontinuity at the top and at loop. */
export function floodLevel(s: Settings, time: number) {
  if (worksRunning(s) && !s.hardFloor) {
    const frame = worksFrame(s)
    if (frame?.active) return frame.level
  }
  return prescribedFlood(s, time)
}

export function prescribedFlood(s: Flood, time: number) {
  if (!s.floodEnabled || s.hardFloor) return 0
  if (!s.floodPulse) return s.floodBase
  const phase = time / s.floodPeriod - Math.floor(time / s.floodPeriod)
  const moving = 1 - s.floodHold / 100
  const rise = moving * 0.32
  const fall = moving * 0.48
  const scale = Math.max(0, Math.min(1, phase / rise, (rise + 1 - moving + fall - phase) / fall))
  return s.floodBase + (1.4 - s.floodBase) * (s.floodPulse / 100) * (scale * scale * (3 - 2 * scale))
}

// Interleaved exposed and sheltered reservoirs every 6 cm. The top is
// above the maximum 1.4 m rise plus 0.4 m celestial tide. No per-fragment
// history texture or off-screen camera dependence.
export const floodLow = -0.24
export const floodBands = 36
export const floodSpacing = 0.06
const count = 2 * floodBands

export function readFlood(data: unknown) {
  if (data == null) return
  if (!Array.isArray(data) || data.length !== count) throw new Error('Invalid flood history')
  for (const value of data)
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)
      throw new Error('Invalid flood history')
  return new Float32Array(data)
}

function equilibrate(previous: number, fill: number, drain: number, dt: number) {
  const rate = fill + drain
  return previous + (fill / rate - previous) * -Math.expm1(-Math.LN2 * rate * dt)
}

export class FloodMemory {
  readonly bands = new Float32Array(count)
  private active = false

  clear() {
    if (this.active) this.bands.fill(0)
    this.active = false
  }

  step(s: Flood, level: number, dt: number) {
    if (!floodActive(s)) {
      this.clear()
      return
    }
    if (dt <= 0) return
    const pocketDry = s.floodDry * (1 + 0.08 * s.floodPocket)
    const fill = 1 - 2 ** (-dt / s.floodSoak)
    const drain = 2 ** (-dt / s.floodDry)
    const still = 2 ** (-dt / pocketDry)
    this.active = true
    for (let i = 0; i < count; i += 2) {
      // Integrate the wetted fraction of the band across one vertical
      // cell. A slow rise therefore wets stone between adjacent samples.
      const h = floodLow + (i >> 1) * floodSpacing
      const wet = Math.max(0, Math.min(1, 0.5 + (level - h) / floodSpacing))
      const open = this.bands[i] ?? 0
      const pocket = this.bands[i + 1] ?? 0
      if (wet <= 0) {
        this.bands[i] = open * drain
        this.bands[i + 1] = pocket * still
      } else if (wet >= 1) {
        this.bands[i] = open + (1 - open) * fill
        this.bands[i + 1] = pocket + (1 - pocket) * fill
      } else {
        // Exact solution of dw/dt = ln(2)[a(1-w) - bw] for the
        // single partly wet band, including long photo or replay steps.
        const a = wet / s.floodSoak
        this.bands[i] = equilibrate(open, a, (1 - wet) / s.floodDry, dt)
        this.bands[i + 1] = equilibrate(pocket, a, (1 - wet) / pocketDry, dt)
      }
    }
  }

  snapshot() {
    return this.active ? Array.from(this.bands) : undefined
  }

  restore(data?: Float32Array) {
    if (!data) return this.clear()
    this.bands.set(data)
    this.active = true
  }

  copy(other: FloodMemory) {
    this.restore(other.active ? other.bands : undefined)
  }
}
