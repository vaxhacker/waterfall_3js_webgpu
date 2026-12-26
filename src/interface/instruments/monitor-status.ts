import { busAudible, mixKey, type Bus } from '../../simulation/sound/mixer/mixer'
import type { Settings } from '../../simulation/settings/settings'

/** Playback status shared by the spoken recording panels. */
export function monitorStatus(s: Settings, running: boolean, bus: Bus, name: string) {
  if (!running) return 'Audio off or paused'
  if (!s.audioLevel) return 'Master at zero'
  if (s[mixKey(bus, 'Mute')] >= .5) return name + ' muted'
  if (!busAudible(s, bus)) return 'Another strip soloed'
  if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5) return 'Return soloed'
  if (Math.max(s[mixKey(bus, 'Dry')], s[mixKey(bus, 'TapeA')], s[mixKey(bus, 'TapeB')]) <= -60)
    return 'Dry and sends off'
  return ''
}
