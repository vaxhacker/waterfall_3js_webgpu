import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { AirMotion } from '@waterfallsim/studio/scene/air-motion'

export const schedule = defineDials({
  stormRise: [60, 'Build', 1, 1800, 1, 's', 'Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front.'],
  stormHold: [120, 'Peak', 0, 3600, 1, 's', 'Stay at the intensity, crosswind and visibility set on this forecast before clearing.'],
  stormClear: [90, 'Clear', 1, 1800, 1, 's', 'Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger.'],
  stormBreak: [330, 'Dry interval', 0, 7200, 1, 's', 'Time between the end of one front and the start of the next. Zero joins the storms.'],
  stormPhase: [6, 'Cycle offset', 0, 100, .1, '%', 'Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle.'],
  stormClouds: [80, 'Storm clouds', 0, 100, 1, '%', 'Let cloud banks soften the sunlight as precipitation builds. Lower this for a sunshower or set it to zero to keep the original sky and light.'],
  snowCover: [55, 'Settled snow', 0, 100, 1, '%', 'Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air.'],
})
export const forecastDials = ['stormRise', 'stormHold', 'stormClear', 'stormBreak', 'stormPhase'] as const
export const cycleKeys = ['weatherCycle', ...forecastDials, 'stormClouds', 'snowCover'] as const
export const cycleDefaults = { weatherCycle: false, ...schedule.defaults }
export const cycleHelp = {
  ...schedule.advice,
  weatherCycle: 'Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather.',
}

type Forecast = Pick<Settings, typeof cycleKeys[number] | 'weather'>
const smooth = (x: number) => x * x * (3 - 2 * x)
type Phase = 'Steady' | 'Building' | 'Peak' | 'Clearing' | 'Break'

/** One timebase for the clock, control surface, physics, sound and render.
 * Seeking changes only the offset. Reopening the editor never restarts a storm. */
export function forecastAt(s: Forecast, time: number) {
  const { stormRise: rise, stormHold: hold, stormClear: clear, stormBreak: rest } = s
  const peakEnd = rise + hold
  const wetEnd = peakEnd + clear
  const period = wetEnd + rest
  const cursor = time + period * (s.stormPhase / 100)
  let elapsed = cursor - period * Math.floor(cursor / period)
  // Hundreds of thousands of 1/120 s ticks can stop a fraction of a
  // microsecond short of a boundary. Keep phase labels and hits aligned.
  if (period - elapsed < 1e-6) elapsed = 0
  else if (Math.abs(elapsed - rise) < 1e-6) elapsed = rise
  else if (Math.abs(elapsed - peakEnd) < 1e-6) elapsed = peakEnd
  else if (Math.abs(elapsed - wetEnd) < 1e-6) elapsed = wetEnd
  let phase: Phase = 'Steady'
  let intensity = 1
  let end = period
  if (s.weatherCycle && s.weather !== 'Clear') {
    if (elapsed < rise) {
      phase = 'Building'
      intensity = smooth(elapsed / rise)
      end = rise
    } else if (elapsed < peakEnd) {
      phase = 'Peak'
      end = peakEnd
    } else if (elapsed < wetEnd) {
      phase = 'Clearing'
      intensity = smooth((wetEnd - elapsed) / clear)
      end = wetEnd
    } else {
      phase = 'Break'
      intensity = 0
    }
  }
  const active = phase !== 'Steady'
  return { phase, elapsed, period, intensity, remaining: active ? end - elapsed : 0, next: active ? period - elapsed : 0 }
}

export type WeatherSurface = Pick<AirMotion, 'snow' | 'moisture'>
type Peak = Pick<Settings, 'rain' | 'lightning' | 'wind' | 'gust' | 'mistDrift' | 'mist' | 'haze' | 'wetness' | 'frost' | 'pineSnow'>
type Catchment = Pick<Settings, 'airTemp' | 'freeze' | 'flow' | 'floodBase' | 'floodEnabled' | 'floodPulse'>
type WeatherFrame = { peak: Peak, catchment: Catchment | undefined, time: number, snow: number, moisture: number }

// Keep the sampled peak out of scene JSON. A single display frame can span
// several physical steps, and a camera exposure can replay it on a private
// clock. Resample those steps from the peak, never the previous intensity.
const frames = new WeakMap<Settings, WeatherFrame>()
export function carryForecast(source: Settings, copy: Settings) {
  const frame = frames.get(source)
  if (frame) frames.set(copy, frame)
}

export function weatherActive(s: Settings, surface?: WeatherSurface) {
  return !!s.seasonStrength || (s.weatherCycle && s.weather !== 'Clear') || !!(surface?.snow || surface?.moisture)
}

/** Transform only a private, already modulated copy. Scene controls stay
 * at their authored values, including the user's static frost and pines. */
