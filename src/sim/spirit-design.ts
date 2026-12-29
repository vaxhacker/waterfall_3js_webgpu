import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const bandStart = 5800
export const bandEnd = 6600
export const bandSpan = bandEnd - bandStart

export const spirit = defineDials({
  audioSpirit: [
    0, 'SP1R1TB0X level', 0, 100, 1, '%',
    'Bring the simulated radio into the mix during playback. The receiver generates every sound locally.',
  ],
  audioSpiritTune: [
    6218, 'Radio tuning', bandStart, bandEnd, 1, 'kHz',
    'Drag the needle across the simulated band. At each peak the whistle falls to a pitch tied to the shared root.',
  ],
  audioSpiritWidth: [
    86, 'Radio bandwidth', 4, 220, 1, 'kHz',
    'Pull either bracket to change both edges. A whistle at the edge has half its tuned amplitude. Wider bands admit more hiss.',
  ],
  audioSpiritDrift: [
    106, 'Radio drift', 0, 380, 1, 'kHz',
    'Set the reach of the wandering scan. It turns back at the band limits. Zero or Hold keeps the receiver on Tune.',
  ],
  audioSpiritCycle: [
    16, 'Radio scan period', 2, 64, 1, 'beats',
    'Length of one sweep at the mixer tempo. The wash swells twice per sweep, even when Hold stops the drift.',
  ],
  audioSpiritHold: [
    0, 'Hold radio tuning', 0, 1, 1, '',
    'Switch to 1 to park on the solid needle for manual tuning. Switch to 0 to resume the scan at the current drift.',
  ],
  audioSpiritSwell: [
    58, 'Radio swell depth', 0, 100, 1, '%',
    'Deepen the rise and fall of the whole receiver before compression. Zero keeps the level steady.',
  ],
  audioSpiritShape: [
    34, 'Radio swell shape', 0, 100, 1, '%',
    'With Swell above zero, turn from long rolling crests to short surges separated by deep troughs.',
  ],
  audioSpiritStatic: [
    44, 'Radio static', 0, 100, 1, '%',
    'Set the continuous stereo hiss. It recedes as you tune into a strong generated signal.',
  ],
  audioSpiritWhistle: [
    51, 'Radio whistles', 0, 100, 1, '%',
    'Raise the thin gliding tones. Tune near a peak or widen the passband to bring them in.',
  ],
  audioSpiritInterference: [
    27, 'Radio interference', 0, 100, 1, '%',
    'Layer irregular bursts of crackle and a wavering electrical buzz over the wash.',
  ],
  audioSpiritWash: [
    55, 'Radio wash', 0, 100, 1, '%',
    'Raise a pair of wind-like resonances. One rises as the other falls and they move with the dial.',
  ],
  audioSpiritCompress: [
    35, 'Radio compression', 0, 100, 1, '%',
    'Reduce peaks and lift quiet static between surges. The meter reads the processed voice before the mixer.',
  ],
})

export type SpiritDesign = typeof spirit.defaults
export type RadioPatch = Omit<SpiritDesign, 'audioSpirit'>

const { audioSpirit: _level, ...nightWatch } = spirit.defaults
function tone(name: string, description: string, fields: Partial<RadioPatch>) {
  return { name, description, patch: { ...nightWatch, ...fields } }
}

export const spiritPresets = [
  tone('Night watch', 'Slow sweep through soft static and falling whistles.', {}),
  tone('Fixed star', 'Hold a clear tone at four times the root pitch.', {
    audioSpiritHold: 1, audioSpiritWidth: 22, audioSpiritStatic: 9, audioSpiritInterference: 3,
    audioSpiritWash: 14, audioSpiritWhistle: 60, audioSpiritSwell: 21, audioSpiritCompress: 8,
  }),
  tone('Heat lightning', 'Short bursts of crackle cut through a restless scan.', {
    audioSpiritTune: 6005, audioSpiritDrift: 225, audioSpiritCycle: 5, audioSpiritWidth: 51,
    audioSpiritStatic: 26, audioSpiritWhistle: 18, audioSpiritWash: 30, audioSpiritInterference: 86,
    audioSpiritCompress: 57, audioSpiritShape: 75, audioSpiritSwell: 71,
  }),
  tone('Wind tunnel', 'A deep wash opens and recedes over sixteen beats.', {
    audioSpiritTune: 5870, audioSpiritWidth: 148, audioSpiritCycle: 32, audioSpiritDrift: 57,
    audioSpiritWash: 100, audioSpiritStatic: 8, audioSpiritWhistle: 0, audioSpiritInterference: 5,
    audioSpiritSwell: 92, audioSpiritShape: 0, audioSpiritCompress: 19,
  }),
  tone('Lost convoy', 'Wide reception brings several drifting tones together.', {
    audioSpiritTune: 6114, audioSpiritDrift: 278, audioSpiritCycle: 44, audioSpiritWidth: 188,
    audioSpiritStatic: 16, audioSpiritInterference: 9, audioSpiritWash: 32, audioSpiritWhistle: 63,
    audioSpiritSwell: 33, audioSpiritCompress: 40,
  }),
  tone('Whiteout', 'Broad, dense static with no whistle or swell.', {
    audioSpiritTune: 6430, audioSpiritWidth: 170, audioSpiritStatic: 65, audioSpiritInterference: 12,
    audioSpiritWash: 21, audioSpiritWhistle: 0, audioSpiritSwell: 0, audioSpiritCompress: 49,
  }),
]

// A synthetic band, unrelated to real stations. Heights, pitch ratios and
// detuning slopes give each crossing its own colour, even on reverse sweeps.
export const beacons = [
  { khz: 5832, height: 0.72, ratio: 3, slope: 10, pan: -0.43 },
  { khz: 5930, height: 0.9, ratio: 2, slope: 5, pan: 0.36 },
  { khz: 6050, height: 0.64, ratio: 6, slope: 7, pan: -0.24 },
  { khz: 6120, height: 0.86, ratio: 1.5, slope: 6, pan: 0.46 },
  { khz: 6218, height: 1, ratio: 4, slope: 8, pan: 0 },
  { khz: 6296, height: 0.74, ratio: 5, slope: 11, pan: -0.56 },
  { khz: 6430, height: 0.94, ratio: 2.5, slope: 5, pan: 0.27 },
  { khz: 6550, height: 0.79, ratio: 3, slope: 9, pan: -0.31 },
] as const

/** Convert a doubled, bipolar tuner input back to the band, reflecting
 * rather than sticking at either end. The largest drift is < half a band. */
export function foldBand(input: number) {
  // The shaper receives half the bipolar position to leave room beyond both edges.
  // A dial excursion to 6650 kHz folds 50 kHz back from 6600 and lands on 6550.
  const x = 2 * input
  return Math.sign(x) * (1 - Math.abs(1 - Math.abs(x)))
}

export function reception(offsetInWidths: number) {
  // The raised cosine reaches half amplitude halfway to the edge. At a full width
  // both the value and slope reach zero, so a passing whistle joins silence
  // smoothly.
  return Math.abs(offsetInWidths) >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * offsetInWidths)
}

/** Unit amplitude, unipolar rise (0..1) and the two visible percentages. */
export function swellGain(rise: number, depth: number, shape: number) {
  // At full depth, increasing Shape moves from a linear rise to its sixth power.
  // Halfway up, gain falls from ½ to 1/64 while the top stays at 1.
  return 1 - depth / 100 * (1 - rise - (rise ** 6 - rise) * shape / 100)
}
