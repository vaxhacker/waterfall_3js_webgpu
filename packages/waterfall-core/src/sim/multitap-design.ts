import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const tapNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] as const
export type TapNumber = typeof tapNumbers[number]
export const tapFields = ['Level', 'Pan', 'Spacing', 'Feedback', 'Tone', 'Timing'] as const
export type TapField = typeof tapFields[number]
export const tapKey = (n: TapNumber, field: TapField) => `audioReturnEchoTap${n}${field}` as const
export type TapKey = ReturnType<typeof tapKey>

export const gridBeats = [1 / 8, 1 / 6, 1 / 4] as const
export const tapGrids = gridBeats.map(beat => `${1 / beat} per beat`)
const clock = {
  audioReturnEchoGrid: [2, 'Return A · Multitap grid', 0, tapGrids.length - 1, 1, '',
    'Set the interval between the 16 taps at the scene tempo. For triplets, choose six pulses per beat.'],
  audioReturnEchoSwing: [0, 'Return A · Multitap swing', 0, 50, 0.1, '%',
    'Delay odd taps by this share of a step. Even taps, repeat spacing and the scene swing stay put.'],
  audioReturnEchoRegen: [50, 'Return A · Multitap feedback', 0, 85, 0.1, '%',
    'Scale each tap’s feedback. Long loops are capped for a 60 dB drop within 12 seconds of repeats.'],
  audioReturnEchoLoopTone: [0, 'Return A · Multitap tone position', 0, 2, 1, '',
    'Output only filters each tap once. Each pass recirculates that tap’s filtered sound so later repeats lose more treble. Set Tone below 18 kHz to hear it. Tape adds head motion, treble loss and a soft record limit on every pass.'],
  audioReturnEchoPingPong: [0, 'Return A · Multitap ping-pong', 0, 1, 1, '',
    'Swap ears on successive repeats. Pan a repeating tap off center to hear the bounce with a mono source.'],
  audioReturnEchoStereo: [0, 'Return A · Multitap pan mode', 0, 1, 1, '',
    'Fold blends both inputs toward mono as you pan. Balance keeps them separate and fades the opposite side. Ping-pong still swaps repeats.'],
} as const

type Line = Partial<Record<TapField, number>>
type Pattern = Partial<Record<TapNumber, Line>>
const skipping: Pattern = {
  3: { Level: 70.8, Pan: -25, Spacing: 4, Feedback: 100 },
  6: { Level: 50.1, Pan: 25, Spacing: 2, Feedback: 50 },
  10: { Level: 35.5 },
  15: { Level: 25.1, Pan: 40 },
}

const line = {
  Level: [0, 0, 100, 0.1, '%', 'Set this echo’s output. Zero silences the tap.'],
  Pan: [0, -100, 100, 1, '%', 'Place the first arrival from left to right. Center preserves stereo.'],
  Spacing: [4, 1, 8, 1, '×', 'Count grid steps between repeats. The first arrival stays put.'],
  Feedback: [0, 0, 100, 0.1, '%', 'Multiply by the shared feedback to set the repeat level. Zero plays once.'],
  Tone: [18000, 400, 18000, 10, 'Hz', 'Soften this tap with a low pass. Use Each pass to darken successive echoes. 18 kHz opens the filter fully.'],
  Timing: [0, -20, 20, 0.1, '%', 'Shift the first arrival earlier or later by this share of one step.'],
} as const

type Dial = Parameters<typeof defineDials>[0][string]
const taps = {} as Record<TapKey, Dial>
for (const n of tapNumbers) {
  for (const field of tapFields) {
    const [neutral, min, max, step, unit, help] = line[field]
    taps[tapKey(n, field)] = [skipping[n]?.[field] ?? neutral, `Return A · Tap ${n} ${field.toLowerCase()}`,
      min, max, step, unit, `Multitap ${n}. ${help}`]
  }
}

