/** Why an effect on a strip is not heard, in a few words, or nothing while it is. */
import { isReturn, type TrackId } from '../sim/insert-design'
import { busAudible, mixKey } from '../sim/mixer'
import type { Settings } from '../sim/settings'
import type { StripReading } from '../sim/strip-worklet'
import type { PanelOutput } from './panel-output'
import { returnStatus } from './return-status'

export function insertStatus(s: Settings, id: TrackId, output: PanelOutput, effect: {
  bypassed: boolean
  /** Its Mix, 0 to 100. */
  mix: number
  running: boolean
  /** What the running worklet says of itself. */
  state: StripReading['state'] | undefined
}) {
  if (effect.bypassed) return 'Bypassed'
  if (!effect.mix) return 'Dry only'
  if (!output.destination) return output.muteReason('Master level 0')
  if (!effect.running) return 'Playback stopped'
  if (isReturn(id)) {
    const blocked = returnStatus(s, id)
    if (blocked && blocked !== 'Sources off' && blocked !== 'No open sends') return blocked
  } else if (id !== 'Master') {
    if (!busAudible(s, id)) return s[mixKey(id, 'Mute')] >= .5 ? 'Strip muted' : 'Other strip soloed'
    if (Math.max(s[mixKey(id, 'Dry')], s[mixKey(id, 'TapeA')], s[mixKey(id, 'TapeB')]) <= -60) return 'Dry and sends off'
  }
  switch (effect.state) {
    case 'active': return ''
    case 'unavailable': return 'No sound here'
    case 'loading': return 'Loading'
    default: return 'Input closed'
  }
}
