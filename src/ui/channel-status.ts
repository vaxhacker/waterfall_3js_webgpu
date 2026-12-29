import type { PanelOutput } from '@waterfallsim/studio/ui/panel-output'
import { isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { busAudible, mixKey, type Bus } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { returnGate, returnsOnly } from '@waterfallsim/studio/ui/return-status'

/** A dry meter can read zero while its pre-fader sends are still open.
 * A route describes reachability, never a promise of measured output. */
export function outputPath(s: Settings, bus: Bus) {
  const exclusive = returnsOnly(s)
  if (!exclusive && s[mixKey(bus, 'Dry')] > -60) return { blocked: '', path: '', via: '' }

  const a = s[mixKey(bus, 'TapeA')] > -60
  const b = s[mixKey(bus, 'TapeB')] > -60
  const viaA = a && !returnGate(s, 'TapeA')
  const viaB = b && !returnGate(s, 'TapeB')
  if (viaA || viaB) {
    const via = viaA && viaB ? 'A+B' : viaA ? 'A' : 'B'
    return { blocked: '', via, path: exclusive ? 'Return soloed · ' + via : 'Dry off · via ' + via }
  }
  if (exclusive) {
    const solo = s.audioTapeASolo >= .5 && s.audioTapeBSolo >= .5 ? 'A+B' : s.audioTapeASolo >= .5 ? 'A' : 'B'
    const sent = (a && s.audioTapeASolo >= .5) || (b && s.audioTapeBSolo >= .5)
    return { via: '', blocked: 'Return soloed · ' + solo + (sent ? ' off' : ' send off'), path: '' }
  }
  return { via: '', blocked: !a && !b ? 'Dry and sends off' : a && b ? 'Both returns off' : a ? 'Return A off' : 'Return B off', path: '' }
}

/** An insert sits before the split into dry and wet paths. The master
 * and the two returns have their own gates and no sends of their own. */
export function insertBlock(s: Settings, id: TrackId) {
  if (id === 'Master' || isReturn(id)) return ''
  if (s[mixKey(id, 'Mute')] >= .5) return 'Strip muted'
  if (!busAudible(s, id)) return 'Other strip soloed'
  return outputPath(s, id).blocked
}

/** A nonempty reason means this source cannot reach the master. */
export function channelStatus(s: Settings, running: boolean, bus: Bus, source = '', name: string = bus, output?: PanelOutput) {
  if (!running) return 'Audio off or paused'
  if (output ? !output.destination : !s.audioLevel) return output?.muteReason() ?? 'Master level at zero'
  if (s[mixKey(bus, 'Mute')] >= .5) return `${name} muted`
  if (!busAudible(s, bus)) return 'Another strip soloed'
  return source || outputPath(s, bus).blocked
}