export const multitap = defineDials({ ...clock, ...taps })
export type MultitapDesign = typeof multitap.defaults
export type TapFrame = MultitapDesign & { audioTempo: number }
export const tapKeys = Object.keys(multitap.defaults) as (keyof MultitapDesign)[]
export const hasTaps = (s: MultitapDesign) => tapNumbers.some(n => s[tapKey(n, 'Level')] > 0)
export const gridSeconds = (s: TapFrame) => 60 * (gridBeats[Math.round(s.audioReturnEchoGrid)] ?? 0.25) / s.audioTempo

/** The editor and the worklet use the same read positions and loop gain.
 * Offbeats fall on odd taps because there is no tap on the dry strike. */
export function tapTiming(s: TapFrame, n: TapNumber) {
  const grid = gridSeconds(s)
  const swing = n % 2 ? s.audioReturnEchoSwing : 0
  const first = grid * (n + (swing + s[tapKey(n, 'Timing')]) / 100)
  const period = grid * Math.round(s[tapKey(n, 'Spacing')])
  const amount = s.audioReturnEchoRegen * s[tapKey(n, 'Feedback')] / 10000
  // With a period T in seconds, (10^(−T/4))^(12/T) = .001, a 60 dB drop in 12
  // seconds. At 120 BPM a sixteenth note times eight gives T = 1 s, so a request
  // for 85% returns .5623 per trip (−5 dB).
  const feedback = Math.min(amount, 0.85, 10 ** (-period / 4))
  return { first, period, feedback, limited: feedback < amount }
}

function pattern(name: string, description: string, settings: Partial<Pick<MultitapDesign, keyof typeof clock>>,
  voices: Pattern) {
  const patch = { ...multitap.defaults, ...settings, audioReturnEchoMode: 1 }
  for (const n of tapNumbers) {
    for (const field of tapFields) patch[tapKey(n, field)] = voices[n]?.[field] ?? line[field][0]
  }
  return { name, description, group: 'Multitap · 16 lines', patch }
}

export const tapPresets = [
  pattern('Skipping stones', 'Four staggered splashes. The first two have their own repeating loops.', {}, skipping),
  pattern('Bank to bank', 'Two voices take turns crossing the gorge. Try a short bell strike.', {
    audioReturnEchoPingPong: 1, audioReturnEchoRegen: 72,
  }, {
    2: { Level: 56, Pan: -96, Spacing: 4, Feedback: 94, Tone: 7600 },
    5: { Level: 38, Pan: 79, Spacing: 6, Feedback: 73, Tone: 3200 },
  }),
  pattern('Rill shuffle', 'A loping beat with bright offbeats and darker answers.', {
    audioReturnEchoSwing: 31, audioReturnEchoRegen: 42,
  }, {
    1: { Level: 38, Pan: -24, Tone: 5100 },
    3: { Level: 55, Pan: 56, Spacing: 4, Feedback: 87 },
    4: { Level: 29, Pan: -54, Timing: -9, Tone: 2800 },
    7: { Level: 45, Pan: -72, Spacing: 8, Feedback: 50, Tone: 3100 },
    10: { Level: 19, Pan: 25, Timing: 13, Tone: 2100 },
    12: { Level: 21, Pan: 45, Tone: 1400 },
    15: { Level: 18, Pan: -18, Tone: 960 },
  }),
  pattern('Triplet rain', 'A quick spray spreads outward then folds back into the center.', {
    audioReturnEchoGrid: 1, audioReturnEchoRegen: 53,
  }, {
    1: { Level: 59, Pan: -16 },
    2: { Level: 32, Pan: 42 },
    3: { Level: 21, Pan: -68, Spacing: 3, Feedback: 81 },
    5: { Level: 29, Pan: 93, Spacing: 6, Feedback: 62, Tone: 2600 },
    8: { Level: 28, Pan: -84, Tone: 2700 },
    9: { Level: 19, Pan: 56, Tone: 4100 },
    12: { Level: 14, Pan: -31, Tone: 2200 },
    16: { Level: 19, Tone: 6600 },
  }),
  pattern('Reverse tide', 'Sixteen close taps swell from the left. The final strike answers on the right.',
    { audioReturnEchoGrid: 0 },
    Object.fromEntries(tapNumbers.map(n => [n, {
      Level: 3 + Math.round(n ** 2 / 8), Pan: -90 + n * 11, Tone: 500 + n * 500,
      Feedback: n === 16 ? 85 : 0,
    }]))),
  pattern('Worn cartridge', 'A short slap and a long, off-center reply. The heads drift and the repeats darken.', {
    audioReturnEchoGrid: 0, audioReturnEchoLoopTone: 2, audioReturnEchoRegen: 68,
  }, {
    1: { Level: 47, Pan: -21, Tone: 6100 },
    3: { Level: 61, Pan: 42, Spacing: 5, Feedback: 92, Tone: 4800 },
    8: { Level: 24, Pan: -51, Timing: -13, Spacing: 3, Feedback: 58, Tone: 2500 },
  }),
  pattern('Lantern dub', 'Two triplet loops cross the banks. Let the first loop ring under the second.', {
    audioReturnEchoGrid: 1, audioReturnEchoLoopTone: 2, audioReturnEchoRegen: 80, audioReturnEchoPingPong: 1,
  }, {
    4: { Level: 67, Pan: -84, Spacing: 6, Feedback: 100, Tone: 5200 },
    9: { Level: 46, Pan: 91, Timing: 8, Spacing: 4, Feedback: 79, Tone: 2900 },
  }),
  pattern('Single tap', 'Start with one unfiltered echo, then draw a rhythm.', {}, { 1: { Level: 70 } }),
  pattern('Split current', 'The left input answers on the last sixteenth of the beat. The right lands on the next beat.', {
    audioReturnEchoStereo: 1, audioReturnEchoRegen: 44,
  }, {
    3: { Level: 56, Pan: -100, Feedback: 80 },
    4: { Level: 56, Pan: 100, Feedback: 80 },
  }),
  pattern('Glass steps', 'Short right and left reflections lead into a softer pair that darkens on each pass.', {
    audioReturnEchoStereo: 1, audioReturnEchoGrid: 0, audioReturnEchoLoopTone: 1, audioReturnEchoRegen: 48,
  }, {
    1: { Level: 52, Pan: 100 },
    2: { Level: 52, Pan: -100 },
    5: { Level: 32, Pan: 100, Spacing: 6, Feedback: 75, Tone: 5800 },
    7: { Level: 32, Pan: -100, Spacing: 6, Feedback: 75, Tone: 5800 },
  }),
]

