import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const rotorSpeeds = ['Brake', 'Slow', 'Fast'] as const
export const rotorDials = {
  audioRotorSpeed: [1, 'Motor', 0, 2, 1, '', 'Coast to a stop or switch both rotors to slow or fast speed. Brake keeps the cabinet in circuit.'],
  audioRotorHold: [1, 'Bass hold', 0, 1, 1, '', 'Park the bass drum while the horn turns. Try this on Falls to steady the roar.'],
  audioRotorHornSlow: [42, 'Horn slow', 0, 120, 1, 'rpm', 'Set the slow speed of the treble horn. Zero parks the horn.'],
  audioRotorHornFast: [402, 'Horn fast', 120, 540, 1, 'rpm', 'Set the fast speed of the treble horn.'],
  audioRotorDrumSlow: [36, 'Drum slow', 0, 120, 1, 'rpm', 'Set the slow speed of the bass drum when Bass hold is off.'],
  audioRotorDrumFast: [348, 'Drum fast', 120, 480, 1, 'rpm', 'Set the fast speed of the bass drum when Bass hold is off.'],
  audioRotorRamp: [1.2, 'Ramp', 0.2, 4, 0.1, 's', 'Time for the horn to cover 95% of a speed change. The heavier drum takes three times as long.'],
  audioRotorDrive: [4, 'Drive', 0, 24, 1, 'dB', 'Push the cabinet preamp into soft saturation with level compensation.'],
  audioRotorDrift: [21, 'Drift', 0, 100, 1, '%', 'Add slow, uneven tape pitch drift to the wet sound. Zero keeps the transport steady.'],
  audioRotorSpread: [68, 'Mic spread', 0, 100, 1, '%', 'Move the microphones from the same position to opposite sides of the cabinet.'],
  audioRotorMix: [25, 'Mix', 0, 100, 1, '%', 'Blend the rotary cabinet with the original stereo signal.'],
  audioRotorBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original stereo sound and retain the motor settings.'],
} as const
export const rotor = defineDials(rotorDials)
export type RotorFrame = typeof rotor.defaults
export const rotorFields = Object.keys(rotorDials) as (keyof RotorFrame)[]

const { audioRotorBypass: _power, ...falls } = rotor.defaults
export const rotorPresets = {
  'Reservoir light': falls,
  'June projection': { ...falls, audioRotorHold: 0, audioRotorHornSlow: 31, audioRotorDrumSlow: 23,
    audioRotorRamp: 2.4, audioRotorDrift: 65, audioRotorDrive: 9, audioRotorMix: 78 },
  'Relay tower': { ...falls, audioRotorHold: 0, audioRotorSpeed: 2, audioRotorSpread: 94,
    audioRotorRamp: 0.8, audioRotorDrive: 12, audioRotorDrift: 6, audioRotorMix: 90 },
  'Last reel': { ...falls, audioRotorSpeed: 0, audioRotorDrift: 82, audioRotorDrive: 16, audioRotorMix: 100 },
} satisfies Record<string, typeof falls>
