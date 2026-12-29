import type { Finish } from '@waterfallsim/studio/graphics/architecture'

type Point = [number, number, number]
interface Column {
  u: number
  w: number
  top: number
  tu: number
  tw: number
  tone: number
}

const around = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
] as const
const bevel = 0.035

// One needle is a bundle of close-packed basalt columns. It fills the footprint
// rx by rz of the rock it replaces and leans about the same middle. Every corner
// is the centroid of three centers on a loose honeycomb, so neighbors share edges
// and only the exposed part of a side is drawn. The banks widen later: dividing
// by that scale here gives a wide needle more columns instead of flat ones.
export function needle(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  tilt: number,
  seed: number,
  shade: number,
  scale: (z: number) => number,
  preview: boolean,
) {
  const { floor, hypot, max, min, sin, cos } = Math
  const points: Point[] = []
  const faces: [Point, Point, Point, Finish][] = []
  // A private stream leaves the random numbers of the other rocks alone.
  const hash = (a: number, b: number, c: number) => {
    const n = sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 53.3) * 43758.5453
    return n - floor(n)
  }
  const foot = y - ry
  const peak = y + 1.02 * ry * cos(tilt)
  const spread = scale(z)
  const half = rx * spread
  const lean = Math.tan(tilt) * spread
  const ca = 1 / hypot(1, lean),
    sa = lean * ca
  const pitch = 0.4 + 0.12 * hash(0, 0, 1)
  const turn = Math.PI * hash(0, 0, 2)
  const crestU = half * (hash(0, 0, 3) - 0.5),
    crestW = rz * (hash(0, 0, 4) - 0.5)
  const fall = 0.15 + 0.6 * hash(0, 0, 5)

  function at(u: number, w: number, h: number): Point {
    // The bundle draws together toward its crest.
    const flare = 1.04 - (0.07 * (h - foot)) / (peak - foot)
    const depth = z + w * flare
    const across = x * spread + u * flare * ca + lean * (h - y)
    const point: Point = [across / scale(depth), h - u * flare * sa, depth]
    points.push(point)
    return point
  }
  function center(q: number, r: number) {
    const a = pitch * (q + r / 2 + 0.52 * (hash(q, r, 6) - 0.5))
    const b = pitch * (r * 0.866 + 0.52 * (hash(q, r, 7) - 0.5))
    return [a * cos(turn) - b * sin(turn), a * sin(turn) + b * cos(turn)] as const
  }

  const columns = new Map<string, Column>()
  const reach = Math.ceil((1.6 * (half + rz)) / pitch)
  for (let q = -reach; q <= reach; q++)
    for (let r = -reach; r <= reach; r++) {
      const [u, w] = center(q, r)
      const edge = max(Math.abs(u) / half, Math.abs(w) / rz)
      if (edge > 1) continue
      let top = peak - fall * hypot(u - crestU, w - crestW) - 0.7 * hash(q, r, 8) ** 2
      // Some outer columns have broken off lower down.
      if (edge > 0.6 && hash(q, r, 9) < 0.3) top -= peak * (0.05 + 0.4 * hash(q, r, 10) ** 2)
      const slope = hash(q, r, 11) < 0.2 ? 1.2 : 0.25
      columns.set(`${q},${r}`, {
        u,
        w,
        top,
        tu: slope * (hash(q, r, 12) - 0.5),
        tw: slope * (hash(q, r, 13) - 0.5),
        tone: shade * (0.86 + 0.28 * hash(q, r, 14)),
      })
    }
  for (const [key, column] of columns) {
    const [q = 0, r = 0] = key.split(',').map(Number)
    const { u, w, top, tone } = column
    const next = around.map(([i, j]) => columns.get(`${q + i},${r + j}`))
    const corners = around.map(([i, j], k) => {
      const [l, m] = around[(k + 1) % 6]!
      const a = center(q + i, r + j),
        b = center(q + l, r + m)
      return [(u + a[0] + b[0]) / 3, (w + a[1] + b[1]) / 3] as const
    })
    const rim = (c: Column | undefined, k: number) => {
      const [a, b] = corners[k]!
      return c ? c.top + c.tu * (a - c.u) + c.tw * (b - c.w) : foot
    }
    // Two tops at nearly the same height both turn down into the crack.
    const open = next.map((other, k) => [k, (k + 5) % 6].some(c => rim(column, c) > rim(other, c) - bevel))
    const ring = (k: number, h: number, inset: number) => {
      const [a, b] = corners[k]!
      return at(a + (u - a) * inset, b + (w - b) * inset, h)
    }
    const worn = preview ? 0 : bevel
    const caps = corners.map((_, k) =>
      ring(k, rim(column, k), open[k] && open[(k + 1) % 6] ? (2.4 * worn) / pitch : 0),
    )
    const crown = at(u, w, top)

    // Cross joints: a shallow, dark notch around the column. The long lower
    // slope is too steep to hold snow.
    const joints: number[] = []
    const step = 1 + 1.6 * hash(q, r, 15)
    for (let h = top - step * (0.4 + hash(q, r, 16)), i = 17; !preview && h > 0; i++) {
      joints.unshift(h)
      h -= step * (0.6 + 0.8 * hash(q, r, i))
    }
    for (let k = 0; k < 6; k++) {
      const l = (k + 5) % 6
      const lit = tone * (open[k] ? 1.1 : 0.7)
      faces.push([crown, caps[k]!, caps[l]!, [tone * 1.05, lit, lit]])
      if (!open[k]) continue
      const other = next[k]
      const low = (c: number) => min(rim(other, c), rim(column, c) - worn) - 0.15
      const base = max(low(k), low(l))
      // Corners between two standing columns stay dark and take no notch.
      const edge = (c: number, side: number) => {
        const line = (h: number, inset: number, dark: number) => {
          const cleft = rim(next[side], c) > h
          const contact = other && h < rim(other, c) + 0.1 ? 0.6 : 1
          return { p: ring(c, h, cleft ? 0 : inset), tone: tone * (cleft ? 0.5 : 1.08) * contact * dark }
        }
        return [
          line(low(c), 0, 1),
          ...joints
            .filter(h => h > base + 0.08)
            .flatMap(h => [line(h - 0.07, 0, 1), line(h, 0.07, 0.45), line(h + 0.03, 0, 1)]),
          line(rim(column, c) - worn, 0, 1),
          ...(preview ? [] : [{ p: caps[c]!, tone: tone * 1.2 }]),
        ]
      }
      const left = edge(l, l),
        right = edge(k, (k + 1) % 6)
      for (let i = 1; i < left.length; i++) {
        const a = left[i - 1]!,
          b = left[i]!,
          c = right[i]!,
          d = right[i - 1]!
        faces.push([a.p, b.p, c.p, [a.tone, b.tone, c.tone]], [a.p, c.p, d.p, [a.tone, c.tone, d.tone]])
      }
    }
  }
  return { points, faces }
}
