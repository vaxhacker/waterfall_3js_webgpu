import { extendDials } from '@waterfallsim/sdk/parameters/dials'
import { machine } from '@waterfallsim/studio/scene/hardware'
import { configuredDials } from '@waterfallsim/studio/scene/configured-dials'
import echoDials from './config/inserts/echo.json'
import combDials from './config/inserts/comb.json'
import dubDials from './config/inserts/dub.json'

import { physicalHeads } from '@waterfallsim/studio/scene/tape-service-design'
import { echoReel, reelPresets } from '@waterfallsim/studio/scene/echo-reel-design'

export const echoModels = ['Space Echo · 201', 'Dub desk · Stereo', 'Worn tape · Mono'] as const
export const combVoices = ['Single', 'Open fifths', 'Minor ninth', 'Steel cluster'] as const
export const combChords = [[0], [0, 7, 12, 19, 24, 31], [0, 3, 7, 10, 14, 19], [0, 1, 6, 11, 16, 23]] as const
// One transport description for the serialized worklet and passive model previews.
// In motion(), the fast wobble has only 5.2% of the displacement. Differentiating
// with respect to phase gives it 17 × 0.052 = 0.884 of the slow wobble’s speed
// amplitude. Speed is what bends the pitch of a delayed tone.
export function echoTransport() {
  return {
    // 25 ms clears a complete 128-frame rewrite plus eight samples of
    // group delay even at 8 kHz. 4.4 s leaves room for transport motion.
    // The same conversion drives the arrival caption, the pad and the
    // worklet. A free delay stays fixed even if the recording speed moves.
    seconds: (inches: number, ips: number, freeMs?: number) =>
      Math.max(.025, Math.min(4.4, freeMs === undefined ? inches / ips : freeMs / 1000)),
    masks: [1, 2, 4, 6, 1, 2, 4, 3, 6, 5, 7, 0] as const,
    decks: [
      { treble: 7000, drive: 1.3, wow: .0013, mono: 0 },
      { treble: 16000, drive: 1, wow: .0006, mono: 0 },
      { treble: 3400, drive: 1.8, wow: .0028, mono: 1 },
    ] as const,
    motion: (phase: number) => Math.sin(phase) + .052 * Math.sin(17 * phase),
  }
}
export const transport = echoTransport()
export const echoMasks = transport.masks
// Bits 0, 1 and 2 select delays of one, two and three head intervals. A mask of 5
// leaves a gap in the first pass, though feedback can fill it on the next.
export const echoHeads = (i: number) => [1, 2, 3].filter(n => (echoMasks[i] ?? 0) & (1 << (n - 1)))
export const echoModes = echoMasks.map((_, i) => i < 11
  ? (i + 1) + ' · ' + echoHeads(i).join(' + ') + (i >= 4 ? ' + spring' : '')
  : 'Spring only')

// Shared by the panel and the serialized worklet. Times are for the first head.
export function echoTime(ms: number, clock: number, tempo: number, machine = 0) {
  // At 120 BPM a quarter lasts 500 ms. Dotted eighths use ¾ of that for the first
  // head, putting the other two at 750 and 1125 ms when all are active.
  const beats = [0, .25, 1 / 3, .5, .75, 1][Math.round(clock)]
  // Give the two short chorus lines their own free-running time range.
  // The beat clock overrides that multiplier in every circuit. Songs go down to 30 BPM.
  const step = beats ? beats * 60000 / Math.max(30, tempo) : ms
  // One sweep per eight clock steps, or eight free intervals.
  if (machine === 7) return step * 8
  // The third head plays after three steps, and the tape holds 4.6 s. A quarter
  // note stops at 1.5 s, its length at 40 BPM. All shorter steps reach 30 BPM.
  if (beats) return Math.min(1500, step)
  return machine === 5 ? ms / 2 : machine === 6 ? ms / 4 : ms
}
export const echo = extendDials(configuredDials<keyof typeof echoDials>(echoDials, [
  'audioEchoModel', 'audioEchoMode', 'audioEchoClock', 'audioEchoTime', 'audioEchoFeedback',
  'audioEchoDrive', 'audioEchoAge', 'audioEchoBass', 'audioEchoTreble', 'audioEchoCross',
  'audioEchoSpring', 'audioEchoDuck',
]), {
  audioEchoMachine: machine('audioEchoMachine', 'Delay circuit', 'Select the recording, playback and modulation circuit for the echo bank. In Free, Dimension D uses half the dial time and CE-2 a quarter. The panel shows the actual time. Age sets chorus depth. The six-stage phaser sweeps every eight steps. Depth moves up to two octaves, Drift adds a second sweep and Spread offsets the right channel. Feedback tops out at 88% internally.'),
  audioEchoPitch: [0, 'H3000 detune', -50, 50, .1, 'ct', 'Shift opposite ears up and down in H3000. Zero turns off both pitch shifters.'],
  audioEchoFlutter: [0, 'Flutter', 0, 100, 1, '%', 'Add fast speed variations to the selected delay circuit. Age sets slow motion on tape and chorus depth on the two bucket-brigade models.'],
})
export type EchoSettings = typeof echo.defaults
export type EchoKey = keyof EchoSettings

