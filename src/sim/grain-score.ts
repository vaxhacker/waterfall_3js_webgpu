import { defineDials } from '@waterfallsim/sdk/parameters/dials'

// The figures are indexed by saved scenes. Intervals are semitones above
// Transpose. A rest leaves the previous window and room tail to decay.
export const grainFigures: readonly { name: string; steps: readonly (number | null)[] }[] = [
  { name: 'Estuary', steps: [0, 7, 2, 9, 4, 7, -5, 2, 0, 4, 12, 9, 7, 2, -3, 4] },
  { name: 'Cut glass', steps: [7, null, -12, 10, null, -5, 2, null, 0, 12, null, null, -7, null, 3] },
  { name: 'Ripple canon', steps: [0, 7, 4, 2, 9, 7, 12, null, 11, 7, 4, 9, 2, 0, -5, null] },
  { name: 'Night ferry', steps: [-12, 0, 7, null, -2, 3, 0, -5, 10, null, 5, 3] },
  // Let a dotted echo fill the rests. The answering phrase clips three
  // steps off the end, shifting its downbeat against the drum pattern.
  { name: 'Rain line', steps: [null, 0, 7, null, 2, null, null, -5, 3, 2, null, 10, null, 7, null, null] },
  { name: 'Red thread', steps: [0, null, 7, 2, null, 3, 10, null, -2, -5, null, 2, 7] },
]

export const grainDials = defineDials({
  audioGrainLive: [
    0, 'Live waterfall', 0, 100, 1, '%',
    'Crossfade from the recording to the Falls strip before its fader. Zero releases the live buffer. No external input.',
  ],
  audioGrainFreeze: [
    0, 'Freeze capture', 0, 1, 1, '',
    'Hold the captured water at one. Return to zero to record again. A fresh scene first fills its history.',
  ],
  audioGrainHistory: [
    4000, 'Capture history', 100, 4000, 10, 'ms',
    'Read this much water back from the latest sample. Short windows can trim long grains or high notes.',
  ],
  audioGrainRise: [
    50, 'Grain attack', 5, 95, 1, '%',
    'Divide the sloping part of each window between attack and release. Low values pluck. High values swell.',
  ],
  audioGrainHold: [
    0, 'Grain plateau', 0, 80, 1, '%',
    'Keep the grain at full strength through the middle of the window. Zero with 50% attack gives a Hann window.',
  ],
  audioGrainQ: [
    18, 'Grain Q', 6, 72, 0.1, '',
    'Narrow the band of each tuned grain. High values bring out a clearer pitch in long windows.',
  ],
  audioGrainBurst: [
    0, 'Burst mix', 0, 100, 1, '%',
    'Crossfade from a scattered cloud to repeating pitched bursts on the straight sixteenth clock. Try Reverse grains at 100%.',
  ],
  audioGrainFigure: [
    0, 'Burst figure', 0, grainFigures.length - 1, 1, '',
    'Choose the pitches and rests of the bursts. Transpose moves the entire line. Tuned grains ring relative to Root pitch.',
  ],
  audioGrainStride: [
    2, 'Steps per burst', 1, 8, 1, '',
    'Sixteenth notes between figure steps. Four gives one step per beat of Audio tempo.',
  ],
  audioGrainRoll: [
    1, 'Grains per burst', 1, 3, 1, '',
    'Play up to three progressively softer grains within the opening sixteenth of each note.',
  ],
})

export type GrainScore = typeof grainDials.defaults & { audioGrainSize: number; audioTempo: number; audioPitch: number }
/** Controls the burst and pitch followers read before playing their targets. */
export const grainSignalFields = [
  'audioTempo', 'audioPitch', 'audioGrainSize', 'audioGrainHistory', 'audioGrainLive',
  'audioGrainRise', 'audioGrainHold', 'audioGrainFigure', 'audioGrainStride', 'audioGrainRoll',
] satisfies (keyof GrainScore)[]

