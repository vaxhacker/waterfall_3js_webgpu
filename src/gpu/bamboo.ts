import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish, Point, Triangle } from '@waterfallsim/studio/graphics/architecture'

// Game looks keep hard pixels. The two workstation looks draw the edges of every triangle instead.
const hardEdged: ReadonlySet<Settings['look']> = new Set([
  'PlayStation',
  'N64',
  'Voxel',
  'Guild classic',
  'SGI VRML',
  '80s CGI',
])
export function softBamboo(s: Settings) {
  return s.foliage && s.foliageFilter > 0 && !hardEdged.has(s.look)
}

const { sin, cos, min, max, round, PI } = Math
// The thickest culm that its six bits hold.
const THICK = 0.14

// One bamboo plant: a jointed culm with a nodding tip, and pairs of leafy
// branches on alternate sides of its upper nodes. Every corner packs 24 bits
// for bamboo.wgsl. The lowest two name the part: 1 culm, 2 twig, 3 leaf. A twig
// or leaf follows with its direction, which side it is on and its half width,
// so that the shader can keep it a pixel wide.
export function bamboo(
  tri: Triangle<Finish>,
  root: Point,
  height: number,
  wide: number,
  seed: number,
  light: boolean,
) {
  const hash = (a: number, b = 0, c = 0) => {
    const n = sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 53.3) * 43758.5453
    return n - Math.floor(n)
  }
  const code = (part: number, turn: number, pitch: number) =>
    part | ((round(turn * (32 / PI)) & 63) << 2) | (round((pitch / PI + 0.5) * 31) << 8)
  const step = (p: Point, turn: number, pitch: number, length: number): Point => [
    p[0] + length * cos(turn) * cos(pitch),
    p[1] + length * sin(pitch),
    p[2] + length * sin(turn) * cos(pitch),
  ]
  const beside = (p: Point, turn: number, w: number): Point => [
    p[0] - w * sin(turn),
    p[1],
    p[2] + w * cos(turn),
  ]

  function twig(a: Point, b: Point, turn: number, pitch: number, r0: number, r1: number) {
    const bits = code(2, turn, pitch)
    const w = (r: number) => bits | (round(r * 2000) << 14)
    const side = 1 << 13
    const [l, m, n, o] = [
      beside(a, turn, -r0),
      beside(a, turn, r0),
      beside(b, turn, -r1),
      beside(b, turn, r1),
    ]
    tri(l, m, n, 11.01, [w(r0), w(r0) | side, w(r1)], root)
    tri(m, o, n, 11.01, [w(r0) | side, w(r1) | side, w(r1)], root)
  }
  // A pointed blade. The second pair of corners lets the blade hang past
  // the shoulder without pulling the whole leaf down. Keep the very same
  // endpoints and the same first pair on the smaller mesh.
  function leaf(a: Point, turn: number, pitch: number, length: number, tone: number, curl: number) {
    const width = min(15, round(length * 38))
    const w = width * 0.002
    const bits = code(3, turn, pitch) | (width << 15) | (round(tone * 15) << 19)
    const first = step(a, turn, pitch + curl, length * 0.34)
    const tip = step(a, turn, pitch, length)
    const l = beside(first, turn, -w),
      r = beside(first, turn, w)
    const left = bits | (1 << 13),
      right = bits | (2 << 13),
      end = bits | (3 << 13)
    tri(a, l, r, 11.01, [bits, left, right], root)
    if (light) {
      tri(l, tip, r, 11.01, [left, end, right], root)
      return
    }
    const last = step(a, turn, pitch + 0.48 * curl, length * 0.67)
    const u = beside(last, turn, -0.72 * w),
      v = beside(last, turn, 0.72 * w)
    const farLeft = left | (1 << 23),
      farRight = right | (1 << 23)
    tri(l, u, r, 11.01, [left, farLeft, right], root)
    tri(r, u, v, 11.01, [right, farLeft, farRight], root)
    tri(u, tip, v, 11.01, [farLeft, end, farRight], root)
  }

  // Each spray has one slender stem. Alternate the blades along it, in
  // two ranks, with a shorter, almost axial blade at the end.
  function spray(at: Point, turn: number, pitch: number, id: number, leaves: number, out: number) {
    const run = 0.09 + 0.12 * hash(id, 8)
    let stem = at,
      width = 0.0015
    const length = 0.21 + 0.11 * hash(id, 9)
    const side = hash(id, 10) < 0.5 ? 1 : -1
    const droop = 0.21 + 0.48 * hash(id, 11)
    for (let i = 0; i < leaves; i++) {
      const t = (i + 1) / leaves
      const base = step(at, turn, pitch, run * t)
      // Put a vertex under every attachment so wind cannot separate it.
      const r = i < leaves / 2 ? 0.001 : 0.0005
      twig(stem, base, turn, pitch, width, r)
      stem = base
      width = r
      const across = (i % 2 ? side : -side) * (1.04 - 0.73 * t) + 0.38 * (hash(id, i, 1) - 0.5)
      const long = length * (0.78 + 0.38 * hash(id, i, 2)) * (i === leaves - 1 ? 0.81 : 1)
      const fall = max(-1.47, pitch - droop + 0.56 * (hash(id, i, 3) - 0.5))
      leaf(base, turn + across, fall, long, 0.46 * out + 0.54 * hash(id, i, 4), 0.12 + 0.27 * hash(id, i, 5))
    }
  }

  // Internodes are short at the foot, longest in the middle and short again
  // where the crown nods over.
  const count = round(height / 0.3)
  const spans = Array.from(
    { length: count },
    (_, j) => (0.35 + sin(PI * ((j + 0.5) / count) ** 0.8)) * (0.9 + 0.2 * hash(j, 20)),
  )
  const unit = height / spans.reduce((a, b) => a + b)
  const away = 2 * PI * hash(1),
    lean = 0.07 * hash(2),
    nod = 0.7 + 0.5 * hash(3)
  const radius = min(THICK / 1.08, wide * (0.0072 * height + 0.01))
  const nodes: { p: Point; t: number; r: number; pitch: number }[] = []
  for (let j = 0, p = root, t = 0; j <= count; j++) {
    const pitch = PI / 2 - lean - nod * t ** 3
    nodes.push({ p, t, r: radius * (1 - t ** 1.8 * 0.95), pitch })
    const span = (spans[j] ?? 0) * unit
    p = step(p, away, pitch, span)
    t += span / height
  }

  // Three rings describe a swollen node. The two bits after the
  // azimuth tell the shader which side of the scar each ring lies on.
  // The last corner has azimuth 8 so the grain wraps across the seam.
  const sides = light ? 4 : 8
  const tone = round(15 * hash(4)) << 14
  const thin = nodes.findIndex(({ r }) => r < 0.014)
  const swollen = (j: number) => !light && j > 0 && j < thin && nodes[j]!.r > 0.032
  function ring(j: number, shoulder = 0) {
    const { p, r } = nodes[j]!
    const next = nodes[j + shoulder]!
    const t = shoulder ? 0.05 : 0
    const size = !shoulder && swollen(j) ? r * (1.046 + 0.034 * hash(j, 21)) : r + t * (next.r - r)
    const packed = round((size * 63) / THICK)
    const flags = 1 | ((shoulder + 1) << 6) | (j << 8) | tone | (light ? 0 : packed << 18)
    const x = p[0] + t * (next.p[0] - p[0]),
      z = p[2] + t * (next.p[2] - p[2])
    const y = p[1] + t * (next.p[1] - p[1])
    return Array.from({ length: sides + 1 }, (_, k): [Point, number] => {
      const angle = (8 * k) / sides
      const a = ((angle % 8) * PI) / 4
      return [[x + size * cos(a), y, z + size * sin(a)], flags | (angle << 2)]
    })
  }
  let low = ring(0)
  function connect(high: ReturnType<typeof ring>) {
    for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [low[k]!, high[k]!, high[k + 1]!, low[k + 1]!]
      tri(a[0], b[0], d[0], 11.01, [a[1], b[1], d[1]], root)
      tri(b[0], c[0], d[0], 11.01, [b[1], c[1], d[1]], root)
    }
    low = high
  }
  for (let j = 0; j < thin; ) {
    j = min(thin, j + (light ? 2 : 1))
    const flare = swollen(j)
    if (flare) connect(ring(j, -1))
    connect(ring(j))
    if (flare) connect(ring(j, 1))
  }
  for (let j = thin; j < count; j++) {
    const a = nodes[j]!,
      b = nodes[j + 1]!
    twig(a.p, b.p, away, a.pitch, a.r, b.r)
  }

  const plane = 2 * PI * hash(5),
    bare = 0.24 + 0.18 * hash(6)
  for (let j = 1; j <= count; j++) {
    const { p, t } = nodes[j]!
    if (t < bare) continue
    const up = min(1, (t - bare) / (1 - bare))
    // A second, shorter branch grows at two nodes of every three.
    for (let k = 0; k < (light || j % 3 === 0 ? 1 : 2); k++) {
      const id = 2 * j + k + 10
      const reach = (0.3 + 0.95 * (1 - up) ** 0.8) * (k ? 0.62 : 1) * (0.75 + 0.5 * hash(id, 1))
      let turn = plane + PI * (j % 2) + (k ? 0.45 : -0.45) + 0.8 * (hash(id, 2) - 0.5)
      let at = p
      const parts = k ? 2 : 3
      for (let i = 0; i < parts; i++) {
        const pitch = 0.56 + 0.28 * hash(id, 3) - (0.34 + 0.23 * hash(id, 4)) * i
        const next = step(at, turn, pitch, reach / parts)
        twig(at, next, turn, pitch, 0.004 - 0.001 * i, 0.003 - 0.001 * i)
        const side = (i + j) % 2 ? 1 : -1
        if (i < parts - 1 && (!light || i === parts - 2)) {
          spray(
            next,
            turn + (0.54 + 0.52 * hash(id, i, 8)) * side,
            pitch - 0.25,
            4 * id + i,
            2 + ((j + i) % 2),
            i / parts,
          )
        }
        at = next
        turn += 0.3 * (hash(id, i, 7) - 0.5)
      }
      spray(at, turn, 0.15 - 0.48 * hash(id, 5), 4 * id + 3, 3 + (j % 2), 1)
    }
  }
}

/** The vertices of the grove, which is one run in the bank's mesh. */
export function bambooRun(vertices: Float32Array): readonly [first: number, count: number] {
  const cane = Math.fround(11.01),
    size = vertices.length / 8
  const at = (i: number) => vertices[i * 8 + 6] === cane
  // The smallest plant has more vertices than this step.
  let first = 0
  while (first < size && !at(first)) first += 256
  if (first >= size) return [0, 0]
  let end = first
  while (first && at(first - 1)) first--
  while (end < size && at(end)) end++
  return [first, end - first]
}
