import { temperateRadius, type Planet, type System } from '@4xsimulator/sdk/model'
import type { Environment, Parameters } from '@4xsimulator/sdk/surface'

// Match the circular orbits shown in Planet Orbit. Periods here are in campaign months.
export const stellarMass = { Amber: 2.6, Pulsar: 1.4, Binary: 2, Gold: 1, Blue: 4, Red: 0.4, White: 1.6 }

// Reference conditions at the host star's temperate radius. Water includes ice.
// Gas giants report conditions in their cloud deck.
const reference = {
  Garden: { water: 65, tilt: 23, pressure: 101, mean: 15 },
  Ocean: { water: 90, tilt: 18, pressure: 112, mean: 19 },
  Forest: { water: 48, tilt: 14, pressure: 125, mean: 21 },
  Desert: { water: 6, tilt: 28, pressure: 75, mean: 33 },
  Tundra: { water: 36, tilt: 35, pressure: 84, mean: 0 },
  Ice: { water: 74, tilt: 31, pressure: 32, mean: -31 },
  Barren: { water: 0, tilt: 7, pressure: 0, mean: -20 },
  Volcanic: { water: 1, tilt: 8, pressure: 220, mean: 92 },
  Crystal: { water: 18, tilt: 41, pressure: 44, mean: -8 },
  Gaia: { water: 56, tilt: 12, pressure: 112, mean: 19 },
  Tomb: { water: 14, tilt: 20, pressure: 42, mean: 11 },
  Machine: { water: 0, tilt: 5, pressure: 18, mean: 30 },
  Ecumenopolis: { water: 9, tilt: 10, pressure: 108, mean: 24 },
  Toxic: { water: 31, tilt: 12, pressure: 340, mean: 65 },
  'Gas giant': { water: 0, tilt: 4, pressure: 410, mean: -87 },
} as const

export function natural(p: Planet): Parameters {
  const { water, tilt, pressure } = reference[p.climate]
  return { water, tilt, pressure, forcing: 0 }
}

function bounded(celsius: number) {
  return Math.max(-240, Math.min(500, celsius))
}

export function atmosphere(p: Planet, star: System['star'], turn: number, seed: number): Environment {
  const { water, tilt, pressure, forcing } = p.surface ?? natural(p)
  const native = reference[p.climate]
  const period = 12 * Math.sqrt(p.orbit ** 3 / stellarMass[star])
  const angle = p.phase + 2 * Math.PI * ((turn % period) / period)
  const radians = Math.PI / 180
  // Tilt redistributes heat between hemispheres without changing the global energy input.
  const declination = Math.asin(Math.sin(tilt * radians) * Math.sin(angle)) / radians
  const season = tilt === 0 ? 0 : Math.max(-tilt, Math.min(tilt, declination))
  const flux = (temperateRadius[star] / p.orbit) ** 2
  // Compress the galaxy's enormous flux range to keep terraforming playable.
  // A doubling adds 7 °C. Pressure traps heat, with diminishing returns in dense air.
  const sunlight = 7 * Math.log2(flux)
  const greenhouse = 14 * Math.log((pressure + 10) / (native.pressure + 10))
  const target = bounded(native.mean + sunlight + greenhouse + forcing)
  return {
    seed,
    climate: p.climate,
    turn,
    water,
    tilt,
    pressure,
    forcing,
    temperature: p.surface?.temperature ?? target,
    target,
    season,
    flux,
    period,
  }
}

// Water and thicker air store heat, so the mean responds more slowly after an edit.
export function nextTemperature(env: Environment): number {
  const gap = env.target - env.temperature
  const inertia = 2 + env.water / 20 + env.pressure / 100
  return bounded(Math.abs(gap) < 0.001 ? env.target : env.temperature + gap / inertia)
}

// Edited surfaces add up to two residents per month. Each started 12 °C outside
// 8–28 °C costs one, as do extreme seasons. Drought, flooding and hostile air
// compound that loss. Total losses stop at three residents before colony caps.
export function growthEffect(p: Planet): number {
  if (!p.surface || p.climate === 'Gas giant') return 0
  const { temperature, water, pressure, tilt } = p.surface
  const heat = Math.ceil(Math.max(0, 8 - temperature, temperature - 28) / 12)
  const sea = water < 5 || water > 95 ? 2 : water < 20 || water > 85 ? 1 : 0
  const air = pressure < 15 || pressure > 300 ? 5 : pressure < 60 || pressure > 160 ? 2 : 0
  return Math.max(-3, 2 - heat - sea - air - Number(tilt > 60))
}
