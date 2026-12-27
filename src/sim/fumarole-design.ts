/**
 * FUMAR0LE, a moving filter for any strip: its dials, its starting sounds and
 * the shape of its two vents. The curve on the face and the sound use the same
 * numbers from here. The sound itself is in fumarole-kernel.ts.
 */
import { defineDials } from './dials'

/** What a vent lets through. Soft falls by 12 dB per octave, steep by 24.
 * Saved scenes hold the position in this list, so only add at the end. */
export const ventShapes = [
  'Off', 'Low pass, soft', 'Low pass, steep', 'Band pass, soft', 'Band pass, steep',
  'High pass, soft', 'High pass, steep', 'Notch', 'Bell',
] as const
export const ventRoutes = ['One after the other', 'Side by side'] as const

/** One turn of the sweep, in sixteenth notes. */
export const sweepLengths = [
  ['8 bars', 128], ['4 bars', 64], ['2 bars', 32], ['1 bar', 16], ['1/2', 8],
  ['1/4', 4], ['1/8', 2], ['1/8 triplet', 4 / 3], ['1/16', 1],
] as const satisfies readonly (readonly [string, number])[]
export const sweepWaves = ['Swell', 'Rise', 'Drop', 'Steps', 'Drift'] as const

const shapeHelp = 'Low pass keeps what is below, high pass what is above and band pass what is around the frequency. ' +
  'Notch takes the frequency out, bell lifts it. Soft falls by 12 dB per octave, steep by 24.'

export const fumarole = defineDials({
  audioVentShapeA: [2, 'Vent 1 shape', 0, ventShapes.length - 1, 1, '', shapeHelp],
  audioVentHzA: [640, 'Vent 1 frequency', 20, 20000, 1, 'Hz',
    'Where the first filter works. Hits and the sweep move it from here.'],
  audioVentPeakA: [52, 'Vent 1 peak', 0, 100, 1, '%',
    'Lift the sound at the frequency until it sings. Above 90% it holds the note by itself while sound comes in. For a bell this is its height.'],
  audioVentShapeB: [8, 'Vent 2 shape', 0, ventShapes.length - 1, 1, '', shapeHelp],
  audioVentHzB: [2100, 'Vent 2 frequency', 20, 20000, 1, 'Hz',
    'Where the second filter works. Hits and the sweep move it from here.'],
  audioVentPeakB: [30, 'Vent 2 peak', 0, 100, 1, '%',
    'Lift the sound at the frequency until it sings. Above 90% it holds the note by itself while sound comes in. For a bell this is its height.'],
  audioVentRoute: [0, 'Order', 0, 1, 1, '',
    'One after the other: the second vent filters what the first lets out. Side by side: each gets the whole sound.'],
  audioVentSpread: [0.2, 'Left and right', -3, 3, 0.05, 'oct',
    'Set the two ears apart. The left frequency goes down and the right one up by half of this. Below zero they trade places.'],
  audioVentDrive: [6, 'Drive', 0, 24, 0.1, 'dB',
    'Push the sound into the filters for a warm, thick edge. Loud parts hardly get louder.'],
  audioVentFollow: [0, 'Follow hits', -5, 5, 0.05, 'oct',
    'Every hit moves the vents by up to this much, up or down. It finds the level by itself, so quiet strips move as far as loud ones.'],
  audioVentFall: [240, 'Fall back', 20, 2500, 1, 'ms',
    'How long the vents take to come back after a hit. Long times also open more slowly.'],
  audioVentSweep: [0.8, 'Sweep', -4, 4, 0.05, 'oct',
    'Move the vents up and down in time with the music, by this much to each side. Below zero the sweep starts at the top.'],
  audioVentLength: [2, 'Sweep length', 0, sweepLengths.length - 1, 1, '',
    'How long one turn of the sweep takes at the tempo of the scene. It keeps step with the bar.'],
  audioVentWave: [0, 'Sweep shape', 0, sweepWaves.length - 1, 1, '',
    'Swell goes up and back, Rise and Drop jump back at the end. Steps holds eight places and repeats them. Drift wanders and never repeats.'],
  audioVentSecond: [60, 'Vent 2 goes along', -100, 100, 1, '%',
    'How much of the movement the second vent takes. Zero keeps it still. Below zero it goes the other way.'],
  audioVentMix: [100, 'Mix', 0, 100, 1, '%',
    'Blend the original sound with the filtered one. Zero passes the original.'],
  audioVentBypass: [0, 'Bypass', 0, 1, 1, '',
    'Pass the original sound and keep the settings.'],
})
export type VentFrame = typeof fumarole.defaults
export type VentKey = keyof VentFrame
export const ventFields = Object.keys(fumarole.defaults) as VentKey[]

