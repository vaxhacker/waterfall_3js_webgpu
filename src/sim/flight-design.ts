import { gridDrive, valveBias, valveModel, valveSag } from './valve-design'

export const flightModes = ['Original', 'Studio'] as const
export const echoTimes = ['1/16', '1/8 triplet', '1/8', '3/16', '1/4', '3/8', '1/2'] as const
export const echoBeats = [1 / 4, 1 / 3, 1 / 2, 3 / 4, 1, 3 / 2, 2] as const

export const flightSteps = [
  'audioFlightStep1', 'audioFlightStep2', 'audioFlightStep3', 'audioFlightStep4',
  'audioFlightStep5', 'audioFlightStep6', 'audioFlightStep7', 'audioFlightStep8',
  'audioFlightStep9', 'audioFlightStep10', 'audioFlightStep11', 'audioFlightStep12',
  'audioFlightStep13', 'audioFlightStep14', 'audioFlightStep15', 'audioFlightStep16',
] as const
const step = (n: number) => [100, 'Level ' + n, 0, 100, 1, '%',
  `Set the strength of step ${n} in Studio. Its switch can mute it without losing this setting. The gate, filter and pan share the shape.`] as const
const levels = Object.fromEntries(flightSteps.map((key, i) => [key, step(i + 1)])) as
  Record<typeof flightSteps[number], ReturnType<typeof step>>

export const flightStation = {
  audioFlightBank: [0, 'Circuit', 0, 1, 1, '',
    'Original plays the saved single clock and gate. Studio enables the level faders, valves, parallel color, movement and two echo times.'],
  audioFlightLow: [100, 'Low edge', 0, 2200, 1, 'Hz',
    'Leave the lowest notes clear around the moving band. Turn to zero to let the full bass enter the gate.'],
  audioFlightHigh: [14000, 'High edge', 2500, 20000, 1, 'Hz',
    'Keep the shimmer above this edge outside the filter and echoes. At the top, send all the high notes through.'],
  audioFlightValve: valveModel,
  audioFlightGrid: gridDrive,
  audioFlightCathode: valveBias,
  audioFlightSag: valveSag,
  audioFlightFold: [8, 'Fold', 0, 100, 1, '%',
    'Reflect the driven band at alternating rails to make a metallic edge. Drive sets how often it folds.'],
  audioFlightExcite: [24, 'Excite', 0, 100, 1, '%',
    'Add harmonics to the top of each attack. Raise Drive to make the bright branch bite sooner.'],
  audioFlightCrush: [10, 'Crush', 0, 100, 1, '%',
    'Mix in a stepped copy. Higher values lower its capture rate from 24 kHz to 2.4 kHz and its resolution from 14 to 5 bits.'],
  audioFlightBass: [22, 'Bass', 0, 100, 1, '%',
    'Lift the 42–160 Hz part of the treated signal. Lower Low edge to admit deeper notes.'],
  audioFlightPress: [34, 'Squeeze', 0, 100, 1, '%',
    'Lower the threshold of the linked compressor ahead of the gate. Soft knees tame hits without narrowing the stereo image.'],
  audioFlightAttack: [6, 'Attack', 1, 90, 1, 'ms',
    'Set how fast the gate opens and the follower reacts to a splash.'],
  audioFlightRelease: [85, 'Release', 10, 400, 1, 'ms',
    'Let the gate and envelope close slowly for drifting pads or quickly for chopped percussion.'],
  audioFlightShuffle: [14, 'Shuffle', 0, 55, 1, '%',
    'Delay every other sixteenth by this fraction of one step. Each pair still lasts an eighth note.'],
  audioFlightPan: [65, 'Pan travel', 0, 100, 1, '%',
    'Sweep the band between the speakers over a bar. Stronger steps lean toward the right.'],
  audioFlightSweep: [54, 'Sweep', 0, 100, 1, '%',
    'Route the step levels to the cutoff. At full depth the highest and lowest steps are three octaves apart.'],
  audioFlightFollow: [40, 'Follow', 0, 100, 1, '%',
    'Open the filter on loud input. Attack and Release control the envelope.'],
  audioFlightFlange: [22, 'Flange', 0, 100, 1, '%',
    'Blend in a moving short delay with a different sweep in each ear.'],
  audioFlightLeft: [3, 'Left time', 0, 6, 1, '',
    'Choose how long the left echo waits in score beats. An eighth triplet lasts a third of a beat.'],
  audioFlightRight: [4, 'Right time', 0, 6, 1, '',
    'Choose the right repeat independently. Try a quarter note against three sixteenths on the left.'],
  audioFlightTone: [4900, 'Echo tone', 450, 16000, 1, 'Hz',
    'Roll off the top on every pass through the stereo feedback loop.'],
  ...levels,
} as const

