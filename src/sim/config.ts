import { assignable } from './modulation'
import { Vector3 } from 'three'
import { type CameraRig } from './camera'
import { MAX_BODIES, solidDensity, type Body, type Simulation } from './dynamics'
import {
  shapes,
  themes,
  planetTypes,
  moonTypes,
  boltTypes,
  stocks,
  balls,
  filters,
  distortions,
  motionDefaults,
  beds,
  controls,
  defaults,
  detail,
  liquids,
  shelters,
  horizons,
  looks,
  demos,
  plumageLevels,
  lettering,
  models,
  paths,
  preset,
  presets,
  regions,
  sizes,
  skies,
  spaces,
  weatherTypes,
  withLiquid,
  type Parameter,
  type Settings,
} from './settings'

const choices = {
  shapeA: shapes,
  shapeB: shapes,
  theme: themes,
  planetType: planetTypes,
  moonType: moonTypes,
  boltType: boltTypes,
  stock: stocks,
  pattern: distortions,
  filter: filters,
  ball: balls,
  bed: beds,
  liquid: Object.keys(liquids),
  shelter: shelters,
  backdrop: horizons,
  look: looks,
  demo: demos,
  birdDetail: plumageLevels,
  lettering,
  model: models,
  path: paths,
  quality: detail,
  region: regions,
  size: sizes,
  sky: skies,
  space: spaces,
  weather: weatherTypes,
}
type Choice = keyof typeof choices
type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings]

function number(x: unknown, min = -1e6, max = 1e6) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max)
    throw Error('Scene contains an invalid number')
  return x
}
function flag(x: unknown) {
  if (typeof x !== 'boolean') throw Error('Expected a boolean')
  return x
}
function count(x: unknown) {
  if (!Number.isInteger(x)) throw Error('Expected an integer')
  return number(x, 0, 16)
}
function record(x: unknown): Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw Error('Invalid scene structure')
  return x as Record<string, unknown>
}
function vec(x: unknown) {
  if (!Array.isArray(x) || x.length !== 3) throw Error('Expected xyz coordinates')
  return new Vector3(number(x[0]), number(x[1]), number(x[2]))
}
export function validateSettings(input: unknown): Settings {
  const o = record(input)
  const result: Record<string, unknown> = {}
  for (const key of Object.keys(defaults)) {
    const value = o[key]
    if (key === 'routes') {
      const routes = record(value)
      for (const [target, mask] of Object.entries(routes))
        if (
          !Object.hasOwn(controls, target) ||
          !assignable(target as Parameter) ||
          ![1, 2, 3].includes(mask as number)
        )
          throw Error('Invalid LFO route')
      result[key] = { ...routes }
    } else if (Object.hasOwn(controls, key)) {
      const [, lo, hi] = controls[key as Parameter]
      result[key] = number(value, lo, hi)
    } else {
      const options: readonly string[] | undefined = choices[key as Choice]
      if (options ? typeof value !== 'string' || !options.includes(value) : typeof value !== 'boolean')
        throw Error('Invalid ' + key)
      result[key] = value
    }
  }
  return result as Settings
}

export interface Shuffle {
  wild: boolean
  strength: number
  tilt: number
  shape: number
  includeDisplay: boolean
}
export function randomScene(current: Settings, options: Shuffle, random = Math.random) {
  const pick = <T>(values: readonly T[]) => values[Math.floor(random() * values.length)]!
  const index = Math.floor(random() * presets.length)
  const next = preset(index, current)
  const { wild, strength, tilt, shape, includeDisplay } = options
  if (!includeDisplay) next.model = current.model
  if (wild) {
    for (const key of Object.keys(choices) as Choice[]) {
      if (!includeDisplay && ['quality', 'size', 'model'].includes(key)) continue
      Object.assign(next, { [key]: pick<string>(choices[key]) })
    }
    for (const key of Object.keys(defaults) as Switch[])
      if (typeof defaults[key] === 'boolean') next[key] = random() > 0.5
    if (!includeDisplay) next.hdr = current.hdr
    Object.assign(next, withLiquid(next.liquid))
  }
  for (const key of Object.keys(controls) as Parameter[]) {
    const [, lo, hi, step] = controls[key]
    const span = hi - lo
    const u = random() * 2 - 1
    const shaped = Math.sign(u) * Math.abs(u) ** shape
    const offset = (shaped + tilt) * strength
    const relative = key === 'viscosity' || key === 'density'
    const center = relative ? Math.log(next[key] / lo) / Math.log(hi / lo) : (next[key] - lo) / span
    const x = wild ? 0.5 + offset * 0.5 : center + offset * 0.13
    const raw = relative ? lo * (hi / lo) ** x : lo + x * span
    next[key] = Number(Math.max(lo, Math.min(hi, lo + Math.round((raw - lo) / step) * step)).toFixed(4))
  }
  if (!wild) {
    next.pi = defaults.pi
    const original = preset(index)
    next.iso = original.iso
    for (const key of [
      'iceHours',
      'iceGrowth',
      'bats',
      'palms',
      'fungi',
      'spores',
      'tendrils',
      'birds',
      'keyPower',
      'fillPower',
      'rimPower',
      'lightning',
      'glitch',
    ] as const)
      if (!original[key]) next[key] = 0
    next.roll = Math.round(tilt * 12 + next.roll * 0.09)
    next.gravity = Math.max(1.2, next.gravity)
    if (next.bed !== 'Glacial ice') next.freeze = next.frost = 0
    next.lightning = next.weather === 'Clear' ? 0 : next.lightning
    next.aperture = Math.min(32, next.aperture)
  }
  return { index, settings: next }
}

