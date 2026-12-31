/** Follows a list of filter sections with sections of one fixed form, for the
 * tables of a moving band. A designed section may jump from one gain to the
 * next, because a matched design weighs several candidates and because poles
 * and zeros can trade places without a sound. It may also run at twice the
 * rate. Each fit here starts from its neighbor and stays as close to it as the
 * sound allows, so a filter can glide over the whole list. */
import { masterCoefficients, matchedCoefficients, sectionCoefficients, isWarped, type Biquad, type MasterSection } from '@waterfallsim/sdk/audio/mastering'

/** The place and damping of the poles, of the zeros, and the gain at the top,
 * in the variable of the trapezoidal rule: x = tan²(half the angle). */
export type SectionTerms = readonly [number, number, number, number, number]
const count = 5

// Where a fit looks: evenly over the range, then around its poles and its
// zeros, counted in their own widths, and in half octaves for low bands.
const even = Array.from({ length: 16 }, (_, i) => Math.tan((i + .5) / 16 * Math.PI / 2) ** 2)
const widths = [0, .5, -.5, 1, -1, 2.5, -2.5]
const octaves = Array.from({ length: 13 }, (_, i) => 2 ** (i - 6))
const most = even.length + 2 * widths.length + octaves.length + 1
const places = new Float64Array(most), wanted = new Float64Array(most), weights = new Float64Array(most)
const values = new Float64Array(count), trial = new Float64Array(count), start = new Float64Array(count)
const matrix = new Float64Array(count * (count + 1)), work = new Float64Array(count * (count + 1)), slope = new Float64Array(count)
/** How hard a fit holds on to its neighbor. An error of .3 dB at one place
 * weighs as much as moving a term by a factor of three, so this settles only
 * what cannot be heard. */
const hold = 1e-3

/** A fit of `target`, which runs at `over` times the rate, from `near`. Places
 * over `heard`, the x of 20 kHz, count for a hundredth. */
function fit([b0, b1, b2, a0, a1, a2]: Biquad, over: number, near: Float64Array, turns: number, pull: number, heard: number) {
  let n = 0
  function look(x: number) {
    // From 1 Hz at 192 kHz to just below the top.
    if (!(x > 2.6e-10 && x < 1e4)) return
    // The angle at the higher rate is that much smaller.
    const s = over === 1 ? x / (1 + x) : Math.sin(Math.atan(Math.sqrt(x)) / over) ** 2
    const top = (b0 + b1 + b2) ** 2 - 4 * s * (b0 * b1 + 4 * b0 * b2 + b1 * b2) + 16 * s * s * b0 * b2
    const below = (a0 + a1 + a2) ** 2 - 4 * s * (a0 * a1 + 4 * a0 * a2 + a1 * a2) + 16 * s * s * a0 * a2
    places[n] = x
    weights[n] = x > heard ? .01 : 1
    wanted[n++] = Math.log(Math.max(1e-60, top) / Math.max(1e-60, below)) / 2
  }
  for (const x of even) look(x)
  for (const step of octaves) look(Math.exp(2 * near[0]!) * step)
  for (const j of [0, 2]) for (const step of widths) {
    look(Math.exp(2 * near[j]! + 2 * Math.asinh(step * Math.min(2, Math.exp(near[j + 1]!)) / 2)))
  }
  // The very bottom, where a shelf has to end at the right level.
  look(3e-10)

  function error(v: Float64Array) {
    const p = Math.exp(2 * v[0]!), k = p * Math.exp(2 * v[1]!), z = Math.exp(2 * v[2]!), d = z * Math.exp(2 * v[3]!)
    let sum = 0
    for (let i = 0; i < n; i++) {
      const x = places[i]!, r = v[4]! + Math.log(((z - x) ** 2 + d * x) / ((p - x) ** 2 + k * x)) / 2 - wanted[i]!
      sum += weights[i]! * r * r
    }
    for (let i = 0; i < count; i++) sum += pull * (v[i]! - near[i]!) ** 2
    return sum
  }
  // Levenberg and Marquardt: a Newton step that is shortened until it helps.
  values.set(near)
  let least = error(values), damping = 1e-3
  for (let turn = 0; turn < turns; turn++) {
    const p = Math.exp(2 * values[0]!), k = p * Math.exp(2 * values[1]!), z = Math.exp(2 * values[2]!), d = z * Math.exp(2 * values[3]!)
    matrix.fill(0)
    slope[4] = 1
    for (let i = 0; i < n; i++) {
      const x = places[i]!, above = (z - x) ** 2 + d * x, below = (p - x) ** 2 + k * x
      const r = values[4]! + Math.log(above / below) / 2 - wanted[i]!
      slope[1] = -k * x / below
      slope[0] = slope[1]! - 2 * p * (p - x) / below
      slope[3] = d * x / above
      slope[2] = slope[3]! + 2 * z * (z - x) / above
      for (let a = 0; a < count; a++) {
        const row = a * (count + 1), s = weights[i]! * slope[a]!
        for (let b = a; b < count; b++) matrix[row + b] = matrix[row + b]! + s * slope[b]!
        matrix[row + count] = matrix[row + count]! - s * r
      }
    }
    for (let a = 0; a < count; a++) {
      const row = a * (count + 1)
      for (let b = 0; b < a; b++) matrix[row + b] = matrix[b * (count + 1) + a]!
      matrix[row + a] = matrix[row + a]! + pull
      matrix[row + count] = matrix[row + count]! - pull * (values[a]! - near[a]!)
    }
    let gained = 0
    for (let tries = 0; tries < 6 && !gained; tries++) {
      step(damping)
      const next = error(trial)
      if (next < least) {
        gained = least - next
        least = next
        values.set(trial)
        damping = Math.max(1e-7, damping / 5)
      } else damping *= 8
    }
    // 1e-7 is a thousandth of a decibel at a few places.
    if (gained < 1e-7) break
  }
  return least
}

