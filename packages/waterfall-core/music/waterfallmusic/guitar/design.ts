import {
  arrange,
  capsules,
  fieldMics,
  micKey,
  parts,
  stands,
  studioResponse,
  tracks,
  type FieldMix,
  type Stand,
  type Part,
} from '@waterfallmusic/sdk/guitar/field-mic-design'
import { defineDials } from '@waterfallmusic/sdk/constellation/dials'
import { captures } from '@waterfallmusic/sdk/guitar/captures'

const valveBias = [
  100,
  'Cathode',
  50,
  200,
  1,
  '%',
  'Change the cathode resistor. At 100% the 12AX7 uses 1.5 kΩ and the 12AU7 uses 1.2 kΩ.',
] as const
const valveSag = [
  60,
  'Sag',
  0,
  100,
  1,
  '%',
  'Raise the supply resistance. A strong transient changes the voltage available to the next note.',
] as const
const recovery = [
  0,
  'Recovery',
  0,
  100,
  1,
  '%',
  'Turn up for faster recovery after overload and less deep bass. Input coupling falls from 22 nF to 4.7 nF.',
] as const
const qualityModes = ['Matched', 'High', 'Linear'] as const
const quality = [
  0,
  'Quality',
  0,
  qualityModes.length - 1,
  1,
  '',
  'Matched keeps dry and wet in phase through the converter. High uses extra oversampling. Linear aligns the converter with parallel tracks and takes more processing time.',
] as const

export const fieldCapture = captures.length + 1
export const cabinetRails = tracks
export const capsuleNames = capsules.map(m => m.name)
const valves = ['12AX7', '12AU7'] as const
export const rigOptions = {
  audioPedalValve: ['Off', ...valves],
  audioAmpPreamp: ['Stock', 'Studio single', 'Studio pair'],
  audioAmpValve2: ['Match V1', ...valves],
  audioCabSecond: ['Companion', ...captures.map(c => c.name)],
  audioCabSolo: ['All stands', ...stands.map(n => 'Mic ' + n)],
  audioPedalType: ['Overdrive', 'Distortion', 'Fuzz'],
  audioPedalFreq: ['500 Hz', '1 kHz', '2 kHz'],
  audioAmpValve: valves,
  audioAmpCircuit: ['Original', 'US narrow', 'US black', 'Top boost', 'British lead'],
  audioAmpPower: ['Stock', '6V6', '6L6', 'EL84', 'EL34'],
  audioCabCapture: ['Studio pair', ...captures.map(c => c.name), 'Field Recorder'],
  audioAmpVoice: ['Clean', 'Edge', 'Bass'],
  audioCabSpeaker: ['Open 1×10', 'Studio 1×12', 'Twin 2×12', 'Stack 4×12', 'Bass 4×10'],
  audioCabMic: ['Dynamic', 'Condenser'],
  audioCabPosition: ['On axis', 'Off axis', 'Far'],
  audioPedalQuality: qualityModes,
  audioAmpQuality: qualityModes,
  audioAmpInput: ['Coupled', 'Direct'],
  audioAmpOutputModel: ['Standard', 'Reactive'],
} as const

const mix = [
  100,
  'Mix',
  0,
  100,
  1,
  '%',
  'Blend this stage with its dry input. Use full wet on an auxiliary return.',
] as const
const bypass = [
  0,
  'Bypass',
  0,
  1,
  1,
  '',
  'Pass the dry input without changing this stage’s settings.',
] as const
const mono = [
  0,
  'Mono',
  0,
  1,
  1,
  '',
  'Average left and right before processing the wet signal. Off keeps the two sides independent.',
] as const
const trim = (value: number) =>
  [
    value,
    'Trim',
    -36,
    12,
    0.1,
    'dB',
    'Match the processed level without changing the amount of distortion.',
  ] as const
