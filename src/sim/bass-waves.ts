// Dial order is stored in scenes. The first stop keeps each original bass,
// including the triangle in the softer keyboard programs.
export const bassWaves = [
  { label: 'SAW', source: 'Sawtooth' },
  { label: 'SQR', source: 'Square' },
  // Relative strengths of 48 harmonics, averaged over five eight-cycle
  // windows from each Legowelt tone. See docs/audio/TINY-ACID.md.
  { label: 'X9', source: 'Digi303 · Kawai K4', harmonics: [
    304, 1000, 570, 458, 270, 163, 212, 158, 154, 143, 120, 115, 95, 104, 86, 92,
    106, 103, 138, 130, 142, 154, 173, 321, 402, 374, 371, 235, 253, 172, 135, 123,
    90, 96, 66, 69, 54, 50, 40, 35, 32, 27, 25, 22, 21, 19, 17, 16,
  ] },
  { label: 'BORG', source: '1VCO Acid · Korg Mono/Poly', harmonics: [
    1000, 496, 331, 249, 201, 169, 146, 130, 117, 108, 100, 94, 89, 85, 83, 81,
    79, 79, 79, 81, 83, 87, 93, 103, 119, 146, 183, 206, 211, 208, 190, 167,
    140, 118, 106, 95, 78, 57, 42, 32, 26, 22, 19, 16, 14, 12, 11, 9,
  ] },
  { label: 'YOLO', source: 'Acid Dump · Roland Alpha Juno', harmonics: [
    940, 1000, 272, 423, 141, 251, 91, 179, 69, 139, 56, 118, 49, 106, 45, 101,
    44, 97, 43, 97, 43, 100, 45, 104, 47, 108, 49, 110, 47, 105, 44, 96,
    36, 75, 30, 57, 22, 43, 17, 31, 13, 23, 9, 17, 8, 13, 7, 10,
  ] },
  { label: 'M-mm', source: '303-esque · E-mu Vintage Pro', harmonics: [
    1000, 57, 348, 55, 201, 54, 150, 58, 114, 58, 89, 60, 80, 57, 68, 73,
    65, 76, 55, 92, 53, 135, 59, 204, 65, 478, 43, 67, 7, 37, 2, 22,
    2, 16, 3, 12, 3, 8, 3, 5, 3, 4, 2, 3, 2, 2, 2, 1,
  ] },
  { label: 'TWIN', source: 'Twin VCO' },
] as const
// Wave numbers are saved in scenes. Appending a new stop must leave TWIN at 6.
export const twinWave = bassWaves.findIndex(wave => wave.label === 'TWIN')

export function bassWaveIndex(value: number) {
  const index = Math.round(value)
  return bassWaves[index] ? index : 0
}

const tables = new WeakMap<BaseAudioContext, PeriodicWave[]>()

/** Pick once per attack. Both pitches in a slide share the same oscillator. */
export function setBassWave(carrier: OscillatorNode, value: number, soft = false) {
  const index = bassWaveIndex(value)
  const wave = bassWaves[index]
  if (!wave || !('harmonics' in wave)) {
    carrier.type = index === 1 ? 'square' : soft ? 'triangle' : 'sawtooth'
    return
  }
  const ctx = carrier.context
  let bank = tables.get(ctx)
  if (!bank) {
    bank = []
    tables.set(ctx, bank)
  }
  let table = bank[index]
  if (!table) {
    // Match the energy of the stock saw before filtering. No DC or recorded phase.
    // Different integer harmonics are orthogonal over one period. Each sine
    // contributes half its squared amplitude to mean square, so RMS =
    // ‖coefficients‖₂/√2 ≈ .552 with all partials present. At 150 Hz in 48 kHz
    // Chrome the four tables gave that RMS but peaks from 1.23 to 2.32 before
    // filtering. When high notes lose upper partials their RMS levels diverge.
    const scale = -0.78 / Math.hypot(...wave.harmonics)
    const sine = new Float32Array(wave.harmonics.length + 1)
    wave.harmonics.forEach((strength, i) => { sine[i + 1] = strength * scale })
    table = ctx.createPeriodicWave(new Float32Array(sine.length), sine, { disableNormalization: true })
    bank[index] = table
  }
  carrier.setPeriodicWave(table)
}
