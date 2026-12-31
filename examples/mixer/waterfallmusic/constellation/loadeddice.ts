import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const points = Array.from({ length: 9 }, (_, i) => 'point' + i)
const spans = points.length - 1
const curve = (values: number[]): Patch => Object.fromEntries(points.map((key, i) => [key, values[i]!]))
export const uniform = curve(points.map((_, i) => (i * 100) / spans))
export const flat = curve(points.map(() => 50))

/** Piecewise linear transfer from a uniform roll to a normalized draw.
 * Horizontal segments concentrate probability at a single output value. */
export function height(p: Patch, roll: number) {
  const x = Math.max(0, Math.min(1, roll)) * spans
  const i = Math.min(spans - 1, Math.floor(x))
  const y = p[points[i]!]!
  return (y + (p[points[i + 1]!]! - y) * (x - i)) / 100
}

// Integrate the eight trapezoids once per history walk. The common
// width cancels when the area is normalized. An empty drawing is uniform.
function sampler(p: Patch) {
  if (!p.drawing) return (roll: number) => height(p, roll)
  const segments: { index: number; start: number; end: number; left: number; slope: number }[] = []
  let total = 0
  let left = 0
  for (const [i, key] of points.entries()) {
    const right = p[key] ?? 0
    if (i && left + right > 0) {
      const start = total
      total += (left + right) / 2
      segments.push({ index: i - 1, start, end: total, left, slope: right - left })
    }
    left = right
  }
  return (roll: number) => {
    const u = Math.min(1, Math.max(0, roll))
    const area = u * total
    for (const { index, start, end, left: a, slope } of segments) {
      if (area > end) continue
      // Invert r = a*x + slope*x²/2 without subtracting nearly equal
      // numbers. This form also handles a flat segment and a falling edge.
      const r = area - start
      const y = Math.sqrt(Math.max(0, a * a + 2 * slope * r))
      const x = r > 0 ? Math.min(1, (2 * r) / (a + y)) : 0
      return (index + x) / spans
    }
    return u
  }
}

export function distribute(p: Patch, roll: number) {
  return sampler(p)(roll)
}

// Two counter-based random streams keep the drawn values independent of
// the spacing between them. No mutable generator state to restore on seek.
function random(seed: number, index: number) {
  let n = Math.imul(index, 0x9e3779b1) + Math.imul(seed, 0x85ebca77)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// Within 64 draws each delay has a complementary partner 32 draws away.
// The fixed total lets us skip to any block directly, even with Extra on.
function extension(seed: number, index: number, extra: number) {
  if (!extra) return 0
  const offset = Math.round(extra * random(-seed, index & ~32))
  return index & 32 ? extra - offset : offset
}

const beat = 1_000_000
export function spillAt(p: Patch, tick: number) {
  const time = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.round((tick * beat) / 4) || 0))
  const interval = Math.round(p.interval! * beat)
  const extra = Math.round(p.extra! * beat)
  const rise = Math.round(p.rise! * beat)
  const fall = Math.round(p.fall! * beat)
  const grain = Math.round(p.grain! * beat)
  if (!(interval > 0 && extra >= 0 && rise >= 0 && fall >= 0 && grain >= 0)) {
    throw new RangeError('Invalid Lucky Spill timing')
  }
  const block = 64 * interval + 32 * extra
  const drawAt = sampler(p)

  // A partially completed linear ramp contracts any earlier error by
  // 1 - elapsed / duration. After 18 maximum ramps the error is below
  // 2e-8. Include one more grain to reconstruct the last held reading.
  const start = Math.floor(Math.max(0, time - 18 * Math.max(rise, fall) - grain) / block)
  let at = start * block
  let level = 0
  let output = 0
  for (let i = start * 64; ; i++) {
    const roll = random(p.seed!, i)
    const draw = drawAt(roll)
    const length = interval + extension(p.seed!, i, extra)
    const end = Math.min(at + length, time)
    const elapsed = end - at
    const ramp = draw > level ? rise : fall
    if (i === start * 64 || elapsed >= ramp) {
      level = output = draw
    } else {
      // Retrigger from the continuous ramp. Only its output is held.
      // A global sample grid keeps Grain active across very fast rolls.
      const slope = (draw - level) / ramp
      const sample = grain ? end - (end % grain) : end
      if (sample >= at) output = level + slope * (sample - at)
      level += slope * elapsed
    }
    if (elapsed < length) {
      return { index: i, roll, draw, output, phase: elapsed / length, interval: length / beat }
    }
    at += length
  }
}