const pedal = {
  audioPedalValve: [
    0,
    'Input tube',
    0,
    2,
    1,
    '',
    'Drive the pedal through a Studio triode at 12 dB or leave the input clean.',
  ],
  audioPedalType: [
    0,
    'Circuit',
    0,
    2,
    1,
    '',
    'Put the diode pair in feedback, clip after gain, or starve a biased fuzz stage.',
  ],
  audioPedalGain: [
    9,
    'Drive',
    0,
    36,
    0.1,
    'dB',
    'Drive the selected circuit. Even at zero a strong input can clip.',
  ],
  audioPedalFocus: [
    1200,
    'Focus',
    100,
    6000,
    1,
    'Hz',
    'Choose the center of the input band that drives the pedal.',
  ],
  audioPedalWidth: [
    80,
    'Width',
    0,
    100,
    1,
    '%',
    'Open up the input band. At full width pass the entire signal.',
  ],
  audioPedalDynamics: [
    75,
    'Dynamics',
    0,
    100,
    1,
    '%',
    'Keep the difference between quiet and hard hits. Lower values compress peaks and lift detail as drive rises.',
  ],
  audioPedalBass: [
    0,
    'Bass',
    -12,
    12,
    0.1,
    'dB',
    'Shape the 100 Hz peak after clipping. Larger boosts are narrower.',
  ],
  audioPedalFreq: [1, 'Mid band', 0, 2, 1, '', 'Select a tighter low midrange or a broader upper midrange.'],
  audioPedalMid: [2, 'Mid', -12, 12, 0.1, 'dB', 'Cut or boost the selected mid band after clipping.'],
  audioPedalTreble: [
    0,
    'Treble',
    -12,
    12,
    0.1,
    'dB',
    'Adjust the 3.3 kHz high shelf on the processed sound.',
  ],
  audioPedalSub: [0, 'Sub', 0, 1, 1, '', 'Lift the bottom octave and bass with a 6 dB shelf below 250 Hz.'],
  audioPedalTrim: trim(-8.4),
  audioPedalMix: mix,
  audioPedalBypass: bypass,
} as const
const amp = {
  audioAmpPreamp: [
    0,
    'Preamp',
    0,
    2,
    1,
    '',
    'Stock keeps the circuit preamp. Studio runs one or two independent Studio triodes before the tone stack.',
  ],
  audioAmpValve2: [0, 'V2', 0, 2, 1, '', 'Choose the second Studio triode or follow the first socket.'],
  audioAmpCircuit: [
    0,
    'Circuit',
    0,
    4,
    1,
    '',
    'Select the original single stage or a vintage circuit with a coupled preamp and power valves.',
  ],
  audioAmpPower: [
    0,
    'Power tubes',
    0,
    4,
    1,
    '',
    'Stock uses the output valves of this circuit. Override to compare four different load lines.',
  ],
  audioAmpCascade: [
    60,
    'Cascade',
    0,
    100,
    1,
    '%',
    'Push the next grid harder. A loud attack can affect the following note.',
  ],
  audioAmpIron: [
    70,
    'Iron',
    0,
    100,
    1,
    '%',
    'Blend in the transformer with its magnetic history, winding loss and saturation.',
  ],
  audioAmpVoice: [
    1,
    'Voice',
    0,
    2,
    1,
    '',
    'Change the input coupling, output headroom and speaker resonance.',
  ],
  audioAmpValve: [0, 'V1', 0, 1, 1, '', 'Use a high-gain 12AX7 or a higher-headroom 12AU7 preamplifier.'],
  audioAmpGrid: [9, 'Gain', 0, 36, 0.1, 'dB', 'Push the grid of the common-cathode input stage.'],
  audioAmpCathode: valveBias,
  audioAmpSag: valveSag,
  audioAmpFollow: [
    0,
    'Follow',
    -100,
    100,
    1,
    '%',
    'Push the preamp harder on peaks, or back off on loud notes with a negative setting.',
  ],
  audioAmpBass: [55, 'Bass', 0, 100, 1, '%', 'Change the input termination of the passive tone circuit.'],
  audioAmpMid: [60, 'Middle', 0, 100, 1, '%', 'Damp the shared midrange notch before the power stage.'],
  audioAmpTreble: [
    54,
    'Treble',
    0,
    100,
    1,
    '%',
    'Pass more highs around the tone network’s series resistance.',
  ],
  audioAmpMaster: [
    5,
    'Master',
    -12,
    24,
    0.1,
    'dB',
    'Drive the output pair into compression independently of preamp gain.',
  ],
  audioAmpPresence: [1, 'Presence', -9, 9, 0.1, 'dB', 'Shape the upper range entering the output pair.'],
  audioAmpLoad: [
    2,
    'Source Ω',
    0.1,
    6,
    0.1,
    'Ω',
    'Increase the output impedance to let the speaker resonance stand out.',
  ],
  audioAmpMono: mono,
  audioAmpTrim: trim(-3),
  audioAmpMix: mix,
  audioAmpBypass: bypass,
} as const
// Keep the Field Recorder's mic ranges and rail geometry. The stand values
// live in each Cabinet patch, independently of the recorder or any scene.
export const standKey = (n: Stand, part: Part) => `audioCabMic${n}${part}` as const
type StandKey = ReturnType<typeof standKey>
const initial = arrange(2)
const standDials = {} as Record<StandKey, readonly [number, string, number, number, number, string, string]>
for (const n of stands)
  for (const part of parts) {
    const k = micKey(n, part)
    standDials[standKey(n, part)] = [initial[k], ...fieldMics.controls[k], fieldMics.advice[k]]
  }
