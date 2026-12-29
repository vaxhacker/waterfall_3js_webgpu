import type { Settings } from '@waterfallsim/studio/scene/settings'

// The line that the upstream river and its banks follow, `d` metres above the
// brink. channel.wgsl holds the same rules.
const x0 = -0.72
const y0 = 6.48
const z0 = -3.26
const saturate = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => {
  const u = saturate(n)
  return u * u * (3 - 2 * u)
}
const lerp = (a: number, b: number, t: number) => a + t * (b - a)

export function center(s: Settings, d: number) {
  const t = saturate(d / s.riverLength)
  const head = smooth((t - 0.71) / 0.29)
  return x0 + s.meander * Math.min(1, s.riverLength / 12) * (Math.sin(5 * t) * smooth(t / 0.3) - 0.41 * head)
}

/** The middle of the river, half its width and the height of its water. */
export function riverSection(s: Settings, d: number) {
  const head = smooth((d / s.riverLength - 0.71) / 0.29)
  const taper = smooth(d / Math.min(4.5, s.riverLength * 0.51))
  const width = lerp(
    3.9 * s.lip,
    s.riverWidth * (1 + 0.052 * Math.sin(d * 1.45) + 0.033 * Math.sin(d * 2.7)),
    taper,
  )
  return {
    x: center(s, d),
    half: width * (0.5 - 0.21 * head),
    y: y0 + (s.riverGrade * d + 0.11) * smooth(d / 1.35),
  }
}

export function shaped(s: Settings) {
  return s.fallStrength > 0 && (s.waterfallShape === 'Horseshoe' || s.waterfallShape === 'Victoria')
}

// At the narrowest section a disappearing shoulder could double back and
// give one (x,z) two water heights. A 30% shoulder keeps dx/du positive
// even where the crest fades into a one-metre channel. Match channel.wgsl.
export function shift(s: Settings, d: number, u: number, span = Math.min(5, s.riverLength)) {
  const amount = s.fallStrength * 0.01 * (1 - smooth(d / span))
  if (s.waterfallShape === 'Victoria') return 3.1 * u * amount
  if (s.waterfallShape !== 'Horseshoe') return 0
  return 3.7 * amount * (Math.sin(2.73 * u) - 1.75 * u + 17.6 * u ** 5 * (1 - 0.7 * smooth(d / 3)))
}

// Solve the strictly increasing transverse map with a bounded Newton step.
// Outside the bed, clamp only the parameter used to sample the edge.
// All acceptance and collision distances use the actual bank in metres.
export function acrossAt(s: Settings, d: number, offset: number, width: number) {
  const amount = s.fallStrength * 0.01 * (1 - smooth(d / Math.min(5, s.riverLength)))
  if (s.waterfallShape === 'Victoria') return offset / (width + 3.1 * amount)
  if (s.waterfallShape !== 'Horseshoe' || !amount) return offset / width
  const reach = 3.7 * amount
  const shoulder = 17.6 * (1 - 0.7 * smooth(d / 3))
  let u = Math.max(-0.5, Math.min(0.5, offset / (width + 0.98 * reach)))
  for (let i = 0; i < 5; i++) {
    const side = shoulder * u ** 4
    const error = width * u + reach * (Math.sin(2.73 * u) + u * (side - 1.75)) - offset
    if (Math.abs(error) < 1e-10) break
    const derivative = width + reach * (2.73 * Math.cos(2.73 * u) - 1.75 + 5 * side)
    u = Math.max(-0.5, Math.min(0.5, u - error / derivative))
  }
  return u
}

/** How far the crest of a Horseshoe or Victoria falls stands out toward the pool. */
export function crestReach(s: Settings, u: number) {
  const reach = s.waterfallShape === 'Victoria'
    ? 0.23 * Math.sin(12 * u) + 0.17 * Math.sin(27 * u)
    : 3.7 * (1 - Math.cos(2.73 * u))
  return reach * s.fallStrength * 0.01
}

