import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { coalKelvin } from '@waterfallsim/studio/scene/fire'

// Water's sensible and latent heat in kJ/kg. Fuel is the effective heat
// reserve in the glowing bed, scaled from a 1.5 m flame and 1120 K coals.
export function quenchEnergy(s: Settings) {
  const enthalpy = 2257 + 4.18 * Math.max(0, s.boilingPoint - s.temperature) + (334 * s.freeze) / 100
  const fuel = (1220 * s.fuelLoad * Math.sqrt(s.flame / 1.5) * (coalKelvin(s) / 1120)) / s.fireCooling
  const buoyancy = Math.max(0.02, (s.boilingPoint - s.airTemp) / (273.15 + s.boilingPoint))
  const rise = s.steamLift * Math.sqrt(2 * s.gravity * buoyancy)
  return { enthalpy, fuel, buoyancy, rise }
}

/** Surface tension per density (m³/s²) and kinematic viscosity (m²/s).
 * The sliders use mN/m and mPa·s. One conversion serves hot vents,
 * entrained air, aquarium plumes and the magnified soap-film view. */
export function filmCoefficients(s: Settings) {
  const scale = 0.001 / s.density
  return { cohesion: s.tension * scale, diffusivity: (s.viscosity * scale) / s.fluidity }
}

/** Radius-based pressure ratios shown in Live Equations. */
export function bubbleNumbers(s: Settings, radius: number, relativeSpeed = 0) {
  const { cohesion, diffusivity } = filmCoefficients(s)
  const r = Math.max(0.00001, radius)
  return {
    pressure: (2 * 0.001 * s.tension) / r,
    bond: (s.gravity * r * r) / cohesion,
    weber: (relativeSpeed ** 2 * r) / cohesion,
    ohnesorge: diffusivity / Math.sqrt(r * cohesion),
  }
}

// Dimensionless superheat drives an empirical vent model. Density, viscosity,
// capillary pressure and gravity determine the bubble and ejection scales.
/** Full heat arrives 20 °C over the boiling point. Ice holds it back. */
export const activeHeat = (excess: number, freeze: number) =>
  Math.min(1, Math.max(0, excess / 20)) * (1 - freeze / 100)
export function boiling(s: Settings) {
  const heat = activeHeat(s.temperature - s.boilingPoint, s.freeze)
  const drag = 1 + (0.18 * Math.log10(1 + s.viscosity)) / s.fluidity
  const radius = s.bubble * (0.55 + 0.45 * heat) * (s.tension / 72) ** 0.15
  const rise = Math.sqrt(2 * s.gravity * radius) / drag
  const frequency = (s.boilRate * heat * rise) / (0.45 + radius * 4)
  return { heat, radius, rise, frequency, velocity: rise * s.boilKick * (0.7 + heat) }
}
export function vents(
  data: Float32Array,
  s: Settings,
  t: number,
  terrain?: Terrain,
  dt = 0,
  burst?: (x: number, z: number, r: number, velocity: number) => void,
  /** How far the bubbles are from frequency times `t`, see ventPace in pace-clocks.ts. */
  apart = 0,
) {
  const { radius, frequency, velocity } = boiling(s)
  if (!frequency) return
  for (let j = 0; j < s.ventCount; j++) {
    const a = j * 2.39996323,
      r = Math.sqrt((j + 0.5) / s.ventCount) * s.ventSpread
    const x = 3.7 * Math.sin(a) * r - 0.38,
      z = s.ventZ + 4.4 * Math.cos(a) * r
    const pace = 0.74 + 0.38 * Math.cos(a * 11), rate = frequency * pace
    const u = t * rate + apart * pace + j * 0.676
    const f = u - Math.floor(u)
    const size = (terrain?.at(x, z) ?? -1) > -0.04 ? 0 : radius * (0.76 + 0.23 * Math.sin(a * 2.1))
    if (burst && size && f < dt * rate) burst(x, z, size, velocity)
    data.set([x, z, size, f], j * 4)
  }
}
export function flash(s: Settings, time: number) {
  const id = Math.floor(time / s.boltRate)
  const age = time - id * s.boltRate
  const power = (s.lightning / 100) * Math.exp((-3 * age) / s.flashDuration)
  return { id, age, power, x: s.boltX + s.boltSpread * Math.sin(21.8 * id) }
}
