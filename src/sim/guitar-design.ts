import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { valveBias, valveSag } from '@waterfallsim/studio/scene/valve-design'

export const rigOptions = {
  audioPedalType: ['Overdrive', 'Distortion', 'Fuzz'],
  audioPedalFreq: ['500 Hz', '1 kHz', '2 kHz'],
  audioAmpValve: ['12AX7', '12AU7'],
  audioAmpVoice: ['Clean', 'Edge', 'Bass'],
  audioCabSpeaker: ['Open 1×10', 'Studio 1×12', 'Twin 2×12', 'Stack 4×12', 'Bass 4×10'],
  audioCabMic: ['Dynamic', 'Condenser'],
  audioCabPosition: ['On axis', 'Off axis', 'Far'],
} as const

const mix = [100, 'Mix', 0, 100, 1, '%', 'Blend this stage with its dry input. Use full wet on an auxiliary return.'] as const
const bypass = [0, 'Bypass', 0, 1, 1, '', 'Pass the dry input without changing this stage’s settings.'] as const
const mono = [0, 'Mono', 0, 1, 1, '', 'Average left and right before processing the wet signal. Off keeps the two sides independent.'] as const
const trim = [-3, 'Trim', -36, 12, .1, 'dB', 'Match the processed level without changing the amount of distortion.'] as const
const pedal = {
  audioPedalType: [0, 'Circuit', 0, 2, 1, '', 'Put the diode pair in feedback, clip after gain, or starve a biased fuzz stage.'],
  audioPedalGain: [9, 'Drive', 0, 36, .1, 'dB', 'Drive the selected circuit. Even at zero a strong input can clip.'],
  audioPedalFocus: [1200, 'Focus', 100, 6000, 1, 'Hz', 'Choose the center of the input band that drives the pedal.'],
  audioPedalWidth: [80, 'Width', 0, 100, 1, '%', 'Open up the input band. At full width pass the entire signal.'],
  audioPedalDynamics: [75, 'Dynamics', 0, 100, 1, '%', 'Keep the difference between quiet and hard hits. Lower values compress peaks and lift detail as drive rises.'],
  audioPedalBass: [0, 'Bass', -12, 12, .1, 'dB', 'Shape the 100 Hz peak after clipping. Larger boosts are narrower.'],
  audioPedalFreq: [1, 'Mid band', 0, 2, 1, '', 'Select a tighter low midrange or a broader upper midrange.'],
  audioPedalMid: [2, 'Mid', -12, 12, .1, 'dB', 'Cut or boost the selected mid band after clipping.'],
  audioPedalTreble: [0, 'Treble', -12, 12, .1, 'dB', 'Adjust the 3.3 kHz high shelf on the processed sound.'],
  audioPedalSub: [0, 'Sub', 0, 1, 1, '', 'Lift the bottom octave and bass with a 6 dB shelf below 250 Hz.'],
  audioPedalTrim: trim, audioPedalMix: mix, audioPedalBypass: bypass,
} as const
const amp = {
  audioAmpVoice: [1, 'Voice', 0, 2, 1, '', 'Change the input coupling, output headroom and speaker resonance.'],
  audioAmpValve: [0, 'Valve', 0, 1, 1, '', 'Use a high-gain 12AX7 or a higher-headroom 12AU7 preamplifier.'],
  audioAmpGrid: [9, 'Gain', 0, 36, .1, 'dB', 'Push the grid of the common-cathode input stage.'],
  audioAmpCathode: valveBias,
  audioAmpSag: valveSag,
  audioAmpFollow: [0, 'Follow', -100, 100, 1, '%', 'Push the preamp harder on peaks, or back off on loud notes with a negative setting.'],
  audioAmpBass: [55, 'Bass', 0, 100, 1, '%', 'Change the input termination of the passive tone circuit.'],
  audioAmpMid: [60, 'Middle', 0, 100, 1, '%', 'Damp the shared midrange notch before the power stage.'],
  audioAmpTreble: [54, 'Treble', 0, 100, 1, '%', 'Pass more highs around the tone network’s series resistance.'],
  audioAmpMaster: [5, 'Master', -12, 24, .1, 'dB', 'Drive the output pair into compression independently of preamp gain.'],
  audioAmpPresence: [1, 'Presence', -9, 9, .1, 'dB', 'Shape the upper range entering the output pair.'],
  audioAmpLoad: [2, 'Source Ω', .1, 6, .1, 'Ω', 'Increase the output impedance to let the speaker resonance stand out.'],
  audioAmpMono: mono, audioAmpTrim: trim, audioAmpMix: mix, audioAmpBypass: bypass,
} as const
const cabinet = {
  audioCabSpeaker: [1, 'Speaker', 0, 4, 1, '', 'Choose a speaker and enclosure, from a small open combo to a bass cabinet.'],
  audioCabMic: [0, 'Mic', 0, 1, 1, '', 'Switch between a focused dynamic mic and an extended condenser.'],
  audioCabPosition: [0, 'Placement', 0, 2, 1, '', 'Point at the center, angle toward the rim, or step back into the room.'],
  audioCabRoom: [20, 'Room', 0, 100, 1, '%', 'Blend in short wall reflections. The far mic receives more reflected sound.'],
  audioCabBlend: [0, 'Second mic', 0, 100, 1, '%', 'Crossfade to the other mic on the opposite close axis. The far mic pairs with a close center mic.'],
  audioCabDelay: [0, 'Offset', 0, 5, .01, 'ms', 'Delay only the second mic. Leave at zero for aligned arrivals.'],
  audioCabMono: mono, audioCabTrim: trim, audioCabMix: mix, audioCabBypass: bypass,
} as const

