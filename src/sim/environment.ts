import { applyForecast, forecastSample, weatherActive, type WeatherSurface } from '@waterfallsim/studio/scene/forecast-cycle'
import { focusPlane, macroAmount } from '@waterfallsim/studio/scene/close-focus'
import { focalLength } from '@waterfallsim/studio/scene/lens'
import { riverFlow, riverVelocity } from '@waterfallsim/studio/scene/discharge'
import { hasMixture, mixtureProperties } from '@waterfallsim/studio/scene/liquid-mix'
import { copySettings, draftFrame } from '@waterfallsim/studio/scene/frames'
import { hasIceCone, shelterWater, thawFrame } from '@waterfallsim/studio/scene/ice-cone'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export { riverFlow, riverVelocity }

export { rainStrikes, gustAtOrigin } from '@waterfallsim/studio/scene/weather-input'

export const riverProfiles = {
  'Quiet bend': {
    riverLength: 17,
    riverWidth: 6,
    riverDepth: 0.9,
    riverGrade: 0.012,
    riverRiffles: 0.1,
    riverShear: 0.51,
    riverSilt: 0.04,
    riverSpeed: 0.53,
    flow: 7.2,
    meander: 2.42,
    rapids: 0.1,
  },
  'Alpine run': {
    riverLength: 18,
    riverWidth: 4.4,
    riverDepth: 0.61,
    riverGrade: 0.087,
    riverRiffles: 0.91,
    riverShear: 0.68,
    riverSilt: 0.09,
    riverSpeed: 1.18,
    flow: 12.3,
    meander: -1.24,
    rapids: 0.81,
  },
  'Flood tide': {
    riverLength: 20,
    riverWidth: 7.6,
    riverDepth: 1.52,
    riverGrade: 0.048,
    riverRiffles: 0.54,
    riverShear: 0.74,
    riverSilt: 0.79,
    riverSpeed: 0.74,
    flow: 9.4,
    meander: 1.84,
    rapids: 0.54,
  },
} satisfies Record<string, Partial<Settings>>

export function riverSurface(s: Settings) {
  return s.riverLinked
    ? ([s.turbulence, s.chop, s.foam / 100] as const)
    : ([s.riverTurbulence, s.riverChop, s.riverFoam / 100] as const)
}

// One-phase Stefan approximation. The initial fraction represents a
// 20 cm ice shell. Signed degree-hours warm or grow it from the exposed face.
export function iceThickness(s: Settings, t: number) {
  const seconds = 3600 * (s.iceHours + t * s.iceGrowth)
  const latent = 334000,
    density = 917,
    conductivity = 2.22
  return Math.min(
    0.2,
    Math.sqrt(
      Math.max(0, (0.002 * s.freeze) ** 2 - (2 * conductivity * s.airTemp * seconds) / (density * latent)),
    ),
  )
}
export function focusDistance(s: Settings, t: number, targetDistance?: number) {
  const mm = focalLength(s)
  if (s.followFocus && targetDistance !== undefined && Number.isFinite(targetDistance)) {
    // Match the near limit in the post pass. The pivot is stable even when
    // transparent droplets or foreground leaves cross the centre of the shot.
    const near = 0.5 + (Math.max(0.071, (mm + 1) / 1000) - 0.5) * macroAmount(s)
    return Math.max(near, targetDistance)
  }
  return focusPlane(s, mm, t)
}
export { focalLength }
// The station can advance its readout between host updates. Preserve
// the latest physical surface sample until the simulation supplies another.
function forecastFrame(s: Settings, time: number, surface?: WeatherSurface) {
  const previous = forecastSample(s)
  surface ??= previous
  if (previous) {
    if (previous.time === time && previous.snow === surface?.snow && previous.moisture === surface.moisture) return s
  } else if (!weatherActive(s, surface)) return s
  const frame = draftFrame(s)
  if (s.seasonStrength || previous?.catchment) thawFrame(frame)
  applyForecast(frame, time, surface)
  return frame
}

export function weatherFrame(s: Settings, time: number, surface?: WeatherSurface) {
  const frame = forecastFrame(s, time, surface)
  // Each seasonal sample restores the authored freeze. Reapply exposure
  // and shelter on every physics step, leaving the sampled liquid mix alone.
  if (frame !== s && forecastSample(frame)?.catchment) applyIce(frame, time, surface)
  return frame
}

export function airState(s: Settings, t: number, surface?: WeatherSurface) {
  return s.iceHours || s.iceGrowth || hasIceCone(s) || hasMixture(s) || weatherActive(s, surface) ? applyAir(copySettings(s), t, surface) : s
}
const iceClock = (s: Settings, t: number) => s.iceHours || s.iceGrowth ? 500 * iceThickness(s, t) : s.freeze
function applyIce(s: Settings, t: number, surface?: WeatherSurface) {
  s.freeze = iceClock(s, t)
  shelterWater(s, (own) => iceClock(forecastFrame(own, t, surface), t))
}
// Only call on a private frame copy.
export function applyAir(s: Settings, t: number, surface?: WeatherSurface) {
  thawFrame(s)
  applyForecast(s, t, surface)
  applyIce(s, t, surface)
  if (hasMixture(s)) Object.assign(s, mixtureProperties(s))
  return s
}
export function fireDynamics(s: Settings) {
  const convection = Math.sqrt(s.gravity * s.flame)
  const speed = s.flameSpeed * convection
  const launch = s.sparkSpeed * Math.SQRT2 * convection
  const apex = Math.log1p((s.sparkDrag * launch) / s.gravity) / s.sparkDrag
  const dragTime = -Math.expm1(-s.sparkDrag * apex) / s.sparkDrag
  const terminal = s.gravity / s.sparkDrag
  return {
    speed,
    launch,
    apex,
    dragTime,
    peak: (launch + terminal) * dragTime - terminal * apex,
    smoke: 0.42 * s.smokeLift * convection,
  }
}