export function deskMix(patch: Record<string, number>): FieldMix {
  const mix = {
    ...initial,
    audioFieldRigListen: patch.audioCabSolo ?? 0,
    audioFieldRigResponse: patch.audioCabResponse ?? 0,
  }
  for (const n of stands)
    for (const part of parts) {
      const k = micKey(n, part)
      mix[k] = patch[standKey(n, part)] ?? initial[k]
    }
  return mix
}
export function deskPatch(mix: Partial<FieldMix>) {
  const edit: Record<string, number> = {}
  for (const n of stands)
    for (const part of parts) {
      const value = mix[micKey(n, part)]
      if (value !== undefined) edit[standKey(n, part)] = value
    }
  if (mix.audioFieldRigListen !== undefined) edit.audioCabSolo = mix.audioFieldRigListen
  if (mix.audioFieldRigResponse !== undefined) edit.audioCabResponse = mix.audioFieldRigResponse
  return edit
}
const cabinet = {
  ...standDials,
  audioCabSolo: [
    0,
    'Listen',
    0,
    stands.length,
    1,
    '',
    'Solo one installed microphone or hear all unmuted stands.',
  ],
  audioCabSecond: [
    0,
    'Mic B',
    0,
    captures.length,
    1,
    '',
    'Use the companion mic or blend in a separate recorded speaker and mic.',
  ],
  audioCabCapture: [
    0,
    'Mic setup',
    0,
    fieldCapture,
    1,
    '',
    'Choose Field Recorder to place up to eight mics, a fixed studio pair or a measured speaker and microphone.',
  ],
  audioCabMotion: [
    0,
    'Motion',
    0,
    100,
    1,
    '%',
    'Blend in the effects of cone travel, bending and voice coil heating. Speaker selects the driver model.',
  ],
  audioCabSpeaker: [
    1,
    'Speaker',
    0,
    4,
    1,
    '',
    'Choose a speaker and enclosure, from a small open combo to a bass cabinet.',
  ],
  audioCabMic: [0, 'Mic', 0, 1, 1, '', 'Switch between a focused dynamic mic and an extended condenser.'],
  audioCabPosition: [
    0,
    'Placement',
    0,
    2,
    1,
    '',
    'Point at the center, angle toward the rim, or step back into the room.',
  ],
  audioCabRoom: [
    20,
    'Room',
    0,
    100,
    1,
    '%',
    'Blend in short wall reflections. The far mic receives more reflected sound.',
  ],
  audioCabBlend: [
    0,
    'Second mic',
    0,
    100,
    1,
    '%',
    'Crossfade to the other mic on the opposite close axis. The far mic pairs with a close center mic.',
  ],
  audioCabDelay: [
    0,
    'Offset',
    0,
    5,
    0.01,
    'ms',
    'Delay only the second mic. Leave at zero for aligned arrivals.',
  ],
  audioCabMono: mono,
  audioCabTrim: trim(-6.7),
  audioCabMix: mix,
  audioCabBypass: bypass,
  audioCabResponse: studioResponse,
} as const

