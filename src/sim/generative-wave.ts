import type { Channel } from '@waterfallsim/studio/scene/setting-options'

// Address the generators by phase, including negative phases in the scope.
// Drawing a preview, visiting a scene or seeking never consumes random draws.
function draw(id: Channel, step: number) {
  let n = Math.imul(step, 0x9e3779b1) ^ Math.imul(id.charCodeAt(0), 0x85ebca6b)
  n = Math.imul(n ^ n >>> 16, 0x7feb352d)
  n = Math.imul(n ^ n >>> 15, 0x846ca68b)
  return ((n ^ n >>> 16) >>> 0) / 4294967296
}

export function probabilityGate(id: Channel, phase: number, chance: number) {
  const n = Math.floor(phase)
  return phase - n < .5 && draw(id, n) * 100 < chance ? 1 : -1
}

export function perlin(id: Channel, phase: number) {
  const n = Math.floor(phase), f = phase - n
  const a = (draw(id, n) * 2 - 1) * f
  const b = (draw(id, n + 1) * 2 - 1) * (f - 1)
  const fade = f * f * f * (10 + f * (6 * f - 15))
  return 2 * (a + (b - a) * fade)
}

type Path = 'Brownian' | 'Lorenz' | 'Logistic map'
const paths = new Map<string, Float64Array>()
const steps = 8192
const mask = steps - 1

// Cache one bounded, independently seeded trajectory per selected source.
// Continuous paths approach their first sample over the last 32 increments.
function trajectory(shape: Path, id: Channel) {
  const data = new Float64Array(steps)
  let x = .12 + .7 * draw(id, 3), y = 1, z = 10
  for (let i = -256; i < steps; i++) {
    if (shape === 'Brownian') {
      x += (draw(id, i) * 2 - 1) * .32
      if (x > 1) x = 2 - x
      if (x < -1) x = -2 - x
    } else if (shape === 'Logistic map') {
      x = 3.99 * x * (1 - x)
    } else {
      // Explicit midpoint integration of the Lorenz equations.
      for (let j = 0; j < 5; j++) {
        const u = x + .005 * 10 * (y - x)
        const v = y + .005 * (x * (28 - z) - y)
        const w = z + .005 * (x * y - 8 * z / 3)
        x += .01 * 10 * (v - u)
        y += .01 * (u * (28 - w) - v)
        z += .01 * (u * v - 8 * w / 3)
      }
    }
    if (i < 0) continue
    data[i] = shape === 'Lorenz' ? Math.tanh(x / 12) : shape === 'Logistic map' ? 2 * x - 1 : x
    if (shape !== 'Logistic map' && i >= steps - 32)
      data[i] = data[i]! + (data[0]! - data[i]!) * (i - steps + 32) / 32
  }
  return data
}

export function pathValue(shape: Path, id: Channel, phase: number) {
  const key = shape + id
  let path = paths.get(key)
  if (!path) {
    path = trajectory(shape, id)
    paths.set(key, path)
  }
  const t = phase * (shape === 'Lorenz' ? 10 : shape === 'Brownian' ? 4 : 1)
  const i = Math.floor(t), a = path[i & mask]!
  if (shape === 'Logistic map') return a
  return a + (path[(i + 1) & mask]! - a) * (t - i)
}

/** Gives one half of every cycle more time than the other. `amount` runs from
 * −100 to 100. The middle of the cycle then lies between 5 % and 95 % of its
 * length, so even the short half keeps a twentieth and never becomes a jump.
 * At 75 a triangle climbs for 84 % of the cycle and falls in the rest. */
export function squished(phase: number, amount: number) {
  if (!amount) return phase
  const whole = Math.floor(phase), f = phase - whole
  const middle = .5 + .0045 * amount
  return whole + (f < middle ? f / (2 * middle) : 1 - (1 - f) / (2 * (1 - middle)))
}

/** Raises a level of −1 to 1 up to four times, and turns what goes past
 * either end back inside. `amount` runs from 0 to 100. At 100 a sine climbs to
 * 4 in place of 1, and that comes out as 0 → 1 → −1 → 0. */
export function folded(level: number, amount: number) {
  if (!amount) return level
  const raised = level * (1 + .03 * amount)
  // Reflecting at both ends is a triangle wave with a period of four levels.
  const turn = (raised + 1) / 4
  return 1 - 4 * Math.abs(turn - Math.floor(turn) - .5)
}
