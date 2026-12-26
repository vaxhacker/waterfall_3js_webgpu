import { defineDials } from '../../settings/dials'

export const blkhole = defineDials({
  audioHolePre: [38, 'Predelay', 0, 16000, 1, 'ms',
    'Wait up to 16 seconds before sending the incoming sound into the cloud. The note pads excite it immediately.'],
  audioHoleSize: [68, 'Size', 0, 100, 1, '%',
    'Spread the internal paths from a tight room to a vast space. Infinite and Freeze wait until release to apply Size changes.'],
  audioHoleGravity: [46, 'Gravity', -100, 100, 1, '%',
    'Shape the arrival of reflections. Positive values open into a soft forward wash. Turn below zero for a rising, reverse-like swell.'],
  audioHoleDecay: [46, 'Decay', 1, 240, 0.1, 's',
    'Time for low frequencies in the tail to fall by 60 dB. Infinite and Freeze suspend decay.'],
  audioHoleLight: [87, 'Brilliance', 0, 100, 1, '%',
    'Keep high frequencies circulating. Turn down to let the top fade earlier than the bass.'],
  audioHoleCut: [38, 'Low cut', 20, 650, 1, 'Hz',
    'Remove low frequencies from the incoming sound before it fills the space. Raise to clear room for a bass line.'],
  audioHoleDepth: [62, 'Mod depth', 0, 100, 1, '%',
    'Move the phase of reflections inside the feedback paths. Raise for a shifting, softer texture. Freeze locks the motion.'],
  audioHoleRate: [0.31, 'Mod rate', 0.02, 2, 0.01, 'Hz',
    'Set the pace of the eight internal modulators. Their cycles drift apart. Raise Mod depth to hear them.'],
  audioHoleSpin: [27, 'Orbit', 0, 100, 1, '%',
    'Rotate the returning reflections through the stereo field. Zero stops the rotation. Mod depth moves the reflections inside the tail.'],
  audioHoleWidth: [112, 'Width', 0, 160, 1, '%',
    'Adjust the stereo difference of the wet signal. Zero folds the cloud to the centre.'],
  audioHoleRoot: [50, 'Root', 24, 84, 1, 'MIDI',
    'Tune the resonators and the five note pads together. MIDI 60 is middle C.'],
  audioHoleSing: [10, 'Resonance', 0, 100, 1, '%',
    'Feed the input through a tuned bank of open fifths and octaves. Raise for a pitched bloom.'],
  audioHoleDuck: [36, 'Duck', 0, 100, 1, '%',
    'Lower the wet sound while the dry input is loud. The stored tail continues underneath.'],
  audioHoleRelease: [620, 'Recovery', 40, 4000, 1, 'ms',
    'Set how quickly the reflections rise back up when the dry sound gets quieter.'],
  audioHoleInfinite: [0, 'Infinite', 0, 1, 1, '',
    'Sustain the tail while layering incoming sound and new notes. Switch off to return to the Decay time.'],
  audioHoleHold: [0, 'Freeze', 0, 1, 1, '',
    'Hold the current tail and stop its motion. Release to admit new sound. Infinite stays on if selected.'],
  audioHoleMix: [34, 'Mix', 0, 100, 1, '%',
    'Blend the original sound with the tail. Zero passes dry audio and retires the cloud.'],
  audioHoleBypass: [0, 'Bypass', 0, 1, 1, '',
    'Pass the original sound and clear the stored tail without changing the tuning.'],
})
export type HoleFrame = typeof blkhole.defaults
export type HoleKey = keyof HoleFrame
export const holeFields = Object.keys(blkhole.defaults) as HoleKey[]

