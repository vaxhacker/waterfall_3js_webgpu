import { prepareAudioKernel, requiredAudioKernel } from '@waterfallsim/sdk/audio/kernel'

/** Integer WAV settings. Precision is the quantizer word length, in the chosen PCM container. */
export const methods = ['Triangular', 'Rectangular', 'Round', 'Truncate'] as const
export const curves = ['None', 'Tilt A', 'Tilt B', 'Tilt C', 'Focus A', 'Focus B', 'Focus C'] as const
export const colors = ['Low', 'Flat', 'High'] as const
export const levels = ['Low', 'Optimum', 'High'] as const
export const precisions = [0, 8, 12, 16, 20, 24] as const
export interface DitherSettings {
  method: (typeof methods)[number]
  curve: (typeof curves)[number]
  color: (typeof colors)[number]
  level: (typeof levels)[number]
  precision: (typeof precisions)[number]
  autoBlack: boolean
  clip: boolean
  /** Optional independent stream for aligned integer files. Stable across frame blocks. */
  seed?: number
}
export type WaveDither = 'auto' | 'off' | DitherSettings
export const standard: Readonly<DitherSettings> = Object.freeze({
  method: 'Triangular',
  curve: 'None',
  color: 'Flat',
  level: 'Optimum',
  precision: 0,
  autoBlack: true,
  clip: true,
})

/** Decode preferences at the boundary. Never take filter coefficients from storage. */
export function readDither(value: unknown): WaveDither {
  if (value === 'off') return 'off'
  if (!value || typeof value !== 'object') return 'auto'
  const v = value as Partial<DitherSettings>
  if (!v.method || !methods.includes(v.method)) return 'auto'
  return {
    method: v.method,
    curve: v.curve && curves.includes(v.curve) ? v.curve : 'None',
    color: v.color && colors.includes(v.color) ? v.color : 'Flat',
    level: v.level && levels.includes(v.level) ? v.level : 'Optimum',
    precision: v.precision && precisions.includes(v.precision) ? v.precision : 0,
    autoBlack: v.autoBlack !== false,
    clip: v.clip !== false,
    ...(typeof v.seed === 'number' && Number.isInteger(v.seed) && { seed: v.seed | 0 }),
  }
}

export function ditherPlan(setting: WaveDither, bits: number, rate: number) {
  // Stored preferences can be stale. A malformed SDK call, however, must never
  // silently enable dither or turn a request to reject clipping into a clamped file.
  const decoded = readDither(setting)
  if (decoded === 'auto' && setting !== 'auto') throw new TypeError('Unknown WAV dither method.')
  setting = decoded
  const options = typeof setting === 'object' ? setting : standard
  const mode = setting === 'off' ? 2 : methods.indexOf(options.method)
  const shape = mode === 0 ? curves.indexOf(options.curve) : 0
  if (shape && rate < 44100) throw new RangeError('Choose no noise shaping below 44.1 kHz.')
  const r = [0, 0.4, 0.65, 0.85, 0.4, 0.62, 0.84][shape]!
  const focus = shape > 3
  // |1 - a z^-1 + b z^-2|² is quadratic in cos(w). Its minimum is at a(1+b)/(4b).
  const b = focus ? r * r : 0
  const a = focus ? (4 * b * Math.cos((2 * Math.PI * 3500) / rate)) / (1 + b) : r
  const shift = bits - Math.min(bits, options.precision || bits)
  const top = 2 ** (bits - shift - 1)
  const color = mode === 0 ? (1 - colors.indexOf(options.color)) / 2 : 0
  const gain = mode === 0 ? [Math.SQRT1_2, 1, 2][levels.indexOf(options.level)]! : 1
  // Conservative room for peak dither and the last two errors, in quantizer steps.
  const noise = mode === 0 ? gain * (1 + Math.abs(color)) : mode === 1 ? 0.5 : 0
  const reserve = typeof setting === 'object' ? Math.ceil((0.5 + noise) * (1 + a + b)) + 1 : 0
  return {
    mode,
    a,
    b,
    shift,
    top,
    color,
    gain,
    normalization: top / (top - reserve),
    seed: options.seed ?? 0,
    // Do not gate isolated zero crossings. Leading and wholly silent channels start black.
    hold: !options.autoBlack || mode >= 2 ? -1 : Math.round(rate * 0.1),
    clip: options.clip,
  }
}
export type DitherPlan = ReturnType<typeof ditherPlan>

// Generated from tools/dither-wasm/kernel.wat. No fetch or compiler in the shipped app.
const encoded =
  'AGFzbQEAAAABHgNgAn9/AXxgAXwBfGAOf39/fH98f398fHx8f38BfwMEAwABAgUEAQELCwcUAgZtZW1vcnkCAAdjaGFubmVsAAIKlQUDTAAgAEEBakGx893xeWwhACAAIAFzIQAgACAAQRB2c0Gt6qz/B2whACAAIABBD3ZzQYvNsqN4bCEARAAAAAAAAPA9IAAgAEEQdnO4ogscAQF8IACcIQEgASAAIAGhRAAAAAAAAOA/ZrigC6gEAwV/CXwCfyAARQRAQQAPC0GAgBAgASACbEEBdmohD0GAgCggAUEFdGohECAQKwMAIRkgECsDCCEaIBArAxAhGyAQKwMYqiEcA0AgDioCALsgA6MhEyATmUQAAAAAAADwf2NFIR0gHQRARAAAAAAAAAAAIRMLIBNEAAAAAAAAAABhBEAgHEEBaiEcBUEAIRwgEUEEIAF0ciERCyAdIAxBAE4gHCAMSnFyBEBBACESRAAAAAAAAAAAIRlEAAAAAAAAAAAhGkQAAAAAAAAAACEbIBFBEHIhEQUgESATmUQAAAAAAADwP2RyIRFEAAAAAAAAAAAhFiAHQQJJBEAgBCANEAAhFCAHRQRAIBQgBEEBaiANEAChIRUgCyAVIAogG6KgoiEWIBUhGwUgFEQAAAAAAADgP6EhFgsLIBMgBaIgCCAZoqEgCSAaoqAhFyAHQQNGBHwgF50FIBcgFqAQAQshGCAYIAWaYyAYIAVmcgRAIBFBIHIhESAFmiAYIAVEAAAAAAAA8D+hpKUhGEQAAAAAAAAAACEZRAAAAAAAAAAAIRpEAAAAAAAAAAAhGwUgGSEaIBggF6EhGQsgGKogBnQhEiASBEAgEUECciERCwsgDyASOwAAIAJBBkYEQCAPIBJBEHY6AAILIA5BBGohDiAPIAJqIQ8gBEEEaiEEIABBAWsiAEEARw0ACyAQIBk5AwAgECAaOQMIIBAgGzkDECAQIBy4OQMYIBEL'
// wave() is a synchronous SDK entry point. Its first call compiles the same
// small scalar program as the browser worker, never a second quantizer.
export function ditherModule() {
  return requiredAudioKernel(encoded, 'WAV dither')
}

export function prepareDither() {
  return prepareAudioKernel(encoded, undefined, 'WAV dither')
}
