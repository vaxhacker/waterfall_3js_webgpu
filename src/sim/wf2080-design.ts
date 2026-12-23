import { defineDials } from './dials'
import { waveNames } from './wf2080-waves'

export const wfParts = ['Root', 'Fifth', 'Chord', 'Top'] as const
export const wfScales = [
  { name: 'Minor', notes: [0, 2, 3, 5, 7, 8, 10], home: [0, 5, 2, 6, 3] },
  { name: 'Dorian', notes: [0, 2, 3, 5, 7, 9, 10], home: [0, 3, 6, 2, 1] },
  { name: 'Phrygian', notes: [0, 1, 3, 5, 7, 8, 10], home: [0, 1, 5, 6, 2] },
  { name: 'Major', notes: [0, 2, 4, 5, 7, 9, 11], home: [0, 3, 5, 1, 4] },
  { name: 'Lydian', notes: [0, 2, 4, 6, 7, 9, 11], home: [0, 1, 5, 2, 4] },
] as const

export const toneNumbers = [1, 2, 3, 4] as const
export type ToneNumber = (typeof toneNumbers)[number]

// Tones 1 and 2 carry the strings, 3 the voices above them and 4 the floor.
const start = {
  1: { Wave: 0, Part: 2, Level: 104, Tune: -0.06, Pan: -42, Cutoff: 80, Resonance: 14, Attack: 2.2, Release: 4, Drift: 30 },
  2: { Wave: 1, Part: 2, Level: 92, Tune: 0.07, Pan: 42, Cutoff: 74, Resonance: 22, Attack: 3, Release: 4.6, Drift: 36 },
  3: { Wave: 3, Part: 2, Level: 62, Tune: 12, Pan: 18, Cutoff: 84, Resonance: 6, Attack: 4.4, Release: 5.5, Drift: 44 },
  4: { Wave: 2, Part: 0, Level: 78, Tune: 0, Pan: -10, Cutoff: 50, Resonance: 18, Attack: 3.4, Release: 6, Drift: 20 },
} as const

type Entry = readonly [number, string, number, number, number, string, string]
type ToneDial = keyof (typeof start)[1]
function tone<const N extends ToneNumber>(n: N) {
  const d = start[n]
  const entries: Record<ToneDial, Entry> = {
    Wave: [d.Wave, 'wave', 0, waveNames.length - 1, 1, '',
      'Choose the looped wave. Held notes fade across to the new one.'],
    Part: [d.Part, 'part', 0, wfParts.length - 1, 1, '',
      'Hold the root, hold the root and its fifth, play the moving chord, or follow only its highest note.'],
    Level: [d.Level, 'level', 0, 127, 1, '', 'Balance this tone against the other three. Zero stops its voices.'],
    Tune: [d.Tune, 'tune', -24, 24, 0.01, 'st',
      'Shift the pitch in semitones. A few hundredths between two tones make a slow, wide beating.'],
    Pan: [d.Pan, 'pan', -64, 63, 1, '', 'Place the tone from left to right. Its notes keep a small spread of their own.'],
    Cutoff: [d.Cutoff, 'cutoff', 0, 127, 1, '', 'Set where the low-pass filter begins to remove harmonics.'],
    Resonance: [d.Resonance, 'resonance', 0, 127, 1, '', 'Lift the harmonics at the cutoff. Sweeps become easier to hear.'],
    Attack: [d.Attack, 'attack', 0.05, 20, 0.05, 's', 'Set the time a new note takes to swell to full level.'],
    Release: [d.Release, 'release', 0.1, 20, 0.1, 's', 'Set how long an old note lingers beneath the next chord.'],
    Drift: [d.Drift, 'drift', 0, 127, 1, '', 'Let every note wander in pitch and level at its own slow pace.'],
  }
  const dials = {} as Record<`audioWf2080${ToneDial}${N}`, Entry>
  for (const id of Object.keys(entries) as ToneDial[]) {
    const [value, label, min, max, step, unit, help] = entries[id]
    dials[`audioWf2080${id}${n}`] = [value, `WF-2080 tone ${n} ${label}`, min, max, step, unit, help]
  }
  return dials
}

export const wf2080 = defineDials({
  audioWf2080: [0, 'WF-2080 volume', 0, 100, 1, '%', 'Blend the four tones into the WF-2080 strip.'],
  ...tone(1), ...tone(2), ...tone(3), ...tone(4),
  audioWf2080Bright: [0, 'WF-2080 brightness', -64, 63, 1, '', 'Shift the cutoff of all four tones together.'],
  audioWf2080Bloom: [40, 'WF-2080 bloom', 0, 127, 1, '', 'Start each note darker and let its filter open as it swells.'],
  audioWf2080Sweep: [34, 'WF-2080 sweep', 0, 127, 1, '', 'Move the four filters slowly up and down, each at its own pace.'],
  audioWf2080SweepTime: [19, 'WF-2080 sweep time', 2, 90, 1, 's', 'Set the length of one filter sweep of tone 1. The others take a little longer.'],
  audioWf2080Ring: [0, 'WF-2080 ring', 0, 127, 1, '', 'Multiply tone 1 by the wave and tuning of tone 2 for metallic side tones.'],
  audioWf2080Ensemble: [78, 'WF-2080 ensemble', 0, 127, 1, '', 'Blend in six moving copies for a wide, swirling chorus.'],
  audioWf2080Rate: [0.42, 'WF-2080 ensemble rate', 0.05, 4, 0.01, 'Hz', 'Set the speed of the ensemble. Raise Ensemble to hear it.'],
  audioWf2080Width: [100, 'WF-2080 width', 0, 150, 1, '%', 'Narrow or widen everything above the bass. Zero gives mono.'],
  audioWf2080Scale: [0, 'WF-2080 scale', 0, wfScales.length - 1, 1, '', 'Choose the scale above Root pitch from which the chords are drawn.'],
  audioWf2080Voices: [4, 'WF-2080 voices', 2, 5, 1, '', 'Set how many notes the Chord part holds.'],
  audioWf2080Bars: [4, 'WF-2080 chord length', 1, 32, 1, 'bars', 'Change chord on the downbeat after this many bars at the song tempo.'],
  audioWf2080Wander: [60, 'WF-2080 wander', 0, 100, 1, '%', 'Set how often a chord leaves home. Zero holds a single chord.'],
  audioWf2080Seed: [8, 'WF-2080 seed', 1, 999, 1, '', 'Choose a repeatable order of chords.'],
})
export type Wf2080 = typeof wf2080.defaults
export type Wf2080Settings = Wf2080 & { audioRoot: number }
export const toneKey = (id: ToneDial, n: ToneNumber) => `audioWf2080${id}${n}` as const