const shape = [100, 15, 65, 0, 30, 85, 0, 40, 100, 0, 70, 0, 15, 85, 50, 0]
const station = Object.fromEntries(Object.entries(flightStation).map(([k, v]) => [k, v[0]])) as
  Record<keyof typeof flightStation, number>
const starting = { ...station, audioFlightTrails: 0 }
const studio = {
  ...starting, audioFlightBank: 1, audioFlightValve: 1, audioFlightGrid: 22,
  audioFlightDrive: 12, audioFlightPattern: shape.reduce((mask, level, i) => level ? mask | (1 << i) : mask, 0),
  audioFlightCutoff: 5100, audioFlightResonance: 42, audioFlightDepth: 82, audioFlightFeedback: 37,
  audioFlightEcho: 32, audioFlightMix: 76,
}
flightSteps.forEach((key, i) => { studio[key] = shape[i] || 100 })
export const flightPresets = {
  'Stereo trails': { ...starting, audioFlightTrails: 1, audioFlightTrailTime: 370, audioFlightTrailWidth: 120,
    audioFlightDepth: 55, audioFlightPattern: 46811, audioFlightEcho: 52, audioFlightFeedback: 41, audioFlightMix: 80 },
  'Mist approach': { ...starting, audioFlightPattern: 46811, audioFlightDepth: 65,
    audioFlightDrive: 6, audioFlightCutoff: 4600, audioFlightResonance: 24, audioFlightEcho: 22, audioFlightFeedback: 29 },
  'Wake turbulence': { ...starting, audioFlightPattern: 21845, audioFlightDepth: 96,
    audioFlightDrive: 14, audioFlightCutoff: 2100, audioFlightResonance: 50, audioFlightEcho: 43, audioFlightFeedback: 48 },
  'Clear air': { ...starting, audioFlightPattern: 65535, audioFlightDepth: 0,
    audioFlightDrive: 2, audioFlightCutoff: 12500, audioFlightResonance: 8, audioFlightEcho: 12, audioFlightFeedback: 15 },
  'Low flight': { ...studio, audioFlightLow: 280, audioFlightEcho: 50, audioFlightDepth: 70 },
  'Broken runway': { ...studio, audioFlightDepth: 100, audioFlightEcho: 18, audioFlightAttack: 1, audioFlightRelease: 18,
    audioFlightSweep: 96, audioFlightFold: 45, audioFlightCrush: 55, audioFlightFlange: 40, audioFlightShuffle: 21, audioFlightMix: 94 },
  'Coastal fog': { ...studio, audioFlightValve: 2, audioFlightGrid: 15, audioFlightDepth: 14, audioFlightPan: 44,
    audioFlightEcho: 34, audioFlightFeedback: 49, audioFlightLeft: 4, audioFlightRight: 5, audioFlightTone: 2850 },
  'Amber runway': { ...studio, audioFlightValve: 2, audioFlightGrid: 19, audioFlightDepth: 40, audioFlightPan: 23,
    audioFlightSweep: 45, audioFlightEcho: 23, audioFlightLeft: 1, audioFlightRight: 3 },
}
