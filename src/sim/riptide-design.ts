import { tapeBias, tapeStock, tapeStocks } from '@waterfallsim/studio/scene/coating-design'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { gridDrive, valveBias, valveModel, valveModels, valveSag } from '@waterfallsim/studio/scene/valve-design'

/** Each group is a sum. The parallel group taps the compressor output. */
export const riptideRoutes = [
  { before: 'ABC', after: '', parallel: '' },
  { before: 'A', after: 'BC', parallel: '' },
  { before: 'AB', after: 'C', parallel: '' },
  { before: '', after: 'ABC', parallel: '' },
  { before: 'BC', after: '', parallel: 'A' },
  { before: '', after: 'BC', parallel: 'A' },
  { before: 'B', after: 'C', parallel: 'A' },
  { before: 'B', after: '', parallel: 'AC' },
  { before: '', after: 'C', parallel: 'AB' },
] as const

const modes = ['Off', 'Low-pass', 'Band-pass', 'High-pass', 'Notch'] as const
export const riptideOptions = {
  audioRipRoute: riptideRoutes.map(({ before, after, parallel }, i) =>
    `${i + 1} · ${before && before + ' → '}Drive${after && ' → ' + after}${parallel && ' + ' + parallel}`),
  audioRipCurve: ['Tanh', 'Arc tangent', 'Hard clip', 'Crossover', 'Biased tanh', 'Soft to hard'],
  audioRipAMode: modes, audioRipBMode: modes, audioRipCMode: modes,
  audioRipCircuit: ['Clean', 'Studio 15', 'Triode', 'Line Iron', 'Germanium'],
  audioRipValve: valveModels,
  audioRipStock: tapeStocks,
  audioRipLimiter: ['Off', 'On'],
  audioRipMakeup: ['Off', 'Auto'],
} as const

const mode = (id: string, value: number) => [value, id + ' filter', 0, 4, 1, '',
  'Off removes this branch. An empty group before or after Drive passes its input once. An empty parallel group adds nothing.'] as const
const cutoff = (id: string, value: number) => [value, id + ' cutoff', 20, 20000, 1, 'Hz',
  'Set the corner of a low-pass or high-pass filter, or the center of a band or notch.'] as const
const width = (id: string, value: number) => [value, id + ' resonance / width', 0, 100, .1, '%',
  'Raise the peak at a low-pass or high-pass corner. For a band or notch, turn up to widen it.'] as const
const level = (id: string) => [0, id + ' level', -60, 12, .1, 'dB',
  'Turn the filtered branch up or down. The lowest setting mutes it while keeping it connected.'] as const

export const riptide = defineDials({
  audioRipRoute: [6, 'Route', 0, 8, 1, '',
    'Place each filter before, after or alongside Drive. Filters in the same position add together. Parallel filters keep the original attack after Flatten.'],
  audioRipFlatten: [12, 'Flatten', 0, 100, .1, '%',
    'Compress peaks and bring quiet detail up before the filters. Both ears share one gain. Zero keeps the original dynamics.'],
  audioRipPreamp: [12, 'Preamp', 0, 48, .1, 'dB',
    'Push the selected frequencies into the clipping stage. Parallel filters stay outside it.'],
  audioRipThreshold: [-9, 'Threshold', -48, 0, .1, 'dBFS',
    'Lower both clipping rails. A low threshold clips quiet notes and also lowers the driven output.'],
  audioRipCurve: [0, 'Curve', 0, 5, 1, '',
    'Choose a rounded bend, hard corners, a shallow center, an asymmetric bend or an adjustable blend.'],
  audioRipShape: [36, 'Shape', 0, 100, .1, '%',
    'Increase the bend, deepen the crossover dip, push the bias or blend from soft to hard clipping.'],
  audioRipAMode: mode('A', 1), audioRipAHz: cutoff('A', 185), audioRipAWidth: width('A', 12), audioRipALevel: level('A'),
  audioRipBMode: mode('B', 2), audioRipBHz: cutoff('B', 980), audioRipBWidth: width('B', 84), audioRipBLevel: level('B'),
  audioRipCMode: mode('C', 1), audioRipCHz: cutoff('C', 5700), audioRipCWidth: width('C', 16), audioRipCLevel: level('C'),
  audioRipCircuit: [4, 'Circuit', 0, 4, 1, '',
    'Color the driven signal with tape, a simple triode, transformer iron or a germanium diode pair. Clean leaves only the selected curve and optional valve.'],
  audioRipValve: valveModel, audioRipGrid: gridDrive, audioRipCathode: valveBias, audioRipSag: valveSag,
  audioRipStock: tapeStock, audioRipBias: tapeBias,
  audioRipFlux: [40, 'Saturation', 0, 100, .1, '%',
    'Set the field strength of Ferric or High output tape in Studio 15. Zero keeps the original Studio 15 response.'],
  audioRipMix: [70, 'Mix', 0, 100, .1, '%',
    'Blend the untreated input with the filter network before Trim and the limiter. Zero passes the original sound unchanged.'],
  audioRipTrim: [-2, 'Trim', -60, 12, .1, 'dB',
    'Set the level of the blend going into the limiter. The lowest setting is silent.'],
  audioRipLimiter: [1, 'Limiter', 0, 1, 1, '',
    'Catch sample peaks above the ceiling after Trim. Both ears turn down together.'],
  audioRipCeiling: [-1, 'Ceiling', -24, 0, .1, 'dBFS',
    'Set the highest sample peak at the limiter output before the Master fader.'],
  audioRipMakeup: [0, 'Makeup', 0, 1, 1, '',
    'With the limiter on, use spare headroom to bring quieter passages up by at most 9 dB.'],
  audioRipBypass: [0, 'Bypass', 0, 1, 1, '', 'Pass the original sound and keep the settings.'],
})
export type RiptideKey = keyof typeof riptide.defaults
export type RiptideFrame = typeof riptide.defaults & { audioTempo: number; loudness?: number }
export const riptideFields = Object.keys(riptide.defaults) as RiptideKey[]

