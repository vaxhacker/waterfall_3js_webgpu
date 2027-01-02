/** Follows a filter section over a range of gains with sections of one fixed
 * form, for the tables of a moving band. A designed section may jump from one
 * gain to the next, because a matched design weighs several candidates and
 * because poles and zeros can trade places without a sound. It may also run at
 * twice the rate. Each fit here starts from its neighbor and stays as close to
 * it as the sound allows, so a filter can glide over the whole list. */
import { isWarped, matchedEngine, sectionCoefficients, type Biquad, type MasterSection } from '@waterfallsim/sdk/audio/mastering'

/** The place and damping of the poles, of the zeros, and the gain at the top,
 * in the variable of the trapezoidal rule: x = tan²(half the angle). */
export type SectionTerms = readonly [number, number, number, number, number]
const count = 5

// Where a fit looks: evenly over the range, in half octaves for low bands, and
// around the poles and zeros of both filters, counted in their own widths. A
// sharp one that nobody looks at could stand anywhere and at any height.
const even = Array.from({ length: 16 }, (_, i) => Math.tan((i + .5) / 16 * Math.PI / 2) ** 2)
const widths = [0, .5, -.5, 1, -1, 2.5, -2.5]
const octaves = Array.from({ length: 13 }, (_, i) => 2 ** (i - 6))
// Up to the top itself, for a rate that has it within hearing.
const edge = [1e3, 1e4, 1e5, 1e6, 1e7]
const most = even.length + 4 * widths.length + octaves.length + edge.length + 1
const places = new Float64Array(most), wanted = new Float64Array(most), weights = new Float64Array(most)
const values = new Float64Array(count), trial = new Float64Array(count), fitted = new Float64Array(count)
const matrix = new Float64Array(count * (count + 1)), work = new Float64Array(count * (count + 1)), slope = new Float64Array(count)
/** How many places of the three lists are in use. */
let looks = 0
/** How hard a fit holds on to its neighbor. An error of .3 dB at one place
 * weighs as much as moving a term by a factor of three, so this settles only
 * what cannot be heard. */
const hold = 1e-3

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

/** Choose the places for one target and note its level there, in nepers. It
 * runs at `over` times the rate. Places over `heard`, the x of 20 kHz, count
 * for a hundredth. */
function survey([b0, b1, b2, a0, a1, a2]: Biquad, own: SectionTerms, over: number, heard: number) {
  looks = 0
  // A low rate has its top within hearing, and a filter there can end anywhere.
  const end = heard === Infinity ? 1e9 : 1e4
  function look(x: number) {
    // From 1 Hz at 192 kHz to just below the top.
    if (!(x > 2.6e-10 && x < end)) return
    // The angle at the higher rate is that much smaller.
    const s = over === 1 ? x / (1 + x) : Math.sin(Math.atan(Math.sqrt(x)) / over) ** 2
    const top = (b0 + b1 + b2) ** 2 - 4 * s * (b0 * b1 + 4 * b0 * b2 + b1 * b2) + 16 * s * s * b0 * b2
    const below = (a0 + a1 + a2) ** 2 - 4 * s * (a0 * a1 + 4 * a0 * a2 + a1 * a2) + 16 * s * s * a0 * a2
    places[looks] = x
    weights[looks] = x > heard ? .01 : 1
    wanted[looks++] = Math.log(Math.max(1e-60, top) / Math.max(1e-60, below)) / 2
  }
  for (const x of even) look(x)
  const center = Math.exp(2 * values[0]!)
  for (const step of octaves) look(center * step)
  for (const j of [0, 2]) {
    const width = Math.min(2, Math.exp(values[j + 1]!))
    for (const step of widths) {
      look(Math.exp(2 * values[j]! + 2 * Math.asinh(step * width / 2)))
      // Half the angle here. Over the top of this rate there is nothing to see.
      const angle = Math.atan(own[j]! * Math.exp(Math.asinh(step * Math.min(2, own[j + 1]!) / 2))) * over
      if (angle < Math.PI / 2) look(Math.tan(angle) ** 2)
    }
  }
  // The very bottom, where a shelf has to end at the right level.
  look(3e-10)
  if (heard === Infinity) for (const x of edge) look(x)
}

function error(v: Float64Array, near: Float64Array) {
  const p = Math.exp(2 * v[0]!), k = p * Math.exp(2 * v[1]!), z = Math.exp(2 * v[2]!), d = z * Math.exp(2 * v[3]!)
  let sum = 0
  for (let i = 0; i < looks; i++) {
    const x = places[i]!, r = v[4]! + Math.log(((z - x) ** 2 + d * x) / ((p - x) ** 2 + k * x)) / 2 - wanted[i]!
    sum += weights[i]! * r * r
  }
  for (let i = 0; i < count; i++) sum += hold * (v[i]! - near[i]!) ** 2
  return sum
}

