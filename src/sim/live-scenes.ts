import scores from './live-scenes.json'
import type { MacroPreset } from './macro-library'
import type { ChainLane, Parameter, Settings } from './settings'

// Routes name a free target and give [source, amount]. A/B are oscillators.
// Numbers are the saved Input, scene sensor or score lane, never a device ID.
type Send = readonly [source: ChainLane | 'A' | 'B', amount: number]
interface Score {
  detector?: keyof typeof detectors
  dials?: Partial<Pick<Settings, Parameter | 'shapeB'>>
  routes?: Partial<Record<Parameter, Send>>
  takes: readonly MacroPreset[]
}
// JSON imports widen tuples and string literals. The gallery test runs
// every resolved arrangement through the normal settings validator.
const bank = scores as unknown as Readonly<Record<string, Score>>

// Three ways of listening to the same range. The depth and release belong
// to the individual scene, so two scenes at different tempos can share one.
const input = {
  chainLow: 24, chainHigh: 17000, chainGain: 0, chainGate: -69, chainPeak: 8,
  chainAdapt: 100, chainCurve: 1.08, chainThreshold: -4, chainHysteresis: 6,
  chainDecay: 127, chainSustain: 36,
}
const detectors = {
  Pulse: { ...input, chainTransient: 56, chainWindow: 30, chainMemory: 2.2, chainAdsr: 6, chainAttack: 29, chainHold: 24 },
  Drums: { ...input, chainTransient: 83, chainWindow: 18, chainMemory: 1.4, chainAdsr: 12, chainAttack: 10, chainHold: 19 },
  Swells: { ...input, chainTransient: 21, chainWindow: 54, chainMemory: 3.6, chainAdsr: 0, chainAttack: 133, chainHold: 49 },
}

/** Resolve once, at the catalog boundary. Existing arrangements, including
 * parked assignments, take precedence over this layer. */
export function liveScene(name: string, base: Partial<Settings>, defaults: Settings): Partial<Settings> {
  const score = bank[name]
  if (!score || !Object.hasOwn(bank, name)) return base
  const options = { ...base }
  const dials = { ...(score.detector && detectors[score.detector]), ...score.dials }
  for (const key of Object.keys(dials) as (Parameter | 'shapeB')[]) {
    if (base[key] === undefined || base[key] === defaults[key]) Reflect.set(options, key, dials[key])
  }
  if (!base.macroLibrary?.takes.length) options.macroLibrary = { takes: score.takes }
  if (score.routes) {
    const routes = { ...base.routes }, amounts = { ...base.routeAmounts }, lanes = { ...base.chainLanes }
    for (const key of Object.keys(score.routes) as Parameter[]) {
      if (routes[key] || amounts[key] || lanes[key] || base.routeRanges?.[key]) continue
      const [source, amount] = score.routes[key]!
      const bit = source === 'A' ? 1 : source === 'B' ? 2 : 16
      routes[key] = bit
      amounts[key] = { [bit]: amount }
      if (typeof source === 'number') lanes[key] = source
    }
    options.routes = routes
    options.routeAmounts = amounts
    options.chainLanes = lanes
  }
  return options
}
