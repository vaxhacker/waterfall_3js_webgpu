import { busAudible, mixKey, type Bus } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import type { PanelOutput } from './panel-output'

/** A muted listener can still turn a playing instrument off. */
export function stripStatus(s: Settings, running: boolean, bus: Bus, name: string) {
  if (!running) return 'Audio off or paused'
  if (s[mixKey(bus, 'Mute')] >= .5) return name + ' muted'
  if (!busAudible(s, bus)) return 'Another strip soloed'
  if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5) return 'Return soloed'
  if (Math.max(s[mixKey(bus, 'Dry')], s[mixKey(bus, 'TapeA')], s[mixKey(bus, 'TapeB')]) <= -60)
    return 'Dry and sends off'
  return ''
}

export function monitorStatus(s: Settings, running: boolean, bus: Bus, name: string, output?: PanelOutput) {
  if (running && (output ? !output.destination : !s.audioLevel)) return output?.notice ?? 'Master at zero'
  return stripStatus(s, running, bus, name)
}
