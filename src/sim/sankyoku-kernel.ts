/** Short, original mono excitations, rendered lazily once per register.
 * The voice transposes down by at most one octave, so these modes stay
 * below Nyquist. Continuous bends, dynamics and note lengths live on the
 * shared AudioContext clock. Nothing here needs to run in a frame loop. */
export const modelRate = 24000
const tau = Math.PI * 2
const duration = {
  Koto: 3.4, Shamisen: 0.89, Buzz: 0.89,
  Flute: 3.4, Breath: 3.4, Drum: 0.7, Rim: 0.7,
}
export type Layer = keyof typeof duration

// A damped sinusoid in second-order recurrence form. Zero out modes near
// the folding frequency and retire each one below -72 dB.
function mode(data: Float32Array, hz: number, amplitude: number, decay: number, phase = 0) {
  if (hz > 9500 || !amplitude) return
  const w = tau * hz / modelRate
  const r = Math.exp(-decay / modelRate)
  const a = 2 * r * Math.cos(w), b = r * r
  let last = Math.sin(phase) * amplitude
  let prior = Math.sin(phase - w) * amplitude / r
  const end = Math.min(data.length, Math.ceil(modelRate * 8.3 / decay))
  for (let i = 0; i < end; i++) {
    data[i] = (data[i] ?? 0) + last
    const next = a * last - b * prior
    prior = last
    last = next
  }
}

// Deterministic noise under the pick, across the blowing edge or against
// the skin. A pair of losses gives a band of air instead of full-band hiss.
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

function pluck(data: Float32Array, hz: number, koto: boolean) {
  // A pluck near the bridge excites many harmonics. The first null
  // depends on finger position. Stiffness progressively sharpens them.
  const position = koto ? 0.137 : 0.086
  const stiffness = koto ? 0.000074 : 0.00019
  for (let n = 1; n <= 20; n++) {
    const pitch = hz * n * Math.sqrt(1 + stiffness * (n * n - 1))
    if (pitch > 9500) break
    const coupling = Math.sin(Math.PI * n * position) / Math.sin(Math.PI * position)
    const gain = (koto ? 0.53 : 0.43) * coupling / n ** (koto ? 1.73 : 1.49)
    const decay = koto ? 0.45 + 0.12 * n * n : 2.3 + 0.23 * n * n
    mode(data, pitch, gain, decay)
    // Two polarizations decay at different rates, giving the ringing
    // strings a gentle beat after the initial bright attack.
    if (n <= 4) mode(data, pitch * 1.0022, gain * 0.28, decay * 1.76, 0.3 * n)
  }
  if (koto) {
    mode(data, 186, 0.11, 19)
    mode(data, 382, 0.064, 38)
    mode(data, 913, 0.088, 67)
    friction(data, hz, 0.34, 201, 0.78)
  } else {
    // The bachi catches the string and strikes a skin resonator.
    mode(data, 426, 0.23, 69)
    mode(data, 754, 0.17, 86, 0.4)
    mode(data, 2281, 0.18, 154)
    friction(data, hz, 0.65, 260, 0.94)
  }
}

function sawari(data: Float32Array, hz: number) {
  // Short pulses of contact as the string crosses the shallow ridge.
  // A shrinking contact window brightens the buzz before it dies away.
  for (let h = 3; h <= 28; h++) {
    const pitch = h * hz
    if (pitch > 9500) break
    const band = Math.min(1, pitch / 1350) / (1 + (pitch / 5400) ** 2)
    mode(data, pitch, 0.21 * band, 7 + h * 0.28, 1.44 * h)
    mode(data, pitch * 1.003, -0.11 * band, 13 + h * 0.23, 1.6 * h)
  }
}

function bamboo(data: Float32Array, hz: number, airy: boolean) {
  if (airy) {
    friction(data, hz + 5, 0.24, 0, 0.6)
    friction(data, hz + 11, 0.74, 37, 0.69)
    // Resonance of the bore around the turbulent edge noise.
    const r = 0.974
    const a = 2 * r * Math.cos(tau * hz * 2 / modelRate)
    let x = 0, y = 0
    for (let i = 0; i < data.length; i++) {
      const next = a * x - r * r * y + (data[i] ?? 0)
      y = x
      x = next
      data[i] = (data[i] ?? 0) + 0.07 * (x - y)
    }
    return
  }
  mode(data, hz, 0.57, 0)
  mode(data, hz * 2, 0.17, 0.8, 0.4)
  mode(data, hz * 3, 0.052, 0, 0.3)
  mode(data, hz * 4, 0.065, 3)
  mode(data, hz * 5, 0.023, 1.4)
  // Gradual beating of the second harmonic as the breath steadies.
  mode(data, hz * 2 - 3.3, 0.091, 1.4, 1.2)
  mode(data, hz * 2 + 4.8, 0.041, 0)
}

function membrane(data: Float32Array, hz: number, rim: boolean) {
  if (rim) {
    mode(data, 1132, 0.58, 75)
    mode(data, 2831, 0.43, 117)
    mode(data, 4219, 0.25, 144)
    friction(data, 32, 0.84, 280, 0.97)
  } else {
    mode(data, hz, 0.78, 12)
    mode(data, hz * 1.14, 0.25, 21, 0.3)
    mode(data, hz * 1.59, 0.42, 22)
    mode(data, hz * 2.13, 0.29, 38, -0.6)
    mode(data, hz * 2.3, 0.22, 48)
    mode(data, hz * 2.91, 0.2, 73)
    friction(data, 81, 0.59, 186, 0.87)
  }
}

export function renderLayer(layer: Layer, hz: number) {
  const data = new Float32Array(Math.ceil(duration[layer] * modelRate))
  switch (layer) {
    case 'Koto':
    case 'Shamisen': pluck(data, hz, layer === 'Koto'); break
    case 'Buzz': sawari(data, hz); break
    case 'Flute':
    case 'Breath': bamboo(data, hz, layer === 'Breath'); break
    case 'Drum':
    case 'Rim': membrane(data, hz, layer === 'Rim'); break
  }
  // Excitations are not playback samples. Keep their linear headroom
  // until all layers and voices meet in the soft output stage.
  const attack = layer === 'Koto' ? 17 : 6
  for (let i = 0; i < attack; i++) data[i] = (data[i] ?? 0) * i / attack
  return data
}
