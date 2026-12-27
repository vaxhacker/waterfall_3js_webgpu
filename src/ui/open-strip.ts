/**
 * Open an instrument’s own channel. The listener controls the master,
 * including silence, independently of every power switch.
 */
import { type Bus, busAudible, mixKey } from '../sim/mixer'
import type { Settings } from '../sim/settings'

export function openStrip(s: Settings, bus: Bus): Partial<Settings> {
  const mute = mixKey(bus, 'Mute')
  const solo = mixKey(bus, 'Solo')
  const dry = mixKey(bus, 'Dry')
  return {
    ...(s[mute] ? { [mute]: 0 } : {}),
    // With another strip on Solo, join it.
    ...(busAudible({ ...s, [mute]: 0 }, bus) ? {} : { [solo]: 1 }),
    ...(s[dry] > -60 ? {} : { [dry]: 0 }),
    ...(Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5 ? { audioTapeASolo: 0, audioTapeBSolo: 0 } : {}),
  }
}