export const grainRate = (s: GrainScore, interval = 0) =>
  2 ** (Math.min(24, Math.max(-24, s.audioPitch + interval)) / 12)
// A 300 ms history read an octave up lasts 150 ms. For a 500 ms grain with 50%
// rise and zero hold the live window peaks at 75 ms while the file window peaks at
// 250 ms.
export const liveDuration = (s: GrainScore, interval = 0) =>
  Math.min(s.audioGrainSize, s.audioGrainHistory / grainRate(s, interval))
export const grainFigure = (s: GrainScore) => grainFigures[Math.round(s.audioGrainFigure)]!
export const grainLanes = [
  {
    id: 22,
    name: 'Grain burst',
    tip: 'Follow the attack, plateau and release of the pitched bursts in Mixer → Water.',
  },
  {
    id: 23,
    name: 'Grain pitch',
    tip: 'Map the intervals of the Water figure from low to high. Rests close the signal.',
  },
] as const
export type GrainLane = (typeof grainLanes)[number]['id']
export const grainSource = (id: number) => grainLanes[id - grainLanes[0].id]

/** Evaluate the same raised cosine on both sides of a movable plateau.
 * The live player uses a lookup table for the audio-rate version. */
export function grainWindow(s: GrainScore, phase: number) {
  if (phase <= 0 || phase >= 1) return 0
  const slopes = 1 - s.audioGrainHold / 100
  const rise = s.audioGrainRise / 100
  const u = Math.min(phase / rise, (1 - phase) / (1 - rise)) / slopes
  return u >= 1 ? 1 : Math.sin((Math.PI * u) / 2) ** 2
}

function interval(s: GrainScore, tick: number) {
  const { steps } = grainFigure(s)
  return steps[Math.floor(tick / Math.round(s.audioGrainStride)) % steps.length]
}

export function grainRoll(s: GrainScore, play: (fraction: number, level: number) => void) {
  const count = Math.round(s.audioGrainRoll)
  for (let i = 0; i < count; i++) play(i / count, 0.7 ** i)
}

/** Visit one interval of the existing straight sixteenth-note clock. */
export function grainNotes(s: GrainScore, tick: number, play: (fraction: number, pitch: number, level: number) => void) {
  if (tick % Math.round(s.audioGrainStride)) return
  const pitch = interval(s, tick)
  if (pitch == null) return
  grainRoll(s, (fraction, level) => play(fraction, pitch, level))
}

// Follow the score even in a muted simulation or a picture-only export.
// At 200 BPM the longest window spans eight ticks, plus the final roll.
export function grainSignal(s: GrainScore, tick: number, lane: number) {
  if (tick < 0) return 0
  if (lane === grainLanes[1].id) {
    const pitch = interval(s, tick)
    return pitch == null ? 0 : (pitch + 12) / 24
  }
  const stride = Math.round(s.audioGrainStride)
  // A sixteenth lasts 60000/(4 × BPM) ms. Count back one extra tick because a roll
  // can start partway through its tick. At 200 BPM a 600 ms grain from the third
  // tap at tick ⅔ lasts until tick 8⅔.
  const duration = s.audioGrainSize * s.audioTempo / 15000
  let peak = 0
  for (let i = Math.floor(tick / stride) * stride; i >= 0 && tick - i < 1 + duration; i -= stride) {
    grainNotes(s, i, (fraction, pitch, level) => {
      const age = (tick - i - fraction) * 15000 / s.audioTempo
      const field = grainWindow(s, age / s.audioGrainSize)
      const water = s.audioGrainLive ? grainWindow(s, age / liveDuration(s, pitch)) : field
      // The lane follows the strongest window. Two overlapping peaks at .7 each
      // still give .7. The field/live blend happens separately for each tap.
      peak = Math.max(peak, level * (field + (water - field) * s.audioGrainLive / 100))
    })
  }
  return peak
}
