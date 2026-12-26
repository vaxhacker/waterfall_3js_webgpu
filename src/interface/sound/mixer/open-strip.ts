/**
 * What an instrument's own switch has to change so that it can be heard,
 * whatever kept its mixer strip quiet. Its volume is up to the instrument.
 */
import { type Bus, busAudible, mixKey } from '../../../simulation/sound/mixer/mixer'
import { defaults, type Settings } from '../../../simulation/settings/settings'

export function openStrip(s: Settings, bus: Bus): Partial<Settings> {
  const mute = mixKey(bus, 'Mute')
  const solo = mixKey(bus, 'Solo')
  const dry = mixKey(bus, 'Dry')
  return {
    ...(s[mute] ? { [mute]: 0 } : {}),
    // With another strip on Solo, join it.
    ...(busAudible({ ...s, [mute]: 0 }, bus) ? {} : { [solo]: 1 }),
    ...(s[dry] > -60 ? {} : { [dry]: 0 }),
    ...(s.audioLevel ? {} : { audioLevel: defaults.audioLevel }),
    ...(Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5 ? { audioTapeASolo: 0, audioTapeBSolo: 0 } : {}),
  }
}
