export type Point = [number, number, number]
type Tones = readonly [number, number, number]
export type Triangle = (
  a: Point,
  b: Point,
  c: Point,
  material: number,
  shade: Tones,
  na: Point,
  nb: Point,
  nc: Point,
) => void
export type Body = (x: number, y: number, z: number) => number

export function hash(i: number, j: number, k: number) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// The bedding dips with the mineral bands painted by scene.wgsl, so ledges
// and colour run the same way. Joints cross the pool at an angle, so faces
// break into corners.
const DX = 0.132,
  DZ = 0.06
const C = Math.cos(0.31),
  S = Math.sin(0.31)

// Blocks are wider than high.
const FLAT = 5

function unit(n: Point) {
  const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1
  n[0] /= l
  n[1] /= l
  n[2] /= l
}

/** The massive beds, tabulated by height along the bedding: how far the face
 * stands out, from the soft foot of a bed to its overhanging lip, and how pale
 * the bed is. */
export function strata(seed: number) {
  const out = new Float32Array(1600),
    pale = new Float32Array(1600)
  for (let n = 0; n < 1600; n++) {
    const height = n / 50 - 8,
      at = height / 1.9 + 0.3 * Math.sin(1.7 * height + (seed % 7)),
      bed = Math.floor(at),
      f = at - bed
    out[n] = (0.45 + 0.75 * hash(bed, 21, seed)) * (f < 0.9 ? (f / 0.9) ** 1.5 : (1 - f) * 10) - 0.3
    pale[n] = 0.45 + (bed & 1) * 0.85 + 0.35 * hash(bed, 22, seed)
  }
  const row = (height: number) => Math.max(0, Math.min(1599, Math.floor((height + 8) * 50)))
  return { out: (height: number) => out[row(height)]!, pale: (height: number) => pale[row(height)]! }
}

/** Mesh a solid as bedded, jointed rock. `body` is a rough signed distance,
 * negative inside. Cells are `grain` units of `fine` metres and follow the
 * bedding planes, so ledges stay sharp. Solids with the same unit and seed
 * share their beds, whatever the grain. Blocks about `wide` metres across stand
 * up to `out` proud. They break .42 deep on faces towards the camera and `rim`
 * deep elsewhere: a deep notch in a rim seen edge-on shows as a speck of sky.
 * `sky` is how much brighter a level top is than an upright face, and `soft`,
 * from 0 to 1, evens out the tones: a dark bed must not look like a hollow.
 * `place` moves a finished point, or drops it. The form is open below `min`, and
 * its lowest edge hangs straight down to the height `bottom`. `base` is how far a point belongs
 * to the foot of the form, from 0 to 1. There no seam runs, and blocks break half
 * as deep: just above the ground a hollow would be a black bar. */