// Append in both the shared catalog and each device. Factory programs leave
// input coupling, recovery, speaker load and conversion choices in place.
const pedalExtras = { audioPedalRecovery: recovery, audioPedalQuality: quality }
const ampExtras = {
  audioAmpRecovery: recovery,
  audioAmpQuality: quality,
  audioAmpInput: [
    0,
    'Grid input',
    0,
    1,
    1,
    '',
    'Direct removes the first coupling capacitor from the Stock preamp. The second grid still stores charge.',
  ],
  audioAmpOutputModel: [
    0,
    'Speaker load',
    0,
    1,
    1,
    '',
    'Standard uses the nominal eight-ohm load line. Reactive lets the moving speaker change the power tube currents.',
  ],
} as const
export const rigDials = { ...pedal, ...amp, ...cabinet, ...pedalExtras, ...ampExtras }
export const rigDesign = defineDials(rigDials)
export type RigKey = keyof typeof rigDials
export type RigFrame = Record<RigKey, number>
const fields = <T extends object>(dials: T) => Object.keys(dials) as (keyof T)[]
export const rigFields = {
  Pedal: fields({ ...pedal, ...pedalExtras }),
  Amp: fields({ ...amp, ...ampExtras }),
  Cabinet: fields(cabinet),
}
export type RigEffect = keyof typeof rigFields
export const rigOutput = {
  Pedal: { mix: 'audioPedalMix', bypass: 'audioPedalBypass' },
  Amp: { mix: 'audioAmpMix', bypass: 'audioAmpBypass' },
  Cabinet: { mix: 'audioCabMix', bypass: 'audioCabBypass' },
} as const satisfies Record<RigEffect, { mix: RigKey; bypass: RigKey }>
export const guitarRig = ['Pedal', 'Amp', 'Cabinet'] as const satisfies readonly RigEffect[]
export const isRig = (effect: string): effect is RigEffect => Object.hasOwn(rigFields, effect)

