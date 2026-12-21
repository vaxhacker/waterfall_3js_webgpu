import { defineDials } from './dials'

export const blkhole = defineDials({
  audioHolePre: [280, 'Predelay', 0, 16000, 1, 'ms',
    'Wait up to 16 seconds before sending the incoming sound into the cloud. The note pads excite it immediately.'],
  audioHoleDecay: [46, 'Decay', 1, 240, 0.1, 's',
    'Time for the low frequencies in the tail to fall by 60 dB. Hold suspends the decay and closes the input.'],
  audioHoleLight: [94, 'Brilliance', 0, 100, 1, '%',
    'Keep high frequencies circulating. Turn down to let the top fade earlier than the bass.'],
  audioHoleSpin: [38, 'Orbit', 0, 100, 1, '%',
    'Rotate the returning reflections through the stereo field. Zero keeps the reflections stationary.'],
  audioHoleWidth: [114, 'Width', 0, 160, 1, '%',
    'Adjust the stereo difference of the wet signal. Zero folds the cloud to the centre.'],
  audioHoleRoot: [50, 'Root', 24, 84, 1, 'MIDI',
    'Tune the resonators and the five note pads together. MIDI 60 is middle C.'],
  audioHoleSing: [31, 'Resonance', 0, 100, 1, '%',
    'Feed the input through a tuned bank of open fifths and octaves. Raise for a pitched bloom.'],
  audioHoleDuck: [52, 'Duck', 0, 100, 1, '%',
    'Lower the wet sound while the dry input is loud. The stored tail continues underneath.'],
  audioHoleRelease: [620, 'Recovery', 40, 4000, 1, 'ms',
    'Set how quickly the reflections rise back up when the dry sound gets quieter.'],
  audioHoleHold: [0, 'Hold', 0, 1, 1, '',
    'Close the input and sustain reflections already inside the cloud. Release admits new sound and resumes decay.'],
  audioHoleMix: [34, 'Mix', 0, 100, 1, '%',
    'Blend the original sound with the tail. Zero passes dry audio and retires the cloud.'],
  audioHoleBypass: [0, 'Bypass', 0, 1, 1, '',
    'Pass the original sound and clear the stored tail without changing the tuning.'],
})
export type HoleFrame = typeof blkhole.defaults
export type HoleKey = keyof HoleFrame
export const holeFields = Object.keys(blkhole.defaults) as HoleKey[]

// Power, Hold and the wet balance belong to the player and stay put on recall.
function voice(pre: number, decay: number, light: number, spin: number, width: number, root: number,
  sing: number, duck: number, release: number) {
  return {
    audioHolePre: pre, audioHoleDecay: decay, audioHoleLight: light, audioHoleSpin: spin, audioHoleWidth: width,
    audioHoleRoot: root, audioHoleSing: sing, audioHoleDuck: duck, audioHoleRelease: release,
  } satisfies Partial<HoleFrame>
}
export const holePresets = {
  'Photon ring': voice(280, 46, 94, 38, 114, 50, 31, 52, 620),
  'Event horizon': voice(1750, 128, 99, 9, 145, 38, 72, 77, 1600),
  'Glass pulsar': voice(125, 8, 100, 89, 126, 69, 95, 44, 105),
  'Deep lens': voice(0, 23, 24, 12, 96, 31, 66, 58, 960),
  'Solar wind': voice(630, 86, 89, 72, 158, 57, 12, 87, 1280),
  'Quasar choir': voice(410, 75, 98, 20, 132, 48, 100, 26, 580),
  'Last transmission': voice(12000, 240, 100, 3, 100, 43, 48, 0, 3000),
  'Dust chamber': voice(27, 2.6, 54, 18, 102, 55, 0, 22, 155),
}
