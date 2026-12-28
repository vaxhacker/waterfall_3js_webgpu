/** Original mono excitations. The voice lazily caches registers and
 * articulates each stroke on the audio clock. No per-frame synthesis. */
export const modelRate = 24000
const tau = Math.PI * 2
const duration = {
  Koto: 3.48, Tsume: 0.17, Shamisen: 1.09, Bachi: 0.13, Buzz: 1.09,
  Flute: 1.125, Harmonics: 1.125, Breath: 3.48, Drum: 0.47, Rim: 0.19,
}
export type Layer = keyof typeof duration

// A damped sinusoid in second-order recurrence form. Retire each mode
// below -72 dB. Leave room above the last partial for transposition.
function mode(data: Float32Array, hz: number, amplitude: number, decay: number, phase = 0) {
  if (hz > 9400 || !amplitude) return
  const w = tau * hz / modelRate
  const r = Math.exp(-decay / modelRate)
  const a = 2 * r * Math.cos(w), b = r * r
  let last = Math.sin(phase) * amplitude
  // For y[n] = A rⁿ sin(φ+nω), adding the sines one step either side gives y[n+1]
  // = 2r cos(ω)y[n] − r²y[n−1]. The seed at n = −1 needs 1/r. After 8.3 decay
  // constants the envelope is exp(−8.3), about −72.1 dB.
  let prior = Math.sin(phase - w) * amplitude / r
  const end = Math.min(data.length, Math.ceil(modelRate * 8.3 / decay))
  for (let i = 0; i < end; i++) {
    data[i] = (data[i] ?? 0) + last
    const next = a * last - b * prior
    prior = last
    last = next
  }
}

function friction(data: Float32Array, seed: number, level: number, decay: number, edge: number) {
  const end = Math.min(data.length, Math.ceil(modelRate * 8.3 / decay))
  const drop = Math.exp(-decay / modelRate)
  let high = 0, low = 0
  for (let i = 0; i < end; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    high += edge * (seed / 2147483648 - high)
    low += 0.18 * (high - low)
    data[i] = (data[i] ?? 0) + (high - low) * level
    level *= drop
  }
}

// Broad bands of radiation through a paulownia board or a skin. Frequencies
// in kHz. Low strings excite many partials inside the same bands as high ones.
function band(f: number, centre: number, width: number) {
  return 1 / (1 + ((f - centre) / width) ** 2)
}
function board(f: number, hz: number) {
  const treble = 0.24 + 0.89 / (1 + (hz / 720) ** 2)
  return 0.15 + 0.70 * band(f, 0.91, 0.18) + 0.54 * band(f, 1.34, 0.16)
    + 0.63 * band(f, 1.98, 0.24) + treble * band(f, 3.89, 0.51)
}
function skin(f: number) {
  return 0.008 + 0.28 * band(f, 0.746, 0.104) + 0.17 * band(f, 0.868, 0.08)
    + 0.25 * band(f, 1.24, 0.135) + 0.21 * band(f, 1.7, 0.153) + 0.08 * band(f, 2.61, 0.32)
}

function pluck(data: Float32Array, hz: number, koto: boolean) {
  // A similar distance from the bridge takes up a greater share of a
  // shorter string. Its first spectral notch moves down the harmonic series.
  const position = koto ? Math.min(0.18, 0.034 + hz * 0.000172) : Math.min(0.12, 0.021 + hz * 0.00008)
  const stiffness = koto ? 0.000027 : 0.000016
  const scale = Math.min(1, (720 / hz) ** 0.56)
  for (let n = 1; n <= 48; n++) {
    const pitch = hz * n * Math.sqrt(1 + stiffness * (n * n - 1))
    if (pitch > 9400) break
    const f = pitch / 1000
    // At a tenth of the string length (koto near 383.72 Hz), sin(nπ/10) vanishes
    // for mode 10 and changes sign between 9 and 11. The denominator keeps the
    // fundamental at unity coupling. Stiffness shifts the mode frequencies but
    // leaves that node in place.
    const coupling = Math.sin(Math.PI * n * position) / (n * Math.sin(Math.PI * position))
    // Retain a pitch centre even at extreme transpositions of the zither.
    const radiation = koto ? Math.max(n === 1 ? 0.56 : 0, board(f, hz)) : skin(f)
    const gain = coupling * radiation * scale
    const decay = koto ? 0.56 + 0.67 * f * f : 0.85 + 1.15 * f * f
    const phase = 1.6 * Math.sin(n * 3.72 + f * 4.6)
    mode(data, pitch, gain, decay, phase)
    // The hard plectrum also puts a short, bright edge on the low strings.
    if (koto && f > 1.9 && f < 5.1 && hz < 720) mode(data, pitch, 0.72 * gain, decay + 27, phase)
    // The transverse polarizations couple unequally to the bridge. Their
    // beating and different losses leave an uneven, changing after-ring.
    if (n <= 10) {
      mode(data, pitch * (1.0018 + 0.0006 * Math.cos(n)), gain * 0.29,
        decay * 1.8 + 1, phase + 0.44 * n)
    }
  }
}