export function bedrock(
  tri: Triangle,
  body: Body,
  min: Point,
  max: Point,
  fine: number,
  grain: number,
  seed: number,
  wide: number,
  rim: number,
  out: number,
  sky: number,
  soft: number,
  place: (p: Point) => Point | undefined = p => p,
  base: (x: number, y: number) => number = () => 0,
  bottom = min[1],
) {
  // Coordinates in units: along one joint set, up the beds, along the other.
  const rock = (u: number, s: number, w: number): Point => {
    const x = (u * C - w * S) * fine,
      z = (u * S + w * C) * fine
    return [x, s * fine + DX * x + DZ * z, z]
  }
  // The solid at a point in units, without making arrays in the hot loops.
  const solid = (u: number, s: number, w: number) => {
    const x = (u * C - w * S) * fine,
      z = (u * S + w * C) * fine
    return body(x, s * fine + DX * x + DZ * z, z)
  }
  const lattice = ([x, y, z]: Point): Point => [
    (x * C + z * S) / fine,
    (y - DX * x - DZ * z) / fine,
    (z * C - x * S) / fine,
  ]
  const lo: Point = [Infinity, Infinity, Infinity],
    hi: Point = [-Infinity, -Infinity, -Infinity]
  for (let n = 0; n < 8; n++) {
    const q = lattice([n & 1 ? max[0] : min[0], n & 2 ? max[1] : min[1], n & 4 ? max[2] : min[2]])
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a]!, q[a]!)
      hi[a] = Math.max(hi[a]!, q[a]!)
    }
  }
  const [u0, s0, w0] = lo.map(v => 2 * Math.floor(v / 2)) as Point
  const nu = Math.ceil((hi[0] - u0) / grain) + 1,
    ns = Math.ceil((hi[1] - s0) / grain) + 1,
    nw = Math.ceil((hi[2] - w0) / grain) + 1
  // Thin seams divide the massive beds, from well below the pool. Every size
  // is an even number of units, so the coarse mesh breaks in the same places.
  const even = (metres: number) => 2 * Math.max(1, Math.round(metres / fine / 2))
  const beds: { seam: number; tone: number }[] = [],
    floor = -even(8)
  for (let at = floor, id = 0; at < s0 + ns * grain; id++) {
    const seam = id % 2 && hash(id, 11, seed) > 0.3 ? 0.19 + 0.11 * hash(id, 13, seed) : 0,
      thick = even(id % 2 ? 0.3 : 0.3 + 0.8 * hash(id, 12, seed))
    const bed = { seam, tone: (id % 2 ? 0.84 : 0.9) + 0.16 * hash(id, 16, seed) }
    for (let k = 0; k < thick; k++) beds.push(bed)
    at += thick
  }
  // Blocks between irregular joints. Each breaks along one flat face of its
  // own, fitted to the form where the block comes to the surface.
  const size = [wide, 0.45 * wide, wide] as const,
    from = [u0, s0, w0].map((v, a) => Math.floor((v * fine) / size[a]!) - 1) as Point
  const [na, nb, nc] = [nu, ns, nw].map((n, a) => Math.ceil((n * grain * fine) / size[a]!) + 4) as Point
  const blocks = new Float32Array(na * nb * nc * 7),
    h = 0.2
  const form = (x: number, y: number, z: number) => solid(x / fine, y / fine, z / fine)
  const slope = (x: number, y: number, z: number): Point => {
    const g: Point = [
      form(x + h, y, z) - form(x - h, y, z),
      form(x, y + h, z) - form(x, y - h, z),
      form(x, y, z + h) - form(x, y, z - h),
    ]
    unit(g)
    return g
  }
  for (let c = 0, o = 0; c < nc; c++)
    for (let b = 0; b < nb; b++)
      for (let a = 0; a < na; a++, o += 7) {
        const r = (salt: number) => hash(a + from[0] + salt, b + from[1], c + from[2] + seed)
        const x = (a + from[0] + 0.15 + 0.7 * r(0)) * size[0],
          y = (b + from[1] + 0.15 + 0.7 * r(311)) * size[1],
          z = (c + from[2] + 0.15 + 0.7 * r(733)) * size[2]
        const d = form(x, y, z)
        // A block centred near the open air would be a sliver. Its neighbours take
        // its place.
        if (d > -0.19 * wide || d < -1.2 * wide) {
          blocks[o] = Infinity
          continue
        }
        const g = slope(x, y, z),
          X = d * g[0],
          Y = d * g[1],
          Z = d * g[2]
        const n = slope(x - X, y - Y, z - Z)
        n[0] += 0.8 * (r(1511) - 0.5)
        n[1] += 0.8 * (r(1789) - 0.5)
        n[2] += 0.8 * (r(1999) - 0.5)
        unit(n)
        // Most neighbours are flush. A few have fallen out.
        blocks.set([x, y, z, n[0] * X + n[1] * Y + n[2] * Z + 0.38 * r(1201) ** 3 + 0.04, ...n], o)
      }
  const cut = 0.42,
    owner = new Int32Array(nu * ns * nw)
  function field(i: number, j: number, k: number, at: number) {
    const u = u0 + (i + 0.5) * grain,
      s = s0 + (j + 0.5) * grain,
      w = w0 + (k + 0.5) * grain
    const d = solid(u, s, w)
    if (d < -cut || d > out) return d
    const x = u * fine,
      y = s * fine,
      z = w * fine
    const a = Math.floor(x / size[0]) - from[0],
      b = Math.floor(y / size[1]) - from[1],
      c = Math.floor(z / size[2]) - from[2]
    let near = Infinity,
      own = -1
    for (let k = c - 1; k <= c + 1; k++)
      for (let j = b - 1; j <= b + 1; j++)
        for (let i = a - 1; i <= a + 1; i++) {
          const o = 7 * (i + na * (j + nb * k))
          const X = x - blocks[o]!,
            Y = y - blocks[o + 1]!,
            Z = z - blocks[o + 2]!,
            far = X * X + FLAT * Y * Y + Z * Z
          if (far < near) {
            near = far
            own = o
          }
        }
    if (own < 0) return d
    const X = x * C - z * S,
      foot = base(X, y + DX * X + DZ * (x * S + z * C))
    const flat =
      blocks[own + 3]! +
      blocks[own + 4]! * (x - blocks[own]!) +
      blocks[own + 5]! * (y - blocks[own + 1]!) +
      blocks[own + 6]! * (z - blocks[own + 2]!) +
      beds[Math.floor(s) - floor]!.seam * (1 - foot)
    const deep = (rim + (cut - rim) * Math.max(0, blocks[own + 6]!) ** 4) * (1 - 0.5 * foot)
    if (flat < d - out || flat > d + deep) return flat < d ? d - out : d + deep
    owner[at] = own + 1
    return flat
  }
  // Only cells near the surface need the broken detail. Blocks of cells far out
  // or deep inside get one value throughout. Where the form jumps, two such
  // blocks can meet with the surface between them, and then both need it too.
  const values = new Float32Array(nu * ns * nw)
  const block = Math.max(2, Math.round(0.6 / fine / grain)),
    near = 0.5 + 0.87 * block * grain * fine
  const mu = Math.ceil(nu / block),
    ms = Math.ceil(ns / block),
    mw = Math.ceil(nw / block),
    middle = new Float32Array(mu * ms * mw)
  const far = (o: number) => Math.abs(middle[o]! + 0.25) > near
  for (let c = 0, o = 0; c < mw; c++)
    for (let b = 0; b < ms; b++)
      for (let a = 0; a < mu; a++, o++)
        middle[o] = solid(
          u0 + (a + 0.5) * block * grain,
          s0 + (b + 0.5) * block * grain,
          w0 + (c + 0.5) * block * grain,
        )
  const live: Point[] = []
  for (let c = 0, o = 0; c < mw; c++)
    for (let b = 0; b < ms; b++)
      for (let a = 0; a < mu; a++, o++) {
        const d = middle[o]!,
          jump = (there: boolean, to: number) => there && middle[to]! < 0 !== d < 0 && far(to)
        const whole =
          far(o) &&
          !jump(a > 0, o - 1) &&
          !jump(a < mu - 1, o + 1) &&
          !jump(b > 0, o - mu) &&
          !jump(b < ms - 1, o + mu) &&
          !jump(c > 0, o - mu * ms) &&
          !jump(c < mw - 1, o + mu * ms)
        const i0 = a * block,
          j0 = b * block,
          k0 = c * block,
          end = Math.min(nu, i0 + block)
        if (!whole) live.push([i0, j0, k0])
        for (let k = k0; k < Math.min(nw, k0 + block); k++)
          for (let j = j0; j < Math.min(ns, j0 + block); j++) {
            const row = nu * (j + ns * k)
            if (whole) values.fill(d, row + i0, row + end)
            else for (let i = i0; i < end; i++) values[row + i] = field(i, j, k, row + i)
          }
      }
  // Dual contouring: one vertex in every cell the surface passes through, on
  // the corner or edge where the flat faces around it meet.
  const index = new Int32Array(values.length)
  const strides = [1, nu, nu * ns] as const,
    step = grain * fine
  const corners = [0, 1, nu, nu + 1, nu * ns, nu * ns + 1, nu * ns + nu, nu * ns + nu + 1]
  const cells: number[] = [],
    points: number[] = [],
    planes = new Float64Array(12 * 4)
  const vertex = (o: number, i: number, j: number, k: number) => {
    const layer =
      beds[Math.floor(s0 + (j + 0.5) * grain) - floor] !== beds[Math.floor(s0 + (j + 1.5) * grain) - floor]
    // Offsets within the cell, from its lowest corner.
    const x0 = (u0 + (i + 0.5) * grain) * fine,
      y0 = (s0 + (j + 0.5) * grain) * fine,
      z0 = (w0 + (k + 0.5) * grain) * fine
    let n = 0,
      x = 0,
      y = 0,
      z = 0,
      m = 0
    for (let c = 0; c < 8; c++)
      for (let axis = 0; axis < 3; axis++) {
        const e = c | (1 << axis)
        if (e === c) continue
        const p = values[o + corners[c]!]!,
          q = values[o + corners[e]!]!
        if (p < 0 === q < 0) continue
        const at: Point = [(c & 1) * step, ((c >> 1) & 1) * step, (c >> 2) * step]
        // Walk from the solid end `a` to the open end `b`.
        const back = q < 0,
          a = owner[o + corners[back ? e : c]!]! - 1,
          b = owner[o + corners[back ? c : e]!]! - 1
        const A = back ? q : p,
          B = back ? p : q,
          run = back ? -step : step
        let t = A / (A - B)
        if (a >= 0 && b >= 0) {
          // The two samples lie in different blocks, beds, or neither.
          let wall = 1
          const face: Point = [0, 0, 0]
          if (a !== b) {
            let l = 0
            for (let v = 0; v < 3; v++) {
              const scale = v === 1 ? FLAT : 1,
                from = blocks[a + v]!,
                to = blocks[b + v]!
              face[v] = scale * (to - from)
              l +=
                scale *
                (to - from) *
                ((v ? (v === 1 ? y0 : z0) : x0) + at[v]! + (v === axis && back ? step : 0) - (from + to) / 2)
            }
            wall = Math.max(0, Math.min(1, -l / (face[axis]! * run || 1)))
            unit(face)
          } else if (layer && axis === 1) {
            wall = 0.5
            face[1] = 1
          }
          const first = -A / (blocks[a + 4 + axis]! * run),
            last = 1 + B / (blocks[b + 4 + axis]! * -run)
          let plane = a
          if (first >= 0 && first <= wall) t = first
          else if (last > wall && last <= 1) {
            t = last
            plane = b
          } else {
            t = wall
            plane = -1
          }
          if (plane >= 0) for (let v = 0; v < 3; v++) face[v] = blocks[plane + 4 + v]!
          at[axis]! += (back ? 1 - t : t) * step
          for (let v = 0; v < 3; v++) planes[4 * m + v] = face[v]!
          planes[4 * m++ + 3] = face[0] * at[0] + face[1] * at[1] + face[2] * at[2]
        } else at[axis]! += (back ? 1 - t : t) * step
        x += at[0]
        y += at[1]
        z += at[2]
        n++
      }
    x /= n
    y /= n
    z /= n
    for (let pass = 0; pass < 6; pass++)
      for (let v = 0; v < 4 * m; v += 4) {
        const off = planes[v + 3]! - planes[v]! * x - planes[v + 1]! * y - planes[v + 2]! * z
        x += off * planes[v]!
        y += off * planes[v + 1]!
        z += off * planes[v + 2]!
      }
    const hold = (v: number, from: number) => (from + Math.max(0, Math.min(step, v))) / fine
    index[o] = points.length / 3 + 1
    cells.push(i && j && k ? o : -1)
    const p = rock(hold(x, x0), hold(y, y0), hold(z, z0))
    points.push(p[0], p[1], p[2])
  }
  const crossed = (o: number) => {
    const inside = values[o]! < 0
    for (let c = 1; c < 8; c++) if (values[o + corners[c]!]! < 0 !== inside) return true
    return false
  }
  for (const [i0, j0, k0] of live) {
    // Start one cell early, for a surface along the edge of the detail.
    for (let k = Math.max(0, k0 - 1); k < Math.min(nw - 1, k0 + block); k++)
      for (let j = Math.max(0, j0 - 1); j < Math.min(ns - 1, j0 + block); j++)
        for (let i = Math.max(0, i0 - 1); i < Math.min(nu - 1, i0 + block); i++) {
          const o = i + nu * (j + ns * k)
          if (index[o]) continue
          if (crossed(o)) vertex(o, i, j, k)
          // The next blocks meet this cell again, and need not look at it.
          else index[o] = -1
        }
  }
  const normals = new Float64Array(points.length),
    faces: number[] = [],
    facing: number[] = []
  for (const o of cells) {
    if (o < 0) continue
    const inside = values[o]! < 0
    for (let axis = 0; axis < 3; axis++) {
      if (inside === values[o + strides[axis]!]! < 0) continue
      const e = strides[(axis + 1) % 3]!,
        f = strides[(axis + 2) % 3]!
      const a = index[o]! - 1,
        b = index[o - (inside ? e : f)]! - 1,
        c = index[o - e - f]! - 1,
        d = index[o - (inside ? f : e)]! - 1
      if (b < 0 || c < 0 || d < 0) continue
      const p = 3 * a,
        q = 3 * b,
        r = 3 * c,
        s = 3 * d
      const x = points[r]! - points[p]!,
        y = points[r + 1]! - points[p + 1]!,
        z = points[r + 2]! - points[p + 2]!
      const X = points[s]! - points[q]!,
        Y = points[s + 1]! - points[q + 1]!,
        Z = points[s + 2]! - points[q + 2]!
      const face: Point = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]
      for (const corner of [p, q, r, s]) for (let v = 0; v < 3; v++) normals[corner + v]! += face[v]!
      unit(face)
      faces.push(a, b, c, d)
      facing.push(face[0], face[1], face[2])
    }
  }
  // A block broken off on every side would float in the air.
  const group = Int32Array.from({ length: points.length / 3 }, (_, v) => v),
    quads = new Int32Array(group.length)
  const root = (v: number) => {
    while (group[v] !== v) v = group[v] = group[group[v]!]!
    return v
  }
  for (let q = 0; q < faces.length; q++) group[root(faces[q]!)] = root(faces[q - (q % 4)]!)
  for (let q = 0; q < faces.length; q += 4) quads[root(faces[q]!)]!++
  const { pale } = strata(seed)
  const placed: ({ at: Point; n: Point; shade: number; low: boolean } | undefined)[] = []
  for (let v = 0; v < points.length; v += 3) {
    const p: Point = [points[v]!, points[v + 1]!, points[v + 2]!],
      low = p[1] < min[1],
      at = place(low ? [p[0], bottom, p[2]] : p)
    if (!at) {
      placed.push(undefined)
      continue
    }
    const n: Point = [normals[v]!, normals[v + 1]!, normals[v + 2]!]
    unit(n)
    // Darken what the rock around it encloses, and give each bed its tone.
    const open = (r: number) =>
      Math.max(0, Math.min(1, body(p[0] + r * n[0], p[1] + r * n[1], p[2] + r * n[2]) / (0.85 * r)))
    const level = (p[1] - DX * p[0] - DZ * p[2]) / fine,
      bed = beds[Math.min(beds.length - 1, Math.floor(level - 0.5 * n[1]) - floor)]!
    const shade =
      pale(level * fine - 0.1 * n[1]) *
      (1 + sky * n[1]) *
      bed.tone *
      (0.2 + 0.32 * open(0.4) + 0.58 * open(1.2))
    placed.push({ at, n, shade: soft + (1 - soft) * Math.max(0.12, Math.min(2.6, shade)), low })
  }
  for (let q = 0; q < faces.length; q += 4) {
    const a = placed[faces[q]!],
      b = placed[faces[q + 1]!],
      c = placed[faces[q + 2]!],
      d = placed[faces[q + 3]!]
    if (!a || !b || !c || !d || (a.low && b.low && c.low && d.low) || quads[root(faces[q]!)]! < 100) continue
    const v = (q / 4) * 3,
      face: Point = [facing[v]!, facing[v + 1]!, facing[v + 2]!]
    // Round only shallow bends. A broken edge keeps both of its faces.
    const bend = (n: Point) => (n[0] * face[0] + n[1] * face[1] + n[2] * face[2] > 0.95 ? n : face)
    const na = bend(a.n),
      nc = bend(c.n)
    tri(a.at, b.at, c.at, 6, [a.shade, b.shade, c.shade], na, bend(b.n), nc)
    tri(a.at, c.at, d.at, 6, [a.shade, c.shade, d.shade], na, nc, bend(d.n))
  }
}
