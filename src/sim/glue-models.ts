import { hardware } from '@waterfallsim/studio/scene/hardware'

/** Indices travel in scene files, automation lanes and AudioParams. Append
 * new circuits at the end. Slot zero is also the sound of a missing field. */
export const glueModels = ['Clean', 'Opto', 'FET', 'VCA', 'Vari-Mu', 'Vintage tube', 'Diode bridge'] as const
export type GlueModel = (typeof glueModels)[number]

// Only the two independent selector positions are ever saved. Resolve them
// to one private voice number for the detector, rack and worklet. The first
// seven indices stay identical to the existing model menu and scenes.
export const glueVoices = [...glueModels, ...hardware.audioGlueMachine.slice(1)]
export function glueVoice(base: number, machine = 0) {
  const id = Math.round(machine)
  return id > 0 ? 6 + id : Math.round(base)
}

export const glueNotes: Record<GlueModel, string> = {
  Clean: 'Linked peaks and a clear signal path. Color has no effect.',
  Opto: 'The light cell holds on longer after a sustained note. Try it on voices.',
  FET: 'Fast feedback catches the leading edge. Push Color for a gritty drum sound.',
  VCA: 'Linked peaks and a ratio-sensitive knee keep the stereo bus together.',
  'Vari-Mu': 'The farther the signal rises, the harder the paired valves squeeze.',
  'Vintage tube': 'Average level drives a soft knee. Valve bias warms up on long notes.',
  'Diode bridge': 'A rectifier feeds back into the bridge. Bass drives the iron harder.',
}

export const hardwareNotes = [
  '',
  'RMS sensing and a faster attack on harder hits.',
  'Short peak memory and quick recovery for pumping breaks.',
  'Average power with a separate catch for sharp transients.',
  'Feedback detection and an asymmetric output stage.',
  'The slow reservoir holds the bus together over longer phrases.',
  'The knee sharpens with ratio. Color adds even and odd harmonics.',
] as const

/** Map the shared timing dials to nominal circuit times in ms. Separate
 * functions also let the rack print the actual times without importing the
 * processor. Keep them closed over no module state for worklet serialization.
 * These are design choices for the simulator, not measurements of a unit. */
export function glueAttack(model: number, ms: number) {
  switch (model) {
    case 1: return 2 + .8 * ms
    case 2: return .018 + .025 * ms
    case 3: return ms
    case 4: return .12 + .08 * ms
    case 5: return 1 + 1.4 * ms
    case 6: return .8 + .55 * ms
    case 10: return Math.min(.8, Math.max(.02, ms * .2))
    case 12: return .07 + ms * .48
    default: return ms
  }
}

export function glueRelease(model: number, ms: number) {
  switch (model) {
    case 1: return .3 * ms
    case 2: return .45 * ms
    case 4: return 1.35 * ms
    case 5: return 1.15 * ms
    case 6: return .8 * ms
    default: return ms
  }
}
