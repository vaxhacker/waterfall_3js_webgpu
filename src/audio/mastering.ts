import { eqResponseDb } from '@waterfallsim/sdk/audio/decibels'
import { fourier } from '@waterfallsim/sdk/audio/fourier'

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

/** Engine 5 keeps the minimum-phase path of engine 1 with matched filters. */
export const matchedEngine = 5
export const isLinearPhase = (engine: number) => engine >= 2 && engine < matchedEngine

type Analog = readonly [b: number, c: number, d: number, e: number, f: number, g: number]
// (b s² + c s + d) / (e s² + f s + g) with the corner at one. These are the
// prototypes that masterCoefficients warps, so both engines share a target.
function prototype({ type, q, gain }: MasterSection): Analog {
  const a = 10 ** (gain / 40), root = Math.sqrt(a)
  const shelf = type === 'lowshelf' || type === 'highshelf'
  const w = 1 / (shelf ? Math.min(1.41, Math.max(.35, q)) : q)
  switch (type) {
    case 'lowpass': return [0, 0, 1, 1, w, 1]
    case 'highpass': return [1, 0, 0, 1, w, 1]
    case 'bandpass': return [0, w, 0, 1, w, 1]
    case 'notch': return [1, 0, 1, 1, w, 1]
    case 'allpass': return [1, -w, 1, 1, w, 1]
    case 'peaking': return [1, w * a, 1, 1, w / a, 1]
    case 'lowshelf': return [a, a * root * w, a * a, a, root * w, 1]
    case 'highshelf': return [a * a, a * root * w, a, 1, root * w, a]
  }
}

// Gaussian elimination with row pivoting. A singular system leaves
// non-finite values, which the caller rejects with the unstable designs.
function solve(rows: number[][]) {
  const n = rows.length
  for (let i = 0; i < n; i++) {
    let pivot = i
    for (let j = i + 1; j < n; j++) if (Math.abs(rows[j]![i]!) > Math.abs(rows[pivot]![i]!)) pivot = j
    const row = rows[pivot]!
    rows[pivot] = rows[i]!
    rows[i] = row
    for (let j = 0; j < n; j++) {
      if (j === i) continue
      const other = rows[j]!, factor = other[i]! / row[i]!
      for (let k = i; k <= n; k++) other[k] = other[k]! - factor * row[k]!
    }
  }
  return rows.map((row, i) => row[n]! / row[i]!)
}

// The minimum-phase polynomial whose power is c + p s + q s².
function polynomial(c: number, p: number, q: number) {
  const low = Math.sqrt(c), high = Math.sqrt(c + p + q), w = (low + high) / 2
  const first = (w + Math.sqrt(w * w - q / 4)) / 2
  return [first, (low - high) / 2, q / (16 * first)] as const
}

/** Fit a biquad to the analog curve instead of warping the frequency axis.
 * With s = sin²(πf / rate) the power of any biquad is a ratio of two
 * quadratics, so chosen points on the curve give a small linear system.
 * Fall back when no stable filter passes through them. */