export function applyForecast(s: Settings, time: number, surface?: WeatherSurface) {
  const previous = frames.get(s)
  if (!previous && !weatherActive(s, surface)) return
  const snow = surface?.snow ?? 0, moisture = surface?.moisture ?? 0
  const peak = previous?.peak ?? {
    rain: s.rain, lightning: s.lightning, wind: s.wind, gust: s.gust, mistDrift: s.mistDrift,
    mist: s.mist, haze: s.haze, wetness: s.wetness, frost: s.frost, pineSnow: s.pineSnow,
  }
  if (previous) Object.assign(s, peak)
  const catchment = previous?.catchment ?? (s.seasonStrength ? {
    airTemp: s.airTemp, freeze: s.freeze, flow: s.flow, floodBase: s.floodBase,
    floodEnabled: s.floodEnabled, floodPulse: s.floodPulse,
  } : undefined)
  if (catchment) {
    Object.assign(s, catchment)
    // A periodic snow store peaks in midwinter. Its negative derivative
    // returns exactly the withheld autumn supply over the spring thaw
    // before the discharge cap. Sampling by time keeps replays independent
    // of the number of display frames per physical step.
    const amount = s.seasonStrength / 100
    const phase = 2 * Math.PI * time / s.seasonLength
    const cold = Math.cos(phase), runoff = amount * Math.sin(phase)
    const pack = amount * (.5 + .5 * cold)
    s.airTemp += amount * (8 - 22 * cold - s.airTemp)
    s.freeze += (100 - s.freeze) * amount * Math.min(1, Math.max(0, -s.airTemp / 16))
    s.frost += (100 - s.frost) * pack
    s.pineSnow += (1 - s.pineSnow) * pack
    s.flow = Math.min(24, s.flow * (1 + .65 * runoff))
    if (!s.hardFloor && s.flow > 0) {
      if (!s.floodEnabled) {
        s.floodEnabled = true
        s.floodBase = 0
        s.floodPulse = 0
      }
      s.floodBase = Math.min(1.4, s.floodBase + .28 * (amount + runoff) * Math.min(1, catchment.flow / 4))
    }
  }
  if (s.weatherCycle && s.weather !== 'Clear') {
    const { intensity, phase } = forecastAt(s, time)
    const air = phase === 'Building' ? 1 - (1 - intensity) ** 2 : intensity
    const veil = Math.sqrt(intensity)
    s.rain *= intensity
    s.lightning *= intensity
    s.wind *= .25 + .75 * air
    s.gust *= .18 + .82 * air
    s.mistDrift *= .33 + .67 * air
    s.mist *= .35 + .65 * veil
    s.haze *= .58 + .42 * veil
    s.wetness *= .5 + .5 * (phase === 'Clearing' ? veil : intensity)
  }
  // The terrain shader applies its existing slope, shoreline, noise and
  // fire masks. Layer the new cover on exposed surfaces only once.
  const cover = snow * s.snowCover / 100
  if (cover) {
    s.frost += (100 - s.frost) * cover
    s.pineSnow += (1 - s.pineSnow) * cover
  }
  // Retention slows the retreat of the wet edge, without overriding
  // a deliberately low wetness control or re-enabling it at zero.
  if (moisture) s.wetness += (peak.wetness - s.wetness) * moisture
  frames.set(s, { peak, catchment, time, snow, moisture })
}

export function forecastSample(s: Settings) {
  return frames.get(s)
}

// Both a scrub and a newly chosen cycle put the playhead at a specific
// position without moving scene time. Save the shift on the dial's grid.
export function stormOffset(time: number, period: number, position: number) {
  const now = ((time % period) / period) * 100
  const offset = (Math.min(position, 99.9) - now + 100) % 100
  return Math.round(offset * 10) / 10
}

// Recipes specify public controls only. No uploads, sound activation or flashes.
function pattern(weather: Settings['weather'], rain: number, wind: number, slant: number,
  mist: number, haze: number, rise: number, hold: number, clear: number, rest: number, offset: number,
  extra: Partial<Settings> = {}) {
  return { ...cycleDefaults, weatherCycle: true, weather, rain, wind, slant, mist, haze,
    fallSpeed: 1, gust: .75, gustPeriod: 12, mistDrift: .9, flakes: 1, fluff: 60, lightning: 0,
    wetness: 95, stormRise: rise, stormHold: hold, stormClear: clear, stormBreak: rest, stormPhase: offset, ...extra }
}
export const forecastPatterns = {
  'Passing shower': pattern('Rain', 68, 1.2, 1.8, 82, 1.2, 7, 9, 10, 19, 9),
  'Sunshower': pattern('Rain', 51, -.5, .7, 42, .68, 10, 12, 14, 24, 18,
    { flakes: .9, stormClouds: 12, gust: .31, mistDrift: .56 }),
  'Squall line': pattern('Sideways rain', 96, -3.4, -11.8, 105, 1.55, 14, 24, 31, 51, 14,
    { flakes: 1.25, stormClouds: 100, fallSpeed: 1.3, gust: 1.18, gustPeriod: 5.5, mistDrift: 1.8 }),
  'Lake effect': pattern('Snow', 84, -.9, -.6, 72, 1.24, 22, 42, 32, 54, 9,
    { flakes: 1.35, fluff: 84, snowCover: 74, fallSpeed: .8 }),
  'Gulf squall': pattern('Sideways rain', 88, 3.1, -1.4, 116, 1.42, 17, 22, 57, 144, 4,
    { gust: 1.2, gustPeriod: 6, fallSpeed: 1.25 }),
  'Spring hail': pattern('Hail', 48, 1.8, 2.5, 67, 1.3, 9, 14, 17, 80, 4, { flakes: .85 }),
  'Whiteout': pattern('Blizzard', 94, 3.6, -1.2, 120, 1.7, 48, 90, 62, 160, 8,
    { flakes: 1.25, fluff: 78, snowCover: 96, gust: 1.5 }),
  'Coastal drizzle': pattern('Drizzle', 88, -.7, -1.1, 105, 1.52, 120, 360, 150, 570, 7,
    { flakes: .8, fallSpeed: .8 }),
  'Rain at the pass': pattern('Rain', 88, -2, -3.8, 91, 1.24, 300, 600, 300, 2400, 5),
  'Overnight snow': pattern('Snow', 73, .6, .3, 80, 1.36, 1200, 2400, 900, 2700, 11,
    { flakes: 1.15, fluff: 90, snowCover: 88, fallSpeed: .65 }),
} satisfies Record<string, Partial<Settings>>
