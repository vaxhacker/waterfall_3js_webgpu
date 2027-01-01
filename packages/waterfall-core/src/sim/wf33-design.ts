/**
 * WF-33: a small vector synthesizer. Four elements stand in the corners
 * of a square, and one stick blends them, by hand or along a path that runs in
 * time with the music. Here are its sounds and its settings. The notes
 * are in wf33-score.ts, the path in wf33-path.ts, the sound in wf33-kernel.ts.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { TableName } from '@waterfallsim/studio/scene/wf33-tables'

// ── Elements ────────────────────────────────────────────────────────────

interface Shape {
  name: string
  /** Loudness. Set by measuring, so that all corners and sounds are about equal. */
  level: number
  /** Whole octaves above the written note. */
  octave: number
  /** Seconds to full level, and from there to `sustain`. */
  attack: number
  decay: number
  sustain: number
  release: number
}
/** One drawn wave, read as it is. */
interface WaveElement extends Shape { table: TableName }
/** One sine wave that bends another. */
interface BentElement extends Shape {
  /** Frequency of the bending wave, as a multiple of the note. */
  ratio: number
  /** How far it bends at the start, where it settles, and the time between. */
  bend: number
  settle: number
  fall: number
}
export type Wf33Element = WaveElement | BentElement

/** In reading order: top left, top right, bottom left, bottom right. Brine uses
 * four drawn waves. The first three sounds use bent waves on the right. */
type Corners = readonly [Wf33Element, Wf33Element, Wf33Element, Wf33Element]

// ── Sounds ──────────────────────────────────────────────────────────────

export type Wf33Part = 'Chords' | 'Chimes' | 'Sequence'
export interface Wf33Sound {
  name: string
  hint: string
  part: Wf33Part
  corners: Corners
}

export const wf33Sounds: readonly Wf33Sound[] = [
  {
    name: 'Vapor',
    hint: 'Slow chords that turn from voices to glass.',
    part: 'Chords',
    corners: [
      { name: 'Voices', table: 'Voices', level: 0.46, octave: 0, attack: 0.7, decay: 2, sustain: 0.9, release: 1.5 },
      { name: 'Glass', ratio: 3.5, bend: 1.5, settle: 0.35, fall: 2.2, level: 0.5, octave: 1, attack: 0.05, decay: 4, sustain: 0.55, release: 2 },
      { name: 'Strings', table: 'Strings', level: 0.48, octave: 0, attack: 0.45, decay: 2, sustain: 0.9, release: 1.2 },
      { name: 'Hollow', ratio: 2, bend: 1.7, settle: 0.8, fall: 3, level: 0.42, octave: 0, attack: 0.3, decay: 3, sustain: 0.8, release: 1.4 },
    ],
  },
  {
    name: 'Chimes',
    hint: 'Struck notes that ring over a low one.',
    part: 'Chimes',
    corners: [
      { name: 'Breath', table: 'Breath', level: 1, octave: 0, attack: 0.05, decay: 1.2, sustain: 0.25, release: 0.7 },
      { name: 'Bell', ratio: 3.5, bend: 2.4, settle: 0.1, fall: 0.8, level: 0.85, octave: 0, attack: 0.002, decay: 1.6, sustain: 0, release: 1.4 },
      { name: 'Pluck', table: 'Strings', level: 1.3, octave: 0, attack: 0.003, decay: 0.35, sustain: 0.05, release: 0.4 },
      { name: 'Tine', ratio: 14, bend: 0.7, settle: 0, fall: 0.12, level: 1, octave: 0, attack: 0.002, decay: 1.1, sustain: 0, release: 0.8 },
    ],
  },
  {
    name: 'Engine',
    hint: 'A bass line with chords between its steps.',
    part: 'Sequence',
    corners: [
      { name: 'Digital', table: 'Digital', level: 0.9, octave: 0, attack: 0.004, decay: 0.4, sustain: 0.35, release: 0.12 },
      { name: 'Metal', ratio: 1.41, bend: 3.2, settle: 0.6, fall: 0.18, level: 0.75, octave: 0, attack: 0.002, decay: 0.45, sustain: 0.1, release: 0.16 },
      { name: 'Square', table: 'Square', level: 0.85, octave: 0, attack: 0.004, decay: 0.5, sustain: 0.45, release: 0.1 },
      { name: 'Wood', ratio: 1, bend: 2.6, settle: 0.25, fall: 0.09, level: 1, octave: 0, attack: 0.002, decay: 0.4, sustain: 0.2, release: 0.12 },
    ],
  },
  {
    name: 'Brine',
    hint: 'Slow chords from Legowelt’s SY35 and JV-2080 tones. Drift up from a soft pulse to birds and a North Sea gong.',
    part: 'Chords',
    corners: [
      { name: 'Bird', table: 'Bird', level: 0.4, octave: 0, attack: 0.18, decay: 2.1, sustain: 0.52, release: 1.8 },
      { name: 'Gong', table: 'Gong', level: 0.44, octave: 0, attack: 0.025, decay: 3.8, sustain: 0.28, release: 2.4 },
      { name: 'Pond', table: 'Pond', level: 0.54, octave: 0, attack: 0.55, decay: 2.8, sustain: 0.92, release: 1.6 },
      { name: 'Pulse', table: 'Pulse', level: 0.39, octave: -1, attack: 0.85, decay: 3.4, sustain: 0.84, release: 1.4 },
    ],
  },
]

