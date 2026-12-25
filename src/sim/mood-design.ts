/**
 * PUREMOODS: one mood for the whole scene. A mood moves the key a little, keeps
 * every generated note in its scale, and sets how bright and how busy the music
 * is. Mood 0 is "As written" and changes nothing.
 */
import { defineDials } from './dials'
import type { AudioDesign } from './audio-design'
import { strikeHigh, strikeLow } from './strike-design'

// ── Moods ───────────────────────────────────────────────────────────────

export interface Mood {
  name: string
  /** What a listener hears. */
  description: string
  /** Semitones above the root that belong to it. */
  notes: readonly number[]
  /** Semitones that the scene's own key moves. */
  key: number
  /** Multiplies the filters of the music. */
  light: number
  /** Multiplies how often grains start and how fast drones breathe. */
  pace: number
  /** Beats of rest after a note that answers a splash. */
  rest: number
}

/** In the order of the dial, from the lightest to the darkest. */
export const moods: readonly Mood[] = [
  { name: 'Bright', description: 'Sunlight on the spray.', notes: [0, 2, 4, 6, 7, 9, 11], key: 2, light: 1.4, pace: 1.25, rest: 1 },
  { name: 'Warm', description: 'Late afternoon, nothing to do.', notes: [0, 2, 4, 5, 7, 9, 10], key: 0, light: 0.9, pace: 1, rest: 1.5 },
  { name: 'Calm', description: 'Few notes, long breaths.', notes: [0, 2, 4, 7, 9], key: 0, light: 0.8, pace: 0.6, rest: 4 },
  { name: 'Dreamy', description: 'Neither happy nor sad, just floating.', notes: [0, 2, 5, 7, 9], key: 1, light: 1.1, pace: 0.75, rest: 3 },
  { name: 'Sacred', description: 'An old chapel with the doors open.', notes: [0, 2, 3, 5, 7, 9, 10], key: -1, light: 0.85, pace: 0.7, rest: 3 },
  { name: 'Sad', description: 'Rain on the window, lower and softer.', notes: [0, 2, 3, 5, 7, 8, 10], key: -2, light: 0.7, pace: 0.75, rest: 2.5 },
  { name: 'Dark', description: 'Deep water, little light.', notes: [0, 1, 3, 5, 7, 8, 10], key: -4, light: 0.55, pace: 0.85, rest: 2 },
  { name: 'Tense', description: 'Something is about to happen.', notes: [0, 2, 3, 5, 7, 8, 11], key: -1, light: 1.2, pace: 1.4, rest: 0.5 },
]

export const mood = defineDials({
  audioMood: [
    0, 'Mood', 0, moods.length, 1, '',
    'Turn the whole scene to one mood. It moves the key, keeps the instruments in tune with each other and sets how bright and busy the music is. Zero plays the scene as written.',
  ],
  audioMoodStrike: [
    0, 'Splashes play along', 0, 100, 0.1, '%',
    `Map A–D or SC. One bell in the mood’s notes as the signal rises to ${strikeHigh}%, in time with the music. Return to ${strikeLow}% to rearm. Needs a mood.`,
  ],
})

type Mooded = Pick<AudioDesign, 'audioMood' | 'audioRoot'>
export const moodOf = (s: Pick<AudioDesign, 'audioMood'>): Mood | undefined => moods[Math.round(s.audioMood) - 1]

// ── Notes ───────────────────────────────────────────────────────────────

const pitchClass = (step: number) => ((step % 12) + 12) % 12

/** For each of the twelve notes, the way to the nearest one in the mood. A
 * note halfway between two goes down. */
const shifts = new Map(moods.map((m) => [m, Array.from({ length: 12 }, (_, note) => {
  for (let away = 0; ; away++) {
    if (m.notes.includes(pitchClass(note - away))) return -away
    if (m.notes.includes(pitchClass(note + away))) return away
  }
})]))

/** Semitones above the root, moved into the mood. */
export function moodStep(s: Pick<AudioDesign, 'audioMood'>, step: number) {
  const m = moodOf(s)
  return m ? step + shifts.get(m)![pitchClass(Math.round(step))]! : step
}

/** The same for a frequency. One that already fits keeps its exact tuning,
 * so pure intervals stay pure. */
export function moodPitch(s: Mooded, hz: number) {
  if (!moodOf(s) || !(hz > 0)) return hz
  const step = Math.round(12 * Math.log2(hz / s.audioRoot))
  return hz * 2 ** ((moodStep(s, step) - step) / 12)
}

/** A note for the `count`th splash: up and down the scale, two octaves above the root. */
export function moodReply(s: Mooded, count: number) {
  const m = moodOf(s)
  if (!m) return
  const walk = [0, 2, 4, 3, 1, 4, 2]
  const degree = walk[count % walk.length]! % m.notes.length
  return s.audioRoot * 2 ** (2 + m.notes[degree]! / 12)
}

// ── The scene in its mood ───────────────────────────────────────────────

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Settings with a few values laid over them. The rest reads through, so
 * nothing is copied, and the settings below may be frozen. */
export const overlay = <S extends object>(s: S, patch: Partial<S>): S =>
  Object.create(s, Object.getOwnPropertyDescriptors(patch))

/** The root as the scene has it, before a mood moved it. An instrument that
 * folds the root into its own range has to choose its octave by this one, or
 * a small step of the key could throw it up by most of an octave. */
export const writtenRoot = (s: { audioRoot: number; writtenRoot?: number }) => s.writtenRoot ?? s.audioRoot

/** The settings as the instruments should hear them. It reads through to the
 * scene, which is never written, and costs nothing without a mood. */
export function inMood<S extends AudioDesign>(s: S): S {
  const m = moodOf(s)
  if (!m) return s
  const patch: Partial<AudioDesign> & { writtenRoot: number } = {
    writtenRoot: writtenRoot(s),
    audioRoot: s.audioRoot * 2 ** (m.key / 12),
    audioSynthTone: within(s.audioSynthTone * m.light, 200, 8800),
    audioBrinLight: within(s.audioBrinLight + 23 * Math.log2(m.light), 0, 100),
    audioDensity: within(s.audioDensity * m.pace, 1, 48),
    audioDrift: within(s.audioDrift / m.pace, 2, 90),
  }
  return overlay<AudioDesign>(s, patch) as S
}