export function matchedCoefficients(point: MasterSection, rate: number): Biquad {
  const { type, hz, q } = point
  if (type === 'allpass') return masterCoefficients(point, rate)
  const analog = prototype(point), nyquist = rate / 2
  const inside = hz <= .98 * nyquist
  const center = inside ? hz : .98 * nyquist
  const upper = (center + nyquist) / 2
  const sine = (f: number) => Math.sin(Math.PI * f / rate) ** 2
  const unit = sine(center)
  function power(f: number) {
    const [b, c, d, e, g, h] = analog, x = (f / hz) ** 2
    return ((d - b * x) ** 2 + c * c * x) / ((h - e * x) ** 2 + g * g * x)
  }
  // Keep the exact zeros of cuts and notches. Fit only what remains.
  const notch = type === 'notch' && inside
  const zero = type === 'highpass' || notch
  const terms = (t: number) => zero ? [notch ? (1 - t) ** 2 : t * t] : type === 'bandpass' ? [t, t * t] : [1, t, t * t]
  const count = terms(0).length
  function numerator(x: number[]) {
    if (zero) {
      const g = Math.sqrt(x[0]!) / (4 * unit)
      return [g, -2 * (notch ? 1 - 2 * unit : 1) * g, g] as const
    }
    const [c, p, r] = count === 2 ? [0, x[0]!, x[1]!] : [x[0]!, x[1]!, x[2]!]
    return polynomial(c, p / unit, r / unit / unit)
  }
  function stable(b: readonly [number, number, number], a1: number, a2: number): Biquad | undefined {
    if (Math.abs(a2) < 1 && Math.abs(a1) < 1 + a2 && b.every(Number.isFinite)) return [...b, 1, a1, a2]
    return
  }
  // Poles and zeros both follow the curve. A peak also needs a level top.
  function fit(points: number[], peak = false) {
    const rows = points.map(f => {
      const t = sine(f) / unit, m = power(f)
      return [...terms(t), -m * t, -m * t * t, m]
    })
    if (peak) {
      const m = power(center)
      rows.push([...(count === 2 ? [1, 2] : [0, 1, 2]), -m, -2 * m, 0])
    }
    const x = solve(rows)
    const [a0, a1, a2] = polynomial(1, x[count]! / unit, x[count + 1]! / unit / unit)
    const [b0, b1, b2] = numerator(x)
    return stable([b0 / a0, b1 / a0, b2 / a0], a1 / a0, a2 / a0)
  }
  // Sample the analog poles directly and fit only the zeros. This holds a
  // sharp resonance near the top, where the free fit can wander.
  function ring(points: number[]) {
    const [, , , e, f, g] = analog
    const w = 2 * Math.PI * hz / rate * Math.sqrt(g / e), k = f / Math.sqrt(e * g) / 2
    const bend = Math.sqrt(Math.abs(1 - k * k)) * w
    const a1 = k < 1 ? -2 * Math.exp(-k * w) * Math.cos(bend) : -Math.exp(bend - k * w) - Math.exp(-bend - k * w)
    const a2 = Math.exp(-2 * k * w)
    const rows = points.map(p => {
      const s = sine(p)
      const poles = (1 + a1 + a2) ** 2 - 4 * s * (a1 + 4 * a2 + a1 * a2) + 16 * a2 * s * s
      return [...terms(s / unit), power(p) * poles]
    })
    return stable(numerator(solve(rows)), a1, a2)
  }
  const wide = () => fit([0, center, center / 2, upper, center / 4]) ??
    ring([0, center, center / 2]) ?? ring([0, center, upper])
  function match() {
    switch (type) {
      case 'lowpass': return ring([0, center, upper]) ?? wide()
      case 'highpass': return (q <= 1.5 ? fit([center, center / 2, center / 4]) : undefined) ?? ring([center])
      case 'notch': return inside ? fit([0, center / 2, upper]) ?? ring([0]) : wide()
      case 'bandpass': return (inside ? fit([center, center / 2, upper], true) : undefined) ?? ring([center, center / 2])
      case 'peaking': return inside ? fit([0, center, center / 2, upper], true) : wide()
      default: return wide()
    }
  }
  return match() ?? masterCoefficients(point, rate)
}

/** One section at the rate where it runs. Every engine reads this. */
export function sectionCoefficients(point: MasterSection, rate: number, engine: number, doubled = false) {
  if (engine === matchedEngine) return matchedCoefficients(point, doubled ? 2 * rate : rate)
  // An internal higher rate cannot restore frequencies above host Nyquist.
  return masterCoefficients(corner(point, rate), doubled ? 2 * rate : rate)
}

const scale = (rate: number) => rate <= 48000 ? 1 : rate <= 96000 ? 2 : 4
// Keep the entire 20 kHz dial (or the 0.49 × rate ceiling) inside the
// passband, even on 16/32 kHz devices with a very narrow transition.
const radius = (rate: number) => 20000 > rate * .46 ? 512 : 128

/** One delay per lane regardless of band count. The resampling delay
 * disappears in linear mode when we take the aggregate magnitude. */
export function masterDelay(rate: number, engine: number, oversample: boolean) {
  if (!isLinearPhase(engine)) return engine && oversample ? radius(rate) / 2 : 0
  return (2048 << (engine - 2)) * scale(rate)
}

