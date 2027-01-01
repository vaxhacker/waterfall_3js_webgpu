import { lengthOf } from '@waterfallsim/donut/math'
import { cyclesAlong, pairOnLine } from '@waterfallsim/donut/math/analyse'
import { sample, sceneShape, type Scene } from '@waterfallsim/donut/scene'

export type Scalar = (t: number) => number

/** Composite Simpson quadrature. Reversing bounds reverses the sign. */
export function integrate(f: Scalar, a: number, b: number, panels = 512) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isInteger(panels) || panels < 2 || panels % 2)
    throw RangeError('Use finite bounds and an even number of panels.')
  if (a === b) return 0
  const h = (b - a) / panels
  let sum = f(a) + f(b)
  for (let i = 1; i < panels; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h)
  return sum * h / 3
}

/** One-sided at the edges, symmetric inside. Compare left and right
 * slopes before claiming a tangent through a corner or a jump. */
export function differentiate(f: Scalar, t: number, min: number, max: number, frequency = 1) {
  if (!(max > min && t >= min && t <= max && frequency > 0) || ![min,max,frequency].every(Number.isFinite))
    throw RangeError('Expected a point in a finite interval.')
  const step = (max - min) * 0.0001 / Math.max(1, frequency)
  const centre = f(t)
  const atEdge = t === min || t === max
  const h = atEdge ? (t === min ? step : -step) : Math.min(step, (t - min) / 2, (max - t) / 2)
  const forward = f(t + h), next = f(t + 2*h)
  if (atEdge) {
    return {
      first: (-3*centre + 4*forward - next) / (2*h),
      second: (2*centre - 5*forward + 4*next - f(t + 3*h)) / (h*h),
      oneSided: true,
    }
  }
  const back = f(t - h), prior = f(t - 2*h)
  const left = (3*centre - 4*back + prior) / (2*h)
  const right = (-3*centre + 4*forward - next) / (2*h)
  if (Math.abs(left - right) > 1e-5 * Math.max(1, Math.abs(left), Math.abs(right))) return null
  return {
    first: (prior - 8*back + 8*forward - next) / (12*h),
    second: (-prior + 16*back - 30*centre + 16*forward - next) / (12*h*h),
    oneSided: false,
  }
}

/** Work in the surface coordinate's native units, including degrees.
 * Fractional controls keep their relative positions when the shape changes. */
export function calculus(s: Scene) {
  return sample(s, () => {
    const sh = sceneShape(s), axis = s.lineAxis
    const fixed = axis === 'u' ? s.probe.v : s.probe.u
    const c = sh[axis]
    const coord = (fraction: number) => c.min + fraction * (c.max - c.min)
    const f = (t: number) => {
      const pair = pairOnLine(sh, s.terms, axis, t, fixed)
      return s.component === 'length' ? lengthOf(pair) : pair[s.component]
    }
    const cycles = Math.max(1, Math.ceil(cyclesAlong(sh, s.terms, axis)))
    const n = Math.min(16384, Math.max(512, cycles * 32))
    const a = coord(s.lower), b = coord(s.upper), t = coord(s.tangent)
    const points = Array.from({ length: n + 1 }, (_, i) => f(coord(i/n)))
    const area = integrate(f, a, b, n)
    const coarse = integrate(f, a, b, n/2)
    return { a, b, t, c, value: f(t), derivatives: differentiate(f, t, c.min, c.max, cycles),
      area, refinement: Math.abs(area - coarse), points }
  })
}