/** Solve for the next values, no more than a factor of e away. */
function step(damping: number) {
  const width = count + 1
  work.set(matrix)
  for (let i = 0; i < count; i++) work[i * width + i] = work[i * width + i]! * (1 + damping) + 1e-12
  for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) {
    const factor = work[j * width + i]! / work[i * width + i]!
    for (let k = i; k < width; k++) work[j * width + k] = work[j * width + k]! - factor * work[i * width + k]!
  }
  for (let i = count - 1; i >= 0; i--) {
    let sum = work[i * width + count]!
    for (let k = i + 1; k < count; k++) sum -= work[i * width + k]! * slope[k]!
    slope[i] = sum / work[i * width + i]!
  }
  for (let i = 0; i < count; i++) trial[i] = Math.max(-16, Math.min(16, values[i]! + Math.max(-1, Math.min(1, slope[i]!))))
}

/** The same section as its poles and zeros. All five terms are positive, and
 * anything between two such sets is a filter that is stable both ways round.
 * An interpolated numerator is not, and dividing by it can grow without end. */
export function placedTerms([b0, b1, b2, a0, a1, a2]: Biquad): SectionTerms {
  const l = a0 + a1 + a2, m = 2 * (a0 - a2), h = a0 - a1 + a2
  if (!(h > 0 && m > 0 && l > 0)) throw RangeError('Unstable section')
  const high = b0 - b1 + b2, side = 2 * (b0 - b2), low = b0 + b1 + b2
  // Turn a zero outside the circle inside. The level stays the same everywhere.
  const top = Math.max(1e-6, Math.abs(high)), base = Math.max(1e-14 * top, Math.abs(low))
  const width = Math.sqrt(side * side + (high * low < 0 ? -4 * high * low : 0)), root = Math.sqrt(top * base)
  return [Math.sqrt(l / h), m / Math.sqrt(h * l), Math.sqrt(base / top), Math.max(1e-4, width / root), top / h]
}

/** Three places to begin: two steps of the double rate taken as one, which
 * keeps its poles, and the two designs that a section has at the mix rate. */
function begin(point: MasterSection, target: Biquad, rate: number, over: number) {
  if (over === 1) return [placedTerms(target)]
  const [b0, b1, b2, a0, a1, a2] = target
  return [
    placedTerms([b0 * b0, 2 * b0 * b2 - b1 * b1, b2 * b2, a0 * a0, 2 * a0 * a2 - a1 * a1, a2 * a2]),
    placedTerms(matchedCoefficients(point, rate)),
    placedTerms(masterCoefficients({ ...point, hz: Math.min(point.hz, .49 * rate) }, rate)),
  ]
}

/** One section of a band over its gains, which have to go from the largest to
 * the smallest: every fit follows from the one before. */
export function movingTerms(points: readonly MasterSection[], rate: number, engine: number, doubled: boolean): SectionTerms[] {
  const over = doubled ? 2 : 1, heard = rate > 40000 ? Math.tan(Math.PI * 20000 / rate) ** 2 : Infinity
  const near = new Float64Array(count)
  return points.map((point, i) => {
    const target = sectionCoefficients(point, rate, engine, doubled)
    // These glide by themselves.
    if (isWarped(engine, doubled)) return placedTerms(target)
    if (!i) {
      let least = Infinity
      for (const terms of begin(point, target, rate, over)) {
        start.set(terms.map(Math.log))
        const left = fit(target, over, start, 40, 1e-9, heard)
        if (left < least) {
          least = left
          near.set(values)
        }
      }
    } else {
      fit(target, over, near, 4, hold, heard)
      near.set(values)
    }
    return Array.from(near, Math.exp) as unknown as SectionTerms
  })
}
