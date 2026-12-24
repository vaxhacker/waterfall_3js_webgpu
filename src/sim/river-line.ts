import type { Settings } from './settings'

// The line that the upstream river and its banks follow, `d` metres above the
// brink. channel.wgsl holds the same rules.
const x0 = -0.72
const y0 = 6.48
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

/** How high riverBank() lifts the ground beside the bed, `edge` metres out from
 * the water, for places 1.6 to 5 metres out and for the head of the river. */
export function riverShoulder(s: Settings, x: number, z: number) {
  const d = Math.max(0, -3.26 - z), { x: middle, half, y } = riverSection(s, d)
  const edge = Math.abs(x - middle) - half, span = s.riverLength
  const from = x0 + (edge > 0 ? Math.sign(x - middle) * (3 + edge) : (3 * (x - middle)) / half)
  const spring = d + Math.min(1, 0.07 * span) * (0.55 + 0.33 * Math.sin(2.2 * x) + 0.19 * Math.sin(4.1 * x))
  const shelf = 0.8 + Math.sin(z * 2.13 + x) * 0.06 + 0.065 * Math.sin(x * 1.74 - z * 0.7)
  const hill = 1.06 + 0.29 * Math.sin(1.74 * x) + 0.44 * Math.cos(z + 0.91 * x)
  return y + lerp(shelf, Math.max(shelf, hill), smooth((spring - span + 1.19) / 1.03)) + riverGround(from, z) - y0
}
