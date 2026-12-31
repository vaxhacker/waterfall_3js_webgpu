import { eqResponseDb } from '@waterfallsim/sdk/audio/decibels'
import { fourier } from '@waterfallsim/sdk/audio/fourier'

/** (b s² + c s + d) / (e s² + f s + g), with s in units of the corner. */
export type Analog = readonly [b: number, c: number, d: number, e: number, f: number, g: number]
/** A steep slope is a row of sections that no single Web Audio type can
 * describe. Those carry their own analog polynomial. */
export type MasterSection = {
  type: BiquadFilterType; hz: number; q: number; gain: number; analog?: Analog
  /** The corner of the whole slope. Warping bends every section around it, or
   * the parts of a steep bell near the top would drift apart. */
  around?: number
}
export type Biquad = readonly [number, number, number, number, number, number]

/** Prewarp each analog prototype at its own corner, then substitute
 * s = (1 - z⁻¹)/(1 + z⁻¹). Coefficients are in Web Audio IIR order.
 * The shelf damping uses Q directly so boosts and cuts stay reciprocal. */
export function masterCoefficients({ type, hz, q, gain, analog, around = hz }: MasterSection, rate: number): Biquad {
  const k = Math.tan(Math.PI * Math.min(0.49, around / rate)) * (analog ? hz / around : 1)
  const k2 = k * k
  if (analog) {
    const [b, c, d, e, f, g] = analog
    // One real pole. A biquad would leave an uncancelled pair at Nyquist.
    if (!b && !e) {
      const norm = 1 / (f + g * k)
      return [(c + d * k) * norm, (d * k - c) * norm, 0, 1, (g * k - f) * norm, 0]
    }
    const norm = 1 / (e + f * k + g * k2)
    return [
      (b + c * k + d * k2) * norm, 2 * (d * k2 - b) * norm, (b - c * k + d * k2) * norm,
      1, 2 * (g * k2 - e) * norm, (e - f * k + g * k2) * norm,
    ]
  }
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

// Engine numbers are saved in songs. 0 is Classic, 1 warped minimum phase and
// 2-4 its three linear lengths. 5-9 follow the analog curve instead: minimum
// phase, the same three linear lengths, and natural phase.
export const matchedEngine = 5
export const naturalEngine = 9
export const isLinearPhase = (engine: number) => engine >= 2 && engine <= 8 && engine !== matchedEngine
const followsAnalog = (engine: number) => engine >= matchedEngine
/** These already reach the analog curve at the mix rate. */
export const canOversample = (engine: number) => engine > 0 && engine <= matchedEngine
// Frames on each side of the short filter that completes natural phase.
const correctionRadius = 32

// These are the prototypes that masterCoefficients warps, so both kinds of
// engine share a target.
function prototype({ type, q, gain, analog }: MasterSection): Analog {
  if (analog) return analog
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

// Gaussian elimination with row pivoting, in place. A dragged dial refits
// every section, so all of them share one block of memory. A singular system
// leaves non-finite values, which are rejected with the unstable designs.
const system = new Float64Array(30), answer = new Float64Array(5)
function solve(n: number) {
  const width = n + 1, end = n * width
  for (let i = 0; i < n; i++) {
    const top = i * width
    let pivot = top
    for (let j = top + width; j < end; j += width) if (Math.abs(system[j + i]!) > Math.abs(system[pivot + i]!)) pivot = j
    if (pivot !== top) for (let k = i; k <= n; k++) {
      const swap = system[pivot + k]!
      system[pivot + k] = system[top + k]!
      system[top + k] = swap
    }
    for (let j = 0; j < end; j += width) {
      if (j === top) continue
      const factor = system[j + i]! / system[top + i]!
      for (let k = i + 1; k <= n; k++) system[j + k] = system[j + k]! - factor * system[top + k]!
    }
  }
  for (let i = 0; i < n; i++) answer[i] = system[i * width + n]! / system[i * width + i]!
}

// The minimum-phase polynomial whose power is c + p s + q s².
function polynomial(c: number, p: number, q: number) {
  const low = Math.sqrt(c), high = Math.sqrt(c + p + q), w = (low + high) / 2
  const first = (w + Math.sqrt(w * w - q / 4)) / 2
  return [first, (low - high) / 2, q / (16 * first)] as const
}

// Where a candidate is compared with the curve: quarter octaves around the
// corner, then the pole and the zero at their own widths, or a sharp one
// would slip between them.
const quarters = Array.from({ length: 19 }, (_, i) => 2 ** ((i - 12) / 4))
const widths = [0, .25, -.25, .5, -.5, 1, -1, 2, -2]
const places = new Float64Array(quarters.length + 2 * widths.length + 2), levels = new Float64Array(places.length)

/** Fit a biquad to the analog curve instead of warping the frequency axis.
 * With s = sin²(πf / rate) the power of any biquad is a ratio of two
 * quadratics, so chosen points on the curve give a small linear system.
 * No one choice of points suits every curve and corner. Mix the stable ones,
 * each by how closely it follows, so that a turning dial never switches. */
export function matchedCoefficients(point: MasterSection, rate: number): Biquad {
  const { type, hz } = point
  if (type === 'allpass') return masterCoefficients(point, rate)
  const nyquist = rate / 2, analog = prototype(point)
  const [b, c, d, e, f, g] = analog
  const single = !b && !e
  const fits: Biquad[] = candidates(type, hz, analog, rate)
  if (!single && b && d && !point.type.endsWith('pass') && type !== 'notch') {
    // A cut is a boost turned over, whose curve is easier to follow. Its
    // corner is where the zero was.
    const w = Math.sqrt(d / b)
    for (const [b0, b1, b2, , a1, a2] of candidates(type, hz * w, [e * w * w, f * w, g, b * w * w, c * w, d], rate)) {
      if (Math.abs(b2) < b0 && Math.abs(b1) < b0 + b2) fits.push([1 / b0, a1 / b0, a2 / b0, 1, b1 / b0, b2 / b0])
    }
  }
  if (fits.length < 2) return fits[0] ?? masterCoefficients(point, rate)

  const corner = Math.min(hz, .98 * nyquist), dip = b && d ? Math.min(hz * Math.sqrt(d / b), .98 * nyquist) : corner
  const damping = single ? 1 : f / Math.sqrt(e * g), notching = b && d ? c / Math.sqrt(b * d) : damping
  let count = 0
  // Above 21 kHz nobody hears the difference. Do not trade it for the rest.
  const ceiling = Math.min(.95 * nyquist, 21000)
  function look(at: number) {
    const hertz = Math.min(at, ceiling), x = (hertz / hz) ** 2
    places[count] = Math.sin(Math.PI * hertz / rate) ** 2
    levels[count++] = ((d - b * x) ** 2 + c * c * x) / ((g - e * x) ** 2 + f * f * x)
  }
  for (const step of quarters) look(corner * step)
  // A low band still has to come down the right distance at the top.
  look((corner + nyquist) / 2)
  look(ceiling)
  for (const step of widths) look(corner * 2 ** (step * damping))
  for (const step of widths) look(dip * 2 ** (step * notching))
  // What lies 60 dB down cannot be heard next to what passes.
  let floor = 0
  for (let i = 0; i < count; i++) floor = Math.max(floor, levels[i]!)
  floor *= 1e-6
  const total = [0, 0, 0, 1, 0, 0] as [number, number, number, number, number, number]
  let sum = 0
  for (const fit of fits) {
    const [b0, b1, b2, , a1, a2] = fit
    const top = (b0 + b1 + b2) ** 2, below = (1 + a1 + a2) ** 2
    const t1 = 4 * (b0 * b1 + 4 * b0 * b2 + b1 * b2), t2 = 16 * b0 * b2
    const u1 = 4 * (a1 + 4 * a2 + a1 * a2), u2 = 16 * a2
    let worst = 1
    for (let i = 0; i < count; i++) {
      const s = places[i]!, ratio = ((top - s * (t1 - t2 * s)) / (below - s * (u1 - u2 * s)) + floor) / (levels[i]! + floor)
      worst = Math.max(worst, ratio, 1 / ratio)
    }
    const weight = (Math.log(worst) + .002) ** -8
    if (!Number.isFinite(weight)) continue
    sum += weight
    for (const i of [0, 1, 2, 4, 5] as const) total[i] += weight * fit[i]
  }
  if (!sum) return masterCoefficients(point, rate)
  for (const i of [0, 1, 2, 4, 5] as const) total[i] /= sum
  return total
}

function candidates(type: BiquadFilterType, hz: number, analog: Analog, rate: number) {
  const [b, c, d, e, f, g] = analog
  const nyquist = rate / 2, inside = hz <= .98 * nyquist
  const center = inside ? hz : .98 * nyquist, upper = (center + nyquist) / 2
  const sine = (at: number) => Math.sin(Math.PI * at / rate) ** 2
  const unit = sine(center)
  function power(at: number) {
    const x = (at / hz) ** 2
    return ((d - b * x) ** 2 + c * c * x) / ((g - e * x) ** 2 + f * f * x)
  }
  // Keep the exact zeros of cuts and notches. Fit only what remains.
  const single = !b && !e, notch = type === 'notch' && inside, zero = type === 'highpass' || notch
  const count = single ? zero ? 1 : 2 : zero ? 1 : type === 'bandpass' ? 2 : 3
  function terms(at: number, t: number) {
    if (count === 1) system[at] = single ? t : notch ? (1 - t) ** 2 : t * t
    else if (single) {
      system[at] = 1
      system[at + 1] = t
    } else {
      if (count === 3) system[at] = 1
      system[at + count - 2] = t
      system[at + count - 1] = t * t
    }
  }
  function numerator(): readonly [number, number, number] {
    const [x, y, z] = answer as unknown as readonly [number, number, number]
    if (single) {
      if (zero) {
        const level = Math.sqrt(x / (4 * unit))
        return [level, -level, 0]
      }
      const low = Math.sqrt(x), high = Math.sqrt(x + y / unit)
      return [(low + high) / 2, (low - high) / 2, 0]
    }
    if (zero) {
      const level = Math.sqrt(x) / (4 * unit)
      return [level, -2 * (notch ? 1 - 2 * unit : 1) * level, level]
    }
    return count === 2 ? polynomial(0, x / unit, y / unit / unit) : polynomial(x, y / unit, z / unit / unit)
  }
  const list: Biquad[] = []
  function stable(b0: number, b1: number, b2: number, a1: number, a2: number) {
    if (Math.abs(a2) < 1 && Math.abs(a1) < 1 + a2 && Number.isFinite(b0 + b1 + b2)) list.push([b0, b1, b2, 1, a1, a2])
  }
  // Poles and zeros both follow the curve. A peak also needs a level top.
  function fit(points: readonly number[], peak = false) {
    const n = count + (single ? 1 : 2), width = n + 1
    points.forEach((at, i) => {
      const t = sine(at) / unit, m = power(at), row = i * width
      terms(row, t)
      system[row + count] = -m * t
      if (!single) system[row + count + 1] = -m * t * t
      system[row + n] = m
    })
    if (peak) {
      const row = points.length * width, m = power(center)
      if (count === 3) system[row] = 0
      system[row + count - 2] = 1
      system[row + count - 1] = 2
      system[row + count] = -m
      system[row + count + 1] = -2 * m
      system[row + n] = 0
    }
    solve(n)
    const [a0, a1, a2] = polynomial(1, answer[count]! / unit, single ? 0 : answer[count + 1]! / unit / unit)
    const [b0, b1, b2] = numerator()
    stable(b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0)
  }
  // Take the analog poles as they are and fit only the zeros. This holds a
  // sharp resonance near the top, where the free fit can wander. A pole past
  // the top would fold back down, so stop just short of it.
  function ring(points: readonly number[]) {
    const w = Math.min(.985 * Math.PI, 2 * Math.PI * hz / rate * (single ? g / f : Math.sqrt(g / e)))
    let a1 = -Math.exp(-w), a2 = 0
    if (!single) {
      const k = f / Math.sqrt(e * g) / 2, bend = Math.sqrt(Math.abs(1 - k * k)) * w
      a1 = k < 1 ? -2 * Math.exp(-k * w) * Math.cos(bend) : -Math.exp(bend - k * w) - Math.exp(-bend - k * w)
      a2 = Math.exp(-2 * k * w)
    }
    const width = count + 1
    points.forEach((at, i) => {
      const s = sine(at), row = i * width
      terms(row, s / unit)
      system[row + count] = power(at) * ((1 + a1 + a2) ** 2 - 4 * s * (a1 + 4 * a2 + a1 * a2) + 16 * a2 * s * s)
    })
    solve(count)
    const [b0, b1, b2] = numerator()
    stable(b0, b1, b2, a1, a2)
  }
  const half = center / 2, quarter = center / 4
  if (single) {
    fit(zero ? [center, quarter] : [0, center, upper])
    ring(zero ? [center] : [0, center])
  } else if (type === 'highpass') {
    fit([center, half, quarter])
    ring([center])
  } else if (notch) {
    fit([0, half, upper])
    ring([0])
  } else if (type === 'bandpass') {
    if (inside) fit([center, half, upper], true)
    fit([center, half, upper, quarter])
    ring([center, half])
    ring([center, upper])
  } else {
    // Past the top the dip and the center would land on one place, and the fits
    // that need both would vanish with a jump. So the dip stops a little higher.
    const dip = b && d ? Math.min(.995 * nyquist, hz * Math.sqrt(d / b)) : center
    if (type === 'peaking' && inside) fit([0, center, half, upper], true)
    fit([0, center, half, upper, quarter])
    fit([0, center, .8 * center, upper, half])
    if (dip !== center) {
      fit([0, center, dip, upper, half])
      fit([0, center, dip, (center + dip) / 2, upper])
    }
    ring([0, center, half])
    ring([0, center, upper])
  }
  return list
}

/** One section at the rate where it runs. Every engine reads this. */
export function sectionCoefficients(point: MasterSection, rate: number, engine: number, doubled = false) {
  if (followsAnalog(engine)) return matchedCoefficients(point, doubled ? 2 * rate : rate)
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
  if (engine === naturalEngine) return correctionRadius
  if (!isLinearPhase(engine)) return engine && oversample ? radius(rate) / 2 : 0
  return (2048 << (engine - (followsAnalog(engine) ? 6 : 2))) * scale(rate)
}

// For a linear time-invariant cascade, upsampling → interpolation → EQ →
// antialias filtering → decimation is one convolution at the host rate.
// Fold both rate-conversion filters into this symmetric, gain-two halfband
// (Kaiser β=14). Process its impulse at twice the rate and keep every other
// sample. The even polyphase branch is exactly unity for a flat setting.
function bessel(x: number) {
  let sum = 1, term = 1
  for (let j = 1; j <= 32; j++) {
    term *= (x * x) / (4 * j * j)
    sum += term
  }
  return sum
}
export function doubleRateImpulse(rate = 48000) {
  const halfBandRadius = radius(rate)
  const beta = 14, norm = bessel(beta)
  const h = new Float64Array(2 * halfBandRadius + 1)
  h[halfBandRadius] = 1
  for (let i = 1; i < halfBandRadius; i += 2) {
    const w = bessel(beta * Math.sqrt(1 - (i / halfBandRadius) ** 2)) / norm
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

// The cascade as designed on paper, at one frequency.
function analogResponse(sections: readonly MasterSection[]) {
  const bank = sections.map(point => ({ hz: point.hz, terms: prototype(point) }))
  return (f: number) => {
    let x = 1, y = 0
    for (const { hz, terms: [b, c, d, e, g, h] } of bank) {
      const w = f / hz
      const p = d - b * w * w, q = c * w, r = h - e * w * w, t = g * w
      const size = r * r + t * t
      const u = (p * r + q * t) / size, v = (q * r - p * t) / size
      const next = x * u - y * v
      y = x * v + y * u
      x = next
    }
    return [x, y] as const
  }
}

function digitalResponse(cascade: readonly Biquad[]) {
  return (w: number) => {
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
}

/** Natural phase. The matched cascade is right except near the top, so one
 * short filter for the whole EQ adds the analog magnitude and phase that is
 * still missing there. Its delay does not depend on the number of bands. */
export function masterCorrection(
  sections: readonly MasterSection[], rate: number,
  filters: readonly Biquad[] = sections.map(point => matchedCoefficients(point, rate)),
) {
  if (!sections.length) {
    const taps = new Float32Array(2 * correctionRadius + 1)
    taps[correctionRadius] = 1
    return taps
  }
  const n = 512
  const target = analogResponse(sections)
  const matched = digitalResponse(filters)
  // What the matched filters still lack at one point of the grid.
  function missing(bin: number) {
    const cycles = bin / n
    const [x, y] = target(cycles * rate)
    const { x: r, y: t } = matched(2 * Math.PI * cycles)
    const size = r * r + t * t
    return { size, x: (x * r + y * t) / size, y: (y * r - x * t) / size }
  }
  const re = new Float64Array(n), im = new Float64Array(n)
  // Above the last bin that can be heard, more than 70 dB down, the ratio of
  // two silences runs away. Carry on from there with the same delay.
  let edge = n / 2
  while (edge && !(missing(edge * (1 - 1e-7)).size > 1e-7)) edge--
  let phase = 0, slope = 0
  if (edge < n / 2) {
    const near = missing(edge + .01), here = missing(edge + .02)
    phase = Math.atan2(near.y, near.x)
    slope = Math.atan2(here.y * near.x - here.x * near.y, here.x * near.x + here.y * near.y) / .01
  }
  for (let k = 0; k <= n / 2; k++) {
    let u = 1, v = 0
    if (k > edge) {
      u = Math.cos(phase + slope * (k - edge - .01))
      v = Math.sin(phase + slope * (k - edge - .01))
    } else {
      // Step off DC and exact zeros, where both responses vanish together.
      const { size, x, y } = missing(Math.max(k, .01) * (1 - 1e-7)), level = Math.hypot(x, y)
      // Ease the level back to one where little is left. The phase stays.
      const ease = level > 0 && Number.isFinite(level) ? level ** (size / (size + 1e-7)) / level : 0
      if (ease) {
        u = x * ease
        v = y * ease
      }
    }
    // A real filter has no phase at either end. Keep the level there.
    // The conjugate runs our forward transform backwards.
    re[k] = u
    if (k && k < n / 2) {
      im[k] = -v
      re[n - k] = u
      im[n - k] = v
    }
  }
  transform(n)(re, im)
  // Every steep high cut makes the pulse about one frame later. Put the window
  // over it and let the tail grow. Only the start is tied to the delay.
  let energy = 0, moment = 0
  for (let i = -n / 4; i < 3 * n / 4; i++) {
    const e = re[i & (n - 1)]! ** 2
    energy += e
    moment += i * e
  }
  const middle = energy ? Math.max(-correctionRadius, moment / energy) : 0
  const reach = correctionRadius + 1 + Math.min(0, middle)
  const last = Math.min(3 * n / 4 - 1, correctionRadius + Math.max(0, Math.round(middle)))
  const taps = new Float32Array(correctionRadius + last + 1), norm = bessel(6)
  for (let i = -correctionRadius; i <= last; i++) {
    const x = (i - middle) / reach
    if (Math.abs(x) < 1) taps[correctionRadius + i] = re[i & (n - 1)]! / n * bessel(6 * Math.sqrt(1 - x * x)) / norm
  }
  return taps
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
  const im = new Float64Array(n)
  const fft = transform(n)
  let re: Float64Array
  if (followsAnalog(engine)) {
    const target = analogResponse(sections)
    re = new Float64Array(n)
    const step = rate / n, parts = 32
    const level = (at: number) => {
      const [x, y] = target(at)
      return Math.hypot(x, y)
    }
    // A low, sharp band can fall between two bins and vanish. Average the
    // curve over every bin close to one, as a filter of this length does.
    const sharp = sections.flatMap(point => {
      const [b, c, d, e, f, g] = prototype(point)
      const width = point.hz * Math.min(e && g ? f / Math.sqrt(e * g) : 1, b && d ? c / Math.sqrt(b * d) : 1)
      return width < 4 * step ? [[point.hz - 8 * step, point.hz + 8 * step] as const] : []
    })
    for (let i = 0; i <= n / 2; i++) {
      const at = i * step
      let value = 0
      if (i && sharp.some(([low, high]) => at > low && at < high)) {
        for (let k = 0; k < parts; k++) value += level(at + ((k + .5) / parts - .5) * step) / parts
      } else value = level(at)
      re[i] = re[(n - i) % n] = value / n
    }
  } else {
    re = impulse(sections, rate, n, doubled)
    fft(re, im)
    for (let i = 0; i < n; i++) re[i] = Math.hypot(re[i]!, im[i]!) / n
  }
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
  const level = (x: number, y: number) => eqResponseDb(Math.hypot(dry + wet * x, wet * y))
  if (!wet || !sections.length) return () => level(1, 0)
  const response = complexResponse(sections, rate, engine, oversample)
  return hz => {
    const { x, y } = response(hz)
    return level(x, y)
  }
}

/** A 2x section as one at the mix rate, for a moving band. The poles carry
 * over exactly: two samples at the higher rate square them. The numerator is
 * the one whose level stays closest to the real one over the whole range, by
 * least squares of the ratio between the two. */
function halfRateSection(point: MasterSection, rate: number, engine: number): Biquad {
  const [b0, b1, b2, , a1, a2] = sectionCoefficients(point, rate, engine, true)
  const one = 2 * a2 - a1 * a1, two = a2 * a2
  const power = (x: number, y: number, z: number, angle: number) => {
    const s = Math.sin(angle / 2) ** 2
    return (x + y + z) ** 2 - 4 * s * (x * y + 4 * x * z + y * z) + 16 * s * s * x * z
  }
  const center = 2 * Math.PI * Math.min(.45, point.hz / rate), unit = Math.tan(center / 2) ** 2
  // With x = tan² of half the angle, the squared level is a parabola in x. Count
  // x from the band, or a low one would leave nothing to solve.
  const m = new Float64Array(9), v = new Float64Array(3)
  const level = (angle: number) => power(b0, b1, b2, angle / 2) / power(1, a1, a2, angle / 2) * power(1, one, two, angle)
  const add = (angle: number) => {
    const x = Math.tan(angle / 2) ** 2, u = x / unit, wanted = level(angle) * (1 + x) ** 2
    const row = [1 / wanted, u / wanted, u * u / wanted]
    for (let j = 0; j < 3; j++) {
      v[j] = v[j]! + row[j]!
      for (let k = 0; k < 3; k++) m[3 * j + k] = m[3 * j + k]! + row[j]! * row[k]!
    }
  }
  for (let i = 1; i < 16; i++) add(Math.PI * i / 16)
  for (let i = -8; i <= 8; i++) if (center * 2 ** (i / 3) < 3) add(center * 2 ** (i / 3))
  const [low, middle, high] = solveThree(m, v)
  const base = Math.sqrt(low > 0 ? low : level(0)), top = high > 0 ? Math.sqrt(high) / unit : Math.sqrt(level(Math.PI))
  // Where the other two cancel, only this term is left. Close to the top of
  // the range the fit can miss it and would ring there, so keep half of it.
  const dip = base / top, least = level(2 * Math.atan(Math.sqrt(dip))) * (1 + dip) ** 2 / dip
  const side = Math.sqrt(Math.max(least / 2, middle / unit + 2 * top * base))
  return [(top + side + base) / 4, (base - top) / 2, (top - side + base) / 4, 1, one, two]
}
function solveThree(m: Float64Array, v: Float64Array): [number, number, number] {
  const [a, b, c, d, e, f, g, h, i] = m as unknown as [number, number, number, number, number, number, number, number, number]
  const [x, y, z] = v as unknown as [number, number, number]
  const p = e * i - f * h, q = f * g - d * i, r = d * h - e * g, all = a * p + b * q + c * r
  return [
    (x * p + y * (c * h - b * i) + z * (b * f - c * e)) / all,
    (x * q + y * (a * i - c * g) + z * (c * d - a * f)) / all,
    (x * r + y * (b * g - a * h) + z * (a * e - b * d)) / all,
  ]
}

/** A moving band solves its change at the mix rate, on the curve of its
 * engine. For the plain shapes the matched filter comes closest to 2x. The
 * sections of a steep one lean on each other and need the real curve. */
export function movingCoefficients(point: MasterSection, rate: number, engine: number, doubled: boolean): Biquad {
  const twice = doubled && canOversample(engine) && !followsAnalog(engine)
  if (twice && point.analog) return halfRateSection(point, rate, engine)
  return twice || followsAnalog(engine) ? matchedCoefficients(point, rate) : masterCoefficients(point, rate)
}

function complexResponse(
  sections: readonly MasterSection[], rate: number, engine: number, oversample: boolean,
): (hz: number) => { x: number; y: number } {
  if (!sections.length) return () => ({ x: 1, y: 0 })
  if (isLinearPhase(engine)) {
    const item = kernel(sections, rate, engine, oversample)
    item.spectrum ??= analyze(item.taps, masterDelay(rate, engine, oversample))
    const bins = item.spectrum
    return hz => {
      const x = bins.length * Math.min(0.5, hz / rate)
      return { x: interpolate(bins, x), y: 0 }
    }
  }
  const response = digitalResponse(sections.map(point => sectionCoefficients(point, rate, engine, oversample)))
  const natural = engine === naturalEngine ? masterCorrection(sections, rate) : undefined
  return hz => {
    const w = 2 * Math.PI * Math.min(0.5, hz / rate)
    if (natural) {
      // Measure from the dry tap, which carries the same fixed delay.
      let p = 0, q = 0
      for (let i = 0; i < natural.length; i++) {
        p += natural[i]! * Math.cos(w * (i - correctionRadius))
        q -= natural[i]! * Math.sin(w * (i - correctionRadius))
      }
      const { x, y } = response(w)
      return { x: x * p - y * q, y: x * q + y * p }
    }
    if (!oversample) return response(w)
    // Downsampling folds the filtered image into the baseband. The
    // symmetric converter's two weights add to one after delay removal.
    const h = converter(rate), center = radius(rate)
    let k = .5
    for (let i = 1; i < center; i += 2) k += h[center + i]! * Math.cos(w * i / 2)
    const base = response(w / 2), image = response(w / 2 + Math.PI)
    return { x: k * base.x + (1 - k) * image.x, y: k * base.y + (1 - k) * image.y }
  }
}