export function sceneJSON(settings: Settings, camera: CameraRig, sim: Simulation, index: number) {
  const h = sim.hearth
  return JSON.stringify({
    version: 1,
    preset: presets[index]?.name,
    settings,
    camera: {
      target: camera.target.toArray(),
      yaw: camera.yaw,
      pitch: camera.pitch,
      radius: camera.radius,
      auto: camera.auto,
      clock: camera.clock,
      arrival: camera.arrival,
    },
    physics: {
      time: sim.time,
      speed: settings.timeScale,
      signalTime: sim.signalTime,
      paused: sim.paused,
      skips: sim.skips,
      bodies: sim.bodies.map((b) => ({ ...b, p: b.p.toArray(), v: b.v.toArray() })),
      hearth: {
        state: h.state,
        tip: h.tip.toArray(),
        velocity: h.velocity.toArray(),
        remaining: h.remaining,
        destination: h.destination,
        steamAt: h.steamAt.toArray(),
        heat: h.heat,
        steam: h.steam,
      },
    },
  })
}
export function restoreScene(text: string, camera: CameraRig, sim: Simulation) {
  const data = record(JSON.parse(text))
  if (data.version !== 1) throw Error('Unsupported Cascade scene version')

  const c = record(data.camera),
    physics = record(data.physics),
    h = record(physics.hearth)
  const settings = validateSettings({
    ...motionDefaults,
    timeScale: number(physics.speed, 0.05, 2),
    ...record(data.settings),
  })
  if (!Array.isArray(physics.bodies) || physics.bodies.length > MAX_BODIES)
    throw Error('Invalid body count')
  const bodies: Body[] = physics.bodies.map((item) => {
    const b = record(item)
    if (typeof b.kind !== 'string' || (b.kind !== 'drop' && !Object.hasOwn(solidDensity, b.kind)))
      throw Error('Unknown body')
    return {
      kind: b.kind as Body['kind'],
      p: vec(b.p),
      v: vec(b.v),
      age: number(b.age, 0, 30),
      radius: number(b.radius, 0.00001, 0.6),
      angle: number(b.angle),
      skips: count(b.skips),
    }
  })
  const view = {
    yaw: number(c.yaw),
    pitch: number(c.pitch, -0.55, 1.54),
    radius: number(c.radius, 0.45, 37),
    target: vec(c.target),
    auto: flag(c.auto),
    clock: number(c.clock, 0),
    arrival: number(c.arrival ?? 20, 0),
  }
  const state = {
    time: number(physics.time, 0),
    signalTime: number(physics.signalTime ?? physics.time, 0),
    paused: flag(physics.paused),
    skips: count(physics.skips),
  }
  if (
    typeof h.state !== 'string' ||
    typeof h.destination !== 'string' ||
    !['Ready', 'Heating', 'Held', 'Airborne', 'Floating'].includes(h.state) ||
    !['Fire', 'Pool'].includes(h.destination)
  )
    throw Error('Invalid stick state')
  const hearth = {
    state: h.state,
    destination: h.destination,
    velocity: vec(h.velocity),
    remaining: number(h.remaining, 0, 1.4),
    tip: vec(h.tip),
    steamAt: vec(h.steamAt),
    heat: number(h.heat, 0, 1),
    steam: number(h.steam, 0, 1),
  }
  // Validate the entire snapshot before mutating the live simulation.
  camera.reset()
  const { target, ...motion } = view
  camera.target.copy(target)
  Object.assign(camera, motion)
  sim.clear()
  Object.assign(sim, state)
  sim.bodies.push(...bodies)
  Object.assign(sim.hearth, hearth)
  return {
    index: Math.max(
      0,
      presets.findIndex((p) => p.name === data.preset),
    ),
    settings,
  }
}
