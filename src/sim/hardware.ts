import { cassette } from '@waterfallsim/studio/scene/cassette-design'

// The order of each bank is part of saved scenes. Zero retains the original
// circuit, including the settings of projects made before the new banks.
export const hardware = {
  audioConverterMachine: ['Original', 'S950', 'S1000', 'S3000XL', 'SP-1200', 'E6400', 'S-760'],
  audioWarmMachine: ['Original', 'CR-1604', 'Ghost', 'GS3', '1073', '4000 E', '550A'],
  audioGlueMachine: ['Clean', '160A', '3630', 'DL241', '1176', 'G Bus', 'Distressor'],
  audioEchoMachine: ['Original', 'RE-201', 'SDE-3000', 'SDD-3000', 'H3000', 'Dimension D', 'CE-2', 'Six-stage phaser'],
  audioTapeMachine: ['Original', 'A800', 'A80', 'ATR-102', '38', '424', 'PCM-R500', ...cassette.decks.map(d => 'Cassette · ' + d.name)],
  audioVentMachine: ['Original', 'S950', 'Z-Plane', 'Ladder', 'TB-303', 'MS-20', 'Filterbank'],
} as const

export const machine = (key: keyof typeof hardware, title: string, help: string) =>
  [0, title, 0, hardware[key].length - 1, 1, '', help] as const

export const interpolation = ['Auto', 'Hold', 'Linear', 'Cubic'] as const
export const datRates = ['48 kHz', '44.1 kHz', '32 kHz'] as const

// Match both device fields and their local copies, including Tape A/B.
export function hardwareField(key: string) {
  return /(?:Converter(?:Machine|Pitch|Replay)|Warm(?:Machine|Bleed|Noise|HP)|Glue(?:Machine|Color)|Echo(?:Machine|Pitch|Flutter)|Tape[AB]?(?:Machine|Digital)|VentMachine)$/.test(key)
}

// A macro may sweep through choices but its stored pivot must be one
// actual position. Continuous controls in the same banks stay fractional.
export function hardwareChoice(key: string) {
  return hardwareField(key) && /(?:Machine|Replay|Digital)$/.test(key) ||
    /Tape[AB]?Shell(?:Rate|Stock|Speed|Encode|Decode|Eq|Bed|Mains|Monitor)$/.test(key)
}
