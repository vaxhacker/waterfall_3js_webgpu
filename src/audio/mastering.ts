import { fourier } from './fourier'

export type MasterSection = { type: BiquadFilterType; hz: number; q: number; gain: number }
type Biquad = readonly [number, number, number, number, number, number]

/** Prewarp each analog prototype at its own corner, then substitute
 * s = (1 - z⁻¹)/(1 + z⁻¹). Coefficients are in Web Audio IIR order.
 * The shelf damping uses Q directly so boosts and cuts stay reciprocal. */
export function masterCoefficients({ type, hz, q, gain }: MasterSection, rate: number): Biquad {
  const k = Math.tan(Math.PI * Math.min(0.49, hz / rate))
  const k2 = k * k
  const a = 10 ** (gain / 40)
  const slope = type === 'lowshelf' || type === 'highshelf' ? Math.min(1.41, Math.max(0.35, q)) : q
  const width = k / slope
  // Expand numerator and denominator polynomials with terms s², s and 1.
  function section(b: number, c: number, d: number, e = 1, f = width, g = k2): Biquad {
    const norm = 1 / (e + f + g)
    return [
      (b + c + d) * norm, 2 * (d - b) * norm, (b - c + d) * norm,
      1, 2 * (g - e) * norm, (e - f + g) * norm,
    ]
  }
  switch (type) {
    case 'lowpass': return section(0, 0, k2)
    case 'highpass': return section(1, 0, 0)
    case 'bandpass': return section(0, width, 0)
    case 'notch': return section(1, 0, k2)
    case 'allpass': return section(1, -width, k2)
    case 'peaking': return section(1, width * a, k2, 1, width / a)
    case 'lowshelf': return section(a, a * Math.sqrt(a) * width, a * a * k2, a, Math.sqrt(a) * width, k2)
    case 'highshelf': return section(a * a, a * Math.sqrt(a) * width, a * k2, 1, Math.sqrt(a) * width, a * k2)
  }
}

const scale = (rate: number) => rate <= 48000 ? 1 : rate <= 96000 ? 2 : 4
const halfBandRadius = 128

/** One delay per lane regardless of band count. The resampling delay
 * disappears in linear mode when we take the aggregate magnitude. */
export function masterDelay(rate: number, engine: number, oversample: boolean) {
  if (engine < 2) return engine === 1 && oversample ? halfBandRadius / 2 : 0
  return (2048 << (engine - 2)) * scale(rate)
}

// For a linear time-invariant cascade, upsampling → interpolation → EQ →
// antialias filtering → decimation is one convolution at the host rate.
// Fold both rate-conversion filters into this symmetric, gain-two halfband
// (Kaiser β=14). Process its impulse at twice the rate and keep every other
// sample. The even polyphase branch is exactly unity for a flat setting.
export function doubleRateImpulse() {
  function i0(x: number) {
    let sum = 1, term = 1
    for (let j = 1; j <= 32; j++) {
      term *= (x * x) / (4 * j * j)
      sum += term
    }
    return sum
  }
  const beta = 14, norm = i0(beta)
  const h = new Float64Array(2 * halfBandRadius + 1)
  h[halfBandRadius] = 1
  for (let i = 1; i < halfBandRadius; i += 2) {
    const w = i0(beta * Math.sqrt(1 - (i / halfBandRadius) ** 2)) / norm
    const v = (i % 4 === 1 ? 2 : -2) * w / (Math.PI * i)
    h[halfBandRadius - i] = h[halfBandRadius + i] = v
  }
  return h
}

let converter: Float64Array | undefined
function impulse(sections: readonly MasterSection[], rate: number, length: number, doubled: boolean) {
  const factor = doubled ? 2 : 1
  const x = new Float64Array(length * factor)
  if (doubled) {
    converter ??= doubleRateImpulse()
    x.set(converter)
  } else x[0] = 1
  let end = doubled ? 2 * halfBandRadius + 1 : 1
  for (const point of sections) {
    // An internal higher rate cannot restore frequencies above host Nyquist.
    const corner = point.hz > rate * 0.49 ? { ...point, hz: rate * 0.49 } : point
    const [b0, b1, b2, , a1, a2] = masterCoefficients(corner, rate * factor)
    let u = 0, v = 0
    // Above the bass range a section can decay thousands of frames before
    // the window ends. Stop before subnormal arithmetic dominates a drag.
    let i = 0
    for (; i < x.length; i++) {
      if (i >= end && Math.abs(u) + Math.abs(v) < 1e-30) break
      const input = x[i]!
      const out = input * b0 + u
      u = input * b1 - out * a1 + v
      v = input * b2 - out * a2
      x[i] = out
    }
    end = i
  }
  // An IIR can ring indefinitely. Taper its last quarter in the finite
  // approximation, most relevant for very narrow boosts in the low bass.
  const result = x.subarray(0, length)
  const tail = length * 0.75
  for (let i = 0; i < Math.ceil(end / factor); i++) {
    const w = i < tail ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (i - tail) / (length - 1 - tail))
    result[i] = x[i * factor]! * w
  }
  if (doubled) result.fill(0, Math.ceil(end / factor))
  return result
}