const { audioRipBypass: _bypass, ...start } = riptide.defaults
export const riptidePresets = {
  'Pebble beach': start,
  'Clear edges': { ...start, audioRipRoute: 7, audioRipCMode: 3, audioRipCHz: 4400, audioRipCurve: 3,
    audioRipShape: 70, audioRipBHz: 740, audioRipBWidth: 65, audioRipPreamp: 17, audioRipCircuit: 3 },
  'Cross currents': { ...start, audioRipRoute: 0, audioRipAMode: 2, audioRipAHz: 250, audioRipAWidth: 38,
    audioRipBHz: 1450, audioRipBWidth: 40, audioRipCMode: 0, audioRipCircuit: 0, audioRipCurve: 2,
    audioRipPreamp: 21, audioRipThreshold: -13, audioRipMix: 81 },
  'Furnace spray': { ...start, audioRipRoute: 2, audioRipAMode: 3, audioRipAHz: 520, audioRipBHz: 2100,
    audioRipCHz: 3700, audioRipCircuit: 3, audioRipValve: 1, audioRipGrid: 20, audioRipSag: 80,
    audioRipCurve: 4, audioRipShape: 64, audioRipPreamp: 16, audioRipMix: 47 },
  'Oxide wash': { ...start, audioRipRoute: 5, audioRipBMode: 4, audioRipBHz: 2400, audioRipBWidth: 42,
    audioRipCMode: 0, audioRipCircuit: 1, audioRipStock: 1, audioRipBias: 15, audioRipFlux: 68,
    audioRipValve: 2, audioRipGrid: 15, audioRipCurve: 1, audioRipFlatten: 46, audioRipPreamp: 9, audioRipMix: 60 },
  'Jetty lights': { ...start, audioRipRoute: 1, audioRipAMode: 3, audioRipAHz: 125, audioRipBWidth: 32,
    audioRipBLevel: 5, audioRipCHz: 3800, audioRipCircuit: 2, audioRipCurve: 5, audioRipShape: 74,
    audioRipFlatten: 60, audioRipMakeup: 1, audioRipThreshold: -14, audioRipTrim: -5 },
  'Narrow spark': { ...start, audioRipRoute: 2, audioRipAMode: 2, audioRipAHz: 395, audioRipAWidth: 36,
    audioRipBMode: 3, audioRipBHz: 1850, audioRipBWidth: 32, audioRipBLevel: -4, audioRipCMode: 0,
    audioRipPreamp: 8, audioRipFlatten: 0, audioRipCurve: 3, audioRipShape: 22, audioRipCircuit: 0,
    audioRipThreshold: -11, audioRipMix: 53, audioRipCeiling: -2 },
  // Three bands meet in one clipper, and a fifth of the dry hit stays on top.
  'Parallel bite': { ...start, audioRipRoute: 0, audioRipAMode: 2, audioRipAHz: 330, audioRipAWidth: 46,
    audioRipBMode: 2, audioRipBHz: 1700, audioRipBWidth: 38, audioRipBLevel: -3, audioRipCMode: 3,
    audioRipCHz: 4800, audioRipCWidth: 10, audioRipCLevel: -5, audioRipFlatten: 0, audioRipPreamp: 20,
    audioRipThreshold: -14, audioRipCurve: 5, audioRipShape: 60, audioRipCircuit: 0, audioRipMix: 78,
    audioRipTrim: -1, audioRipCeiling: -1.5 },
} satisfies Record<string, typeof start>

/** Transfer at the clipper alone. x is in threshold units, Shape in 0..1.
 * No external bindings, so this travels with the serialized worklet. */
export function riptideBend(curve: number, x: number, shape: number) {
  const pushed = x * (1 + 2 * shape)
  switch (curve) {
    case 1: return (2 / Math.PI) * Math.atan((Math.PI / 2) * pushed)
    case 2: {
      // Shape bows the line inside the rails. Keep the corner exactly
      // at the threshold used by the two overload lamps.
      const v = Math.min(1, Math.max(-1, x))
      return v * (1 + .8 * shape * (1 - Math.abs(v)))
    }
    case 3: {
      const gap = .08 + .72 * shape
      return Math.tanh(x * x * x / (x * x + gap * gap))
    }
    case 4: {
      const bias = .1 + 1.1 * shape, rest = Math.tanh(bias)
      return (Math.tanh(x + bias) - rest) / (1 + rest)
    }
    case 5: return (1 - shape) * Math.tanh(x) + shape * Math.min(1, Math.max(-1, x))
    default: return Math.tanh(pushed)
  }
}