export function upstreamDistance(station: number, length: number, offset: number, reach: number) {
  if (station + offset + reach < -1e-8) return -1
  let d = Math.max(0, station)
  for (let step = 0; step < 6; step++) {
    const a = saturate(d / 1.45)
    const b = d / length
    const error = station - d + offset * (1 - smooth(a)) + reach * (1 - smooth(b))
    if (Math.abs(error) < 1e-10) break
    const slope = 1 + (6 * offset * a * (1 - a)) / 1.45 + (6 * reach * b * (1 - b)) / length
    d = Math.max(0, Math.min(length, d + error / slope))
  }
  return d
}

// The upstream reference strip is deformed later by riverBank(). Both the
// mesh and grass must start from the same height before that transformation.
export function riverGround(x: number, z: number) {
  const d = -3.26 - z
  const r = Math.abs(x + 0.72)
  const relief = Math.min(1, Math.max(0, (r - 2.7) / 2.2) + Math.max(0, (d - 20) / 3))
  const fold = 0.64 * Math.sin(x * 0.8 + z * 0.74) + 0.52 * Math.cos(z * 0.64 - x * 0.23)
  const rough = Math.sin(x * 4.35 + z * 2.17) * Math.cos(z * 3.71 - x) * 0.24
  return 6.48 + relief * (0.55 + fold + rough) - Math.max(0, r - 10, 1.7 * (d - 22)) ** 1.45
}

/** Half the width of the water with its widened crest, `d` metres above the brink. */
export const wideHalf = (s: Settings, d: number) => riverSection(s, d).half + (shaped(s) ? shift(s, d, 0.5) : 0)

/** How far the crest stands out in front of the straight brink at x. Beside the water it stays as at its end. */
export const crestAt = (s: Settings, x: number) =>
  shaped(s) ? crestReach(s, Math.min(0.5, Math.max(-0.5, acrossAt(s, 0, x - x0, 3.9 * s.lip)))) : 0

/** Where riverBank() takes the ground at a place from: the same place on the
 * straight strip, before a curved crest moved it toward the pool. */
export function beforeCrest(s: Settings, x: number, z: number) {
  const length = s.riverEnabled ? Math.min(5, s.riverLength) : 5
  if (!shaped(s) || z0 - z >= length) return z
  const out = crestAt(s, x)
  let d = Math.max(0, z0 - z)
  // The bank follows the crest less the farther it lies from the water.
  for (let i = 0; i < 4; i++) {
    const edge = Math.abs(x - center(s, d)) - wideHalf(s, d)
    d = upstreamDistance(z0 - z, length, 0, out * (1 - smooth((edge - 1.2) / 3.8)))
    if (d < 0) return z
  }
  return z0 - d
}

/** How high riverBank() lifts the ground beside the bed, `edge` metres out from
 * the water, for places 1.6 to 5 metres out and for the head of the river. */
export function riverShoulder(s: Settings, x: number, z: number, rock?: { top: number, edge: number, depth: number }) {
  const d = Math.max(0, z0 - z), { x: middle, y } = riverSection(s, d), half = wideHalf(s, d)
  const edge = Math.abs(x - middle) - half, span = s.riverLength
  const from = x0 + (edge > 0 ? Math.sign(x - middle) * (3 + edge) : (3 * (x - middle)) / half)
  const spring = d + Math.min(1, 0.07 * span) * (0.55 + 0.33 * Math.sin(2.2 * x) + 0.19 * Math.sin(4.1 * x))
  const rift = Math.sin(z * 2.13 + x) * 0.06 + 0.065 * Math.sin(x * 1.74 - z * 0.7)
  let shelf = .8 + rift
  if (rock) {
    // Stones at the toe follow the slope into the bed (channel.wgsl).
    const bottom = lerp(-rock.depth, .22 + rift, smooth((rock.edge + rift + .82) / .765))
    shelf = lerp(bottom, shelf, smooth((rock.edge + .08) / 1.68))
  }
  const hill = 1.06 + 0.29 * Math.sin(1.74 * x) + 0.44 * Math.cos(z + 0.91 * x)
  return y + lerp(shelf, Math.max(shelf, hill), smooth((spring - span + 1.19) / 1.03)) + (rock?.top ?? riverGround(from, z)) - y0
}