const { audioVentMix: _mix, audioVentBypass: _bypass, ...start } = fumarole.defaults
/** Starting sounds. Mix and power stay as they are. */
export const ventPresets = {
  // For water and rain: a low pass that breathes over two bars.
  'Warm breath': start,
  // For water, wind and noise: two voices that pass each other, one in each ear.
  'Two voices': {
    audioVentShapeA: 4, audioVentHzA: 430, audioVentPeakA: 66, audioVentShapeB: 4, audioVentHzB: 1250, audioVentPeakB: 60,
    audioVentRoute: 1, audioVentSpread: .9, audioVentDrive: 9, audioVentFollow: 0, audioVentFall: 400,
    audioVentSweep: 1.1, audioVentLength: 1, audioVentWave: 0, audioVentSecond: -70,
  },
  // For drums: closed between the hits, open on them.
  'Hits open it': {
    audioVentShapeA: 2, audioVentHzA: 210, audioVentPeakA: 58, audioVentShapeB: 0, audioVentHzB: 3000, audioVentPeakB: 30,
    audioVentRoute: 0, audioVentSpread: 0, audioVentDrive: 14, audioVentFollow: 4.2, audioVentFall: 170,
    audioVentSweep: 0, audioVentLength: 3, audioVentWave: 0, audioVentSecond: 100,
  },
  // For drones and pads: a window that opens and closes over eight bars.
  'Slow window': {
    audioVentShapeA: 5, audioVentHzA: 170, audioVentPeakA: 34, audioVentShapeB: 2, audioVentHzB: 1500, audioVentPeakB: 56,
    audioVentRoute: 0, audioVentSpread: .35, audioVentDrive: 5, audioVentFollow: .6, audioVentFall: 1400,
    audioVentSweep: -.7, audioVentLength: 0, audioVentWave: 0, audioVentSecond: -100,
  },
  // For drums and bass: the same eight steps in every bar.
  'Pressure steps': {
    audioVentShapeA: 2, audioVentHzA: 820, audioVentPeakA: 64, audioVentShapeB: 7, audioVentHzB: 1900, audioVentPeakB: 20,
    audioVentRoute: 0, audioVentSpread: 0, audioVentDrive: 12, audioVentFollow: .8, audioVentFall: 120,
    audioVentSweep: 1.6, audioVentLength: 3, audioVentWave: 3, audioVentSecond: -40,
  },
} satisfies Record<string, typeof start>

/** What one vent is made of: two filters in a row, of which the second has the
 * peak. A filter's output is `through` of its input, plus `band` and `low` of
 * what it holds, plus `resist` of what its own damping takes away. */
export interface VentStage { damping: number; through: number; band: number; resist: number; low: number }
export interface VentParts { first: VentStage; peak: VentStage }
export const emptyVent = (): VentParts => ({
  first: { damping: 1, through: 1, band: 0, resist: 0, low: 0 },
  peak: { damping: 1, through: 1, band: 0, resist: 0, low: 0 },
})

/** Work out a vent from its shape and peak, 0 to 100. Writes into `parts`.
 * It is also sent to the audio thread as text, so it may use nothing from outside. */
export function shapeVent(shape: number, peak: number, parts: VentParts) {
  const { first, peak: main } = parts
  const kind = Math.round(shape), amount = peak / 100
  // Evenly in dB, until the damping passes zero near 92% and the filter holds its own note.
  const damping = (Math.SQRT2 + .03) * Math.exp(-4.2 * amount) - .03
  // Two filters in a row are flat below the corner with these dampings.
  const flat = 1.8478, steep = damping > 0 ? damping * .5412 : damping
  // A narrow band holds less sound. This gives it back, so that water stays as loud at every peak.
  const lift = 1.25 * Math.sqrt(Math.max(damping, .03))

  function set(stage: VentStage, k: number, through: number, band: number, resist: number, low: number) {
    stage.damping = k
    stage.through = through
    stage.band = band
    stage.resist = resist
    stage.low = low
  }
  set(first, flat, 1, 0, 0, 0)
  switch (kind) {
    case 1: return set(main, damping, 0, 0, 0, 1)
    case 2: set(first, flat, 0, 0, 0, 1); return set(main, steep, 0, 0, 0, 1)
    case 3: return set(main, damping, 0, lift, 0, 0)
    case 4: set(first, Math.SQRT2, 0, Math.SQRT2, 0, 0); return set(main, damping, 0, lift, 0, 0)
    case 5: return set(main, damping, 1, 0, -1, -1)
    case 6: set(first, flat, 1, 0, -1, -1); return set(main, steep, 1, 0, -1, -1)
    case 7: return set(main, 2 * 20 ** -amount, 1, 0, -1, 0)
    case 8: {
      // A bell of up to 24 dB, as wide at every height.
      const rise = 10 ** (.6 * amount), k = 1 / (1.4 * rise)
      return set(main, k, 1, k * (rise * rise - 1), 0, 0)
    }
    default: return set(main, 1, 1, 0, 0, 0)
  }
}

