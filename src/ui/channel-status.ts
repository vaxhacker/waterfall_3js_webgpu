import type { PanelOutput } from './panel-output'
import { busAudible, mixKey, type Bus } from '../sim/mixer'
import type { Settings } from '../sim/settings'

/** Explain silence in signal order. The instrument can supply its own
 * reason between the strip controls and the return path. */
export function channelStatus(s: Settings, running: boolean, bus: Bus, source = '', name: string = bus, output?: PanelOutput) {
  if (!running) return 'Audio off or paused'
  if (output ? !output.destination : !s.audioLevel) return output?.muteReason() ?? 'Master level at zero'
  if (s[mixKey(bus, 'Mute')] >= .5) return `${name} muted`
  if (!busAudible(s, bus)) return 'Another strip soloed'
  if (source) return source
  if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5) return 'Return soloed'
  if (s[mixKey(bus, 'Dry')] > -60) return ''
  const sends = Math.max(s[mixKey(bus, 'TapeA')], s[mixKey(bus, 'TapeB')])
  return sends <= -60 ? 'Dry and sends off' : 'Dry off · check sends'
}
