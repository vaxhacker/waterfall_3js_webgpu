import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { multitap, tapPresets } from '@waterfallsim/studio/scene/multitap-design'
import type { TapeReturn } from '@waterfallsim/studio/scene/tape-design'

const shared = defineDials({
  audioReturnEchoBypass: [0, 'Return A · Echo bypass', 0, 1, 1, '',
    'Skip the repeats. Other active processors can still return sound. A fully bypassed return is silent.'],
  audioReturnEchoMode: [0, 'Return A · Echo mode', 0, 1, 1, '',
    'Choose the stereo delay or draw a 16-tap rhythm. Each mode keeps its own settings. Open a source send to A to hear it.'],
})
export const stereoEcho = defineDials({
  audioReturnEchoBeats: [6, 'Return A · Echo 32nd notes', 0, 16, 1, '×',
    'Set the gap between echoes. Eight ticks make one beat. Offset only keeps just the millisecond offset.'],
  audioReturnEchoMs: [0, 'Return A · Echo offset', 0, 1000, 1, 'ms',
    'Add milliseconds to the beat time. The shortest total delay is 20 ms.'],
  audioReturnEchoFeedback: [46, 'Return A · Echo feedback', 0, 88, 0.1, '%',
    'Feed part of each filtered repeat back into the delay. Zero gives a single echo.'],
  audioReturnEchoCross: [72, 'Return A · Echo bounce', 0, 100, 1, '%',
    'Start the echo toward the left and send each repeat across the stereo field. Zero keeps both sides independent.'],
  audioReturnEchoLowCut: [110, 'Return A · Echo low cut', 0, 1200, 1, 'Hz',
    'Reduce rumble on each repeat. Zero leaves the bass intact.'],
  audioReturnEchoHighCut: [5100, 'Return A · Echo high cut', 400, 18000, 10, 'Hz',
    'Soften the first echo and lose more brightness on each repeat.'],
})

export const returnEcho = {
  defaults: { ...shared.defaults, ...stereoEcho.defaults, ...multitap.defaults },
  controls: { ...shared.controls, ...stereoEcho.controls, ...multitap.controls },
  advice: { ...shared.advice, ...stereoEcho.advice, ...multitap.advice },
}

export const returnReverb = defineDials({
  audioReturnReverbBypass: [0, 'Return B · Reverb bypass', 0, 1, 1, '',
    'Skip reverb on Return B. Other active processors can still return sound.'],
})

// The original audioTapeABypass and audioTapeBBypass switches belong to EQ.
export const returnHeads = defineDials({
  audioTapeAHeadBypass: [0, 'Return A · Tape bypass', 0, 1, 1, '',
    'Skip the tape on Return A. Keep Echo, EQ and compression.'],
  audioTapeBHeadBypass: [1, 'Return B · Tape bypass', 0, 1, 1, '',
    'Skip the tape on Return B. Keep Reverb, EQ and compression.'],
})

export type EchoDesign = typeof returnEcho.defaults
export type ReturnDesign = EchoDesign & typeof returnReverb.defaults & typeof returnHeads.defaults

export function resetReturn(id: TapeReturn) {
  return id === 'TapeA'
    ? { ...returnEcho.defaults, audioTapeAHeadBypass: returnHeads.defaults.audioTapeAHeadBypass }
    : { ...returnReverb.defaults, audioTapeBHeadBypass: returnHeads.defaults.audioTapeBHeadBypass }
}

// Eight 32nds fit in a quarter. Each lasts (60/8)/BPM seconds. Six at 120 BPM plus
// 10 ms gives 385 ms. The 20 ms floor applies once to the sum.
export const echoTime = (s: EchoDesign & { audioTempo: number }) =>
  Math.max(0.02, s.audioReturnEchoMs / 1000 + 7.5 * s.audioReturnEchoBeats / s.audioTempo)

// Presets recall exactly one mode. Neither bank changes Echo power,
// the other mode’s timing or settings elsewhere in the mixer.
function program(name: string, description: string, values: Partial<typeof stereoEcho.defaults>) {
  return { name, description, group: 'Stereo', patch: { ...stereoEcho.defaults, ...values, audioReturnEchoMode: 0 } }
}
export const echoPresets = [
  program('Dotted bounce', 'Six 32nd notes with a soft stereo bounce.', {}),
  program('Slapback', 'One short, bright repeat, independent of tempo.', {
    audioReturnEchoBeats: 0, audioReturnEchoMs: 86, audioReturnEchoFeedback: 0,
    audioReturnEchoCross: 0, audioReturnEchoHighCut: 9400,
  }),
  program('Ping pong', 'Alternate left and right at eighth-note intervals.', {
    audioReturnEchoBeats: 4, audioReturnEchoFeedback: 67, audioReturnEchoCross: 100,
    audioReturnEchoHighCut: 8800, audioReturnEchoLowCut: 180,
  }),
  program('Deep dub', 'Quarter-note repeats with a dark, narrow tone.', {
    audioReturnEchoBeats: 8, audioReturnEchoFeedback: 76, audioReturnEchoCross: 16,
    audioReturnEchoHighCut: 1950, audioReturnEchoLowCut: 260,
  }),
  program('Late reflections', 'A long, off-grid answer that fades into the room.', {
    audioReturnEchoBeats: 12, audioReturnEchoMs: 37, audioReturnEchoFeedback: 53,
    audioReturnEchoCross: 48, audioReturnEchoLowCut: 350, audioReturnEchoHighCut: 3800,
  }),
  ...tapPresets,
]
