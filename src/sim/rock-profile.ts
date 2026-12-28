// The front of a cliff as one surface, for the stone and for the water on it.
// For a place across the falls and a height it gives how far the stone stands
// out. rock-profile.wgsl holds the same arithmetic. Change both together:
// tests/rock-profile.test.mjs compares them.

/** A ledge, from the top down. Water runs over the level part, rounds the nose
 * and drops down the face below it. The first one is the lip of the falls. */
export interface RockStep {
  /** Height at the back of the level part, in metres over the pool. */
  y: number
  /** The drop from there to where the face below begins. More is rounder. */
  nose: number
  /** From the back to the nose, in metres. */
  depth: number
  /** How long the level part stays level: 1 is a ramp, 6 a flat shelf. */
  curve: number
  /** The middle and half the width of the notch the water has cut below. */
  middle: number
  half: number
  /** How far the face below steps back under the nose. */
  cut: number
  /** How many times as wide the notch is at the bottom of that face. */
  flare: number
}

export interface RockProfile {
  /** The middle of the front, its height, and where its face starts in z. */
  x: number
  top: number
  z: number
  /** The lowest height that is modelled. */
  foot: number
  /** Half the width that stands out, and the distance over which its sides
   * fall back to `back` behind the face. A whole cliff is wider than the view. */
  half: number
  fade: number
  back: number
  /** What the faces lean out in all, from the top to the pool. */
  run: number
  /** A belly between the two. Less than zero hollows a bowl. */
  bulge: number
  /** How deep the water has cut its notches. */
  notch: number
  /** How far thin beds stand out from each other, and how high one is. */
  beds: number
  bed: number
  /** Broad unevenness of the face, in metres. */
  lumps: number
  /** How far the ledges wander up and down, in metres. Their depth varies with it. */
  wander: number
  /** The middle stands out further than the sides. */
  bow: number
  seed: number
  steps: readonly RockStep[]
  /** A stone that stands out of the front: how far across from x its middle
   * is, its height and its size, half its width. */
  boss?: { across: number; y: number; size: number }
}

export const maxSteps = 8
/** Vectors of four in the packed form: five for the front, two a step. */
export const rockVectors = 5 + 2 * maxSteps

const smooth = (a: number, b: number, n: number) => {
  const t = Math.min(1, Math.max(0, (n - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, f: number) => a + (b - a) * f

function lattice(i: number, j: number, seed: number) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041) | 0
  h = Math.imul(h ^ h >>> 13, 1274126177)
  return ((h ^ h >>> 16) & 0xffffff) / 16777216
}
/** Smooth noise from 0 to 1 with a cell of one. Not the noise of the shaders:
 * that one reads a texture, which the processor would not see alike. */
export function rockNoise(x: number, y: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y), a = smooth(0, 1, x - i), b = smooth(0, 1, y - j)
  return mix(mix(lattice(i, j, seed), lattice(i + 1, j, seed), a),
    mix(lattice(i, j + 1, seed), lattice(i + 1, j + 1, seed), a), b)
}

/** How far a ledge lies above its own height at this place. */
const wander = (p: RockProfile, i: number, u: number) =>
  i ? p.wander * (2 * rockNoise(.83 * u + 3.7 * i, 1.5 + i, p.seed) - 1) : 0
/** The share of a ledge's depth that lies behind this height, 0 to 1. */
const share = (step: RockStep, drop: number) =>
  1 - (1 - Math.min(1, Math.max(0, drop / step.nose))) ** step.curve

/** What the stone in the front adds: a flat top and a longer, ragged foot. */
function bossOut({ across, y: at, size }: NonNullable<RockProfile['boss']>, u: number, y: number, seed: number) {
  const a = (u - across) / size, b = (y - at) / size
  const d = a * a + (b > 0 ? 4 : .6) * b * b + .5 * (rockNoise(2.1 * u / size + 50, 2.3 * y / size, seed) - .5)
  return d < 1 ? .95 * size * Math.min(1, 1 - d) ** .6 : 0
}

const ledgeHeight = (p: RockProfile, i: number, u: number) => p.steps[i]!.y + wander(p, i, u)
const ledgeDepth = (p: RockProfile, i: number, u: number) =>
  p.steps[i]!.depth * (i ? 1 + (.4 + 2 * p.wander) * (rockNoise(1.17 * u, 9.5 + i, p.seed) - .5) : 1)
const bedOffset = (p: RockProfile, u: number) => .5 * p.bed * rockNoise(.6 * u, 21.5, p.seed)

interface Column {
  heights: number[]
  depths: number[]
  offset: number
}

/** How far the stone stands out in z, at x and a height over the pool. */
export function rockOut(p: RockProfile, x: number, y: number) {
  return faceAt(p, x - p.x, y)
}