export const historySize = 64
export function histogram(p: Patch, index: number) {
  const bins = 16
  const bin = (v: number) => Math.min(bins - 1, Math.floor(v * bins))
  const counts = Array<number>(bins).fill(0)
  const drawAt = sampler(p)
  const total = Math.min(index + 1, historySize)
  const odds = Array<number>(bins).fill(0)
  for (let i = Math.max(0, index + 1 - historySize); i <= index; i++) {
    const k = bin(drawAt(random(p.seed!, i)))
    counts[k] = counts[k]! + 1
  }
  if (p.drawing) {
    // Each bin spans half a segment. Its area is proportional to the
    // sum of the endpoint heights, including across a flat plateau.
    for (let k = 0; k < bins; k++) odds[k] = height(p, k / bins) + height(p, (k + 1) / bins)
    const area = odds.reduce((sum, v) => sum + v, 0)
    return { counts, odds: odds.map(v => (area ? v / area : 1 / bins)), total }
  }
  // Integrate the expected probability exactly, including reversed segments
  // and point masses. This reading is useful even before the first play.
  for (let i = 0; i < spans; i++) {
    const a = p[points[i]!]! / 100
    const b = p[points[i + 1]!]! / 100
    const low = Math.min(a, b)
    const high = Math.max(a, b)
    for (let k = bin(low); k <= bin(high); k++) {
      const overlap = Math.min(high, (k + 1) / bins) - Math.max(low, k / bins)
      odds[k] = odds[k]! + (high === low ? 1 : overlap / (high - low)) / spans
    }
  }
  return { counts, odds, total }
}

// One stream can drive up to four destinations in parallel.
export function modulate(p: Patch, tick: number) {
  return spillAt(p, tick).output
}

const timing = (key: string, label: string, min: number, max: number, value: number): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 0.002,
  unit: ' beats',
})
const initial = curve([5, 11, 18, 20, 43, 72, 78, 80, 96])
const dials: Dial[] = [
  {
    key: 'drawing',
    label: 'Drawing',
    min: 0,
    max: 1,
    value: 1,
    legacyValue: 0,
    added: true,
    step: 1,
    choices: ['Value', 'How often'],
  },
  timing('interval', 'Interval', 0.01, 10, 0.5),
  timing('extra', 'Extra', 0, 10, 0.25),
  timing('rise', 'Rise', 0, 2, 0.06),
  timing('fall', 'Fall', 0, 2, 0.82),
  timing('grain', 'Grain', 0, 2, 0.02),
  { key: 'seed', label: 'Seed', min: 1, max: 999, value: 45, step: 1 },
  ...points.map((key, i) => ({
    key,
    label: 'Curve at ' + (i * 100) / spans + '%',
    min: 0,
    max: 100,
    step: 0.5,
    value: initial[key]!,
    hidden: true,
  })),
]
const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

export const device: Module = {
  id: 'loadeddice',
  title: 'Lucky Spill',
  accent: '#ffc15e',
  kind: 'modulator',
  help: 'Draw the value of each roll or how often each value occurs. Rise and Fall smooth all four outputs.',
  dials,
  modulate,
  presets: [
    { name: 'High roller', patch: { ...base } },
    {
      name: 'Snake eyes',
      patch: {
        drawing: 1,
        ...curve([100, 48, 33, 28, 24, 21, 19, 18, 17]),
        interval: 0.25,
        extra: 0,
        rise: 0,
        fall: 0,
        grain: 0,
        seed: 81,
      },
    },
    {
      name: 'Double down',
      patch: {
        drawing: 1,
        ...curve([60, 100, 0, 0, 0, 0, 0, 100, 60]),
        interval: 1,
        extra: 0,
        rise: 0.8,
        fall: 0.4,
        grain: 0.2,
        seed: 327,
      },
    },
    {
      name: 'Neon drift',
      patch: {
        drawing: 1,
        ...flat,
        interval: 1.5,
        extra: 1,
        rise: 1.8,
        fall: 1.6,
        grain: 0,
        seed: 709,
      },
    },
  ],
}
