import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { slides, type SlideWorld } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const seaPressure = 101_325
export const flightControls = defineDials({
  gasPressure: [
    seaPressure,
    'Air pressure',
    0.01,
    seaPressure,
    0.01,
    'Pa',
    'Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls.',
  ],
  jetTemp: [
    14,
    'Water at the lip',
    0,
    50,
    0.5,
    '°C',
    'Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature.',
  ],
  skinDepth: [
    1,
    'Exposed film',
    0.1,
    20,
    0.01,
    'mm',
    'Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone.',
  ],
  escapeRate: [
    6,
    'Vapour escape',
    0,
    100,
    0.1,
    '%',
    'Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure.',
  ],
})

export const flightPresets = {
  'Sea level': flightControls.defaults,
  'High pass': { gasPressure: 54_000, jetTemp: 4, skinDepth: 1.6, escapeRate: 6 },
  'Thin air': { gasPressure: 780, jetTemp: 37, skinDepth: 0.4, escapeRate: 12 },
  'Freezing mist': { gasPressure: 210, jetTemp: 8, skinDepth: 0.23, escapeRate: 4 },
  'Lunar spray': { gasPressure: 0.01, jetTemp: 14, skinDepth: 0.8, escapeRate: 6 },
} satisfies Record<string, typeof flightControls.defaults>

// The atmospheric controls describe the falling liquid and airborne bodies.
// Day length, sky appearance, pool temperature and gravity are independent.
type Atmosphere = Pick<Settings, 'gasPressure'>
export function airLoad(s: Atmosphere) {
  return s.gasPressure / seaPressure
}
export function sheetWind(s: Atmosphere & Pick<Settings, 'wind'> & SlideWorld) {
  // Wind doesn't carry water that runs down rock.
  return slides(s) || hasGorge(s) ? 0 : s.wind * airLoad(s)
}
export function dragTravel(beta: number, seconds: number) {
  return beta > 0 ? -Math.expm1(-beta * seconds) / beta : seconds
}

const cp = 4186 // liquid water, J/(kg K)
const lv = 2_501_000 // evaporation, J/kg
const lf = 333_500 // fusion, J/kg
const vapourConstant = 461.5 // J/(kg K)
const solidPerVapour = lv / lf

/** Buck (1996) saturation pressure over water. This model only uses 0–50 °C. */
export function saturation(celsius: number) {
  return 611.21 * Math.exp(((18.678 - celsius / 234.5) * celsius) / (257.14 + celsius))
}

/** Free evaporation upper bound in kg m⁻² s⁻¹. Use total pressure as a
 * conservative back pressure so ambient evaporation in humid air is excluded. */
export function escapeFlux(celsius: number, pressure: number, escapeRate: number) {
  const gap = Math.max(0, saturation(celsius) - pressure)
  return (0.01 * escapeRate * gap) / Math.sqrt(2 * Math.PI * vapourConstant * (273.15 + celsius))
}

export interface FlightPhase {
  /** Fractions of the original exposed layer. The sum stays one. */
  vapour: number
  ice: number
  liquid: number
  /** Seconds to the freezing front. Null if no ice nucleates during this pass. */
  onset: number | null
  temperature: number
  initialFlux: number
  /** Fraction of original mass freezing per second, until the water is exhausted. */
  growth: number
}

type Skin = typeof flightControls.defaults

/** First passage of a thermally isolated, exposed layer. Across each temperature
 * band d ln(m) = cp dT / Lv. At zero degrees fusion pays for further evaporation.
 * Stop at the first solid crust. No heat flows from the core or into the pool. */
export function filmPhase(s: Skin, seconds: number): FlightPhase {
  const { gasPressure, skinDepth, jetTemp, escapeRate } = s
  const initialFlux = escapeFlux(jetTemp, gasPressure, escapeRate)
  const phase: FlightPhase = {
    vapour: 0,
    ice: 0,
    liquid: 1,
    onset: null,
    temperature: jetTemp,
    initialFlux,
    growth: 0,
  }
  if (initialFlux === 0 || seconds <= 0) return phase
  // One mm of pure water weighs approximately one kg per square metre.
  const step = jetTemp / 24
  const lost = -Math.expm1((-step * cp) / lv)
  let elapsed = 0
  let mass = 1
  let flux = initialFlux
  for (let i = 0; i < 24 && jetTemp > 0; i++) {
    const start = jetTemp - i * step
    const end = i === 23 ? 0 : jetTemp - (i + 1) * step
    const next = escapeFlux(end, gasPressure, escapeRate)
    let dm = mass * lost
    if (!next) {
      // Find the saturation temperature inside this interval. The film
      // approaches it asymptotically and never cools past it.
      let lo = end,
        hi = start
      for (let j = 0; j < 22; j++) {
        const mid = (lo + hi) / 2
        if (gasPressure < saturation(mid)) hi = mid
        else lo = mid
      }
      dm = -mass * Math.expm1((-(start - hi) * cp) / lv)
    }
    // Linear flux in lost mass has an exact exponential solution. Using
    // the log mean also keeps cooling continuous as the user drags pressure
    // across a temperature boundary.
    const rate = dm > 0 ? (flux - next) / (dm * skinDepth) : 0
    const dt = !next ? Infinity : rate > 0 ? Math.log(flux / next) / rate : (dm * skinDepth) / flux
    const remaining = seconds - elapsed
    if (remaining <= dt) {
      const evaporated = (flux / skinDepth) * dragTravel(rate, remaining)
      phase.liquid = mass - Math.min(dm, evaporated)
      phase.vapour = 1 - phase.liquid
      phase.temperature = Math.max(0, jetTemp + (lv / cp) * Math.log(phase.liquid))
      return phase
    }
    elapsed += dt
    mass -= dm
    flux = next
  }
  const rate = escapeFlux(0, gasPressure, escapeRate) / skinDepth
  const frozenLoss = Math.min(mass / (1 + solidPerVapour), rate * (seconds - elapsed))
  phase.temperature = 0
  phase.onset = rate > 0 ? elapsed : null
  phase.growth = rate * solidPerVapour
  phase.ice = frozenLoss * solidPerVapour
  phase.vapour = 1 - mass + frozenLoss
  phase.liquid = Math.max(0, 1 - phase.vapour - phase.ice)
  return phase
}

export function waterFilm(s: Settings) {
  return shareOf(s, 'Water') * (1 - s.freeze / 100)
}

/** Ice grows linearly with flight age after cooling. The shader applies
 * the local water share after marbling so it never frosts a methane ribbon. */
export function flightUniforms(s: Settings, seconds: number) {
  const share = 1 - s.freeze / 100
  const wind = sheetWind(s)
  if (!waterFilm(s) || s.gasPressure >= 13_000 || !s.escapeRate) return [wind, 1, 0, 0, 0, 0, 0, s.sunHalo]
  const phase = filmPhase(s, seconds)
  return [
    wind,
    phase.onset === null ? 1 : phase.onset / seconds,
    phase.growth * seconds * share,
    phase.ice * share,
    phase.vapour * share,
    (phase.vapour - phase.ice / solidPerVapour) * share,
    1 / solidPerVapour,
    s.sunHalo,
  ]
}
