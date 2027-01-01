import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const steadyNoiseColors = ['White', 'Pink', 'Brown'] as const
export const noiseColors = [...steadyNoiseColors, 'Ocean'] as const
export const noiseShapes = ['Sine', 'Triangle'] as const
export const noiseTargets = ['Level', 'Tone', 'Pan'] as const

const speed = 'Free-running speed, independent of tempo and the other oscillator. At 0.1 Hz a cycle takes ten seconds.'
const depth = 'Raise to add movement. Zero turns this LFO off without resetting its phase.'
const shape = 'Sine eases into each turn. Triangle travels at a constant speed.'
const target = 'Move level below its setting, sweep tone down by up to five octaves or pan left and right. Both LFOs can share the range.'

export const noiseMachine = defineDials({
  audioNoiseMachine: [0, 'Noise level', 0, 100, 1, '%', 'Set the noise before its mixer channel. Zero silences the generator.'],
  audioNoiseMachineColor: [3, 'Noise color', 0, noiseColors.length - 1, 1, '', 'Choose steady white, pink or brown noise, or rolling waves with a low swell and bright foam.'],
  audioNoiseMachineTone: [20000, 'Tone', 100, 20000, 10, 'Hz', 'Lower the cutoff to soften the high frequencies.'],
  audioNoiseMachinePeriod: [8, 'Wave period', 2, 24, .1, 's', 'Set the average time between ocean waves. Individual crests vary in size and timing.'],
  audioNoiseMachineARate: [.12, 'LFO A rate', .01, 5, .01, 'Hz', speed],
  audioNoiseMachineADepth: [0, 'LFO A depth', 0, 100, 1, '%', depth],
  audioNoiseMachineAShape: [0, 'LFO A shape', 0, noiseShapes.length - 1, 1, '', shape],
  audioNoiseMachineATarget: [0, 'LFO A target', 0, noiseTargets.length - 1, 1, '', target],
  audioNoiseMachineBRate: [.05, 'LFO B rate', .01, 5, .01, 'Hz', speed],
  audioNoiseMachineBDepth: [0, 'LFO B depth', 0, 100, 1, '%', depth],
  audioNoiseMachineBShape: [1, 'LFO B shape', 0, noiseShapes.length - 1, 1, '', shape],
  audioNoiseMachineBTarget: [2, 'LFO B target', 0, noiseTargets.length - 1, 1, '', target],
})

type Patch = Omit<typeof noiseMachine.defaults, 'audioNoiseMachine'>
const { audioNoiseMachine: _level, ...initial } = noiseMachine.defaults

function sound(name: string, color: number, changes: Partial<Patch> = {}) {
  return { name, patch: { ...initial, audioNoiseMachineColor: color, ...changes } }
}

export const noiseMachinePresets = [
  sound('Ocean waves', 3),
  sound('White noise', 0),
  sound('Pink noise', 1),
  sound('Brown noise', 2),
  sound('Slow breathing', 1, { audioNoiseMachineTone: 4600, audioNoiseMachineADepth: 74 }),
  sound('Sea breeze', 0, {
    audioNoiseMachineTone: 5800, audioNoiseMachineATarget: 1, audioNoiseMachineARate: .08,
    audioNoiseMachineADepth: 84, audioNoiseMachineBDepth: 46,
  }),
  sound('Drifting embers', 2, { audioNoiseMachineTone: 3200, audioNoiseMachineADepth: 35, audioNoiseMachineBDepth: 72 }),
  sound('Crosscurrents', 3, {
    audioNoiseMachinePeriod: 6.7, audioNoiseMachineARate: .07, audioNoiseMachineADepth: 32,
    audioNoiseMachineBRate: .03, audioNoiseMachineBDepth: 55, audioNoiseMachineBShape: 0,
  }),
]
