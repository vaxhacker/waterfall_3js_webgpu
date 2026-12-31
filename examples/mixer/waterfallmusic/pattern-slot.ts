import type { StepSequence } from '@waterfallmusic/sdk/sequence'

// Which note pattern of a PX track is on the desk. The editor and the titlebar
// around it have to mean the same one. This belongs to the view: no song stores
// it, and holding a pattern never changes what plays.
const held = new WeakMap<StepSequence, Map<number, number>>()

/** The pattern a person holds for editing. Undefined while the editor follows
 * the pattern that plays. */
export const heldPattern = (sequence: StepSequence, lane: number) => held.get(sequence)?.get(lane)

/** The pattern that edits of this track go to. */
export const editedPattern = (sequence: StepSequence, lane: number) =>
  heldPattern(sequence, lane) ?? sequence.playingSlot(lane)

/** Hold a pattern, or without one follow what plays again. The sequence sends
 * `pattern-select`. */
export function holdPattern(sequence: StepSequence, lane: number, slot?: number) {
  if (heldPattern(sequence, lane) === slot) return
  const slots = held.get(sequence) ?? new Map<number, number>()
  held.set(sequence, slots)
  if (slot === undefined) slots.delete(lane)
  else slots.set(lane, slot)
  sequence.dispatchEvent(new Event('pattern-select'))
}

/** For another song. Its tracks follow what plays. */
export function releasePatterns(sequence: StepSequence) {
  if (held.delete(sequence)) sequence.dispatchEvent(new Event('pattern-select'))
}