// ── Settings ────────────────────────────────────────────────────────────

/** What the stick does by itself. The numbers are saved, so keep the order. */
export const wf33Paths = [
  { name: 'Stay', hint: 'The stick stays where you put it.' },
  { name: 'Circle', hint: 'The stick goes round its place.' },
  { name: 'Eight', hint: 'The stick draws a figure eight.' },
  { name: 'Corners', hint: 'The stick jumps from corner to corner.' },
  { name: 'Wander', hint: 'The stick takes a crooked walk and comes back.' },
] as const

export const wf33 = defineDials({
  audioWf33: [
    0, 'WF-33 volume', 0, 100, 1, '%',
    'Blend the vector synthesizer into the scene. Zero turns it off.',
  ],
  audioWf33Sound: [
    0, 'WF-33 sound', 0, wf33Sounds.length - 1, 1, '',
    'Choose Vapor, Chimes, Engine or Brine. Each has four elements of its own.',
  ],

  // The stick
  audioWf33X: [
    0, 'WF-33 left–right', -100, 100, 1, '',
    'Move the stick between the two elements on the left and the two on the right.',
  ],
  audioWf33Y: [
    0, 'WF-33 down–up', -100, 100, 1, '',
    'Move the stick between the two lower elements and the two upper ones.',
  ],

  // Its path
  audioWf33Path: [
    1, 'WF-33 path', 0, wf33Paths.length - 1, 1, '',
    'Let the stick move by itself: Stay, Circle, Eight, Corners or Wander.',
  ],
  audioWf33Size: [
    80, 'WF-33 path size', 0, 100, 1, '%',
    'How far the path takes the stick from its place. At 100 it reaches the edge.',
  ],
  audioWf33Bars: [
    4, 'WF-33 path length', 1, 16, 1, 'bars',
    'How long the stick takes to come back to where it began.',
  ],

  // Tone
  audioWf33Bright: [
    0, 'WF-33 brightness', -100, 100, 1, '',
    'Make all four elements darker or brighter.',
  ],
  audioWf33Attack: [
    0, 'WF-33 attack', -100, 100, 1, '',
    'Let notes begin faster or slower than written.',
  ],
  audioWf33Release: [
    0, 'WF-33 release', -100, 100, 1, '',
    'Let notes end sooner or ring longer than written.',
  ],

  // Space
  audioWf33Chorus: [
    45, 'WF-33 chorus', 0, 100, 1, '%',
    'Blend in two slowly moving copies.',
  ],
  audioWf33Width: [
    100, 'WF-33 width', 0, 140, 1, '%',
    'Narrow or widen the sound. Zero gives mono.',
  ],
})
export type Wf33 = typeof wf33.defaults
export type Wf33Key = keyof Wf33
export type Wf33Settings = Wf33 & { audioRoot: number; audioMood: number; writtenRoot?: number }

/** A setting that an LFO moves can lie between two choices. */
export const wf33SoundAt = (s: Wf33Settings) =>
  Math.max(0, Math.min(wf33Sounds.length - 1, Math.round(s.audioWf33Sound)))
export const wf33PathAt = (s: Wf33Settings) =>
  Math.max(0, Math.min(wf33Paths.length - 1, Math.round(s.audioWf33Path)))
/** Whole bars, so that the path always starts on a bar line. */
export const wf33BarsOf = (s: Wf33Settings) => Math.max(1, Math.round(s.audioWf33Bars))