const base = echo.defaults
const patch = (edits: Partial<typeof base>) => ({ ...base, ...edits })
export const echoPresets = {
  ...Object.fromEntries(([
    ['RE-201 · Dub throw', 143, 8, 65, 49, 34, 0, 0, 28],
    ['SDE-3000 · Strata', 308, 0, 42, 14, 21, 48, 0, 12],
    ['SDD-3000 · Copper', 375, 0, 48, 62, 13, 22, 0, 8],
    ['H3000 · Twin shift', 25, 0, 9, 12, 4, 0, 9, 0],
    ['Dimension D · Wide', 33, 0, 0, 10, 53, 0, 0, 0],
    ['CE-2 · Liquid', 28, 0, 6, 27, 58, 0, 0, 0],
  ] as const).map(([name, time, mode, feedback, drive, age, cross, pitch, flutter], i) =>
    [name, patch({ audioEchoMachine: i + 1, audioEchoTime: time, audioEchoMode: mode, audioEchoClock: 0,
      audioEchoDrive: drive, audioEchoFeedback: feedback, audioEchoAge: age, audioEchoCross: cross,
      audioEchoPitch: pitch, audioEchoFlutter: flutter, audioEchoDuck: 0, audioEchoSpring: i ? 0 : 31 })])),
  'Desk · Three heads': base,
  'Desk · Offbeat': patch({ audioEchoMode: 2, audioEchoClock: 1, audioEchoCross: 100, audioEchoFeedback: 74 }),
  'Desk · Last word': patch({ audioEchoMode: 4, audioEchoClock: 4, audioEchoDuck: 92, audioEchoFeedback: 81, audioEchoSpring: 45 }),
  'Desk · Triplet drift': patch({ audioEchoMode: 9, audioEchoClock: 2, audioEchoFeedback: 86, audioEchoAge: 54, audioEchoTreble: 3300 }),
  '201 · Short slap': patch({ audioEchoModel: 0, audioEchoClock: 0, audioEchoTime: 94, audioEchoMode: 0, audioEchoFeedback: 16, audioEchoCross: 0 }),
  '201 · Sound system': patch({ audioEchoModel: 0, audioEchoMode: 8, audioEchoClock: 0, audioEchoTime: 143, audioEchoDrive: 55, audioEchoSpring: 41, audioEchoCross: 0 }),
  '201 · Spring tank': patch({ audioEchoModel: 0, audioEchoMode: 11, audioEchoSpring: 91 }),
  'Tape · Rust and flutter': patch({ audioEchoModel: 2, audioEchoAge: 89, audioEchoDrive: 67, audioEchoMode: 7, audioEchoFeedback: 79 }),
  'Tape · Slow reel': patch({ audioEchoModel: 2, audioEchoAge: 48, audioEchoClock: 0, audioEchoTime: 520, audioEchoMode: 6, audioEchoFeedback: 72, audioEchoSpring: 42 }),
}

export const comb = configuredDials(combDials, [
  'audioCombBypass', 'audioCombVoice', 'audioCombPitch', 'audioCombRing', 'audioCombDamp',
  'audioCombSpread', 'audioCombMix',
])
export const combPresets = {
  'Tin roof': [0, 69, 95, 0, 0],
  'Drainpipe': [0, 42, -97, 21, 5],
  'Minor rain': [2, 45, 98, 24, 18],
  'Scrapyard': [3, 39, 95, 4, 42],
  'Fifth wire': [1, 43, 97, 14, 12],
  'Steel skank': [0, 57, 96, 8, 30],
} as const

