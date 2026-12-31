// How the sixteenths of a bar are counted. The song stores a bar as a number of
// sixteenths. A signature names that number and says how long one beat is, so
// 3/4 and 6/8 are the same twelve sixteenths, counted in threes or in sixes.

/** The note that counts as one beat. A whole note never fits a bar twice, so it is left out. */
export const beatUnits = [2, 4, 8, 16] as const
export type BeatUnit = (typeof beatUnits)[number]
export interface TimeSignature {
  readonly beats: number
  readonly unit: BeatUnit
}
/** The most sixteenths in one bar, because a pattern row has 24 cells. */
export const longestBar = 24

/** The sixteenths in one beat: 8, 4, 2 or 1. */
export const beatSteps = (unit: BeatUnit) => 16 / unit
/** The most beats of this length that fit in a bar. */
export const mostBeats = (unit: BeatUnit) => Math.floor(longestBar / beatSteps(unit))
export const signatureSteps = ({ beats, unit }: TimeSignature) => beats * beatSteps(unit)
export const signatureText = ({ beats, unit }: TimeSignature) => beats + '/' + unit

/** What a bar of this length is called when nobody has chosen. The longest beat
 * that divides it wins, up to a quarter: 16 is 4/4, 14 is 7/8 and 13 is 13/16.
 * Songs from before signatures existed show this one. */
export function impliedSignature(length: number): TimeSignature {
  const unit = length % 4 ? (length % 2 ? 16 : 8) : 4
  return { beats: length / beatSteps(unit), unit }
}

export function checkedSignature(beats: number, unit: number): TimeSignature {
  const known = beatUnits.find(value => value === unit)
  if (known === undefined) throw RangeError('Choose 2, 4, 8 or 16 for the lower number.')
  if (!Number.isInteger(beats) || beats < 1 || beats > mostBeats(known))
    throw RangeError(`Choose 1 to ${mostBeats(known)} beats of 1/${known}.`)
  return { beats, unit: known }
}

/** Read 7/8, 7,8, 7.8 or 7 8, as Live does. */
export function readSignature(text: string): TimeSignature | undefined {
  const match = /^\s*(\d{1,2})(?:\s*[/,.]\s*|\s+)(\d{1,2})\s*$/.exec(text)
  if (!match) return
  try {
    return checkedSignature(Number(match[1]), Number(match[2]))
  } catch {
    return
  }
}

/** One bar: its sixteenths, and the note that counts as a beat. */
export interface Measure {
  readonly length: number
  readonly unit: BeatUnit
}
/** Bars, beats and sixteenths, as a musician counts them. */
export type SongPlace = readonly [bar: number, beat: number, sixteenth: number]

/** Where a sixteenth lies in the song. The first is 1.1.1. There is no bar 0:
 * the bar before the first one is -1, as in a count-in. */
export function placeAt(step: number, { length, unit }: Measure): SongPlace {
  const whole = Math.floor(step)
  const bar = Math.floor(whole / length)
  const rest = whole - bar * length
  const beat = beatSteps(unit)
  return [bar < 0 ? bar : bar + 1, Math.floor(rest / beat) + 1, (rest % beat) + 1]
}
/** How long a stretch of sixteenths is. One bar is 1.0.0. */
export function lengthAt(steps: number, { length, unit }: Measure): SongPlace {
  const beat = beatSteps(unit)
  const rest = steps % length
  return [Math.floor(steps / length), Math.floor(rest / beat), rest % beat]
}

/** What one unit of each field is worth in sixteenths. */
export const placeStrides = ({ length, unit }: Measure): SongPlace => [length, beatSteps(unit), 1]

/** Read a typed place such as 3, 3.2 or 3.2.1. A length counts from 0, so 1 is
 * one whole bar. A value that runs over, such as beat 7 of 4, carries on into
 * the next bar. The caller keeps the result inside the song. */
export function readPlace(text: string, measure: Measure, isLength = false): number | undefined {
  const parts = text.trim().split(/\s*[.,:]\s*|\s+/)
  if (!parts.length || parts.length > 3 || !parts.every(part => /^\d{1,4}$/.test(part))) return
  const strides = placeStrides(measure)
  return parts.reduce((sum, part, i) => sum + Math.max(0, Number(part) - (isLength ? 0 : 1)) * strides[i]!, 0)
}
