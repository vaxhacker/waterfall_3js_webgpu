import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { waveNames } from '@waterfallsim/studio/scene/wf2080-waves'

type Wave = (typeof waveNames)[number]
/** What a layer plays: the root, root and fifth, the chord or its top note. */
export type WfPart = 'Root' | 'Fifth' | 'Chord' | 'Top'
export interface WfLayer {
  wave: Wave
  part: WfPart
  level: number
  octave: number
  /** Semitones. A few hundredths between two layers beat slowly. */
  detune: number
  pan: number
  cutoff: number
  resonance: number
  attack: number
  release: number
  drift: number
}
type Row = readonly [Wave, WfPart, level: number, octave: number, detune: number, pan: number,
  cutoff: number, resonance: number, attack: number, release: number, drift: number]
const layers = (...rows: [Row, Row, Row, Row]): readonly WfLayer[] =>
  rows.map(([wave, part, level, octave, detune, pan, cutoff, resonance, attack, release, drift]) =>
    ({ wave, part, level, octave, detune, pan, cutoff, resonance, attack, release, drift }))

const minor = { name: 'min', notes: [0, 2, 3, 5, 7, 8, 10], home: [0, 5, 2, 6, 3] }
const dorian = { name: 'dor', notes: [0, 2, 3, 5, 7, 9, 10], home: [0, 3, 6, 2, 1] }

/** The three sounds, in button order. The dials below bend whichever one
 * plays, and at their starting values leave it exactly as written here. */
export const wfSounds = [
  {
    name: 'Drone', hint: 'One low chord that never stops moving.',
    layers: layers(
      ['Silk saws', 'Fifth', 108, 0, -0.08, -46, 64, 62, 0.9, 9, 48],
      ['Foundry', 'Root', 92, 1, 0.05, 48, 62, 44, 2.6, 9, 40],
      ['Vox oo', 'Fifth', 106, 1, 0.09, 20, 104, 20, 3.5, 9, 70],
      ['Hollow', 'Root', 84, 0, 0, 0, 60, 40, 0.5, 9, 26]),
    bloom: 40, sweep: 86, sweepTime: 17, ring: 26, ensemble: 84, rate: 0.23, width: 116,
    scale: minor, bars: 0, seed: 0,
  },
  {
    name: 'Strings', hint: 'Wide string chords that change every two bars.',
    layers: layers(
      ['Silk saws', 'Chord', 108, 0, -0.07, -52, 92, 16, 0.9, 3.6, 34],
      ['Phase pulse', 'Chord', 98, 0, 0.08, 52, 88, 26, 1.4, 4.2, 40],
      ['Frost', 'Chord', 92, 1, 0.04, 22, 118, 6, 2.2, 5, 48],
      ['Vox ah', 'Chord', 86, 0, 0.02, -24, 112, 6, 2.4, 5, 52]),
    bloom: 34, sweep: 30, sweepTime: 13, ring: 0, ensemble: 100, rate: 0.52, width: 112,
    scale: minor, bars: 2, seed: 13,
  },
  {
    name: 'Both', hint: 'Slower strings over a low drone.',
    layers: layers(
      ['Silk saws', 'Chord', 108, 0, -0.07, -50, 90, 16, 1.4, 4, 34],
      ['Phase pulse', 'Chord', 92, 0, 0.08, 50, 87, 26, 1.8, 4.4, 40],
      ['Glass', 'Top', 88, 1, 0.03, 26, 108, 0, 2.6, 7, 48],
      ['Foundry', 'Fifth', 104, 0, 0, -8, 62, 58, 0.5, 9, 34]),
    bloom: 34, sweep: 62, sweepTime: 19, ring: 0, ensemble: 100, rate: 0.52, width: 112,
    scale: dorian, bars: 3, seed: 4,
  },
] as const
export type WfSound = (typeof wfSounds)[number]

const layer = (n: number) => [100, `WF-2080 layer ${n}`, 0, 120, 1, '%',
  'Balance this layer against the other three. Zero stops its voices.'] as const
export const wf2080 = defineDials({
  audioWf2080: [0, 'WF-2080 volume', 0, 100, 1, '%', 'Blend the synthesizer into the scene. Zero turns it off.'],
  audioWf2080Sound: [1, 'WF-2080 sound', 0, wfSounds.length - 1, 1, '', 'Choose Drone, Strings or Both. The old sound fades as the new one enters.'],
  audioWf2080Bright: [0, 'WF-2080 brightness', -64, 63, 1, '', 'Open or close the filters of all four layers together.'],
  audioWf2080Bloom: [100, 'WF-2080 bloom', 0, 400, 1, '%', 'Start each note darker and let it brighten as it swells.'],
  audioWf2080Attack: [1, 'WF-2080 attack', 0.1, 8, 0.01, '×', 'Shorten or stretch the swell of every note.'],
  audioWf2080Release: [1, 'WF-2080 release', 0.1, 4, 0.01, '×', 'Shorten or stretch how long old notes linger under the next chord.'],
  audioWf2080Sweep: [100, 'WF-2080 sweep', 0, 200, 1, '%', 'Move the filters slowly up and down, each layer at its own pace.'],
  audioWf2080Speed: [1, 'WF-2080 sweep speed', 0.25, 4, 0.01, '×', 'Slow down or speed up the filter sweep.'],
  audioWf2080Drift: [100, 'WF-2080 drift', 0, 300, 1, '%', 'Let the notes wander and beat against each other in pitch and level.'],
  audioWf2080Ensemble: [100, 'WF-2080 ensemble', 0, 125, 1, '%', 'Blend in six moving copies for a wide, swirling chorus.'],
  audioWf2080Width: [100, 'WF-2080 width', 0, 140, 1, '%', 'Narrow or widen everything above the bass. Zero gives mono.'],
  audioWf2080Hold: [1, 'WF-2080 chord length', 0.5, 8, 0.01, '×', 'Hold each chord for less or more time. Drone keeps one chord.'],
  audioWf2080Layer1: layer(1),
  audioWf2080Layer2: layer(2),
  audioWf2080Layer3: layer(3),
  audioWf2080Layer4: layer(4),
})
export type Wf2080 = typeof wf2080.defaults
export type Wf2080Key = keyof Wf2080
export type Wf2080Settings = Wf2080 & { audioRoot: number; audioMood: number }
export const wfLayerKeys = ['audioWf2080Layer1', 'audioWf2080Layer2', 'audioWf2080Layer3', 'audioWf2080Layer4'] as const

export const soundOf = (s: Wf2080Settings): WfSound => wfSounds[Math.round(s.audioWf2080Sound) as 0 | 1 | 2]
/** Bars per chord, or zero for a chord that never changes. */
export const barsOf = (sound: WfSound, s: Wf2080Settings) =>
  sound.bars && Math.max(1, Math.round(sound.bars * s.audioWf2080Hold))
