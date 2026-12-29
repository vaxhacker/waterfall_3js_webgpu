import { deviceKeys, insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { mistbank, mistbankOptions, mistbankTimes } from '@waterfallsim/studio/scene/mistbank-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { beatScale } from '@waterfallsim/studio/ui/beat-scale'

// At 60 BPM a second is a beat. Read the base lengths from the reverb,
// before the separate Triplet and Dotted modifiers. Keep Free on the left
// and reverse just the seven synced stops into short-to-long order.
const lengths = mistbankOptions.audioMistClock.map((_, clock) => clock
  ? mistbankTimes({ ...mistbank.defaults, audioTempo: 60, audioMistClock: clock, audioMistFeel: 0 }).pre
  : 0)
export const mistScale = {
  ...beatScale(lengths),
  position: (i: number) => i ? lengths.length - i : 0,
}

export function mistDelay(key: Parameter, s: Settings) {
  const owner = insertOwners.get(key)
  if (owner?.key !== 'audioMistClock') return
  const k = deviceKeys(owner.id)
  return 1000 * mistbankTimes({ ...mistbank.defaults, audioTempo: s.audioTempo,
    audioMistClock: s[key], audioMistPre: s[k.audioMistPre], audioMistFeel: s[k.audioMistFeel] }).pre
}

export function mistClockChanged(key: Parameter, before: Settings, after: Settings) {
  const owner = insertOwners.get(key)
  if (owner?.key !== 'audioMistClock' && owner?.key !== 'audioMistFeel') return false
  const k = deviceKeys(owner.id)
  if (before[k.audioMistClock] !== after[k.audioMistClock]) return true
  if (owner.key === 'audioMistFeel') return false
  return Math.round(after[k.audioMistClock]) === 0
    ? before[k.audioMistPre] !== after[k.audioMistPre]
    : before.audioTempo !== after.audioTempo || before[k.audioMistFeel] !== after[k.audioMistFeel]
}
