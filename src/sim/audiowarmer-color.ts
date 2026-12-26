/**
 * AUDIOWARMER colour stages. These are original approximations of four
 * circuit families. Both the silent transfer display and the oversampled
 * worklet run this function with independent state per channel.
 */
export const warmModels = ['Original', 'Studio 15', 'Triode', 'Line Iron', 'Germanium'] as const
export type WarmModel = (typeof warmModels)[number]
export const warmModel = (index: number) => warmModels[Math.round(index)] ?? 'Original'

// Symmetric germanium pair with a series resistor. Solve the odd transfer
// x = v + 2 R Is sinh(v / nVt) outside the sample loop. A nonuniform table
// gives the bend more resolution than the strongly conducting region.
let pair: Float64Array | undefined
export function diodePair() {
  if (pair) return pair
  const size = 1024
  pair = Float64Array.from({ length: size + 1 }, (_, i) => {
    const x = i === size ? 64 : Math.min(64, 2 * i / (size - i))
    let lo = 0, hi = x
    for (let j = 0; j < 32; j++) {
      const v = (lo + hi) * .5
      if (v + .0024 * Math.sinh(v / .055) < x) lo = v
      else hi = v
    }
    return (lo + hi) * .5
  })
  return pair
}

// Self-contained for serialization to AudioWorkletGlobalScope.
export function warmStage(rate: number, pair: Float64Array) {
  const pole = (hz: number) => -Math.expm1(-2 * Math.PI * hz / rate)
  const original = pole(3200), lift = 1.1, bite = 1.5
  const lean = .13, leaned = lean / Math.sqrt(1 + lean * lean), even = (1 + lean * lean) ** 1.5
  const shelf = 1 / (1 + lift * (1 - original))
  let before = 0, after = 0
  // Tape head resonance and record/play EQ on a 15 ips transport.
  const head = Math.tan(Math.PI * 63 / rate), k = 1 / (1 + head * (head + 1))
  const bias = pole(4400), gap = pole(15800), erase = pole(22500)
  let band = 0, low = 0, pre = 0, magnet = 0, playback = 0, top = 0
  // Normalize the small-signal slope at idle. With a heavier load the
  // plate curvature cancels the valve's even harmonics at ordinary Heat.
  const load = .12, sensitivity = 2.25
  const cathodeIn = pole(28), cathodeOut = pole(2.2), plate = pole(18200)
  let cathode = 0, anode = 0
  const winding = pole(86), leakage = pole(21000)
  let flux = 0, secondary = 0
  const coupling = pole(94), cap = pole(7400)
  let coupled = 0, capacitor = 0

  function clear(model?: number) {
    if (model === undefined || model === 0) before = after = 0
    if (model === undefined || model === 1) band = low = pre = magnet = playback = top = 0
    if (model === undefined || model === 2) cathode = anode = 0
    if (model === undefined || model === 3) flux = secondary = 0
    if (model === undefined || model === 4) coupled = capacitor = 0
  }

  function sample(model: number, x: number) {
    if (model === 1) {
      const b = (band + head * (x - low)) * k, l = low + head * b
      band = 2 * b - band
      low = 2 * l - low
      const signal = x + .21 * b
      pre += bias * (signal - pre)
      // A little of the previous magnetisation remains in the record path.
      const field = 1.65 * (signal + .86 * (signal - pre)) + .14 * magnet
      magnet += erase * (field / Math.sqrt(1 + field * field) - magnet)
      const y = (.86 * magnet / 1.65 + .86 * (1 - bias) * playback) / (1 + .86 * (1 - bias))
      playback += bias * (y - playback)
      top += gap * (y - top)
      return top
    }
    if (model === 2) {
      // Single-ended valve. A three-halves current law, finite plate load
      // and a cathode envelope that biases a sustained hot note down.
      const over = Math.max(0, x - .25)
      cathode += (over > cathode ? cathodeIn : cathodeOut) * (over - cathode)
      const v = Math.max(0, 1 + sensitivity * x / (1 + .8 * cathode))
      const current = v * Math.sqrt(v)
      const loaded = (current - 1) * (1 + load) / (1.5 * sensitivity * (1 + load * current))
      anode += plate * (loaded - anode)
      return anode
    }
    if (model === 3) {
      // Transformer. Only the slowly varying flux drives the core hard.
      // The direct high-frequency path survives a saturated bass note.
      flux += winding * (x - flux)
      const core = flux / Math.sqrt(1 + 8 * flux * flux)
      const v = x - flux + core
      secondary += leakage * (v / Math.sqrt(1 + .42 * v * v) - secondary)
      return secondary
    }
    if (model === 4) {
      coupled += coupling * (x - coupled)
      const input = x - .8 * coupled, magnitude = Math.min(64, Math.abs(input))
      const position = (pair.length - 1) * magnitude / (2 + magnitude)
      const index = Math.floor(position)
      const drop = pair[index]! + (pair[index + 1]! - pair[index]!) * (position - index)
      capacitor += cap * (Math.sign(input) * drop - capacitor)
      return capacitor
    }
    // Preserve the original pre-emphasis, offset bend and inverse shelf.
    before += original * (x - before)
    const bright = bite * (x + lift * (x - before)) + lean
    const s = (bright / Math.sqrt(1 + bright * bright) - leaned) * even / bite
    const y = (s + lift * (1 - original) * after) * shelf
    after += original * (y - after)
    return y
  }
  return { clear, sample }
}
