// Water-only five-mode trial. The stream function on a periodic square
// retains wave vectors (1,0), (1,1), (2,1), (0,2), (1,3). They interact
// through the triads X+Y=Z and Y+C=E. All parameters are dimensionless.
type Field = [number, number, number, number, number]
const stir = 78 / 85
const nu = 0.024 + 35 * 0.00095

// Always advance from the initial state, evaluating slopes at either the
// beginning or midpoint of a step. The five coefficients are independent
// of the picture and the host transport.
function advance(a: Field, [x, y, z, c, e]: Field, f: Field, dt: number): Field {
  return [
    a[0] + dt * (f[0] - nu * x - stir * 1.5 * y * z),
    a[1] + dt * (f[1] - nu * 2 * y + stir * (x * z - 3 * c * e)),
    a[2] + dt * (f[2] - nu * 5 * z - stir * 0.1 * x * y),
    a[3] + dt * (f[3] - nu * 4 * c + stir * 2 * y * e),
    a[4] + dt * (f[4] - nu * 10 * e - stir * 0.2 * y * c),
  ]
}

function evolve(seed: number, window: number, age: number): Field {
  let state = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(window + 1, 0x85ebca77)) >>> 0
  function noise() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2147483648 - 1
  }
  let a: Field = [1.2 * noise(), 0.85 * noise(), 0.45 * noise(), 0.65 * noise(), 0.36 * noise()]
  let f: Field = [0, 0, 0, 0, 0]
  const count = age * 6
  for (let i = 0; i < count; i++) {
    if (i % 12 === 0) f = [0.58 * noise(), 0.55 * noise(), 0.32 * noise(), 0.51 * noise(), 0.46 * noise()]
    const dt = 0.08 * Math.min(1, count - i)
    const midpoint = advance(a, a, f, dt / 2)
    a = advance(a, midpoint, f, dt)
  }
  return a
}

const cycle = 24 * 65536
function fieldAt(seed: number, position: number) {
  const t = position - cycle * Math.floor(position / cycle)
  const window = Math.floor(t / 24)
  const age = t - window * 24
  const a = evolve(seed, window, age)
  if (age < 6) {
    const previous = evolve(seed, (window + 65535) % 65536, age + 24)
    const f = age / 6
    const blend = f * f * (3 - 2 * f)
    for (let i = 0; i < 5; i++) a[i] = previous[i]! + blend * (a[i]! - previous[i]!)
  }
  return a
}

// Two entries per slot let alternating A/B decks reuse the same knot
// indices with different seeds. Eviction and reverse seeks change only cost.
const seeds = new Float64Array(64).fill(NaN)
const knots = new Float64Array(64)
const values = new Float64Array(64)
const next = new Uint8Array(32)

function sample(seed: number, channel: number, index: number, rate: number) {
  const slot = channel * 8 + (index & 7)
  if (knots[slot] === index && seeds[slot] === seed) return values[slot]!
  if (knots[slot + 32] === index && seeds[slot + 32] === seed) return values[slot + 32]!
  const write = slot + next[slot]!
  next[slot] = next[slot]! ^ 32
  const f = fieldAt(seed, ((index - channel * 0.237) / rate) * 6)
  const x = channel < 2 ? -0.84 : 0.84
  const y = 1.02
  const a = f[0] * Math.sin(x)
  const b = f[1] * Math.sin(x + y)
  const c = f[2] * Math.sin(2 * x + y)
  const d = f[3] * Math.sin(2 * y)
  const e = f[4] * Math.sin(x + 3 * y)
  const speed = channel % 2 ? a + b + 2 * c + e : -b - c - 2 * d - 3 * e
  const value = Math.tanh(3 * speed)
  seeds[write] = seed
  knots[write] = index
  values[write] = value
  return value
}

// Channels 0,1 are left and 2,3 right. Even channels are signed horizontal
// offsets, positive to the right. Odd channels are positive downstream.
// Multiply the horizontal offset by the side sign to recover radial surge.
export function modeOffset(seconds: number, seed: number, channel: number) {
  const rate = channel % 2 ? 0.65 : 0.96
  const p = seconds * rate + channel * 0.237
  const index = Math.floor(p)
  const f = p - index
  const a = sample(seed, channel, index, rate)
  const b = sample(seed, channel, index + 1, rate)
  return a + (b - a) * f * f * (3 - 2 * f)
}
