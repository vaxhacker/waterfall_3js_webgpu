import type { Entry as LogEntry, Line as LogLine } from './command-log'
import type { Panel } from './script-studio'
import type { Channel } from '../sim/modulation'
import type { TrackId } from '../sim/insert-design'
import type { Field } from './fields'

/** What a line of an answer is about, when the app has a control for it. The
 * prompt then shows that control. The text of the line stays, to be copied and
 * to be read aloud. */
export type Shown =
  | { readonly kind: 'setting'; readonly field: Field }
  | { readonly kind: 'lfo'; readonly id: Channel }
  | { readonly kind: 'channel'; readonly id: TrackId }
  | { readonly kind: 'scene'; readonly index: number }
  | { readonly kind: 'panel'; panel: Panel }

export type Line = LogLine<Shown>
export type Entry = LogEntry<Shown>
