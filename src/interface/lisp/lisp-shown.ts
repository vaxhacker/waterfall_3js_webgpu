import type { Channel } from '../../simulation/modulation/modulation'
import type { TrackId } from '../../simulation/sound/mixer/insert-design'
import type { Field } from '../settings/fields'

/** What a line of an answer is about, when the app has a control for it. The
 * prompt then shows that control. The text of the line stays, to be copied and
 * to be read aloud. */
export type Shown =
  | { readonly kind: 'setting'; readonly field: Field }
  | { readonly kind: 'lfo'; readonly id: Channel }
  | { readonly kind: 'channel'; readonly id: TrackId }
  | { readonly kind: 'scene'; readonly index: number }