export const dubModels = ['Deep Space 1968', 'Space Machine 2', 'ME-201 · Space Echo'] as const
export const dub = configuredDials(dubDials, [
  'audioDubModel', 'audioDubBypass', 'audioDubCut', 'audioDubSize', 'audioDubDecay', 'audioDubCenter',
  'audioDubDrift', 'audioDubRegen', 'audioDubSwing', 'audioDubMix',
])
export const cloudPresets = {
  'Space dub · Radio return': [64, 68, 740, 53, 58, 37],
  'Deep space · 1968': [91, 86, 512, 94, 88, 19],
  'Airlock': [15, 35, 2580, 15, 38, 9],
  'Solar flare': [56, 83, 3100, 82, 75, 67],
  'Low orbit': [77, 72, 220, 36, 53, 90],
  'Last transmission': [100, 93, 1120, 47, 96, 23],
} as const
export const spaceLabels = { Comb: 'Comb filter', SPACEDUB: 'SPACEDUB' } as const
export type SpaceEffect = keyof typeof spaceLabels
export const spaceNames = Object.keys(spaceLabels) as SpaceEffect[]
export const isSpace = (id: string): id is SpaceEffect => Object.hasOwn(spaceLabels, id)
export const spaceDefaults = { ...echo.defaults, ...comb.defaults, ...dub.defaults, ...echoReel.defaults, ...physicalHeads.defaults }
export type SpaceKey = keyof typeof spaceDefaults
export const dubDefaults = { ...dub.defaults, ...echo.defaults, ...echoReel.defaults, ...physicalHeads.defaults }
export const spaceFields = {
  Comb: Object.keys(comb.defaults) as (keyof typeof comb.defaults)[],
  SPACEDUB: Object.keys(dubDefaults) as (keyof typeof dubDefaults)[],
}
export const spacePower = { Comb: 'audioCombBypass', SPACEDUB: 'audioDubBypass' } as const
export const spaceMix = { Comb: 'audioCombMix', SPACEDUB: 'audioDubMix' } as const
export const spaceControls = { ...echo.controls, ...comb.controls, ...dub.controls, ...echoReel.controls, ...physicalHeads.controls }
export const spaceAdvice = { ...echo.advice, ...comb.advice, ...dub.advice, ...echoReel.advice, ...physicalHeads.advice }
export type SpaceFrame = typeof dubDefaults & {
  audioTempo: number
  /** Run the delay circuits at four times the host rate, or twice from 80 kHz up. High
   * notes then fold no false tones. The kernel reads it once, from its first frame. */
  extraOversampling?: boolean
}
// New modulation patches leave the strip mix and the input gate alone.
const movement = (edits: Partial<SpaceFrame>) => ({
  audioDubModel: 2, ...echo.defaults, ...echoReel.defaults, ...physicalHeads.defaults,
  audioEchoMachine: 7, audioEchoMode: 0, audioEchoClock: 0, audioEchoTime: 250,
  audioEchoAge: 60, audioEchoFeedback: 0, audioEchoCross: 50, audioEchoSpring: 0, audioEchoDuck: 0,
  ...edits,
})
export const spacePresets = {
  Comb: Object.fromEntries(Object.entries(combPresets).map(([label, [audioCombVoice, audioCombPitch, audioCombRing, audioCombDamp, audioCombSpread]]) =>
    [label, { audioCombVoice, audioCombPitch, audioCombRing, audioCombDamp, audioCombSpread }])),
  SPACEDUB: {
    ...Object.fromEntries(Object.entries(cloudPresets).map(([label, [audioDubSize, audioDubDecay, audioDubCenter, audioDubDrift, audioDubRegen, audioDubSwing]]) =>
      [label, { audioDubModel: 0, audioDubSize, audioDubDecay, audioDubCenter, audioDubDrift, audioDubRegen, audioDubSwing }])),
    'Machine · Night flight': { audioDubModel: 1, audioDubSize: 87, audioDubDecay: 90, audioDubCenter: 330, audioDubDrift: 19, audioDubRegen: 53, audioDubSwing: 39 },
    'Machine · Ion wake': { audioDubModel: 1, audioDubSize: 46, audioDubDecay: 76, audioDubCenter: 990, audioDubDrift: 72, audioDubRegen: 58, audioDubSwing: 61 },
    'Machine · All engines': { audioDubModel: 1, audioDubSize: 78, audioDubDecay: 95, audioDubCenter: 180, audioDubDrift: 43, audioDubRegen: 83, audioDubSwing: 75 },
    ...Object.fromEntries(Object.entries({ ...echoPresets, ...reelPresets }).map(([label, patch]) =>
      [label, { audioDubModel: 2, ...echo.defaults, ...echoReel.defaults, ...physicalHeads.defaults, ...patch }])),
    'Blue stairwell': { audioDubModel: 0, audioDubSize: 33, audioDubDecay: 43, audioDubCenter: 1320, audioDubDrift: 9, audioDubRegen: 9, audioDubSwing: 14 },
    'Machine · Far beacon': { audioDubModel: 1, audioDubSize: 71, audioDubDecay: 66, audioDubCenter: 490, audioDubDrift: 28, audioDubRegen: 6, audioDubSwing: 46 },
    'Phaser · Slow crossing': movement({ audioDubCenter: 467, audioEchoFlutter: 27 }),
    'Phaser · Lockstep': movement({ audioDubCenter: 860, audioEchoClock: 1, audioEchoAge: 43,
      audioEchoFeedback: 46, audioEchoCross: 0 }),
    'Phaser · Low tide': movement({ audioDubCenter: 275, audioEchoTime: 690, audioEchoAge: 76,
      audioEchoFeedback: 24, audioEchoFlutter: 42, audioEchoCross: 89 }),
    'Ribbon pair': movement({ audioEchoMachine: 5, audioEchoTime: 31, audioEchoAge: 34, audioEchoDrive: 3,
      audioEchoCross: 0 }),
  } as Record<string, Partial<SpaceFrame>>,
}
