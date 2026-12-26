import type { Finish, Point, Triangle } from '../../buildings/architecture'

const { sin, cos, min, max, round, PI } = Math
// The thickest culm that its six bits hold.
const THICK = 0.14

// One bamboo plant: a jointed culm with a nodding tip, and pairs of leafy
// branches on alternate sides of its upper nodes. Every corner packs 24 bits
// for bamboo.wgsl. The lowest two name the part: 1 culm, 2 twig, 3 leaf. A twig
// or leaf follows with its direction, which side it is on and its half width,
// so that the shader can keep it a pixel wide.
export function bamboo(tri: Triangle<Finish>, root: Point, height: number, wide: number, seed: number, light: boolean) {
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
  const beside = (p: Point, turn: number, w: number): Point => [p[0] - w * sin(turn), p[1], p[2] + w * cos(turn)]

  function twig(a: Point, b: Point, turn: number, pitch: number, r0: number, r1: number) {
    const bits = code(2, turn, pitch)
    const w = (r: number) => bits | (round(r * 2000) << 14)
    const side = 1 << 13
    const [l, m, n, o] = [beside(a, turn, -r0), beside(a, turn, r0), beside(b, turn, -r1), beside(b, turn, r1)]
    tri(l, m, n, 11.01, [w(r0), w(r0) | side, w(r1)], root)
    tri(m, o, n, 11.01, [w(r0) | side, w(r1) | side, w(r1)], root)
  }
  function leaf(a: Point, turn: number, pitch: number, length: number, w: number, tone: number) {
    const bits = code(3, turn, pitch) | (round(w * 500) << 15) | (round(tone * 31) << 19)
    const wide = step(a, turn, pitch + 0.12, length * 0.34)
    const tip = step(a, turn, pitch, length)
    const l = beside(wide, turn, -w), r = beside(wide, turn, w)
    tri(a, l, tip, 11.01, [bits, bits | (1 << 13), bits | (3 << 13)], root)
    tri(a, tip, r, 11.01, [bits, bits | (3 << 13), bits | (2 << 13)], root)
  }
  // Leaves hang in a loose fan from the end of a twig.
  // Those deep in the crown are darker.
  function spray(at: Point, turn: number, pitch: number, id: number, leaves: number, out: number) {
    for (let i = 0; i < leaves; i++) {
      const across = (i - (leaves - 1) / 2) * 0.7 + 0.5 * (hash(id, i, 1) - 0.5)
      const long = 0.32 * (0.72 + 0.5 * hash(id, i, 2))
      const fall = max(-1.5, pitch - 0.25 - 0.7 * hash(id, i, 3))
      leaf(at, turn + across, fall, long, long * 0.076, 0.6 * out + 0.4 * hash(id, i, 4))
    }
  }

  // Internodes are short at the foot, longest in the middle and short again
  // where the crown nods over.
  const count = round(height / 0.3)
  const spans = Array.from({ length: count }, (_, j) => 0.35 + sin(PI * ((j + 0.5) / count) ** 0.8))
  const unit = height / spans.reduce((a, b) => a + b)
  const away = 2 * PI * hash(1), lean = 0.07 * hash(2), nod = 0.7 + 0.5 * hash(3)
  const radius = min(THICK, wide * (0.0072 * height + 0.01))
  const nodes: { p: Point; t: number; r: number; pitch: number }[] = []
  for (let j = 0, p = root, t = 0; j <= count; j++) {
    const pitch = PI / 2 - lean - nod * t ** 3
    nodes.push({ p, t, r: radius * (1 - t ** 1.8 * 0.95), pitch })
    const span = (spans[j] ?? 0) * unit
    p = step(p, away, pitch, span)
    t += span / height
  }

  const sides = light ? 4 : 6
  const tone = round(15 * hash(4)) << 14
  const ring = (j: number) => Array.from({ length: sides + 1 }, (_, k): [Point, number] => {
    const a = (2 * PI * k) / sides, { p, r } = nodes[j]!
    const bits = 1 | ((round((64 * k) / sides) & 63) << 2) | (j << 8) | tone | (light ? 0 : round(r * (63 / THICK)) << 18)
    return [[p[0] + r * cos(a), p[1], p[2] + r * sin(a)], bits]
  })
  const thin = nodes.findIndex(({ r }) => r < 0.014)
  const every = light ? 2 : 1
  for (let j = 0; j < thin; j += every) {
    const low = ring(j), high = ring(min(thin, j + every))
    for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [low[k]!, high[k]!, high[k + 1]!, low[k + 1]!]
      tri(a[0], b[0], d[0], 11.01, [a[1], b[1], d[1]], root)
      tri(b[0], c[0], d[0], 11.01, [b[1], c[1], d[1]], root)
    }
  }
  for (let j = thin; j < count; j++) {
    const a = nodes[j]!, b = nodes[j + 1]!
    twig(a.p, b.p, away, a.pitch, a.r, b.r)
  }

  const plane = 2 * PI * hash(5), bare = 0.24 + 0.18 * hash(6)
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
        const pitch = 0.62 - 0.45 * i
        const next = step(at, turn, pitch, reach / parts)
        twig(at, next, turn, pitch, 0.004 - 0.001 * i, 0.003 - 0.001 * i)
        const side = (i + j) % 2 ? 1 : -1
        spray(next, turn + 0.7 * side, pitch, 4 * id + i, light ? 3 : 2, i / 3)
        at = next
        turn += 0.3 * (hash(id, i, 7) - 0.5)
      }
      spray(at, turn, -0.4, 4 * id + 3, 3, 1)
    }
  }
}

/** The vertices of the grove, which is one run in the bank's mesh. */
export function bambooRun(vertices: Float32Array): readonly [first: number, count: number] {
  const cane = Math.fround(11.01), size = vertices.length / 8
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
