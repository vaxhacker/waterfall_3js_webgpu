import type { oxide } from '@waterfallsim/studio/audio/oxide'

/**
 * AUDIOWARMER colour stages. These are original approximations of four
 * circuit families. Both the silent transfer display and the oversampled
 * worklet run this function with independent state per channel.
 */
export const warmModels = ['Original', 'Studio 15', 'Triode', 'Line Iron', 'Germanium', 'Original HD'] as const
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
    // The right side of x = v + .0024 sinh(v/.055) has positive slope everywhere.
    // For x ≥ 0 the solution lies in [0,x]. After 32 halvings even a span of 64 is
    // narrower than 1.5×10⁻⁸.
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
export function warmStage(rate: number, pair: Float64Array, stock?: ReturnType<typeof oxide>) {
  const pole = (hz: number) => -Math.expm1(-2 * Math.PI * hz / rate)
  const original = pole(3200), lift = 1.1, bite = 1.5
  const lean = .13, leaned = lean / Math.sqrt(1 + lean * lean), even = (1 + lean * lean) ** 1.5
  const shelf = 1 / (1 + lift * (1 - original))
  // Tape head resonance and record/play EQ on a 15 ips transport.
  const head = Math.tan(Math.PI * 63 / rate), k = 1 / (1 + head * (head + 1))
  const bias = pole(4400), gap = pole(15800), erase = pole(22500)
  // Normalize the small-signal slope at idle. With a heavier load the
  // plate curvature cancels the valve's even harmonics at ordinary Heat.
  const load = .12, sensitivity = 2.25
  const cathodeIn = pole(28), cathodeOut = pole(2.2), plate = pole(18200)
  const winding = pole(86), leakage = pole(21000)
  const coupling = pole(94), cap = pole(7400)

  // One small state vector per model and channel. Keep the changing
  // numbers local for a whole block. Storing captured JS numbers at
  // every oversampled tick produces garbage on the audio thread.
  const state = [2, 6, 2, 2, 2, 3].map(size => new Float64Array(size))

  function clear(model?: number) {
    if (model === undefined || model === 1) stock?.clear()
    if (model === undefined) {
      for (let i = 0; i < state.length; i++) state[i]!.fill(0)
    } else state[model]?.fill(0)
  }

  function render(model: number, input: Float64Array, out: Float64Array, count: number) {
    const z = state[model] ?? state[0]!
    if (model === 1) {
      const tape = stock?.active ? stock : undefined
      let band = z[0]!, low = z[1]!, pre = z[2]!, magnet = z[3]!, playback = z[4]!, top = z[5]!
      for (let i = 0; i < count; i++) {
        const x = input[i]!
        const b = (band + head * (x - low)) * k, l = low + head * b
        band = 2 * b - band
        low = 2 * l - low
        const signal = x + .21 * b
        pre += bias * (signal - pre)
        // Part of the previous magnetisation remains in the record path.
        const field = 1.65 * (signal + .86 * (signal - pre)) + .14 * magnet
        magnet += erase * (field / Math.sqrt(1 + field * field) - magnet)
        const recorded = tape ? .86 * tape.tick(signal + .86 * (signal - pre), magnet / 1.65) : .86 * magnet / 1.65
        const y = (recorded + .86 * (1 - bias) * playback) / (1 + .86 * (1 - bias))
        playback += bias * (y - playback)
        top += gap * (y - top)
        out[i] = top
      }
      z[0] = band
      z[1] = low
      z[2] = pre
      z[3] = magnet
      z[4] = playback
      z[5] = top
      return
    }
    if (model === 2) {
      // Single-ended valve with a three-halves current law, finite plate
      // load and a cathode envelope that biases a sustained hot note down.
      let cathode = z[0]!, anode = z[1]!
      for (let i = 0; i < count; i++) {
        const x = input[i]!, over = Math.max(0, x - .25)
        cathode += (over > cathode ? cathodeIn : cathodeOut) * (over - cathode)
        const v = Math.max(0, 1 + sensitivity * x / (1 + .8 * cathode))
        const current = v * Math.sqrt(v)
        // At rest current = 1 and its slope is 1.5 × sensitivity. The numerator
        // vanishes, so only its derivative contributes. The (1 + load) terms
        // cancel, giving unit slope before the plate filter.
        const loaded = (current - 1) * (1 + load) / (1.5 * sensitivity * (1 + load * current))
        anode += plate * (loaded - anode)
        out[i] = anode
      }
      z[0] = cathode
      z[1] = anode
      return
    }
    if (model === 3) {
      // Only slowly varying flux drives the core hard. Treble has a
      // direct path even when a strong bass note saturates the core.
      let flux = z[0]!, secondary = z[1]!
      for (let i = 0; i < count; i++) {
        const x = input[i]!
        flux += winding * (x - flux)
        // For large |flux| the core tends to ±1/√8. The x − flux term keeps the
        // part too fast for the winding to follow.
        const core = flux / Math.sqrt(1 + 8 * flux * flux)
        const v = x - flux + core
        secondary += leakage * (v / Math.sqrt(1 + .42 * v * v) - secondary)
        out[i] = secondary
      }
      z[0] = flux
      z[1] = secondary
      return
    }
    if (model === 4) {
      let coupled = z[0]!, capacitor = z[1]!
      for (let i = 0; i < count; i++) {
        const x = input[i]!
        coupled += coupling * (x - coupled)
        const v = x - .8 * coupled, magnitude = Math.min(64, Math.abs(v))
        // Invert x = 2i/(N−i) to get i = Nx/(2+x). Half the table covers just 0 to
        // 2. In a uniform sweep of 100001 inputs up to 64 the largest error
        // against a direct solve was .000054, at the upper limit.
        const position = (pair.length - 1) * magnitude / (2 + magnitude)
        const index = Math.floor(position)
        const drop = pair[index]! + (pair[index + 1]! - pair[index]!) * (position - index)
        capacitor += cap * (Math.sign(v) * drop - capacitor)
        out[i] = capacitor
      }
      z[0] = coupled
      z[1] = capacitor
      return
    }
    if (model === 5) {
      // Original with less folding. A sharp bend makes harmonics past the end of
      // even this rate, and those come back as tones that fit no note. Between two
      // samples draw a straight line, bend all of it, and take the mean. The mean of
      // f from a to b is (F(b) − F(a))/(b − a), where F(x) = √(1+x²) for this bend.
      // Multiplied out it is (a + b)/(√(1+a²) + √(1+b²)). That has no small
      // difference to divide by, so it needs no special case when a meets b.
      // The mean arrives half a sample late. The kernel makes up for that.
      let before = z[0]!, after = z[1]!, last = z[2]! + lean, root = Math.sqrt(1 + last * last)
      for (let i = 0; i < count; i++) {
        const x = input[i]!
        before += original * (x - before)
        const bright = bite * (x + lift * (x - before)) + lean
        const next = Math.sqrt(1 + bright * bright)
        const s = ((bright + last) / (next + root) - leaned) * even / bite
        last = bright
        root = next
        const y = (s + lift * (1 - original) * after) * shelf
        after += original * (y - after)
        out[i] = y
      }
      z[0] = before
      z[1] = after
      z[2] = last - lean
      return
    }
    // Preserve the original pre-emphasis, offset bend and inverse shelf.
    let before = z[0]!, after = z[1]!
    for (let i = 0; i < count; i++) {
      const x = input[i]!
      before += original * (x - before)
      const bright = bite * (x + lift * (x - before)) + lean
      // For f(x) = x/√(1+x²), f′(x) = (1+x²)^(−3/2). Subtracting f(lean) centres
      // silence. Multiplying by 1/f′(lean) cancels the small-signal slope while
      // leaving different bends for the two polarities.
      const s = (bright / Math.sqrt(1 + bright * bright) - leaned) * even / bite
      const y = (s + lift * (1 - original) * after) * shelf
      after += original * (y - after)
      out[i] = y
    }
    z[0] = before
    z[1] = after
  }
  return { clear, render }
}