// Keep routing, live performance switches and the current blend on recall.
const { audioHoleBypass: _b, audioHoleHold: _f, audioHoleInfinite: _i, audioHoleMix: _m, ...tuning } = blkhole.defaults
export const holePresets = {
  'Aurora': tuning,
  'Red giant': {
    audioHolePre: 52, audioHoleSize: 100, audioHoleGravity: 94, audioHoleDecay: 82,
    audioHoleDepth: 83, audioHoleRate: .16, audioHoleSpin: 16, audioHoleWidth: 126,
    audioHoleRoot: 38, audioHoleSing: 24, audioHoleLight: 81, audioHoleCut: 33,
    audioHoleDuck: 17, audioHoleRelease: 1250,
  },
  'Tidal reversal': {
    audioHolePre: 4, audioHoleSize: 87, audioHoleGravity: -87, audioHoleDecay: 20,
    audioHoleDepth: 51, audioHoleRate: .43, audioHoleSpin: 42, audioHoleWidth: 117,
    audioHoleRoot: 45, audioHoleSing: 16, audioHoleLight: 95, audioHoleCut: 61,
    audioHoleDuck: 8, audioHoleRelease: 450,
  },
  'Orbital glass': {
    audioHolePre: 12, audioHoleSize: 47, audioHoleGravity: -34, audioHoleDecay: 12,
    audioHoleDepth: 92, audioHoleRate: .92, audioHoleSpin: 34, audioHoleWidth: 134,
    audioHoleRoot: 62, audioHoleSing: 32, audioHoleLight: 100, audioHoleCut: 165,
    audioHoleDuck: 21, audioHoleRelease: 360,
  },
  'Distant choir': {
    audioHolePre: 19, audioHoleSize: 93, audioHoleGravity: 76, audioHoleDecay: 58,
    audioHoleDepth: 70, audioHoleRate: .22, audioHoleSpin: 24, audioHoleWidth: 131,
    audioHoleRoot: 43, audioHoleSing: 58, audioHoleLight: 91, audioHoleCut: 86,
    audioHoleDuck: 36, audioHoleRelease: 920,
  },
  'Photon ring': {
    audioHolePre: 280, audioHoleSize: 59, audioHoleGravity: 34, audioHoleDecay: 46,
    audioHoleDepth: 54, audioHoleRate: .27, audioHoleSpin: 38, audioHoleWidth: 114,
    audioHoleRoot: 50, audioHoleSing: 31, audioHoleLight: 94, audioHoleCut: 28,
    audioHoleDuck: 52, audioHoleRelease: 620,
  },
  'Event horizon': {
    audioHolePre: 1750, audioHoleSize: 97, audioHoleGravity: 62, audioHoleDecay: 128,
    audioHoleDepth: 53, audioHoleRate: .08, audioHoleSpin: 9, audioHoleWidth: 145,
    audioHoleRoot: 38, audioHoleSing: 72, audioHoleLight: 99, audioHoleCut: 35,
    audioHoleDuck: 77, audioHoleRelease: 1600,
  },
  'Glass pulsar': {
    audioHolePre: 125, audioHoleSize: 31, audioHoleGravity: 4, audioHoleDecay: 8,
    audioHoleDepth: 80, audioHoleRate: 1.17, audioHoleSpin: 89, audioHoleWidth: 126,
    audioHoleRoot: 69, audioHoleSing: 95, audioHoleLight: 100, audioHoleCut: 215,
    audioHoleDuck: 44, audioHoleRelease: 105,
  },
  'Deep lens': {
    audioHolePre: 0, audioHoleSize: 91, audioHoleGravity: 58, audioHoleDecay: 23,
    audioHoleDepth: 38, audioHoleRate: .25, audioHoleSpin: 12, audioHoleWidth: 96,
    audioHoleRoot: 31, audioHoleSing: 66, audioHoleLight: 24, audioHoleCut: 26,
    audioHoleDuck: 58, audioHoleRelease: 960,
  },
  'Solar wind': {
    audioHolePre: 630, audioHoleSize: 87, audioHoleGravity: -46, audioHoleDecay: 86,
    audioHoleDepth: 74, audioHoleRate: .34, audioHoleSpin: 72, audioHoleWidth: 158,
    audioHoleRoot: 57, audioHoleSing: 12, audioHoleLight: 89, audioHoleCut: 78,
    audioHoleDuck: 87, audioHoleRelease: 1280,
  },
  'Quasar choir': {
    audioHolePre: 410, audioHoleSize: 74, audioHoleGravity: 69, audioHoleDecay: 75,
    audioHoleDepth: 39, audioHoleRate: .16, audioHoleSpin: 20, audioHoleWidth: 132,
    audioHoleRoot: 48, audioHoleSing: 100, audioHoleLight: 98, audioHoleCut: 53,
    audioHoleDuck: 26, audioHoleRelease: 580,
  },
  'Last transmission': {
    audioHolePre: 12000, audioHoleSize: 100, audioHoleGravity: 82, audioHoleDecay: 240,
    audioHoleDepth: 33, audioHoleRate: .06, audioHoleSpin: 3, audioHoleWidth: 100,
    audioHoleRoot: 43, audioHoleSing: 48, audioHoleLight: 100, audioHoleCut: 51,
    audioHoleDuck: 0, audioHoleRelease: 3000,
  },
  'Dust chamber': {
    audioHolePre: 27, audioHoleSize: 6, audioHoleGravity: 13, audioHoleDecay: 2.6,
    audioHoleDepth: 29, audioHoleRate: .54, audioHoleSpin: 18, audioHoleWidth: 102,
    audioHoleRoot: 55, audioHoleSing: 0, audioHoleLight: 54, audioHoleCut: 91,
    audioHoleDuck: 22, audioHoleRelease: 155,
  },
} satisfies Record<string, typeof tuning>