/** Levenberg and Marquardt: Newton steps that are shortened until they help. */
function descend(near: Float64Array, turns: number) {
  let least = error(values, near), damping = 1e-3
  for (let turn = 0; turn < turns; turn++) {
    const p = Math.exp(2 * values[0]!), k = p * Math.exp(2 * values[1]!), z = Math.exp(2 * values[2]!), d = z * Math.exp(2 * values[3]!)
    matrix.fill(0)
    slope[4] = 1
    for (let i = 0; i < looks; i++) {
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
      matrix[row + a] = matrix[row + a]! + hold
      matrix[row + count] = matrix[row + count]! - hold * (values[a]! - near[a]!)
    }
    let gained = 0
    for (let tries = 0; tries < 6 && !gained; tries++) {
      step(damping)
      const next = error(trial, near)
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

/** The largest miss at the places of the last survey that can be heard. */
function miss(heard: number) {
  let worst = 0
  // The fit is constant for all the frequencies in this survey.
  const p = Math.exp(2 * values[0]!), k = p * Math.exp(2 * values[1]!)
  const z = Math.exp(2 * values[2]!), d = z * Math.exp(2 * values[3]!)
  for (let i = 0; i < looks; i++) {
    const x = places[i]!
    if (x <= heard) {
      const level = values[4]! + Math.log(((z - x) ** 2 + d * x) / ((p - x) ** 2 + k * x)) / 2
      worst = Math.max(worst, Math.abs(level - wanted[i]!))
    }
  }
  return worst
}

/** A tenth of a decibel in nepers. A closer fit needs no other way. */
const rough = .0115

/** One section of a band at gains that go outward from 0 dB, on one side of
 * it. All of them follow from the first, where poles and zeros nearly meet and
 * their place is no question. So a gain has the same filter whatever the last
 * gain is. */
export function movingTerms(points: readonly MasterSection[], rate: number, engine: number, doubled: boolean): readonly SectionTerms[] {
  if (isWarped(engine, doubled)) {
    return points.map(point => placedTerms(sectionCoefficients(point, rate, engine)))
  }
  const over = doubled ? 2 : 1, heard = rate > 40000 ? Math.tan(Math.PI * 20000 / rate) ** 2 : Infinity
  // The matched design at the plain rate is close to every target here. From a
  // warped one, a shelf under the top of a low rate settled 1.8 dB off.
  const near = Float64Array.from(placedTerms(sectionCoefficients(points[0]!, rate, matchedEngine)), Math.log)
  const terms: SectionTerms[] = []
  let last = -1, latest = 0

  /** Leave the filter for one gain in `values` and return its miss. */
  function fit(i: number) {
    const target = sectionCoefficients(points[i]!, rate, engine, doubled), own = placedTerms(target)
    values.set(near)
    survey(target, own, over, heard)
    let left = Infinity
    // A filter that has moved can hide from the places around the old one.
    for (let look = 0; look < 4 && left > .003; look++) {
      const before = left
      descend(near, i ? 4 : 12)
      survey(target, own, over, heard)
      left = miss(heard)
      if (left > .8 * before) break
    }
    // Without oversampling the target has the same form, so it can stand in itself.
    if (!doubled && left > rough) {
      values.set(own.map(Math.log))
      left = 0
    }
    return left
  }
  /** Fill the rows up to this gain, which has just been fitted. */
  function keep(i: number, missed: number) {
    for (let k = last + 1; k <= i; k++) {
      const t = (k - last) / (i - last)
      terms.push(Array.from(values, (v, j) => Math.exp(near[j]! + (v - near[j]!) * t)) as unknown as SectionTerms)
    }
    near.set(values)
    last = i
    latest = missed
  }
  /** Whether the target leaves the way between the last fit kept and the one
   * just made. A sharp design right under the top of the rate can jump from
   * one gain to the next. Lower down there is nothing to look for. */
  function strays(i: number, missed: number) {
    const middle = points[(last + i) >> 1]!
    if (middle.hz < .4 * rate) return false
    const target = sectionCoefficients(middle, rate, engine, doubled)
    fitted.set(values)
    for (let j = 0; j < count; j++) values[j] = (values[j]! + near[j]!) / 2
    survey(target, placedTerms(target), over, heard)
    const between = miss(heard)
    values.set(fitted)
    return between > Math.max(rough, 1.25 * missed, 1.25 * latest)
  }
  for (let i = 0; i < points.length; i++) {
    // The gains of a table are a quarter of a decibel apart. The terms of a
    // section grow by ratio, so from 1 dB on every fourth fit is enough.
    if (i > 3 && i % 4 !== 3 && i < points.length - 1) continue
    const missed = fit(i)
    if (i - last > 1 && strays(i, missed)) for (let k = last + 1; k <= i; k++) keep(k, fit(k))
    else keep(i, missed)
  }
  return terms
}
