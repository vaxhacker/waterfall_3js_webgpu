import type { Panel } from '@waterfallsim/studio/ui/lisp-studio'
import type { Value } from '@waterfallsim/studio/scene/lisp'
import type { Channel } from '@waterfallsim/studio/scene/modulation'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { Field } from '@waterfallsim/studio/ui/fields'

/** What a line of an answer is about, when the app has a control for it. The
 * prompt then shows that control. The text of the line stays, to be copied and
 * to be read aloud. */
export type Shown =
  | { readonly kind: 'setting'; readonly field: Field }
  | { readonly kind: 'lfo'; readonly id: Channel }
  | { readonly kind: 'channel'; readonly id: TrackId }
  | { readonly kind: 'scene'; readonly index: number }
  | { readonly kind: 'panel'; panel: Panel; state: Map<string, Value> }