// A program never changes the bypass switch, wet balance or stereo routing.
const { audioPedalBypass: _p, audioPedalMix: _pm, ...drive } = defineDials(pedal).defaults
const { audioAmpBypass: _a, audioAmpMix: _am, audioAmpMono: _as, ...head } = defineDials(amp).defaults
const { audioCabBypass: _c, audioCabMix: _cm, audioCabMono: _cs, ...studio } = defineDials(cabinet).defaults
// The other mic positions keep their original level when Studio twelve changes.
const box = { ...studio, audioCabTrim: -3 }
export const rigPrograms = {
  Pedal: {
    'Copper wire': drive,
    'Bottle green': {
      ...drive,
      audioPedalGain: 5,
      audioPedalSub: 1,
      audioPedalWidth: 100,
      audioPedalBass: -3,
      audioPedalTrim: -8.8,
    },
    Switchback: {
      ...drive,
      audioPedalType: 1,
      audioPedalGain: 18,
      audioPedalFreq: 2,
      audioPedalMid: 4,
      audioPedalTreble: -4,
      audioPedalTrim: -7,
    },
    'Torn paper': {
      ...drive,
      audioPedalType: 2,
      audioPedalGain: 24,
      audioPedalFocus: 760,
      audioPedalWidth: 65,
      audioPedalFreq: 0,
      audioPedalMid: -4,
      audioPedalTrim: -9,
    },
  },
  Amp: {
    'Brass edge': head,
    'Narrow panel': {
      ...head,
      audioAmpCircuit: 1,
      audioAmpTrim: -5,
      audioAmpGrid: 9,
      audioAmpCascade: 63,
      audioAmpIron: 85,
      audioAmpMaster: 4,
    },
    'Black panel': {
      ...head,
      audioAmpCircuit: 2,
      audioAmpTrim: -6,
      audioAmpGrid: 4,
      audioAmpCascade: 43,
      audioAmpIron: 54,
      audioAmpMaster: 3,
      audioAmpMid: 41,
    },
    'Copper chime': {
      ...head,
      audioAmpCircuit: 3,
      audioAmpTrim: -7,
      audioAmpCascade: 58,
      audioAmpTreble: 66,
      audioAmpPresence: 2,
      audioAmpMaster: 6,
    },
    'Lead stack': {
      ...head,
      audioAmpCircuit: 4,
      audioAmpTrim: -11,
      audioAmpCascade: 78,
      audioAmpGrid: 14,
      audioAmpIron: 74,
      audioAmpMaster: 8,
      audioAmpMid: 72,
    },
    Daylight: {
      ...head,
      audioAmpVoice: 0,
      audioAmpValve: 1,
      audioAmpGrid: 4,
      audioAmpMaster: 0,
      audioAmpLoad: 0.5,
      audioAmpTreble: 76,
    },
    'Hot iron': {
      ...head,
      audioAmpGrid: 18,
      audioAmpMaster: 16,
      audioAmpSag: 84,
      audioAmpFollow: 28,
      audioAmpMid: 78,
      audioAmpTrim: -6,
    },
    'Deep current': {
      ...head,
      audioAmpVoice: 2,
      audioAmpValve: 1,
      audioAmpGrid: 14,
      audioAmpMaster: 10,
      audioAmpBass: 88,
      audioAmpFollow: -35,
      audioAmpPresence: -3,
      audioAmpLoad: 4,
    },
  },
  Cabinet: {
    'Studio twelve': studio,
    'Field session': {
      ...box,
      audioCabCapture: fieldCapture,
      audioCabSpeaker: 2,
      audioCabMotion: 52,
      audioCabRoom: 16,
      audioCabTrim: -9,
    },
    'Close thirty': { ...box, audioCabCapture: 1, audioCabSpeaker: 3, audioCabMotion: 55, audioCabRoom: 0 },
    'Heavy cone': { ...box, audioCabCapture: 2, audioCabSpeaker: 3, audioCabMotion: 80, audioCabRoom: 9 },
    'Side address': { ...box, audioCabCapture: 3, audioCabSpeaker: 3, audioCabMotion: 48, audioCabRoom: 16 },
    'Green pair': {
      ...box,
      audioCabCapture: 4,
      audioCabSpeaker: 3,
      audioCabMotion: 70,
      audioCabBlend: 38,
      audioCabRoom: 6,
    },
    'Green room': { ...box, audioCabCapture: 5, audioCabSpeaker: 3, audioCabMotion: 63, audioCabRoom: 46 },
    'Open window': { ...box, audioCabSpeaker: 0, audioCabMic: 1, audioCabPosition: 1, audioCabRoom: 35 },
    'Twin ribbons': { ...box, audioCabSpeaker: 2, audioCabBlend: 40, audioCabDelay: 0.28 },
    'Back wall': {
      ...box,
      audioCabTrim: -7,
      audioCabSpeaker: 3,
      audioCabPosition: 2,
      audioCabMic: 1,
      audioCabRoom: 70,
      audioCabBlend: 22,
      audioCabDelay: 1.7,
    },
    'Low oak': { ...box, audioCabSpeaker: 4, audioCabPosition: 1, audioCabRoom: 8, audioCabBlend: 32 },
  },
}
