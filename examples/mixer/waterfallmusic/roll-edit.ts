import type { RollNote } from '@waterfallmusic/sdk/roll'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const midiPitch = (n: number) => `${names[n % 12]}${Math.floor(n / 12) - 1}`

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** Snap the distance, not the recorded onset. Half steps round away from zero in both directions. */
export function snapDelta(delta: number, snap: number): number {
  if (!Number.isFinite(delta)) return 0
  if (!(snap > 0) || !Number.isFinite(snap)) return delta
  const steps = Math.round(Math.abs(delta) / snap)
  return steps ? Math.sign(delta) * steps * snap : 0
}

export function insertNote(
  notes: RollNote[],
  at: number,
  pitch: number,
  span: number,
  snap: number,
): RollNote[] {
  if (notes.length >= 512 || span < 1 || ![at, pitch, span, snap].every(Number.isFinite)) return notes

  // Use the containing cell. A coarser snap changes placement, not the default duration.
  const start = clamp(at, 0, span - 1)
  const ids = new Set(notes.map(n => n.id))
  let id = 1
  while (ids.has(id)) id++
  return [
    ...notes,
    {
      id,
      at: snap > 0 ? Math.floor(start / snap) * snap : start,
      length: 1,
      note: clamp(Math.round(pitch), 0, 127),
      velocity: 100,
    },
  ]
}

export function changeNote(
  notes: RollNote[],
  id: number,
  patch: Partial<Pick<RollNote, 'at' | 'length' | 'note' | 'velocity'>>,
  span: number,
): RollNote[] {
  const old = notes.find(n => n.id === id)
  if (!old || !Number.isFinite(span) || span < 1) return notes
  const { at = old.at, length = old.length, note = old.note, velocity = old.velocity } = patch
  if (![at, length, note, velocity].every(Number.isFinite)) return notes

  // The transport may be looping a shorter pattern than the stored take. Keep the original tail
  // through moves and pitch/velocity edits, even when it extends beyond the visible end.
  const minimum = Math.min(old.length, 1 / 64)
  const next = {
    ...old,
    note: clamp(Math.round(note), 0, 127),
    velocity: clamp(Math.round(velocity), 1, 127),
  }
  if (length === old.length) {
    if (at !== old.at) next.at = clamp(at, 0, Math.max(old.at, span - old.length))
  } else if (at === old.at) {
    next.length = clamp(length, minimum, Math.max(old.length, span - at))
  } else {
    // A left-edge drag supplies both fields. Keep the opposite edge fixed at the boundaries.
    const limit = Math.max(old.at + old.length, span)
    const right = clamp(at + length, minimum, limit)
    next.at = clamp(at, 0, right - minimum)
    next.length = next.at === at && right === at + length ? length : right - next.at
  }

  // A sub-tick note can disappear to floating-point rounding at a much later position.
  if (next.at + next.length <= next.at) return notes
  if (
    next.at === old.at &&
    next.length === old.length &&
    next.note === old.note &&
    next.velocity === old.velocity
  )
    return notes
  return notes.map(n => (n === old ? next : n))
}

export function removeNote(notes: RollNote[], id: number): RollNote[] {
  return notes.some(n => n.id === id) ? notes.filter(n => n.id !== id) : notes
}
