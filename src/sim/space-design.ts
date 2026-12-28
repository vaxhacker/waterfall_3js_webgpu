import { defineDials } from './dials'

import { physicalHeads } from './tape-service-design'
import { echoReel, reelPresets } from './echo-reel-design'

export const echoModels = ['Space Echo · 201', 'Dub desk · Stereo', 'Worn tape · Mono'] as const
export const combVoices = ['Single', 'Open fifths', 'Minor ninth', 'Steel cluster'] as const
export const combChords = [[0], [0, 7, 12, 19, 24, 31], [0, 3, 7, 10, 14, 19], [0, 1, 6, 11, 16, 23]] as const
export const echoClocks = ['Free', '1/16', '1/8 triplet', '1/8', 'Dotted 1/8', '1/4'] as const
// One transport description for the serialized worklet and passive model previews.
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
export const echoHeads = (i: number) => [1, 2, 3].filter(n => (echoMasks[i] ?? 0) & (1 << (n - 1)))
export const echoModes = echoMasks.map((_, i) => i < 11
  ? (i + 1) + ' · ' + echoHeads(i).join(' + ') + (i >= 4 ? ' + spring' : '')
  : 'Spring only')

// Shared by the panel and the serialized worklet. Times are for the first head.
export function echoTime(ms: number, clock: number, tempo: number) {
  const beats = [0, .25, 1 / 3, .5, .75, 1][Math.round(clock)]
  return beats ? beats * 60000 / Math.max(40, tempo) : ms
}
export const echo = defineDials({
  audioEchoModel: [1, 'Vintage emulation', 0, 2, 1, '', 'Choose the tape bandwidth, saturation, drift and stereo routing.'],
  audioEchoMode: [10, 'Playback heads', 0, 11, 1, '', 'Choose one of twelve tape and spring routings.'],
  audioEchoClock: [1, 'Head clock', 0, 5, 1, '', 'Follow the scene tempo or choose Free to set head one in milliseconds.'],
  audioEchoTime: [185, 'Free time', 25, 750, 1, 'ms', 'In Free, drag to bend tape pitch. Heads two and three follow at double and triple time.'],
  audioEchoFeedback: [63, 'Feedback', 0, 108, 1, '%', 'Recycle the head mix. Above unity the tape can swell into saturation. Cut to zero to unwind.'],
  audioEchoDrive: [31, 'Drive', 0, 100, 1, '%', 'Push the record amplifier harder on every trip around the tape.'],
  audioEchoAge: [22, 'Age', 0, 100, 1, '%', 'Wear down the treble and increase slow wow and fast flutter.'],
  audioEchoBass: [95, 'Low cut', 20, 900, 1, 'Hz', 'Keep low notes out of the feedback path.'],
  audioEchoTreble: [5300, 'High cut', 400, 16000, 1, 'Hz', 'Roll the top off each successive echo.'],
  audioEchoCross: [73, 'Crossfeed', 0, 100, 1, '%', 'Send repeats to the opposite side. Mono tape sums both sides.'],
  audioEchoSpring: [24, 'Spring', 0, 100, 1, '%', 'Blend in the parallel dispersive spring tank on modes 5 through 12.'],
  audioEchoDuck: [14, 'Duck', 0, 100, 1, '%', 'Dip the wet return while the dry voice is present.'],
})
export type EchoSettings = typeof echo.defaults
export type EchoKey = keyof EchoSettings

const base = echo.defaults
const patch = (edits: Partial<typeof base>) => ({ ...base, ...edits })
export const echoPresets = {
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

export const comb = defineDials({
  audioCombBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original signal.'],
  audioCombVoice: [0, 'Voicing', 0, 3, 1, '', 'Play one tuned delay or six parallel resonators.'],
  audioCombPitch: [57, 'Note', 24, 96, 1, 'MIDI', 'Tune the feedback period. A4 is MIDI 69.'],
  audioCombRing: [92, 'Resonance', -99, 99, 1, '%', 'Negative feedback moves the peaks to odd multiples of half the tuned frequency.'],
  audioCombDamp: [12, 'Damping', 0, 100, 1, '%', 'Absorb higher harmonics inside each resonator.'],
  audioCombSpread: [22, 'Spread', 0, 100, 1, 'ct', 'Detune the left and right banks in opposite directions.'],
  audioCombMix: [39, 'Mix', 0, 100, 1, '%', 'Blend the resonators with the dry signal.'],
})
export const combPresets = {
  'Tin roof': [0, 69, 95, 0, 0],
  'Drainpipe': [0, 42, -97, 21, 5],
  'Minor rain': [2, 45, 98, 24, 18],
  'Scrapyard': [3, 39, 95, 4, 42],
  'Fifth wire': [1, 43, 97, 14, 12],
  'Steel skank': [0, 57, 96, 8, 30],
} as const

export const dubModels = ['Deep Space 1968', 'Space Machine 2', 'ME-201 · Space Echo'] as const
export const dub = defineDials({
  audioDubModel: [0, 'Emulation', 0, 2, 1, '', 'Choose a self-regulating reverb, a signal-driven drone or a three-head tape echo.'],
  audioDubBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and retire the cloud.'],
  audioDubCut: [0, 'Input cut', 0, 1, 1, '', 'Close the entrance and let the space sing. Open briefly to throw a phrase.'],
  audioDubSize: [64, 'Size', 0, 100, 1, '%', 'Stretch four diffuse paths together. Moving Size bends the stored sound.'],
  audioDubDecay: [68, 'Decay', 0, 100, 1, '%', 'Lengthen the internal reverb tail.'],
  audioDubCenter: [740, 'Band centre', 90, 6500, 1, 'Hz', 'Tune the band that returns to the reverb.'],
  audioDubDrift: [53, 'Drift', 0, 100, 1, '%', 'Let the return filter wander around its centre.'],
  audioDubRegen: [58, 'Regenerate', 0, 100, 1, '%', 'Feed the filtered field back through the room. The level follower reins in loud swells.'],
  audioDubSwing: [37, 'Orbit', 0, 100, 1, '%', 'Rotate the diffuse tail between speakers.'],
  audioDubMix: [36, 'Mix', 0, 100, 1, '%', 'Blend the dry signal with the sound of the chamber.'],
})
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
export type SpaceFrame = typeof dubDefaults & { audioTempo: number }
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
  } as Record<string, Partial<SpaceFrame>>,
}
