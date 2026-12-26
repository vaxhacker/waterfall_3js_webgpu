import { anySolo, busAudible, mixerBuses, mixKey } from '../sim/mixer-design'
import type { Settings } from '../sim/settings'
import { auxKey, type TapeReturn } from '../sim/tape-design'

// A route can be open while a source is quiet. Only the audio meters
// describe actual signal, and the dry level never blocks a send.
export function returnStatus(s: Settings, id: TapeReturn) {
  if (s[auxKey(id, 'Mute')] >= 0.5) return 'Muted'
  if (s[auxKey(id, 'Level')] <= -60) return 'Level off'
  if (s[auxKey(id, 'Solo')] < 0.5 && Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5)
    return 'Other return soloed'
  const solo = anySolo(s)
  let sent = false
  for (const bus of mixerBuses) {
    if (s[mixKey(bus.id, id)] <= -60 || !busAudible(s, bus.id, solo)) continue
    sent = true
    if (bus.sources.some((key) => s[key] > 0)) return ''
  }
  return sent ? 'Sources off' : 'No open sends'
}
