import { effectOrder } from '@waterfallsim/studio/scene/effect-chains'
import { channelIds, deviceKeys, trackName } from '@waterfallsim/studio/scene/insert-design'
import { isMacro, macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macros } from '@waterfallsim/studio/scene/macros'
import { detectorValue } from '@waterfallsim/studio/scene/route-value'
import { depthFor, detectorLanes, firstSceneLane, ownSource, sensorLabel } from '@waterfallsim/studio/scene/scene-signals'
import { controls, type ChainLane, type Parameter, type RouteRange, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Request } from '@waterfallsim/studio/scene/input-source'
import { sliderLabel } from '@waterfallsim/studio/ui/catalog'
import { hostCapability } from '@waterfallsim/studio/ui/events'
import type { ReactiveControllerHost } from 'lit'

/** Call before mounting a desktop that has no water simulation or scene
 * sampler. The scope follows the host, even across nested shadow roots.
 * Aborting the host's lifetime releases the opt-out for future mounts. */
export function omitSimulationSources(host: HTMLElement, signal: AbortSignal) {
  host.addEventListener('check-simulation-sources', event => event.preventDefault(), { signal })
}

/** Recheck when a shared editor moves between hosts, never on meter ticks.
 * A normal WaterfallSim window has all its original sources by default. */
export function simulationSources(host: ReactiveControllerHost & HTMLElement) {
  return hostCapability(host, 'check-simulation-sources')
}

/** Call before mounting a desktop that has Envelope Factory. Only then do the source
 * pickers inside it list the envelopes, so WaterfallSim keeps the list it had. */
export function offerEnvelopes(host: HTMLElement, signal: AbortSignal) {
  host.addEventListener('check-envelope-sources', event => event.preventDefault(), { signal })
}
export function envelopeSources(host: ReactiveControllerHost & HTMLElement) {
  const absent = hostCapability(host, 'check-envelope-sources')
  return () => !absent()
}

/** Call before mounting a desktop that lacks some of the shared controls.
 * Its pickers then leave them out. */
export function omitParameters(host: HTMLElement, keys: readonly string[], signal: AbortSignal) {
  host.addEventListener('list-omitted-parameters', event => {
    for (const key of keys) (event as CustomEvent<Set<string>>).detail.add(key)
  }, { signal })
}

/** Ask the enclosing host once, when a picker is attached. */
export function omittedParameters(host: HTMLElement): ReadonlySet<string> {
  const omitted = new Set<string>()
  host.dispatchEvent(new CustomEvent('list-omitted-parameters', { detail: omitted, bubbles: true, composed: true }))
  return omitted
}

/** One device in use and what can be mapped on it, in the order of the desk. */
export interface ParameterGroup {
  readonly label: string
  readonly fields: readonly { readonly key: Parameter, readonly label: string }[]
}

/** Call before mounting a desktop that can name the devices in use. An editor
 * asks for them with listedParameters when it opens a list. */
export function listParameters(host: HTMLElement, read: () => readonly ParameterGroup[], signal: AbortSignal) {
  host.addEventListener('list-parameters', event => {
    (event as CustomEvent<ParameterGroup[]>).detail.push(...read())
  }, { signal })
}
export function listedParameters(host: HTMLElement): readonly ParameterGroup[] {
  const groups: ParameterGroup[] = []
  host.dispatchEvent(new CustomEvent('list-parameters', { detail: groups, bubbles: true, composed: true }))
  return groups
}

/** A host can give one SC source a color of its own in this custom property.
 * The others stay pink, as every SC socket is. */
export const sourceTint = (lane: ChainLane | 0) => '--sc-source-' + lane
export const sourceColor = (lane: ChainLane | 0) => `var(${sourceTint(lane)}, #fa91bc)`

// Slot zero follows the whole connected source, never the sum of the
// scene sensors. Give it the same name in the picker, matrix and socket.
const inputLevels: Record<Request, string> = {
  File: 'File level', Mic: 'Mic level', Tab: 'Tab level', Mix: 'Mixer level',
  Water: 'Water mix', Example: 'Example level',
}

export function signalName(id: number, mode?: Request, simulation = true) {
  if (!simulation && id >= firstSceneLane && !ownSource(id)) return 'Saved scene source unavailable'
  if (!simulation && mode === 'Water') mode = undefined
  if (id >= firstSceneLane) return sensorLabel(id)
  if (!id) return mode ? inputLevels[mode] : 'Full input'
  const music = ['Bass', 'Midrange', 'Treble'][id - 1]!
  const water = ['Crest', 'Impact', 'Spray'][id - 1]!
  return mode === 'Water' ? 'Water · ' + water : mode ? music : 'Input · ' + music + (simulation ? ' or ' + water : '')
}
export const percent = (amount: number) => (amount > 0 ? '+' : '') + Number((100 * amount).toFixed(2)) + '%'
export function display(key: Parameter, value: number) {
  const [, , , step, unit] = controls[key]
  return Number(value.toFixed(Math.min(4, (String(step).split('.')[1]?.length ?? 0) + 1))) + unit
}
export function children(base: Settings, key: Parameter) {
  const { source, targets, mix } = base.octopus
  if (source === key && !mix) return targets.map(t => t.key)
  if (!isMacro(key)) return []
  const direct = macros(base)[macroKeys.indexOf(key)]?.targets.map(t => t.key) ?? []
  // A bank can drive the input as well as one of the same destinations.
  return !mix && targets.length && direct.includes(source) ? [...new Set([...direct, ...targets.map(t => t.key)])] : direct
}
export function targetLabel(base: Settings, key: Parameter) {
  const slot = isMacro(key) && base.macroMap[macroKeys.indexOf(key)]
  return sliderLabel(key) + (slot ? ' · ' + slot.label : '')
}
export const routeKeys = (s: Settings) =>
  (Object.keys(s.routes) as Parameter[]).filter(key => (s.routes[key] ?? 0) & 16)

export function consumers(s: Settings, scene = false) {
  const includes = (id: number) => id >= 0 && !ownSource(id) && (id >= firstSceneLane) === scene
  const targets = routeKeys(s).filter(key => includes(s.chainLanes[key] ?? 0))
  const glue = [...channelIds, 'Master' as const].flatMap(id => {
    const key = deviceKeys(id)
    const lane = detectorLanes[Math.round(s[key.audioGlueSource])] ?? -1
    return s[key.audioGlueBypass] < 0.5 && s[key.audioGlueMix] > 0 && includes(lane) && effectOrder(s, id).includes('Glue')
      ? [{ name: trackName(id) + ' Glue', lane, key: key.audioGlueSource }] : []
  })
  return { targets, glue, names: [...targets.map(k => targetLabel(s, k)), ...glue.map(g => g.name)] }
}

export { depthFor }

/** Isolate this one mapping for a silence/peak prediction. The live readout
 * uses the actual post-macro, weighted result from the simulation instead. */
export function projectRoute(base: Settings, key: Parameter, lane: number, amount: number, range?: RouteRange) {
  const depth = depthFor(base, lane) / 100
  return (peak: number) => detectorValue(key, base[key], peak * depth, amount, depth, range)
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
  let range = base.routeRanges[key]?.[16]
  // The old reading's calibrated percentages could pin a different
  // source to one endpoint. Keep the dial's own response on reassignment.
  if (range?.sourceMin !== undefined && (base.chainLanes[key] ?? 0) !== lane) {
    const { min, max, scale, curve } = range
    range = { min, max, scale, curve }
  }
  return { key, lane, amount, range }
}
