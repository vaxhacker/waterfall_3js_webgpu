import type { TemplateResult } from 'lit'
import { valveBank, type ValveReader } from '@waterfallsim/studio/ui/valve-bank'

type Head = 'RecordValve' | 'PlayValve' | 'Stock'
type Supply = 'ValveBias' | 'ValveSag'

/** The same two sockets and coating selector in Tape and SPACEDUB. Only
 * the property prefix and the owning strip change between devices. */
export function reelBank(
  read: (key: Head | Supply | 'TubePre' | 'TubePost') => number,
  choose: (key: Head, label: string) => TemplateResult,
  dial: (key: Supply) => TemplateResult,
  sample: ValveReader,
) {
  return valveBank([
    { label: 'REC', model: read('RecordValve'), drive: read('TubePre') },
    { label: 'PLAY', model: read('PlayValve'), drive: read('TubePost') },
  ], read('ValveBias'), read('ValveSag'), sample,
    choose('RecordValve', 'Record valve'),
    choose('Stock', 'Tape stock'),
    choose('PlayValve', 'Playback valve'),
    dial('ValveBias'), dial('ValveSag'))
}
