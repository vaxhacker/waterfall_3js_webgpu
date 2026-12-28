import { frequency } from '../sim/modulation'
import { channels, lfoDials, type Channel, type Settings } from '../sim/settings'
import { beatLengths } from './beat-scale'

const cycles = beatLengths(lfoDials.division[2])
const divisions = new Map<string, Channel>(channels.map(id => [`division${id}`, id]))

/** Use the oscillator's clock. Score tempo, Spring and the free-running
 * rate have no effect on the length of a synchronized LFO cycle. Pinned
 * controls use this same value to notice changes with no movement of the dial. */
export function cycleMs(key: string, s: Settings) {
  const id = divisions.get(key)
  return id && s[`sync${id}`] ? 1000 / frequency(s, id) : undefined
}

/** The division can be unchanged when a tempo edit moves the clock. */
export function cycleChanged(key: string, before: Settings, after: Settings) {
  return divisions.has(key) && cycleMs(key, before) !== cycleMs(key, after)
}

export function cycleTime(ms: number) {
  return ms >= 10000 ? `${Number((ms / 1000).toFixed(2))} s` : `${Math.round(ms)} ms`
}

/** The eight octave detents are shortcuts. Exact entry and automation can
 * land between them. A value off the quarter-beat grid has no step name. */
export function cycleName(beats: number) {
  return cycles.names[beats / lfoDials.division[3] - 1] ?? `${Number(beats.toFixed(3))} beats`
}