/** The filters run at twice a common sample rate, for a clean top. */
export const ventRate = (rate: number) => rate < 80000 ? 2 * rate : rate
export const lowestVent = 20, highestVent = 20000

/** The dials that shape the curve. */
export type CurveDials = Pick<VentFrame, 'audioVentShapeA' | 'audioVentPeakA' | 'audioVentShapeB' | 'audioVentPeakB' |
  'audioVentRoute' | 'audioVentMix'>

/** Loudness of a quiet sound after the filters, in dB, for each of `frequencies`.
 * `at` holds where the two vents stand now, in Hz. Drive is left out. */
export function ventCurve(
  s: CurveDials, at: readonly [number, number], frequencies: readonly number[], rate: number,
  out: Float32Array | number[] = new Float32Array(frequencies.length),
) {
  const fast = ventRate(rate), mix = s.audioVentMix / 100
  const vents = [[s.audioVentShapeA, s.audioVentPeakA], [s.audioVentShapeB, s.audioVentPeakB]] as const
  const parts = vents.map(([shape, peak]) => {
    const vent = emptyVent()
    shapeVent(shape, peak, vent)
    return vent
  })
  const corner = at.map(hz => Math.tan(Math.PI * Math.min(highestVent, Math.max(lowestVent, hz)) / fast))
  const alone = vents.some(([shape]) => Math.round(shape) === 0)
  const beside = s.audioVentRoute >= .5 && !alone
  // Two that both let the rest of the sound through would double it.
  const twice = beside && vents.every(([shape]) => Math.round(shape) >= 7) ? 1 : 0

  // One filter at s = j·w: (through·(1 − w² + jkw) + j(band + resist·k)w + low) / (1 − w² + jkw).
  function stage({ damping, through, band, resist, low }: VentStage, w: number, x: readonly [number, number]) {
    // Damping crosses zero at about 92.24% Peak. The display floors it at .004 so
    // a soft lowpass can show at most 20 log₁₀(1/.004) ≈ 47.96 dB at its corner,
    // even while the audio oscillates.
    const k = Math.max(.004, damping)
    const re = 1 - w * w, im = k * w, size = re * re + im * im
    const a = through * re + low, b = through * im + (band + resist * k) * w
    // Divide a + ib by re + i·im by multiplying both by re − i·im. The denominator
    // becomes re² + im². Keeping both components lets the next stage see the
    // phase.
    const c = (a * re + b * im) / size, d = (b * re - a * im) / size
    return [x[0] * c - x[1] * d, x[0] * d + x[1] * c] as const
  }
  const pass = (vent: 0 | 1, warp: number, x: readonly [number, number]) => {
    const w = warp / corner[vent]!
    return stage(parts[vent]!.peak, w, stage(parts[vent]!.first, w, x))
  }
  for (let i = 0; i < frequencies.length; i++) {
    const warp = Math.tan(Math.PI * Math.min(.499 * fast, frequencies[i]!) / fast)
    const a = pass(0, warp, [1, 0]), b = pass(1, warp, beside ? [1, 0] : a)
    // At a shared corner the soft lowpass and highpass at zero Peak give −i/√2 and
    // +i/√2. In parallel they cancel to the graph's −120 dB floor. In series they
    // multiply to ½ (−6.02 dB). A notch or bell includes a dry path. When both
    // include it, subtract one copy.
    const wet = beside ? [a[0] + b[0] - twice, a[1] + b[1]] as const : b
    out[i] = 10 * Math.log10(Math.max(1e-12, (1 - mix + mix * wet[0]) ** 2 + (mix * wet[1]) ** 2))
  }
  return out
}

/** Where the vents are drawn along a logarithmic scale from 20 Hz to 20 kHz. */
// The dial spans a ratio of 1000. Equal distances multiply frequency by equal
// factors, so halfway is √(20 × 20000) ≈ 632.46 Hz.
export const ventPlace = (hz: number) => Math.log(hz / 20) / Math.log(1000)
export const ventHz = (place: number) => 20 * 1000 ** Math.min(1, Math.max(0, place))
