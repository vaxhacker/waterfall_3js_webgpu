// Keep the output band below Nyquist when a slice is read at higher speed.
// Two passes through a fourth-order Butterworth remove the filter delay.
function lowPass(x: Float32Array, fraction: number) {
  const k = Math.tan((Math.PI / 2) * fraction)
  for (const pole of [Math.PI / 8, (3 * Math.PI) / 8]) {
    const damping = 2 * Math.cos(pole) * k
    const scale = 1 / (1 + damping + k * k)
    const gain = k * k * scale
    const a = 2 * (k * k - 1) * scale
    const b = (1 - damping + k * k) * scale
    for (const direction of [1, -1]) {
      const first = direction === 1 ? 0 : x.length - 1
      let u = (1 - gain) * (x[first] ?? 0)
      let v = (gain - b) * (x[first] ?? 0)
      for (let i = first; i >= 0 && i < x.length; i += direction) {
        const input = (x[i] ?? 0) * gain
        const y = input + u
        u = 2 * input - a * y + v
        v = input - b * y
        x[i] = y
      }
    }
  }
}

// Find a nearby grain with a matching leading edge. Sample the overlap at
// a bounded number of points so long steps don't make the search expensive.
function match(x: Float32Array, previous: number, target: number, hop: number, ratio: number) {
  const radius = Math.floor(hop / (2 * Math.min(1, ratio)))
  // An odd stride avoids repeatedly sampling matching zero crossings.
  const stride = Math.floor(hop / 48) | 1
  const low = Math.max(0, target - radius)
  const high = Math.min(x.length - 2 * hop, target + radius)
  let offset = target
  let best = Infinity
  const scan = (from: number, to: number, step: number) => {
    for (let at = from; at <= to; at += step) {
      let error = 0
      let power = 0
      for (let i = 0; i < hop; i += stride) {
        const a = x[previous + i] ?? 0
        const b = x[at + i] ?? 0
        error += (a - b) * (a - b)
        power += a * a + b * b
      }
      const score = error / (power + 1e-16) + 0.002 * ((at - target) / hop) ** 2
      if (score < best) {
        best = score
        offset = at
      }
    }
  }
  const coarse = Math.max(1, Math.floor(hop / 168))
  scan(low, high, coarse)
  if (coarse > 1) scan(Math.max(low, offset - coarse), Math.min(high, offset + coarse), 1)
  return offset
}

// Resampling sets the pitch. Overlap whole grains back onto the original
// timeline, keeping the attack in place and never reading another step.
function transpose(x: Float32Array, rate: number, ratio: number) {
  const source = new Float32Array(1 + Math.floor((x.length - 1) / ratio))
  for (let i = 0; i < source.length; i++) {
    const t = i * ratio
    const j = Math.floor(t)
    const a = x[j] ?? 0
    source[i] = a + (t - j) * ((x[j + 1] ?? a) - a)
  }
  const hop = Math.max(1, Math.floor(Math.min(rate * 0.016, x.length / 3, source.length / 3)))
  let offset = 0
  x.set(source.subarray(0, hop))
  for (let start = hop; start < x.length; start += hop) {
    const target = Math.round((start + hop) / ratio) - hop
    const anchor = Math.max(0, Math.min(source.length - 2 * hop, target))
    const next = match(source, offset + hop, anchor, hop, ratio)
    for (let i = 0; i < hop && start + i < x.length; i++) {
      const s = i / hop
      const fade = s * s * (3 - 2 * s)
      const a = source[offset + hop + i] ?? 0
      x[start + i] = a + fade * ((source[next + i] ?? 0) - a)
    }
    offset = next
  }
}

// A Hilbert transformer gives the quadrature signal for single-sideband
// modulation. Its odd taps are 2/(π n). Integrating exp(-n t) on a log grid
// approximates 1/n with a short bank of two-sample recurrences. Symmetric
// passes keep the real and quadrature paths aligned, even on a short step.
function shift(x: Float32Array, phaseStep: number) {
  const quadrature = new Float32Array(x.length)
  for (let k = -10; k <= 2; k++) {
    const t = Math.exp(k)
    const decay = Math.exp(-2 * t)
    const weight = (2 / Math.PI) * t * Math.exp(-t)
    let a = 0
    let b = 0
    for (let i = 0; i < x.length; i++) {
      quadrature[i] = (quadrature[i] ?? 0) + weight * a
      const next = (x[i] ?? 0) + decay * b
      b = a
      a = next
    }
    a = 0
    b = 0
    for (let i = x.length - 1; i >= 0; i--) {
      quadrature[i] = (quadrature[i] ?? 0) - weight * a
      const next = (x[i] ?? 0) + decay * b
      b = a
      a = next
    }
  }
  for (let i = 0; i < x.length; i++) {
    const angle = phaseStep * i
    x[i] = (x[i] ?? 0) * Math.cos(angle) - (quadrature[i] ?? 0) * Math.sin(angle)
  }
}

/** Process exactly one step, [start, end). Offset is in Hz after transposition. */
export function transform(
  samples: Float32Array,
  start: number,
  end: number,
  rate: number,
  semitones: number,
  hertz: number,
): void {
  if (!semitones && !hertz) return
  let active = false
  for (let i = start; i < end; i++) {
    if (!Number.isFinite(samples[i])) samples[i] = 0
    else if (samples[i]) active = true
  }
  if (!active || end - start < 8) return
  const x = samples.slice(start, end)
  const ratio = 2 ** (semitones / 12)
  const band = (1 - (2 * Math.max(0, hertz)) / rate) / ratio
  if (band < 1) lowPass(x, Math.max(0.01, 0.9 * band))
  if (semitones) transpose(x, rate, ratio)
  if (hertz) shift(x, (2 * Math.PI * hertz) / rate)

  // Meet the adjacent slices at their original endpoints. The outer splice
  // and gate still control the transition between distinct source slices.
  const edge = Math.max(1, Math.min(Math.round(0.001 * rate), Math.floor(x.length / 8)))
  for (let i = 0; i < x.length; i++) {
    const dry = samples[start + i] ?? 0
    const t = Math.min(1, i / edge, (x.length - 1 - i) / edge)
    const mix = t * t * (3 - 2 * t)
    samples[start + i] = (1 - mix) * dry + mix * (x[i] ?? 0)
  }
}
