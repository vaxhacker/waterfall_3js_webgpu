import { Vector3 } from 'three'
import { initialDropSeed, nextDropSeed, sampleValue, pourRadius, splashRadius } from '../../../simulation/objects/launch-sample'
import type { Settings, Parameter } from '../../../simulation/settings/settings'
import { controls } from '../../../simulation/settings/settings'
import { syrupDrag } from '../../../simulation/water/liquids/syrup'
import { pourDefaults, pourDrop, pourRate } from '../../../simulation/water/pour/pour'
import { splashDefaults, burstCohesion, burstVelocity } from '../../../simulation/water/splash'
import { skipLift, skipTurn, stoneProfiles } from '../../../simulation/objects/stone'

export const axes = {
  pour: ['pourSpread', 'pourHeight'],
  splash: ['burstReach', 'burstLift'],
  skip: ['skipEnglish', 'spin'],
  objects: ['radius', 'dropHeight'],
} as const satisfies Record<string, readonly [Parameter, Parameter]>
export type Flight = keyof typeof axes

// A running modulation elsewhere in the scene creates a fresh settings object
// at every UI sample. Repaint a stationary launch plot only for its own inputs.
const dropletInputs = ['tension', 'viscosity', 'dropMin', 'dropMax', 'dropBias'] as const
const flightInputs: Record<Flight, readonly (keyof Settings)[]> = {
  objects: ['ball', 'radius', 'dropHeight'],
  skip: [
    'density', 'fluidity', 'force', 'viscosity', 'tension', 'skipHeight', 'skipShape', 'skipColor',
    'skipRadius', 'skipEnglish', 'spin',
  ],
  pour: [...dropletInputs, 'discharge', ...(Object.keys(pourDefaults) as (keyof typeof pourDefaults)[])],
  splash: [...dropletInputs, 'force', 'spray', 'splashSize', ...(Object.keys(splashDefaults) as (keyof typeof splashDefaults)[])],
}

export function sameFlight(kind: Flight, before: Settings, next: Settings) {
  if (before.gravity !== next.gravity) return false
  for (const key of flightInputs[kind]) if (before[key] !== next[key]) return false
  return kind !== 'pour' || syrupDrag(before) === syrupDrag(next)
}

/** Relative drags start at the current values, even at nonzero minima.
 * Quantize only the result so sub-step movements accumulate. */
export function adjustFlight(s: Settings, kind: Flight, dx: number, dy: number, keyboard = false) {
  const [x, y] = axes[kind]
  const patch: Partial<Settings> = {}
  for (const key of [x, y]) {
    const [, min, max, step] = controls[key]
    const delta = key === x ? dx : dy
    if (delta === 0) {
      if (!keyboard) patch[key] = s[key]
      continue
    }
    const amount = keyboard
      ? Math.sign(delta) * Math.max(step, (Math.abs(delta) * (max - min)) / 100)
      : delta * (max - min)
    const stepped = min + Math.round((s[key] + amount - min) / step) * step
    patch[key] = Math.max(min, Math.min(max, +stepped.toFixed(5)))
  }
  return patch
}

export function descent(height: number, vy: number, gravity: number) {
  return (vy + Math.sqrt(vy * vy + 2 * gravity * Math.max(0, height))) / gravity
}

/** A stable sample of the actual launch distribution. Gravity only after
 * launch, with the level reference surface at y=0. No simulation writes. */
export function spraySample(s: Settings, pour: boolean) {
  const origin = new Vector3(0, pour ? s.pourHeight : 0, 0)
  const cohesion = burstCohesion(s)
  const rate = pour ? pourRate(s, 0) : (820 * s.burstPower * s.spray * s.burstDrops) / (85 * cohesion)
  const count = Math.min(96, Math.ceil(2.2 * Math.sqrt(rate)))
  let seed = initialDropSeed
  const random = () => {
    seed = nextDropSeed(seed)
    return sampleValue(seed)
  }
  return Array.from({ length: count }, (_, i) => {
    const { position, velocity: v } = pour
      ? pourDrop(s, Math.max(0, i - 15) * 0.005, i % s.pourJets, origin, random)
      : {
          position: origin,
          velocity: burstVelocity(s, s.burstPower, cohesion, i, random(), random(), random()),
        }
    const time = descent(position.y, v.y, s.gravity)
    const apex = Math.max(0, position.y + Math.max(0, v.y) ** 2 / (2 * s.gravity))
    const radius = pour ? pourRadius(s, random()) : splashRadius(s, cohesion, random())
    return { position, v, time, apex, radius }
  })
}

/** Project the shot over flat water. Discrete wave contacts, banks and
 * currents belong to the live simulation, not the launch diagram. */
export function skipProfile(s: Settings) {
  const height = Math.max(0, s.skipHeight - stoneProfiles[s.skipShape].half * s.skipRadius)
  const loss = Math.max(0.45, 0.92 - (0.075 * Math.log10(1 + s.viscosity)) / s.fluidity)
  const flights = []
  let speed = s.force,
    angle = 0,
    x = 0,
    z = 0,
    rise = 0
  for (let n = 0; n < 8; n++) {
    const start = n ? 0.012 : height
    const time = descent(start, rise, s.gravity)
    const impact = s.gravity * time - rise
    const lift = skipLift(s, speed, s.density)
    const skip = speed > 2 && impact > 0 && impact < lift
    const dx = speed * time * Math.cos(angle)
    const dz = speed * time * Math.sin(angle)
    flights.push({ start, x, z, dx, dz, time, rise, skip })
    if (!skip) break
    x += dx
    z += dz
    angle += (skipTurn(s, s.skipRadius, speed) * Math.PI) / 180
    rise = Math.min(lift, impact * 0.66 + s.tension * 0.002) * loss
    speed *= loss
  }
  return flights
}
