import type { TemplateResult } from 'lit'
import { tapeStocks } from '../sim/coating-design'
import { valveBank, valveModels } from './valve-bank'

type Head = 'RecordValve' | 'PlayValve' | 'Stock'
type Supply = 'ValveBias' | 'ValveSag'

/** The same two sockets and coating selector in Tape and SPACEDUB. Only
 * the property prefix and the owning strip change between devices. */
export function reelBank(
  read: (key: Head | Supply | 'TubePre' | 'TubePost') => number,
  choose: (key: Head, label: string, choices: readonly string[]) => TemplateResult,
  dial: (key: Supply) => TemplateResult,
) {
  return valveBank([
    { label: 'REC', model: read('RecordValve'), drive: read('TubePre') },
    { label: 'PLAY', model: read('PlayValve'), drive: read('TubePost') },
  ], read('ValveBias'), read('ValveSag'),
    choose('RecordValve', 'Record valve', valveModels),
    choose('Stock', 'Tape stock', tapeStocks),
    choose('PlayValve', 'Playback valve', valveModels),
    dial('ValveBias'), dial('ValveSag'))
}
