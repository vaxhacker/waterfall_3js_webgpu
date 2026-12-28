import { sceneSensors } from '../sim/scene-detectors'
import { sensorLabel } from '../sim/scene-signals'
import { channels, controls, type ChainLane, type Channel, type Parameter, type Settings } from '../sim/settings'
import { frequency } from '../sim/modulation'
import type { AgentHost } from './host'

/** The bit of the sidechain in a route. The four LFOs have the ones below. */
export const chainBit = 16
export const bitOf = (id: Channel) => 1 << channels.indexOf(id)

// Input lanes change meaning when the user selects the waterfall pickup.
export const pickup = ['water_input', 'water_crest', 'water_impact', 'water_spray']
const music = { music: 0, bass: 1, midrange: 2, treble: 3 } as const
const water = new Map(sceneSensors.map((sensor) => [sensor.name.toLowerCase(), sensor]))
export const waterSources = [...water.keys()]
export const musicSources = Object.keys(music)

/** The sidechain lane of a source, or undefined for an LFO. */
export function laneOf(source: string, hits: boolean): ChainLane | 0 | undefined {
  if (pickup.includes(source)) return pickup.indexOf(source) as 0 | 1 | 2 | 3
  if (Object.hasOwn(music, source)) return music[source as keyof typeof music]
  const sensor = water.get(source)
  return sensor && (hits ? sensor.trigger : sensor.level)
}
/** The words that automate_setting takes. A part of the score has only a name. */
function laneSource(lane: number): { source: string; hits?: true } {
  const found = Object.entries(music).find(([, id]) => id === lane)
  if (found) return { source: found[0] }
  for (const [source, { level, trigger }] of water) if (lane === level || lane === trigger) return { source, ...(lane === trigger ? { hits: true } : {}) }
  return { source: sensorLabel(lane) }
}
const short = (value: number) => Number(value.toPrecision(4))

/** What moves a setting by itself, in words an agent can pass on. */
export function automationOf(settings: Settings, key: string, input?: string) {
  if (!Object.hasOwn(controls, key)) return []
  const target = key as Parameter
  const mask = settings.routes[target] ?? 0
  const sources = [...channels.map((id) => ({ bit: bitOf(id), id })), { bit: chainBit, id: undefined }]
  return sources.filter(({ bit }) => mask & bit).map(({ bit, id }) => {
    const range = settings.routeRanges[target]?.[bit]
    const amount = settings.routeAmounts[target]?.[bit] ?? 1
    const lane = settings.chainLanes[target] ?? 0
    const waterInput = input === 'Water' && lane <= 3
    // A detector that is turned round turns the setting round once more.
    const down = amount < 0 !== (!id && lane <= 3 && settings.chainDepth < 0)
    return {
      ...(id ? { source: id, shape: settings[`shape${id}`], seconds: short(1 / frequency(settings, id)) } : waterInput ? { source: pickup[lane]! } : laneSource(lane)),
      // The detector can be set to hear only a part of it, such as the bass.
      ...(!id && !lane && !waterInput ? { hears: `${settings.chainLow} to ${settings.chainHigh} Hz` } : {}),
      ...(!id && settings.chainFollowers[target]?.enabled ? { follower: settings.chainFollowers[target] } : {}),
      ...(range ? { low: range.min, high: range.max } : {}),
      ...(range && Math.abs(amount) === 1 ? {} : { amount: `${short(amount * 100)}%` }),
      ...(range && down ? { reversed: true } : {}),
    }
  })
}
/** Something follows the audio that someone connected, so the values on screen
 * tell how loud it is around them. Macros and LFOs pass that on to others. */
export const hears = ({ settings, input }: Pick<AgentHost, 'settings' | 'input'>) =>
  !!input && input !== 'Water' && input !== 'Mix' &&
  (Object.keys(settings.routes) as Parameter[]).some((key) => ((settings.routes[key] ?? 0) & chainBit) && (settings.chainLanes[key] ?? 0) <= 3)
export const listening = 'The scene follows a microphone or other audio, so this could tell how loud it is around the person. stop_automation ends that.'
/** The settings that an LFO moves. */
export const movedBy = (settings: Settings, id: Channel) =>
  (Object.keys(settings.routes) as Parameter[]).filter((key) => (settings.routes[key] ?? 0) & bitOf(id))
