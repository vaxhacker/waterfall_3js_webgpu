import { anySolo, busAudible, mixerBuses, mixKey, type Bus } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey, type TapeReturn } from '@waterfallsim/studio/scene/tape-design'

export const returnsOnly = (s: Settings) => Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5

// A route can be open while a source is quiet. Only the audio meters
// describe actual signal, and the dry level never blocks a send.
export function returnGate(s: Settings, id: TapeReturn) {
  if (s[auxKey(id, 'Mute')] >= 0.5) return 'Muted'
  if (s[auxKey(id, 'Level')] <= -60) return 'Level off'
  if (s[auxKey(id, 'Solo')] < 0.5 && returnsOnly(s))
    return 'Other return soloed'
  return ''
}

/** The host lists its strips again on every render. Only a different list is a change. */
export const fedProperty = {
  attribute: false,
  hasChanged: (a?: readonly Bus[], b?: readonly Bus[]) => a?.join() !== b?.join(),
}

/** Without `fed` a source counts by its own level. A host that patches instruments
 * into strips passes the strips that have an input. */
export function returnStatus(s: Settings, id: TapeReturn, fed?: readonly Bus[]) {
  const block = returnGate(s, id)
  if (block) return block
  const solo = anySolo(s)
  let sent = false
  for (const bus of mixerBuses) {
    if (s[mixKey(bus.id, id)] <= -60 || !busAudible(s, bus.id, solo)) continue
    sent = true
    if (fed ? fed.includes(bus.id) : bus.sources.some((key) => s[key] > 0)) return ''
  }
  return !sent ? 'No open sends' : fed ? 'No input' : 'Sources off'
}
