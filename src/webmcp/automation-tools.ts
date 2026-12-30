import { assignable, fittingScale } from '@waterfallsim/studio/scene/modulation'
import { routeUnits } from '@waterfallsim/studio/scene/route-units'
import { editRoute } from '@waterfallsim/studio/scene/routing'
import { firstSceneLane } from '@waterfallsim/studio/scene/scene-detectors'
import { isMacro, macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macros } from '@waterfallsim/studio/scene/macros'
import { channels, controls, lfoDials, shapes, type Channel, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { automationOf, bitOf, chainBit, laneOf, movedBy, musicSources, pickup, waterSources } from '@waterfallsim/studio/automation/automation'
import { slideHolds, slideIdles, slideLeads, slideRests } from '@waterfallsim/studio/scene/rock-slide'
import type { AgentHost, AgentTool } from '@waterfallsim/studio/automation/host'
import { number, object, oneOf } from '@waterfallsim/studio/automation/input'

const sources = [...channels, ...waterSources, ...musicSources, ...pickup]
const isChannel = (source: string): source is Channel => (channels as readonly string[]).includes(source)

function movable(key: unknown): Parameter {
  if (typeof key !== 'string' || !Object.hasOwn(controls, key)) throw Error(`“${String(key)}” is not a setting with a number. Search with find_settings.`)
  if (!assignable(key as Parameter)) throw Error(`${key} can’t be automated, because it rebuilds the landscape. change_settings can move it.`)
  return key as Parameter
}
/** Its own dials, which other LFOs can move. */
const dialsOf = (id: Channel) => Object.keys(lfoDials).map((dial) => `${dial}${id}` as Parameter)
/** Without this setting on it. */
const others = (settings: Settings, id: Channel, key: Parameter) => movedBy(settings, id).filter((other) => other !== key)
/** One that nothing else uses. The one it already has comes first. */
function freeChannel(settings: Settings, key: Parameter) {
  const free = channels.filter((id) => !others(settings, id, key).length && !dialsOf(id).includes(key))
  const id = free.find((id) => (settings.routes[key] ?? 0) & bitOf(id)) ?? free[0]
  if (!id) throw Error(`All four LFOs are in use: ${channels.map((id) => `${id} moves ${movedBy(settings, id).join(', ')}`).join('. ')}. Name one as source to share it, or end one with stop_automation.`)
  return id
}
/** No route to it from anything, so that the new one is all that moves it. */
function without(settings: Settings, keys: readonly Parameter[]): Pick<Settings, 'routes' | 'routeAmounts' | 'routeRanges' | 'chainLanes'> {
  const drop = <T extends object>(map: T) => Object.fromEntries(Object.entries(map).filter(([key]) => !keys.includes(key as Parameter))) as T
  return { routes: drop(settings.routes), routeAmounts: drop(settings.routeAmounts), routeRanges: drop(settings.routeRanges), chainLanes: drop(settings.chainLanes) }
}

function automate(host: AgentHost, args: Record<string, unknown>) {
  const { settings } = host
  const key = movable(args.key)
  if (isMacro(key) && !macros(settings)[macroKeys.indexOf(key)]) throw Error(`This scene has no ${key}, so nothing would move.`)
  const [, min, max, step] = controls[key]
  const from = number(args, 'from', min, max), to = number(args, 'to', min, max)
  if (from === undefined || to === undefined || from === to) throw Error(`from and to must be two different numbers from ${min} to ${max}.`)
  if (step === 1 && !(Number.isInteger(from) && Number.isInteger(to))) throw Error(`${key} goes in whole numbers, so from and to must be whole.`)
  const source = args.source === undefined ? undefined : oneOf(args, 'source', sources)
  const seconds = number(args, 'seconds', 0.1, 100)
  const shape = args.shape === undefined ? undefined : oneOf(args, 'shape', shapes)
  const { hits = false } = args
  if (typeof hits !== 'boolean') throw Error('hits must be true or false.')
  if (source && !isChannel(source) && (seconds !== undefined || shape)) throw Error('seconds and shape are for an LFO. Leave them out, or leave out source.')
  if (hits && !waterSources.includes(source ?? '')) throw Error(`hits is for one of these sources: ${waterSources.join(', ')}.`)

  if (source && host.input === 'Water' && musicSources.includes(source))
    throw Error('Water is the selected input. For music choose an audio input first, or use ' + pickup.join(', ') + '.')
  if (source && host.input !== 'Water' && pickup.includes(source))
    throw Error('Choose Water in Sens0R first, or use a scene sensor such as impact.')
  const lane = source === undefined ? undefined : laneOf(source, hits)
  const id = source === undefined ? freeChannel(settings, key) : isChannel(source) ? source : undefined
  const shared = id ? others(settings, id, key) : []
  const wave: Partial<Settings> = !id ? {} : {
    // One that nothing uses can still hold the leftovers of an earlier use.
    ...(shared.length ? {} : { [`depth${id}`]: 100, [`envelope${id}`]: false, [`shape${id}`]: 'Sine', [`sync${id}`]: false, [`rate${id}`]: 0.1 }),
    ...(shape ? { [`shape${id}`]: shape } : {}),
    ...(seconds === undefined ? {} : { [`rate${id}`]: Math.min(12, 1 / seconds), [`sync${id}`]: false }),
  }
  const next = { ...settings, ...wave }
  const depth = id ? `depth${id}` as const : (lane ?? 0) >= firstSceneLane ? 'sceneDepth' : 'chainDepth'
  const strength = next[depth]
  // A zero-depth route can be armed for later. A moving source must be
  // able to reach the requested endpoints within the mapping's 100× limit.
  if (strength && Math.abs(strength) < 1)
    throw Error(`${depth} is ${strength}%. Set it to ${strength < 0 ? '-1% or lower' : '1% or higher'} to reach both endpoints. Nothing was changed.`)
  const down = from > to !== strength < 0
  const bit = id ? bitOf(id) : chainBit
  const units = routeUnits(key, bit)
  if (args.unit !== undefined) {
    if (typeof args.unit !== 'string') throw Error('unit must be a string.')
    units.unit = args.unit
  }
  host.change({
    ...wave,
    ...editRoute({ ...next, ...without(settings, id && !shared.length ? [key, ...dialsOf(id)] : [key]) }, {
      key, bit, units, amount: down ? -1 : 1,
      range: { min: Math.min(from, to), max: Math.max(from, to), scale: fittingScale(strength), curve: 1 },
      ...(lane === undefined ? {} : { lane }),
    }),
  })
  if (((host.settings.routes[key] ?? 0) & bit) === 0) throw Error('The page did not take this change.')
  const notes = [
    ...(slideIdles(key, host.settings) ? [slideLeads] : slideHolds(key, host.settings) ? [slideRests] : []),
    ...(strength ? [] : [`${depth} is 0, so nothing moves until you raise it.`]),
    ...(depth === 'chainDepth' && !host.input ? ['No music is connected. The person has to choose a microphone, tab or file in the Input app. You can open it with set_app.'] : []),
    ...(id && next[`envelope${id}`] ? [`This LFO has an envelope, so the wave can stay short of from and to. Set envelope${id} to false for the full way.`] : []),
    ...(shared.length && Object.keys(wave).length ? [`This LFO also moves ${shared.join(', ')}, which now has the same speed and shape.`] : []),
  ]
  return { key, automation: automationOf(host.settings, key, host.input), ...(notes.length ? { notes } : {}) }
}

export const automationTools: readonly AgentTool[] = [
  {
    name: 'automate_setting',
    title: 'Make a setting move by itself',
    description: 'Move a numeric setting between two values with an LFO, scene sensor or audio input. Picture sources light, chroma, warmth, change and hue can control visuals, water sounds and effects only. Omitting source selects a free LFO. This replaces all automation on this setting. Undo restores it.',
    inputSchema: object({
      key: { type: 'string', description: 'A key from find_settings, for example “flow”.' },
      unit: { type: 'string', description: 'Expected unit of both endpoints from find_settings. Use dB for gain and dBFS for digital levels. A mismatch rejects the edit.' },
      from: { type: 'number', description: 'The value at the low point of the wave, or when the source is quiet.' },
      to: { type: 'number', description: 'The value at the high point of the wave, or when the source is loudest. It can be below from.' },
      source: { type: 'string', enum: sources, description: 'A to D are LFOs. crest to pigment follow the scene. music to treble use audio input. water_* uses the selected Water input.' },
      seconds: { type: 'number', minimum: 0.1, maximum: 100, description: 'Time for one full wave of the LFO, there and back. 10 if it was free.' },
      shape: { type: 'string', enum: shapes, description: 'The wave of the LFO. Hold jumps to random values, Smooth random wanders.' },
      hits: { type: 'boolean', description: 'For scene and picture sources, send a pulse on a fresh hit or threshold crossing and let it fade.' },
    }, ['key', 'from', 'to']),
    annotations: {},
    run: automate,
  },
  {
    name: 'stop_automation',
    title: 'Stop settings moving by themselves',
    description: 'End the automation of these settings. They go back to their own value. get_settings shows what is automated.',
    inputSchema: object({ keys: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 50 } }, ['keys']),
    annotations: {},
    run(host, { keys }) {
      if (!Array.isArray(keys) || !keys.length || keys.length > 50) throw Error('keys must be a list of 1 to 50 setting keys.')
      const wanted = keys.map(movable)
      const still = wanted.filter((key) => !host.settings.routes[key])
      if (still.length) throw Error(`${still.join(', ')} is not automated. Nothing was changed.`)
      host.change(without(host.settings, wanted))
      return { values: Object.fromEntries(wanted.map((key) => [key, host.settings[key]])) }
    },
  },
]
