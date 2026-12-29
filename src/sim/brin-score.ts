import { moodOf, moodPitch } from '@waterfallsim/studio/scene/mood-design'
import { type Brin, type BrinPart, brinScales } from '@waterfallsim/studio/scene/brin-design'
import { draw } from '@waterfallsim/studio/scene/note'

export type BrinScore = Brin & { audioRoot: number; audioMood: number }

// Use scale degrees, one octave per part. The first note is the point of
// return. The inner notes rotate by seed, then move a step on later passes.
export const phrases = {
  Bows: { melody: [0, 3, 2], octave: -1, delay: 0, tail: 1, hold: 0.43, level: 0.16 },
  Felt: { melody: [3, 2, 1, 3, 4, 2, 0], octave: 0, delay: 0.6, tail: 0.46, hold: 0, level: 0.13 },
  Glass: { melody: [4, 3, 2, 1, 0], octave: 1, delay: 3.1, tail: 0.68, hold: 0.15, level: 0.085 },
} as const

export function sameBrinScore(a: BrinScore, b: BrinScore) {
  return a.audioRoot === b.audioRoot &&
    moodOf(a) === moodOf(b) &&
    Math.round(a.audioBrinScale) === Math.round(b.audioBrinScale) &&
    Math.round(a.audioBrinSeed) === Math.round(b.audioBrinSeed)
}

export function brinPitch(s: BrinScore, part: BrinPart, index: number) {
  const { melody, octave } = phrases[part]
  const count = melody.length
  const step = index % count
  const pass = Math.floor(index / count)
  const seed = Math.round(s.audioBrinSeed)
  const position = step && 1 + ((step - 1 + seed - 1) % (count - 1))
  let degree: number = melody[position]!
  if (step && pass && draw(seed, pass, 10 * count + step) < s.audioBrinDrift / 100) {
    const rise = draw(seed, pass, 0) > 0.5
    degree += degree === 0 || (rise && degree < 4) ? 1 : -1
  }
  const scale = brinScales[Math.round(s.audioBrinScale)] ?? brinScales[0]
  return moodPitch(s, s.audioRoot * 2 ** (octave + scale.notes[degree]! / 12))
}

export interface BrinNote {
  part: BrinPart
  index: number
  time: number
  spacing: number
  pitch: number
  peak: number
  attack: number
  hold: number
  tail: number
}

export function brinCursor(part: BrinPart, now: number) {
  return { part, index: 0, next: now + phrases[part].delay }
}

// Advance absolute deadlines. A missed callback skips only the expired
// attacks. Changing the cycle never rewinds the melody or cuts a tail.
export function scheduleBrin(
  cursor: ReturnType<typeof brinCursor>, s: BrinScore, now: number, horizon: number, emit: (note: BrinNote) => void,
) {
  if (cursor.next >= horizon) return
  const { part } = cursor
  const phrase = phrases[part]
  const spacing = s[`audioBrin${part}Cycle`] / phrase.melody.length
  if (cursor.next < now - 0.03) {
    // The first acceptable deadline is now − 30 ms. At 125 ms spacing from zero, a
    // callback at 1.055 s skips the 1.000 s attack and keeps the one at 1.125 s on
    // the original grid.
    const skipped = Math.ceil((now - 0.03 - cursor.next) / spacing)
    cursor.index += skipped
    cursor.next += spacing * skipped
  }
  while (cursor.next < horizon) {
    const index = cursor.index
    const tail = s.audioBrinTail * phrase.tail
    const attack = s[`audioBrin${part}Attack`]
    const hold = tail * phrase.hold
    const strength = 0.81 + 0.19 * draw(Math.round(s.audioBrinSeed), index % phrase.melody.length, phrase.melody.length)
    // Keep dense, long-release settings at a similar energy to a sparse phrase.
    // The denominator estimates the effective length of one note in seconds.
    // Roughly length/spacing notes overlap. If their powers add, the amplitude
    // correction is √(spacing/length). Once gain is below unity, quadrupling the
    // attack rate halves each peak.
    const gain = Math.min(1, Math.sqrt(spacing / (attack * 0.5 + hold + (tail - hold) * 0.21)))
    emit({
      part, index, time: cursor.next, spacing, pitch: brinPitch(s, part, index),
      attack, hold, tail, peak: phrase.level * strength * gain,
    })
    cursor.index++
    cursor.next += spacing
  }
}
