import { atmosphere, growthEffect, nextTemperature } from '@4xsimulator/sdk/atmosphere'
import { region } from '@4xsimulator/sdk/biomes'
import { landforms, type Land } from '@4xsimulator/sdk/landforms'
import { note, type Galaxy, type Planet } from '@4xsimulator/sdk/model'

export interface Parameters {
  water: number // percent including ice
  tilt: number // degrees
  pressure: number // kPa
  forcing: number // additive equilibrium shift in °C
}
export interface SurfaceState extends Parameters {
  temperature: number // mean °C carried from month to month
}
export interface Environment extends SurfaceState {
  seed: number
  climate: Planet['climate']
  turn: number
  target: number
  season: number // subsolar latitude in degrees
  flux: number
  period: number // months
}
export interface Region {
  height: number // metres above sea level
  temperature: number
  rain: number // mm this month
  biome: string
  fertility: number
  ice: boolean
  ocean: boolean
  river: number
}
export interface SurfaceMap {
  width: number
  height: number
  env: Environment
  cells: Region[]
}
export type Layer = 'Surface' | 'Relief' | 'Temperature' | 'Rainfall' | 'Fertility'

const limits = { water: [0, 100], tilt: [0, 90], pressure: [0, 500], forcing: [-80, 80] } as const
function valid(key: string, value: number) {
  if (!Object.hasOwn(limits, key)) return false
  const [min, max] = limits[key as keyof Parameters]
  return Number.isInteger(value) && value >= min && value <= max
}

export function validSurface(state: SurfaceState, climate: Planet['climate']) {
  return (
    !!state &&
    typeof state === 'object' &&
    !Array.isArray(state) &&
    Object.keys(state).length === 5 &&
    Object.keys(limits).every(k => Object.hasOwn(state, k) && valid(k, state[k as keyof Parameters])) &&
    Object.hasOwn(state, 'temperature') &&
    Number.isFinite(state.temperature) &&
    state.temperature >= -240 &&
    state.temperature <= 500 &&
    (climate !== 'Gas giant' || state.water === 0)
  )
}

function world(g: Galaxy, i: number, j: number) {
  const p = g.systems[i]?.planets[j]
  if (!p || !Number.isInteger(i) || !Number.isInteger(j))
    throw Error('Choose a planet in an existing system.')
  return p
}

// Give a new world a stable seed without writing anything into legacy saves.
// Preserve the base seed if deleting an inner planet renumbers its neighbors.
export function terrainSeed(g: Galaxy, i: number, j: number) {
  return world(g, i, j).terrainSeed ?? (g.seed ^ Math.imul(i * 8 + j + 1, 0x9e3779b1)) >>> 0
}

export function setTerrainSeed(g: Galaxy, i: number, j: number, seed: number) {
  const p = world(g, i, j)
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw Error('Invalid terrain seed.')
  if (seed === terrainSeed(g, i, j)) return
  p.terrainSeed = seed
  note(g, p.name + ' · New terrain seed ' + seed)
}

export function environment(g: Galaxy, i: number, j: number): Environment {
  const p = world(g, i, j)
  const seed = (terrainSeed(g, i, j) ^ Math.imul(p.subtype ?? 0, 0x51ac11)) >>> 0
  return atmosphere(p, g.systems[i]!.star, g.turn, seed)
}

export function setSurface(g: Galaxy, i: number, j: number, patch: Partial<Parameters> | null) {
  const p = world(g, i, j)
  if (patch === null) {
    if (p.surface) {
      delete p.surface
      note(g, p.name + ' · Restored natural climate')
    }
    return
  }
  if (!patch || typeof patch !== 'object' || Array.isArray(patch) || !Object.keys(patch).length)
    throw Error('Choose at least one climate setting.')
  const { water, tilt, pressure, forcing, temperature } = environment(g, i, j)
  const state = { water, tilt, pressure, forcing, temperature }
  for (const [key, value] of Object.entries(patch)) {
    if (!valid(key, value)) throw Error('Invalid climate setting · ' + key)
    state[key as keyof Parameters] = value
  }
  if (state.water && p.climate === 'Gas giant') throw Error('Gas giants have no surface ocean.')
  if (
    p.surface &&
    Object.keys(patch).every(k => state[k as keyof Parameters] === p.surface![k as keyof Parameters])
  )
    return
  p.surface = state
  note(
    g,
    p.name +
      ' · Climate set to ' +
      state.water +
      '% water, ' +
      state.tilt +
      '° tilt, ' +
      state.pressure +
      ' kPa, ' +
      state.forcing +
      ' °C heat offset',
  )
}

export function surfaceGrowth(p: Planet) {
  return growthEffect(p)
}

// Settle each month's economy with opening conditions, then carry heat
// forward into next month's forecast. No atlas generation during simulation.
export function surfaceTurn(g: Galaxy) {
  for (const [i, s] of g.systems.entries()) {
    for (const [j, p] of s.planets.entries()) {
      if (!p.surface) continue
      const env = environment(g, i, j)
      const before = surfaceGrowth(p)
      p.surface.temperature = nextTemperature(env)
      const after = surfaceGrowth(p)
      if (before !== after && p.owner >= 0)
        note(
          g,
          p.name +
            ' · Climate growth modifier ' +
            before +
            ' → ' +
            after +
            ' at ' +
            p.surface.temperature.toFixed(1) +
            ' °C',
        )
    }
  }
}

// Only the selected world's relief and drainage need to survive between
// months. Recalculate the seasonal layers independently of that terrain.
let terrain: { key: string; land: Land } | undefined
export function surfaceMap(env: Environment, width = 384): SurfaceMap {
  if (!Number.isInteger(width) || width < 2 || width > 1024 || width % 2)
    throw Error('Use an even surface width from 2 to 1024.')
  const height = width / 2
  const key = [env.seed, width, env.water].join('/')
  let relief: Land | undefined
  if (env.climate !== 'Gas giant') {
    if (terrain?.key !== key) terrain = { key, land: landforms(env.seed, width, env.water) }
    relief = terrain.land
  }
  const cells = new Array<Region>(width * height)
  for (let y = 0; y < height; y++) {
    const lat = 90 - ((y + 0.5) * 180) / height
    for (let x = 0; x < width; x++) {
      const k = y * width + x
      const lon = ((x + 0.5) * 360) / width - 180
      cells[k] = region(
        env,
        lat,
        lon,
        relief?.height[k] ?? 0,
        relief?.moisture[k] ?? 0,
        relief?.river[k] ?? 0,
      )
    }
  }
  return { width, height, env, cells }
}

// Share one frame between the two planet views, never between saved states.
let frame: { key: string; map: SurfaceMap } | undefined
export function visibleSurface(env: Environment) {
  const key = JSON.stringify(env)
  if (frame?.key !== key) frame = { key, map: surfaceMap(env) }
  return frame.map
}