// For a linear time-invariant cascade, upsampling → interpolation → EQ →
// antialias filtering → decimation is one convolution at the host rate.
// Fold both rate-conversion filters into this symmetric, gain-two halfband
// (Kaiser β=14). Process its impulse at twice the rate and keep every other
// sample. The even polyphase branch is exactly unity for a flat setting.
export function doubleRateImpulse(rate = 48000) {
  const halfBandRadius = radius(rate)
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

const converters = new Map<number, Float64Array>()
function converter(rate: number) {
  const width = radius(rate)
  let taps = converters.get(width)
  if (!taps) {
    taps = doubleRateImpulse(rate)
    converters.set(width, taps)
  }
  return taps
}

function corner(point: MasterSection, rate: number) {
  return point.hz > rate * .49 ? { ...point, hz: rate * .49 } : point
}

// Exact two-phase form of a recursive section at twice the host rate.
// Multiply B(z)/A(z) by A(-z)/A(-z). The denominator now has only
// even powers. Group adjacent odd/even samples into one host frame.
// The odd branch crosses back to even one frame later.
export function doubleRateSection(point: MasterSection, rate: number, engine = 1) {
  const [b0, b1, b2, , a1, a2] = sectionCoefficients(point, rate, engine, true)
  return {
    feedback: [1, 2 * a2 - a1 * a1, a2 * a2],
    even: [b0, b2 - b1 * a1 + b0 * a2, b2 * a2],
    odd: [b1 - b0 * a1, b1 * a2 - b2 * a1],
  }
}

// K[2n] is a single unit tap. K[2n-1] starts with the one-frame
// cross-phase delay and includes the complete interpolation filter.
export function doubleRateOutput(rate: number) {
  const h = converter(rate)
  const even = new Float32Array(radius(rate) + 1)
  even[radius(rate) / 2] = 1
  const odd = Float32Array.from(even, (_, i) => i ? h[2 * i - 1]! : 0)
  return { even, odd }
}

function impulse(sections: readonly MasterSection[], rate: number, length: number, doubled: boolean) {
  const factor = doubled ? 2 : 1
  const x = new Float64Array(length * factor)
  if (doubled) x.set(converter(rate))
  else x[0] = 1
  let end = doubled ? converter(rate).length : 1
  for (const point of sections) {
    // An internal higher rate cannot restore frequencies above host Nyquist.
    const [b0, b1, b2, , a1, a2] = masterCoefficients(corner(point, rate), rate * factor)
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
  if (!isLinearPhase(engine)) throw new RangeError('Only linear phase uses a finite EQ kernel')
  const length = 2 * delay
  if (!sections.length) {
    const flat = new Float32Array(length)
    flat[delay] = 1
    return flat
  }

  // Transform one cascade, removing its phase only after combining bands.
  // Use a longer analysis period to keep ringing away from the window edge.
  const n = Math.max(2 * length, 16384 * scale(rate))
  const re = impulse(sections, rate, n, doubled)
  const im = new Float64Array(n)
  const fft = transform(n)
  fft(re, im)
  for (let i = 0; i < n; i++) re[i] = Math.hypot(re[i]!, im[i]!) / n
  // Swapping real and imaginary buffers makes our forward FFT run
  // backwards. The division by n above accounts for its inverse scale.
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
  const half = n >> 1
  const mask = half - 1
  // Pack even and odd samples as the real and imaginary channels of a
  // half-size FFT. Centering the symmetric taps makes the final transform
  // real. Keep its sign because the wet branch can cancel against dry.
  const re = new Float64Array(half), im = new Float64Array(half)
  for (let i = 0; i < taps.length; i += 2) {
    const j = ((i - delay) >> 1) & mask
    re[j] = taps[i]!
    im[j] = taps[i + 1]!
  }
  transform(half)(re, im)
  const bins = new Float64Array(n)
  // Separate the even and odd transforms using conjugate symmetry, then
  // account for the one-sample offset of the odd taps. Mirror the result
  // around Nyquist so the interpolator can wrap through DC as usual.
  for (let k = 0; k <= half; k++) {
    const j = k & mask, mirror = -k & mask
    const angle = Math.PI * k / half
    const even = re[j]! + re[mirror]!
    const oddReal = im[j]! + im[mirror]!
    const oddImag = re[mirror]! - re[j]!
    const value = (even + Math.cos(angle) * oddReal + Math.sin(angle) * oddImag) / 2
    bins[k] = value
    if (k) bins[n - k] = value
  }
  return bins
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
  return frequencies.map(masterResponse(sections, rate, engine, oversample, wet, dry))
}

export function masterResponse(
  sections: readonly MasterSection[], rate: number, engine: number, oversample: boolean,
  wet: number, dry: number,
): (hz: number) => number {
  const db = (x: number, y: number) => eqResponseDb(Math.hypot(dry + wet * x, wet * y))
  if (!wet || !sections.length) return () => db(1, 0)
  if (isLinearPhase(engine)) {
    const item = kernel(sections, rate, engine, oversample)
    item.spectrum ??= analyze(item.taps, masterDelay(rate, engine, oversample))
    const bins = item.spectrum
    return hz => {
      const x = bins.length * Math.min(0.5, hz / rate)
      return db(interpolate(bins, x), 0)
    }
  }
  const cascade = sections.map(point => sectionCoefficients(point, rate, engine, oversample))
  function response(w: number) {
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
    return { x, y }
  }
  return hz => {
    const w = 2 * Math.PI * Math.min(0.5, hz / rate)
    if (!oversample) {
      const { x, y } = response(w)
      return db(x, y)
    }
    // Downsampling folds the filtered image into the baseband. The
    // symmetric converter's two weights add to one after delay removal.
    const h = converter(rate), center = radius(rate)
    let k = .5
    for (let i = 1; i < center; i += 2) k += h[center + i]! * Math.cos(w * i / 2)
    const base = response(w / 2), image = response(w / 2 + Math.PI)
    return db(k * base.x + (1 - k) * image.x, k * base.y + (1 - k) * image.y)
  }
}