// The nail and the bachi make their own short impact. Neither follows the
// pitch bends of the string. The latter catches the skin with a second tap.
function impact(data: Float32Array, nail: boolean) {
  if (nail) {
    mode(data, 186, 0.15, 24)
    mode(data, 381, 0.12, 37)
    mode(data, 932, 0.19, 48)
    mode(data, 1335, 0.18, 48, 1.2)
    mode(data, 2847, 0.32, 63, 0.7)
    mode(data, 3965, 0.31, 64)
    friction(data, 37, 0.76, 142, 0.76)
  } else {
    friction(data, 71, 0.76, 159, 0.86)
    const tap = data.subarray(Math.round(modelRate * 0.0023))
    mode(tap, 525, 0.09, 70)
    mode(tap, 752, 0.25, 53)
    mode(tap, 1103, 0.14, 87, 0.47)
    mode(tap, 1672, 0.24, 72)
    mode(tap, 2660, 0.46, 57, -0.7)
    mode(tap, 3164, 0.35, 62, 0.9)
    friction(tap, 107, 0.89, 190, 0.81)
  }
}

function sawari(data: Float32Array, hz: number) {
  // A delayed train of contacts on the shallow ridge. Slightly detuned
  // sidebands break up its upper partials as the string motion changes.
  friction(data, hz, 0.1, 5.8, 0.6)
  for (let h = 3; h <= 44; h++) {
    const pitch = h * hz
    if (pitch > 9400) break
    const f = pitch / 1000
    const weight = 0.13 * band(f, 1.21, 0.45) + 0.17 * band(f, 2.18, 0.58)
      + 0.125 * band(f, 3.32, 0.68)
    const phase = 1.48 * h + 0.98 * Math.cos(h * 4.3)
    const decay = 2.8 + 0.22 * f * f
    mode(data, pitch, weight, decay, phase)
    mode(data, pitch * (1 + 0.006 * Math.sin(h * 1.73)), -weight * 0.69, decay * 1.48, phase + 0.4)
  }
}

function air(data: Float32Array, hz: number) {
  friction(data, hz + 5, 0.31, 0, 0.48)
  friction(data, hz + 11, 0.58, 25, 0.67)
  // The jet makes a rush of air, filtered by both the bamboo bore and
  // the blowing edge. A gentle roll-off keeps the sustained noise soft.
  const r = 0.976, a = 2 * r * Math.cos(tau * Math.min(7200, hz * 3) / modelRate)
  const b = 2 * 0.935 * Math.cos(tau * 2130 / modelRate)
  let x = 0, y = 0, u = 0, v = 0, low = 0
  for (let i = 0; i < data.length; i++) {
    const input = data[i] ?? 0
    const bore = a * x - r * r * y + input
    const edge = b * u - 0.935 ** 2 * v + input
    y = x
    x = bore
    v = u
    u = edge
    low += 0.48 * (input + 0.14 * (x - y) + 0.33 * (u - v) - low)
    data[i] = low
  }
}

function membrane(data: Float32Array, hz: number, rim: boolean) {
  if (rim) {
    mode(data, 1132, 0.49, 64)
    mode(data, 1882, 0.28, 80, -0.4)
    mode(data, 2831, 0.36, 110)
    mode(data, 4219, 0.21, 146)
    friction(data, 32, 0.68, 280, 0.9)
  } else {
    // Both heads sing through the shell. The upper member of the pair
    // can briefly dominate the low one after a firm centre stroke.
    mode(data, hz, 0.78, 12)
    mode(data, hz * 0.805, 0.18, 15, -0.5)
    mode(data, hz * 1.158, 0.27, 19, 0.4)
    mode(data, hz * 1.383, 0.32, 26, 1.3)
    mode(data, hz * 1.77, 1.04, 13.8, -0.9)
    mode(data, hz * 2.416, 0.27, 23)
    mode(data, hz * 2.54, 0.25, 27, 0.57)
    mode(data, hz * 3.296, 0.26, 34, 1.9)
    mode(data, hz * 1.49, 1.11, 138, 0.37)
    mode(data, hz * 2.095, 0.41, 92, 0.65)
    friction(data, 81, 0.34, 168, 0.73)
  }
}

export function renderLayer(layer: Layer, hz: number) {
  const data = new Float32Array(Math.ceil(duration[layer] * modelRate))
  switch (layer) {
    case 'Koto':
    case 'Shamisen': pluck(data, hz, layer === 'Koto'); break
    case 'Tsume':
    case 'Bachi': impact(data, layer === 'Tsume'); break
    case 'Buzz': sawari(data, hz); break
    case 'Flute':
      mode(data, hz, 0.58, 0)
      mode(data, hz * 3, 0.067 / (1 + (hz / 690) ** 2), 0, -0.4)
      mode(data, hz * 5, 0.043 / (1 + (hz / 510) ** 2), 0, 1.4)
      break
    case 'Harmonics':
      mode(data, hz * 2, 0.51, 0, 0.8)
      mode(data, hz * 3, 0.135, 0, 0.4)
      mode(data, hz * 4, 0.111, 0, -0.4)
      mode(data, hz * 6, 0.053, 0, 2.4)
      mode(data, hz * 7, 0.049, 0, -1)
      break
    case 'Breath': air(data, hz); break
    case 'Drum':
    case 'Rim': membrane(data, hz, layer === 'Rim'); break
  }
  const attack = layer === 'Buzz' ? 164 : layer === 'Koto' ? 52 : layer === 'Shamisen' ? 82 : 9
  for (let i = 0; i < attack; i++) data[i] = (data[i] ?? 0) * i / attack
  return data
}