function faceAt(p: RockProfile, u: number, y: number, column?: Column) {
  const { steps } = p, d = Math.min(p.top - p.foot, Math.max(0, p.top - y)) / p.top
  let z = p.run * d + 4 * p.bulge * d * Math.max(0, 1 - d)
  let middle = steps[0]!.middle, half = steps[0]!.half
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i]!, drop = (column?.heights[i] ?? ledgeHeight(p, i, u)) - y
    if (drop <= 0) break
    const s = share(step, drop)
    z += (column?.depths[i] ?? ledgeDepth(p, i, u)) * s
    // The face below the nose, down to the next ledge.
    const r = (drop - step.nose) / Math.max(.05, step.y - step.nose - (steps[i + 1]?.y ?? p.foot))
    middle = mix(middle, step.middle, s)
    half = mix(half, step.half * mix(1, step.flare, Math.min(1, Math.max(0, r))), s)
    if (r > 0 && r < 1) z -= step.cut * Math.sin(Math.PI * r ** .6)
  }
  const beside = Math.max(0, Math.abs(u - middle) - half)
  z += p.notch * (1 - Math.exp(-beside * beside / .2))
  const k = (y + (column?.offset ?? bedOffset(p, u))) / p.bed, bed = Math.floor(k)
  const beds = mix(lattice(bed, 5, p.seed), lattice(bed + 1, 5, p.seed), smooth(.72, 1, k - bed)) - .5
  z += p.beds * beds * (.3 + 1.4 * rockNoise(.9 * u, .7 * bed, p.seed))
  z += p.lumps * (rockNoise(.71 * u + 40, .93 * y, p.seed) + .4 * rockNoise(2.3 * u, 2.9 * y + 20, p.seed) - .7)
  const across = Math.min(1, Math.abs(u) / p.half)
  z += p.bow * (1 - across * across)
  if (p.boss) z += bossOut(p.boss, u, y, p.seed)
  return p.z - steps[0]!.depth + mix(z, steps[0]!.depth - p.back, smooth(p.half, p.half + p.fade, Math.abs(u)))
}

/** The way the stone faces, measured over a span of 2 r metres. */
export function rockFacing(p: RockProfile, x: number, y: number, r = .02): [number, number, number] {
  const nx = (rockOut(p, x - r, y) - rockOut(p, x + r, y)) / (2 * r)
  const ny = (rockOut(p, x, y - r) - rockOut(p, x, y + r)) / (2 * r), n = Math.hypot(nx, ny, 1)
  return [nx / n, ny / n, 1 / n]
}

/** Where each ledge lies at this place across: its back and its nose. */
export function rockLedges(p: RockProfile, x: number) {
  return p.steps.map((step, i) => {
    const y = ledgeHeight(p, i, x - p.x), nose = y - step.nose
    return { y, back: rockOut(p, x, y), nose, brink: rockOut(p, x, nose) }
  })
}

/** Heights for a mesh of the front, from the top down, close together where
 * the stone is level. Every place across has as many, and row i lies on the
 * same part of the same ledge everywhere, so edges stay unbroken. */
export function rockRows(p: RockProfile, cell: number) {
  type Row = { step: number; nose: number; below: number }
  const rows: Row[] = []
  p.steps.forEach((step, i) => {
    // Even distances along the curve of the nose.
    const fine = 400, along = [0]
    for (let k = 1; k <= fine; k++) {
      const z = step.depth * (share(step, step.nose * k / fine) - share(step, step.nose * (k - 1) / fine))
      along.push(along[k - 1]! + Math.hypot(z, step.nose / fine))
    }
    const count = Math.max(3, Math.ceil(along[fine]! / cell))
    for (let n = 0, k = 0; n < count; n++) {
      while (along[k + 1]! < along[fine]! * n / count) k++
      rows.push({ step: i, nose: k / fine, below: 0 })
    }
    const face = step.y - step.nose - (p.steps[i + 1]?.y ?? p.foot)
    const down = Math.max(2, Math.ceil(face / cell))
    for (let n = 0; n < down; n++) rows.push({ step: i, nose: 1, below: n / down })
  })
  rows.push({ step: p.steps.length - 1, nose: 1, below: 1 })
  function rowHeight(row: number, u: number, column?: Column) {
    const { step: i, nose, below } = rows[row]!
    const from = (column?.heights[i] ?? ledgeHeight(p, i, u)) - nose * p.steps[i]!.nose
    if (!below) return from
    const next = i + 1 < p.steps.length ? (column?.heights[i + 1] ?? ledgeHeight(p, i + 1, u)) : p.foot
    return mix(from, next, below)
  }
  return {
    count: rows.length,
    /** The ledge a row belongs to, how far over its nose it lies, and how far
     * down the face below, both 0 to 1. */
    place(row: number) {
      const { step, nose, below } = rows[row]!
      return { step, out: share(p.steps[step]!, nose * p.steps[step]!.nose), below }
    },
    height: (row: number, x: number) => rowHeight(row, x - p.x),
    /** Each column of the mesh and water table samples the same ledges
     * at many heights. Measure the noise that depends on x only once. */
    column(x: number) {
      const u = x - p.x
      const column = {
        heights: p.steps.map((_, i) => ledgeHeight(p, i, u)),
        depths: p.steps.map((_, i) => ledgeDepth(p, i, u)),
        offset: bedOffset(p, u),
      }
      return {
        height: (row: number) => rowHeight(row, u, column),
        out: (y: number) => faceAt(p, u, y, column),
      }
    },
  }
}

/** What rock-profile.wgsl reads. */
export function packRock(p: RockProfile, out = new Float32Array(4 * rockVectors)) {
  if (!p.steps.length || p.steps.length > maxSteps) throw Error('A front needs one to eight ledges')
  out.fill(0)
  out.set([
    p.x, p.top, p.z, p.foot,
    p.half, p.fade, p.back, p.steps.length,
    p.run, p.bulge, p.notch, p.wander,
    p.beds, p.bed, p.lumps, p.bow,
    p.seed, p.boss?.across ?? 0, p.boss?.y ?? 0, p.boss?.size ?? 0,
  ])
  p.steps.forEach((s, i) => { out.set([s.y, s.nose, s.depth, s.curve, s.middle, s.half, s.cut, s.flare], 20 + 8 * i) })
  return out
}
