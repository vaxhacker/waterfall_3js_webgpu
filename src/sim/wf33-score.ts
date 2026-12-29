/**
 * What the WF-33 plays: one round of eight chords, two bars each, as
 * slow chords, as chimes or as a sequence. Any step can be asked for by itself,
 * so the music is the same wherever playback began.
 */
import { moodOf, moodStep } from '@waterfallsim/studio/scene/mood-design'
import type { Wf33Part } from '@waterfallsim/studio/scene/wf33-design'
import { wfFold } from '@waterfallsim/studio/scene/wf2080-score'

/** Semitones above the root, how hard, and how long in sixteenths. */
export type Wf33Note = readonly [semitones: number, velocity: number, sixteenths: number]

/** Sixteenths in one chord. */
export const wf33Span = 32

// Notes of the natural minor scale. Most stay from one chord to the next.
const home = [0, 19, 22, 26, 31] as const
const sixth = [8, 19, 24, 27, 31] as const
const third = [3, 19, 22, 26, 31] as const
const fourth = [5, 19, 24, 27, 32] as const
const fifth = [7, 17, 22, 26, 29] as const
const round = [home, sixth, third, fourth, home, sixth, fifth, fourth] as const
type Chord = (typeof round)[number]

const chordAt = (step: number): Chord => round[Math.floor(step / wf33Span) % round.length] ?? home

/** Which note of the chord each eighth strikes. */
const strikes = [1, 3, 2, 4, 3, 1, 4, 2, 1, 4, 3, 2, 4, 1, 3, 4] as const
/** Sixteenth in the bar, octave and length of every bass note. */
const bass: Readonly<Record<number, readonly [octave: number, length: number]>> = {
  0: [0, 2], 3: [0, 1], 6: [12, 1.5], 8: [0, 2], 11: [0, 1], 14: [12, 1.5],
}
const stabs: readonly number[] = [4, 10, 13]

const parts: Record<Wf33Part, (step: number, chord: Chord) => readonly Wf33Note[]> = {
  Chords: (step, chord) =>
    // The release goes on under the next chord.
    step % wf33Span ? [] : chord.map((note, i) => [note, i ? 0.62 : 0.8, wf33Span] as const),
  Chimes(step, chord) {
    const low = step % wf33Span ? [] : [[chord[0], 0.75, 24] as const]
    if (step % 2) return []
    const eighth = (step / 2) % strikes.length
    const accent = eighth % 4 === 0 ? 0.95 : eighth % 2 ? 0.55 : 0.7
    return [...low, [chord[strikes[eighth] ?? 1] + 12, accent, 1.8]]
  },
  Sequence(step, chord) {
    const place = step % 16
    const low = bass[place]
    if (low) return [[chord[0] + low[0], place === 0 ? 1 : 0.8, low[1]]]
    return stabs.includes(place) ? chord.slice(1, 4).map((note) => [note + 12, 0.42, 1] as const) : []
  },
}

/** The notes that begin at this sixteenth. */
export const wf33Notes = (part: Wf33Part, step: number) => parts[part](step, chordAt(step))

/** Slow chords would leave a hole of up to two bars after a start in the
 * middle. This is the chord that is already under way, with what is left of it. */
export function wf33UnderWay(part: Wf33Part, step: number): readonly Wf33Note[] {
  if (part !== 'Chords' || step < 0) return []
  const left = wf33Span - (step % wf33Span)
  // So near its end it would only blur the next one.
  if (left < 3) return []
  return wf33Notes(part, step - (step % wf33Span)).map(([note, velocity]) => [note, velocity, left])
}

// A live bend from 91.92 to 91.93 Hz crosses the octave boundary. Folding each
// value separately drops the second to 45.965 Hz. Choosing the octave from a fixed
// written root lets the bend stay continuous.
/** The root, brought into the octave around 65 Hz. */
export const wf33Low = (root: number, written = root) => root * 2 ** -wfFold(written)

/** Retune just the pitches, keeping the accents and lengths. */
export function wf33Pitches(s: { audioMood: number }, notes: readonly Wf33Note[]): readonly Wf33Note[] {
  if (!notes.length || !moodOf(s)) return notes
  return notes.map(([note, velocity, length]) => [moodStep(s, note), velocity, length])
}
