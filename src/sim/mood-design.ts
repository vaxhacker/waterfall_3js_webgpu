/**
 * PUREMOODS: one mood for the whole scene. A mood moves the key a little, keeps
 * the generated notes in its scale, and sets how bright and how busy the music
 * is. Mood 0 is Off and changes nothing.
 */
import { defineDials } from './dials'
import type { AudioDesign } from './audio-design'

// ── Moods ───────────────────────────────────────────────────────────────

export interface Mood {
  name: string
  /** Semitones above the root that belong to it. */
  notes: readonly number[]
  /** Semitones that the scene's own key moves. */
  key: number
  /** Multiplies the filters of the music. */
  light: number
  /** Multiplies how often grains start and how fast drones breathe. */
  pace: number
}

/** In the order of the dial, from the lightest to the darkest. */
export const moods: readonly Mood[] = [
  { name: 'Bright', notes: [0, 2, 4, 6, 7, 9, 11], key: 2, light: 1.4, pace: 1.25 },
  { name: 'Warm', notes: [0, 2, 4, 5, 7, 9, 10], key: 0, light: 0.9, pace: 1 },
  { name: 'Calm', notes: [0, 2, 4, 7, 9], key: 0, light: 0.8, pace: 0.6 },
  { name: 'Dreamy', notes: [0, 2, 5, 7, 9], key: 1, light: 1.1, pace: 0.75 },
  { name: 'Sacred', notes: [0, 2, 3, 5, 7, 9, 10], key: -1, light: 0.85, pace: 0.7 },
  { name: 'Sad', notes: [0, 2, 3, 5, 7, 8, 10], key: -2, light: 0.7, pace: 0.75 },
  { name: 'Dark', notes: [0, 1, 3, 5, 7, 8, 10], key: -4, light: 0.55, pace: 0.85 },
  { name: 'Tense', notes: [0, 2, 3, 5, 7, 8, 11], key: -1, light: 1.2, pace: 1.4 },
]

export const mood = defineDials({
  audioMood: [
    0, 'Mood', 0, moods.length, 1, '',
    'Fit the backing to the current chord and melodies to the mood’s scale. Turn to Off, press Home or double-click the disc to hear the original music.',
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

/** Preserve pure intervals that fit. A note that moves should land on
 * the same pitch as the synth, without the old harmonic's tuning offset. */
export function moodPitch(s: Mooded, hz: number) {
  if (!moodOf(s) || !(hz > 0)) return hz
  const step = Math.round(12 * Math.log2(hz / s.audioRoot))
  const target = moodStep(s, step)
  return target === step ? hz : s.audioRoot * 2 ** (target / 12)
}

// The chord is transient playback state. A bit for each pitch class lets
// sounding voices detect a change without retriggering on every frame.
type ChordScene = Pick<AudioDesign, 'audioMood'> & { moodChord?: number }
export const chordOf = (s: ChordScene) => s.moodChord ?? 0

export function chordStep(s: ChordScene, step: number) {
  const mask = chordOf(s)
  if (mask && moodOf(s)) {
    const note = Math.round(step)
    for (let away = 0; away <= 6; away++) {
      if (mask & (1 << pitchClass(note - away))) return note - away
      if (mask & (1 << pitchClass(note + away))) return note + away
    }
  }
  return moodStep(s, step)
}

/** Use only for pitched accompaniment. Preserve the beating of pure
 * intervals that already fit, just as for the melody. */
export function chordPitch(s: Mooded, hz: number) {
  if (!chordOf(s)) return moodPitch(s, hz)
  if (!(hz > 0)) return hz
  const step = Math.round(12 * Math.log2(hz / s.audioRoot))
  const target = chordStep(s, step)
  return target === step ? hz : s.audioRoot * 2 ** (target / 12)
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