export const rigDials = { ...pedal, ...amp, ...cabinet }
export const rigDesign = defineDials(rigDials)
export type RigKey = keyof typeof rigDials
export type RigFrame = Record<RigKey, number>
const fields = <T extends object>(dials: T) => Object.keys(dials) as (keyof T)[]
export const rigFields = { Pedal: fields(pedal), Amp: fields(amp), Cabinet: fields(cabinet) }
export type RigEffect = keyof typeof rigFields
export const guitarRig = ['Pedal', 'Amp', 'Cabinet'] as const satisfies readonly RigEffect[]
export const isRig = (effect: string): effect is RigEffect => Object.hasOwn(rigFields, effect)

// A program never changes the bypass switch, wet balance or stereo routing.
const { audioPedalBypass: _p, audioPedalMix: _pm, ...drive } = defineDials(pedal).defaults
const { audioAmpBypass: _a, audioAmpMix: _am, audioAmpMono: _as, ...head } = defineDials(amp).defaults
const { audioCabBypass: _c, audioCabMix: _cm, audioCabMono: _cs, ...box } = defineDials(cabinet).defaults
export const rigPrograms = {
  Pedal: {
    'Copper wire': drive,
    'Bottle green': { ...drive, audioPedalGain: 5, audioPedalSub: 1, audioPedalWidth: 100, audioPedalBass: -3 },
    'Switchback': { ...drive, audioPedalType: 1, audioPedalGain: 18, audioPedalFreq: 2, audioPedalMid: 4, audioPedalTreble: -4, audioPedalTrim: -7 },
    'Torn paper': { ...drive, audioPedalType: 2, audioPedalGain: 24, audioPedalFocus: 760, audioPedalWidth: 65, audioPedalFreq: 0, audioPedalMid: -4, audioPedalTrim: -9 },
  },
  Amp: {
    'Brass edge': head,
    'Daylight': { ...head, audioAmpVoice: 0, audioAmpValve: 1, audioAmpGrid: 4, audioAmpMaster: 0, audioAmpLoad: .5, audioAmpTreble: 76 },
    'Hot iron': { ...head, audioAmpGrid: 18, audioAmpMaster: 16, audioAmpSag: 84, audioAmpFollow: 28, audioAmpMid: 78, audioAmpTrim: -6 },
    'Deep current': { ...head, audioAmpVoice: 2, audioAmpValve: 1, audioAmpGrid: 14, audioAmpMaster: 10, audioAmpBass: 88, audioAmpFollow: -35, audioAmpPresence: -3, audioAmpLoad: 4 },
  },
  Cabinet: {
    'Studio twelve': box,
    'Open window': { ...box, audioCabSpeaker: 0, audioCabMic: 1, audioCabPosition: 1, audioCabRoom: 35 },
    'Twin ribbons': { ...box, audioCabSpeaker: 2, audioCabBlend: 40, audioCabDelay: .28 },
    'Back wall': { ...box, audioCabSpeaker: 3, audioCabPosition: 2, audioCabMic: 1, audioCabRoom: 70, audioCabBlend: 22, audioCabDelay: 1.7 },
    'Low oak': { ...box, audioCabSpeaker: 4, audioCabPosition: 1, audioCabRoom: 8, audioCabBlend: 32 },
  },
}
