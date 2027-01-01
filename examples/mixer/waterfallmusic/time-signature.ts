// How the sixteenths of a bar are counted. The song stores a bar as a number of
// sixteenths, and that number alone says how long one beat is.

/** The note that counts as one beat. */
export type BeatUnit = 4 | 8 | 16
export interface TimeSignature {
  readonly beats: number
  readonly unit: BeatUnit
}

/** The sixteenths in one beat: 4, 2 or 1. */
export const beatSteps = (unit: BeatUnit) => 16 / unit

/** What a bar of this length is called. The longest beat that divides it wins,
 * up to a quarter: 16 is 4/4, 14 is 7/8 and 13 is 13/16. */
export function impliedSignature(length: number): TimeSignature {
  const unit = length % 4 ? (length % 2 ? 16 : 8) : 4
  return { beats: length / beatSteps(unit), unit }
}

/** One bar: its sixteenths, and the note that counts as a beat. */
export interface Measure {
  readonly length: number
  readonly unit: BeatUnit
}
/** Bars, beats and sixteenths, as a musician counts them. */
export type SongPlace = readonly [bar: number, beat: number, sixteenth: number]

/** Where a sixteenth lies in the song. The first is 1.1.1. */
export function placeAt(step: number, { length, unit }: Measure): SongPlace {
  const whole = Math.floor(step)
  const bar = Math.floor(whole / length)
  const rest = whole - bar * length
  const beat = beatSteps(unit)
  return [bar + 1, Math.floor(rest / beat) + 1, (rest % beat) + 1]
}