const plans = new Map<number, ReturnType<typeof fourier>>()
function transform(size: number) {
  let plan = plans.get(size)
  if (!plan) {
    if (plans.size >= 3) plans.delete(plans.keys().next().value!)
    plan = fourier(size)
    plans.set(size, plan)
  }
  return plan
}

function design(sections: readonly MasterSection[], rate: number, engine: number, doubled: boolean) {
  const delay = masterDelay(rate, engine, doubled)
  const linear = engine >= 2
  const length = linear ? 2 * delay : 16384 * scale(rate)
  if (!sections.length) {
    const flat = new Float32Array(length)
    flat[delay] = 1
    return flat
  }
  if (!linear) return new Float32Array(impulse(sections, rate, length, doubled))

  // Transform one cascade, removing its phase only after combining bands.
  // Use a longer analysis period to keep ringing away from the window edge.
  const n = Math.max(2 * length, 16384 * scale(rate))
  const re = impulse(sections, rate, n, doubled)
  const im = new Float64Array(n)
  const fft = transform(n)
  fft(re, im)
  for (let i = 0; i < n; i++) re[i] = Math.hypot(re[i]!, im[i]!) / n
  im.fill(0)
  fft(im, re)
  // A symmetric odd support with one leading zero gives integer delay,
  // so a dry mix can null sample-for-sample without a fractional delay.
  const h = new Float32Array(length)
  for (let i = 0; i < delay; i++) {
    const w = 0.54 + 0.46 * Math.cos(Math.PI * i / (delay - 1))
    h[delay - i] = h[delay + i] = re[i]! * w
  }
  return h
}

type Kernel = { taps: Float32Array<ArrayBuffer>; spectrum?: ReturnType<typeof analyze> }
const recent = new Map<string, Kernel>()

// Share a few recent designs across playback, preview and stereo lanes.
// Key by value because the host mutates frames in place during automation.
function kernel(sections: readonly MasterSection[], rate: number, engine: number, doubled: boolean) {
  const key = JSON.stringify([rate, engine, doubled, sections])
  let hit = recent.get(key)
  if (!hit) {
    if (recent.size >= 6) recent.delete(recent.keys().next().value!)
    hit = { taps: design(sections, rate, engine, doubled) }
    recent.set(key, hit)
  }
  return hit
}

export function masterKernel(sections: readonly MasterSection[], rate: number, engine: number, oversample: boolean) {
  return kernel(sections, rate, engine, oversample).taps.slice()
}

// Shift out the exact dry delay before taking a zero-padded transform.
// Only the visible editor pays for this. The curve includes truncation,
// conversion, the window and any cancellation against the parallel dry path.
function analyze(taps: Float32Array, delay: number) {
  const n = taps.length * 4
  const re = new Float64Array(n), im = new Float64Array(n)
  re.set(taps.subarray(delay))
  re.set(taps.subarray(0, delay), n - delay)
  transform(n)(re, im)
  return { re, im }
}

function interpolate(bins: Float64Array, position: number) {
  const i = Math.floor(position)
  const t = position - i
  // Periodic eight-point Lagrange interpolation, including around DC.
  let y = 0
  for (let k = -3; k <= 4; k++) {
    let weight = 1
    for (let j = -3; j <= 4; j++) if (j !== k) weight *= (t - j) / (k - j)
    y += bins[(i + k) & (bins.length - 1)]! * weight
  }
  return y
}

export function masterCurve(
  sections: readonly MasterSection[], rate: number, engine: number, oversample: boolean,
  frequencies: readonly number[], wet: number, dry: number,
) {
  const db = (x: number, y: number) => 20 * Math.log10(Math.max(1e-6, Math.hypot(dry + wet * x, wet * y)))
  if (!wet || !sections.length) return frequencies.map(() => db(1, 0))
  if (engine >= 2 || oversample) {
    const item = kernel(sections, rate, engine, oversample)
    item.spectrum ??= analyze(item.taps, masterDelay(rate, engine, oversample))
    const { re, im } = item.spectrum
    return frequencies.map(hz => {
      const x = re.length * Math.min(0.5, hz / rate)
      return db(interpolate(re, x), interpolate(im, x))
    })
  }
  const cascade = sections.map(point => masterCoefficients(point, rate))
  return frequencies.map(hz => {
    const w = 2 * Math.PI * Math.min(0.5, hz / rate)
    const c = Math.cos(w), s = Math.sin(w)
    let x = 1, y = 0
    for (const [b0, b1, b2, , a1, a2] of cascade) {
      // Multiply both polynomials by exp(iw) to center them on the middle term.
      const p = b1 + (b0 + b2) * c, q = (b0 - b2) * s
      const r = a1 + (1 + a2) * c, t = (1 - a2) * s
      const power = r * r + t * t
      const u = (p * r + q * t) / power, v = (q * r - p * t) / power
      const next = x * u - y * v
      y = x * v + y * u
      x = next
    }
    return db(x, y)
  })
}
