import { logarithmicDial } from '../sim/dials'
import { effectOrder } from '../sim/effect-chains'
import { channelIds, deviceKeys, trackName } from '../sim/insert-design'
import { isMacro, macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { rangePosition } from '../sim/modulation'
import { envelopeSource, detectorLanes, firstSceneLane, scoreSource, sensorLabel } from '../sim/scene-signals'
import { controls, type ChainLane, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import type { Request } from '../sim/input-source'
import { sliderLabel } from './catalog'

// Slot zero follows the whole connected source, never the sum of the
// scene sensors. Give it the same name in the picker, matrix and socket.
const inputLevels: Record<Request, string> = {
  File: 'File level', Mic: 'Mic level', Tab: 'Tab level', Mix: 'Mixer level',
  Water: 'Water mix', Example: 'Example level',
}

export function signalName(id: number, mode?: Request) {
  if (id >= firstSceneLane) return sensorLabel(id)
  if (!id) return mode ? inputLevels[mode] : 'Full input'
  const music = ['Bass', 'Midrange', 'Treble'][id - 1]!
  const water = ['Crest', 'Impact', 'Spray'][id - 1]!
  return mode === 'Water' ? 'Water · ' + water : mode ? music : 'Input · ' + music + ' or ' + water
}
export const percent = (amount: number) => (amount > 0 ? '+' : '') + Number((100 * amount).toFixed(2)) + '%'
export function display(key: Parameter, value: number) {
  const [, , , step, unit] = controls[key]
  return Number(value.toFixed(Math.min(4, (String(step).split('.')[1]?.length ?? 0) + 1))) + unit
}
export function children(base: Settings, key: Parameter) {
  return isMacro(key) ? macros(base)[macroKeys.indexOf(key)]?.targets.map(t => t.key) ?? [] : []
}
export function targetLabel(base: Settings, key: Parameter) {
  const slot = isMacro(key) && base.macroMap[macroKeys.indexOf(key)]
  return sliderLabel(key) + (slot ? ' · ' + slot.label : '')
}
export const routeKeys = (s: Settings) =>
  (Object.keys(s.routes) as Parameter[]).filter(key => (s.routes[key] ?? 0) & 16)

export function consumers(s: Settings, scene = false) {
  const includes = (id: number) => id >= 0 && !envelopeSource(id) && !scoreSource(id) && (id >= firstSceneLane) === scene
  const targets = routeKeys(s).filter(key => includes(s.chainLanes[key] ?? 0))
  const glue = [...channelIds, 'Master' as const].flatMap(id => {
    const key = deviceKeys(id)
    const lane = detectorLanes[Math.round(s[key.audioGlueSource])] ?? -1
    return s[key.audioGlueBypass] < 0.5 && s[key.audioGlueMix] > 0 && includes(lane) && effectOrder(s, id).includes('Glue')
      ? [{ name: trackName(id) + ' Glue', lane, key: key.audioGlueSource }] : []
  })
  return { targets, glue, names: [...targets.map(k => targetLabel(s, k)), ...glue.map(g => g.name)] }
}

export function depthFor(s: Settings, lane: number) {
  return scoreSource(lane) || envelopeSource(lane) ? 100 : lane >= firstSceneLane ? s.sceneDepth : s.chainDepth
}

/** Isolate this one mapping for a silence/peak prediction. The live readout
 * uses the actual post-macro, weighted result from the simulation instead. */
export function projectRoute(base: Settings, key: Parameter, lane: number, amount: number, range?: RouteRange) {
  const [, min, max, step] = controls[key]
  const depth = depthFor(base, lane) / 100
  const value = base[key]
  return (peak: number) => {
    const signal = peak * depth
    const u = range ? rangePosition(range, signal, true, (depth < 0) !== (amount < 0)) : 0
    const position = (low: number, high: number, fraction: number) =>
      logarithmicDial(key) ? low * (high / low) ** fraction : low + (high - low) * fraction
    const result = range ? value + Math.abs(amount) * (position(range.min, range.max, u) - value)
      : logarithmicDial(key) ? value * (max / min) ** (signal * amount) : value + (max - min) * signal * amount
    return Math.max(min, Math.min(max, step === 1 ? Math.round(result) : result))
  }
}

export function predict(base: Settings, key: Parameter, lane: number, amount: number, range?: RouteRange) {
  const project = projectRoute(base, key, lane, amount, range)
  return { quiet: project(0), peak: project(1) }
}

/** Preserve the last response on reconnect. Give new routes headroom. */
export function newConnection(base: Settings, key: Parameter, lane: ChainLane | 0) {
  const [, low, high] = controls[key]
  const upper = base[key] > low + .77 * (high - low)
  const saved = !!((base.routes[key] ?? 0) & 16) || base.routeAmounts[key]?.[16] !== undefined ||
    base.routeRanges[key]?.[16] || base.chainLanes[key]
  const amount = saved ? base.routeAmounts[key]?.[16] ?? 1 : upper !== (depthFor(base, lane) < 0) ? -.4 : .4
  return { key, lane, amount, range: base.routeRanges[key]?.[16] }
}