/** One centered impulse, before tap tone and output protection. Keep all
 * rows so overlapping echoes are still selectable. Beats are quarters. */
export function echoRoll(s: TapFrame, beats: number) {
  const beat = 60/s.audioTempo
  return tapNumbers.flatMap(n => {
    const { first, period, feedback } = tapTiming(s,n)
    let level = s[tapKey(n,'Level')]/100
    if (!level) return []
    let pan = s[tapKey(n,'Pan')]/100
    const marks = []
    for (let i=0; i<128 && level>=.001; i++) {
      const at = (first+i*period)/beat
      if (at>beats+1e-8) break
      marks.push({ at, level, pan })
      level *= feedback
      if (s.audioReturnEchoPingPong>=.5) pan = -pan
    }
    return [{n,marks}]
  })
}

/** Two strikes set one repeat interval. The delay memory covers eight
 * grid steps. Reject out-of-range gestures instead of changing tempo. */
export function tappedSpacing(s: TapFrame, elapsedMs: number) {
  const steps = Math.round(elapsedMs / (1000 * gridSeconds(s)))
  return steps >= 1 && steps <= 8 ? steps : undefined
}

/** Tap quarter notes. A long pause begins a new phrase. Median gaps
 * reject an accidental early hit without moving the rest of the scene. */
export function tappedTempo(times: number[], now: number) {
  const gap = now - (times.at(-1) ?? -Infinity)
  if (gap > 1550) times.length = 0
  if (gap < 250) return
  times.push(now)
  if (times.length > 7) times.shift()
  if (times.length < 3) return
  const gaps = times.slice(1).map((t,i)=>t-times[i]!).sort((a,b)=>a-b)
  const mid = gaps.length/2
  const bpm = Math.round(120000/(gaps[Math.floor(mid)]!+gaps[Math.ceil(mid)-1]!))
  if (bpm>=40 && bpm<=200) return bpm
}
