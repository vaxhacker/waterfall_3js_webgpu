import { Vector3 } from 'three'
import { hairLayout, skinLayout } from '@waterfallsim/studio/graphics/deer-layouts'
import { curve, type Coat, type HeadForm, type Point } from '@waterfallsim/studio/graphics/deer-head-forms'

/** Which joint moves a vertex, and what it is made of. Same order in deer-head.wgsl. */
export const part = { skull: 0, ear: 1, upperLid: 2, lowerLid: 3, jaw: 4, nostril: 5, eye: 6 } as const
export const stuff = { fur: 0, leather: 1, rim: 2, ear: 3, eye: 4, dark: 5, mouth: 6 } as const

/** The left ear as a rolled leaf. `shell` gives a point at a height from 0 to 1
 * and a bearing from -1 to 1 around it, so many millimetres inside the skin. */
function earOf({ ear: { at, axis, face, length, width, base } }: HeadForm) {
  const root = vec(at),
    out = vec(axis).normalize()
  const front = vec(face).addScaledVector(out, -vec(face).dot(out)).normalize()
  const across = front.clone().cross(out) // towards the middle of the head
  const opening = [
    [0, PI],
    [0.05, PI],
    [0.14, 2.5],
    [0.28, 1.7],
    [0.5, 1.24],
    [0.8, 1.05],
    [1, 0.9],
  ] as const
  const outline = [
    [0, base],
    [0.06, base * 1.08],
    [0.17, width * 0.7],
    [0.32, width * 0.93],
    [0.52, width],
    [0.68, width * 0.9],
    [0.82, width * 0.67],
    [0.92, width * 0.4],
    [0.975, width * 0.19],
    [1, 0.6],
  ] as const
  const size = length / 160
  function shell(s: number, a: number, thick: number) {
    const open = curve(opening, max(0, s)),
      half = curve(outline, max(0, s)) * (1 + 0.09 * smooth(0.1, 0.4, s) * a * a * (a > 0 ? -1 : 1))
    const r = half / (open > PI / 2 ? 1 : sin(open)),
      turn = a * open
    const radial = front.clone().multiplyScalar(cos(turn)).addScaledVector(across, -sin(turn))
    return root
      .clone()
      .addScaledVector(out, s * length)
      .addScaledVector(front, -0.5 * r * (1 - cos(open)) + r - 9 * size * s * s)
      .addScaledVector(across, size * (5 * sin(PI * s) - 6 * s * s))
      .addScaledVector(radial, thick * size - r)
  }
  return { shell, root, out, front, across }
}
/** One deer in three has a nick in the edge of an ear. In metres, on the right
 * side where x is below zero, and out of reach on an animal that has none. */
function nickOf(form: HeadForm, chance: number): readonly [number, number, number] {
  const roll = chances(Math.round(chance * 65535))
  if (roll() > 0.35) return [9, 9, 9]
  const p = earOf(form)
    .shell(mix(0.35, 0.85, roll()), roll() < 0.5 ? 1 : -1, 0)
    .divideScalar(1000)
  return [roll() < 0.5 ? p.x : -p.x, p.y, p.z]
}

/** Everything about a head that moves. Angles are in radians, the rest runs
 * from 0 to 1. Pairs start with the left side. */
export interface HeadPose {
  /** Each eye: towards the nose, then up. */
  gaze: readonly [number, number, number, number]
  /** Each ear: turned about its length, then laid back. */
  ears: readonly [number, number, number, number]
  lids: readonly [number, number]
  jaw: number
  grind?: number
  breath: number
  winter: number
  chance: number
  /** Turns the pupils, so that they stay level when the head goes down. */
  pupils: number
  /** Light thrown back by the eyes at night. */
  shine: number
}
export const restingHead: HeadPose = {
  gaze: [0, 0, 0, 0],
  ears: [0, 0, 0, 0],
  lids: [0, 0],
  jaw: 0,
  breath: 0,
  winter: 0,
  chance: 0,
  pupils: 0,
  shine: 0,
}
/** One head for the shader. `frame` places it in the world, column by column. */
export function headUniforms(form: HeadForm, frame: ArrayLike<number>, pose: HeadPose) {
  const unit = (p: Point) => vec(p).normalize().toArray()
  const metres = (p: Point) => p.map(x => x / 1000)
  const { eye, ear, jaw } = form,
    along = vec(ear.axis).normalize(),
    nick = nickOf(form, pose.chance)
  return new Float32Array([
    ...Array.from(frame),
    ...pose.gaze,
    ...pose.ears,
    ...pose.lids,
    pose.jaw,
    pose.breath,
    pose.winter,
    pose.chance,
    pose.pupils,
    pose.shine,
    ...metres(eye.at),
    eye.radius / 1000,
    ...unit(eye.axis),
    eye.tilt,
    ...metres(ear.at),
    eye.iris,
    ...along.toArray(),
    nick[0],
    ...vec(ear.face).addScaledVector(along, -vec(ear.face).dot(along)).normalize().toArray(),
    nick[1],
    // The hinge lies on the centre line. Its unused X holds the lateral turn.
    pose.grind ?? 0,
    jaw[1] / 1000,
    jaw[2] / 1000,
    nick[2],
  ])
}

const { PI, abs, atan2, cos, exp, hypot, max, min, sin, sqrt } = Math
const clamp = (x: number, lo = 0, hi = 1) => min(hi, max(lo, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (lo: number, hi: number, x: number) => {
  const t = clamp((x - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}
const vec = ([x, y, z]: Point) => new Vector3(x, y, z)

/** The skin as a function of row and point: a cubic B-spline whose control
 * points are moved until it runs through the measured ones. */
function skinOf({ net, relief, mouth }: HeadForm) {
  const rows = net.length,
    columns = net[0]!.length,
    last = columns - 1,
    lips = columns / 2
  const target = net.map(row => row.map(vec))
  let nodes = target.map(row => row.map(p => p.clone()))
  // Two more rows and columns all around. The right half is the mirror image,
  // across the face and across the first row.
  const wide = columns + 4,
    flat = new Float64Array(3 * wide * (rows + 4))
  function node(i: number, j: number): [number, number, number] {
    if (i < 0 || j < 0 || j > last) {
      const [x, y, z] = node(abs(i), j < 0 ? -j : j > last ? 2 * last - j : j)
      return [i < 0 !== (j < 0 || j > last) ? -x : x, y, z]
    }
    if (i < rows) return nodes[i]![j]!.toArray()
    const end = node(rows - 1, j),
      back = node(2 * rows - 2 - i, j)
    return [2 * end[0] - back[0], 2 * end[1] - back[1], 2 * end[2] - back[2]]
  }
  const pad = () => {
    for (let i = -2; i < rows + 2; i++)
      for (let j = -2; j < columns + 2; j++) flat.set(node(i, j), 3 * ((i + 2) * wide + j + 2))
  }
  const weights = (t: number) => [
    (1 - t) ** 3 / 6,
    (3 * t ** 3 - 6 * t * t + 4) / 6,
    (3 * (t + t * t - t ** 3) + 1) / 6,
    t ** 3 / 6,
  ]
  function base(u: number, v: number) {
    const i = clamp(Math.floor(u), -1, rows - 1),
      j = clamp(Math.floor(v), -1, last)
    const a = weights(u - i),
      b = weights(v - j)
    let x = 0,
      y = 0,
      z = 0
    for (let k = 0; k < 4; k++)
      for (let l = 0; l < 4; l++) {
        const w = a[k]! * b[l]!,
          at = 3 * ((i + k + 1) * wide + j + l + 1)
        x += w * flat[at]!
        y += w * flat[at + 1]!
        z += w * flat[at + 2]!
      }
    return new Vector3(x, y, z)
  }
  pad()
  for (let pass = 0; pass < 4; pass++) {
    nodes = nodes.map((row, i) => row.map((q, j) => q.clone().add(target[i]![j]!).sub(base(i, j))))
    pad()
  }
  return (u: number, v: number) => {
    const p = base(u, v),
      e = 0.02
    let height = 0
    for (const [x, y, z, rx, ry, rz, h] of relief) {
      const far = ((abs(p.x) - x) / rx) ** 2 + ((p.y - y) / ry) ** 2 + ((p.z - z) / rz) ** 2
      if (far < 9) height += h * exp(-far)
    }
    // Both lips roll in towards the line between them.
    height -= (1 - smooth(mouth - 0.4, mouth + 0.5, u)) * 2.6 * exp(-(((v - lips) / 0.17) ** 2))
    if (abs(height) > 0.001) {
      const along = base(u + e, v).sub(base(u - e, v))
      p.addScaledVector(
        base(u, v + e)
          .sub(base(u, v - e))
          .cross(along)
          .normalize(),
        height,
      )
    }
    if (v === 0 || v === last || u === 0) p.x = 0
    return p
  }
}

interface Site {
  p: Vector3
  flow?: Vector3
  part?: number
  stuff?: number
  share?: number
  sky?: number
  cover?: number
  uv?: readonly [number, number]
  /** Its color, where the coat has none for it. */
  dye?: Color | undefined
}

type Color = readonly [number, number, number]
const rgb = (hex: number): Color => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]
const blend = (a: Color, b: Color, t: number): Color => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
]

/** Color, length and strength of the fur at a point of the skull. */
function pelt(form: HeadForm, season: 0 | 1) {
  const c = Object.fromEntries(
    Object.entries(form.coat).map(([key, dye]) => [key, typeof dye === 'number' ? rgb(0) : rgb(dye[season])]),
  ) as Record<keyof Coat, Color>
  const { band, lipSpot } = form.coat
  // Every marking is placed on the measured head, from which the others are bent.
  const { plain, home } = form.from ?? { plain: form, home: (p: Vector3) => p }
  const { eye, nose, ear } = plain
  const socket = vec(eye.at).addScaledVector(vec(eye.axis).normalize(), eye.radius * 0.9)
  const front = nose.at[2],
    earAt = vec(ear.at),
    tear = { from: vec(plain.tear[0]), to: vec(plain.tear[1]) }
  return (place: Vector3, n: Vector3): Color => {
    const p = home(place)
    const x = abs(p.x),
      back = front - p.z
    // The bridge is darker than the cheek, the forehead darker still.
    const top = smooth(0.2, 0.85, n.y)
    // The grey of the nose runs up the face like a mask, highest beside the bridge.
    let color = blend(c.cheek, c.bridge, max(top, 1 - smooth(42, 122, back - 0.8 * max(0, p.y + 8))))
    color = blend(color, c.forehead, top * smooth(120, 170, back))
    color = blend(color, c.crown, smooth(0.5, 0.95, n.y) * smooth(195, 235, back) * (1 - smooth(14, 40, x)))
    // Throat, chin and the band behind the nose.
    const under = smooth(0.35, 0.8, -n.y)
    color = blend(color, c.throat, under * smooth(70, 130, back) * (1 - smooth(205, 245, back)))
    const chin = smooth(25.5, 30, -p.y) * (1 - smooth(45, 80, back))
    color = blend(color, c.chin, chin)
    // Outwards from the bare nose: a dark ring, a white band, then the cheek. Over the bridge there is no white.
    const beside = smooth(3, 12, x - 0.4 * max(0, p.y)),
      past = back - 16 - 0.3 * max(0, p.y + 6)
    color = blend(color, c.noseRing, (1 - smooth(6, 12, past)) * (1 - chin))
    color = blend(
      color,
      c.chin,
      band * beside * (0.32 + 0.34 * smooth(-14, 2, p.y)) * smooth(4, 13, past) * (1 - smooth(14, 30, past)),
    )
    // Short pale guard hairs follow the lip and the ridge of the cheek.
    const lip = exp(-(((p.y + 23 - 0.13 * (back - 50)) / 8) ** 2) - ((back - 53) / 27) ** 2)
    const cheek = exp(-(((p.y + 5 - 0.31 * (back - 130)) / 9) ** 2) - ((back - 140) / 46) ** 2)
    color = blend(color, c.chin, (0.24 * lip + 0.16 * cheek) * smooth(10, 22, x))
    const spot = exp(-(((back - 41) / 9) ** 2) - ((p.y + 34) / 5) ** 2) * smooth(8, 16, x)
    color = blend(color, [0.13, 0.1, 0.085], lipSpot * clamp(1.25 * spot))
    // The brow casts a soft fold. Light fur sweeps under the eye onto the
    // cheek, with a shorter arc over the lid and a break at the temple.
    const d = new Vector3(x, p.y, p.z).sub(socket)
    const over = d.y + 0.23 * d.z,
      r = hypot(d.z * 0.73, over * 1.05, d.x * 0.5)
    const brow = exp(-(((over - 13) / 5) ** 2) - ((d.z + 1) / 22) ** 2)
    const bright = 0.19 + 0.61 * smooth(0, 14, -over) + 0.44 * smooth(8, 19, over)
    color = blend(color, c.eyeRing, bright * exp(-(((r - 19) / 6.8) ** 2)))
    color = blend(color, c.noseRing, 0.84 * max(smooth(16, 10, r), 0.72 * brow))
    // The gland in front of the eye and the dark line that leaves it.
    const slit = clamp((p.z - tear.from.z) / (tear.to.z - tear.from.z)),
      line = tear.from.clone().lerp(tear.to, slit)
    color = blend(color, c.noseRing, 0.85 * (1 - 0.55 * slit) * exp(-line.sub(d.add(socket)).lengthSq() / 19))
    // Pale fur at the foot of the ear.
    const foot = new Vector3(x, p.y, p.z).distanceTo(earAt)
    return blend(color, c.earInside, 0.6 * exp(-((foot / 15) ** 2)) * smooth(0, 8, p.z - earAt.z))
  }
}

export interface DeerHead {
  vertices: ArrayBuffer
  indices: Uint32Array
  /** In random order, so that any first part of them covers the head evenly. */
  hairs: ArrayBuffer
}

/** Level 0 is for a deer across the pool, 1 for one a few steps away, with
 * lashes and whiskers only, and 2 for one so near that its hairs show. */
export function deerHead(form: HeadForm, level: 0 | 1 | 2 = 2, hairs = level < 2 ? 0 : 110000): DeerHead {
  const detail = [0.34, 0.62, 1][level]!
  const cells = (n: number) => max(2, Math.round(n * detail))
  const skin = skinOf(form)
  const lastRow = form.net.length - 1,
    lastPoint = form.net[0]!.length - 1
  const lips = (lastPoint + 1) / 2

  // One half is built, the other is its mirror image.
  const sites: Required<Site>[] = [],
    faces: number[] = []
  const down = new Vector3(0, 0, -1)
  function vertex({
    p,
    flow = down,
    part: joint = part.skull,
    stuff: kind = stuff.fur,
    share = 0,
    sky = 1,
    cover = 1,
    uv = [0, 0],
    dye,
  }: Site) {
    sites.push({ p, flow, part: joint, stuff: kind, share, sky, cover, uv, dye })
    return sites.length - 1
  }
  const quad = (a: number, b: number, c: number, d: number) => faces.push(a, b, c, b, d, c)

  // Rows and columns, closer together at the features. Eye, ear and nostril
  // each replace a block of the grid with rings of their own.
  const eyeBlock = { u: [7.05, 10.1], v: [1.8, 4.2] } as const
  const earBlock = { u: [10.4, 13.8], v: [0.4, 3.5] } as const
  const noseBlock = { u: [0.4, 2.45], v: [1.35, 3.8] } as const
  function ticks(marks: readonly (readonly [at: number, cells: number])[]) {
    const out = [0]
    let from = 0
    for (const [to, n] of marks) {
      const k = cells(n)
      for (let i = 1; i <= k; i++) out.push(i === k ? to : mix(from, to, i / k))
      from = to
    }
    return out
  }
  const us = ticks([
    [noseBlock.u[0], 5],
    [noseBlock.u[1], 18],
    [form.mouth, 14],
    [eyeBlock.u[0], 18],
    [eyeBlock.u[1], 22],
    [earBlock.u[0], 3],
    [earBlock.u[1], 20],
    [lastRow, 9],
  ])
  const vs = ticks([
    [earBlock.v[0], 4],
    [noseBlock.v[0], 7],
    [eyeBlock.v[0], 4],
    [earBlock.v[1], 12],
    [noseBlock.v[1], 4],
    [eyeBlock.v[1], 4],
    [lips, 8],
    [lastPoint, 26],
  ])

  const broad = form.nose.length / 8.2
  // The jaw swings about its hinge, but the lower lip hangs from the corner of
  // the mouth and opens like a V. The cheek stretches between lip and jaw.
  const [tip, end] = [0, form.mouth].map(u => skin(u, lips).z) as [number, number],
    hinge = form.jaw[2]
  const lipShare = (u: number) => {
    const { z } = skin(min(u, form.mouth), lips)
    return clamp((((z - end) / (tip - end)) * (tip - hinge)) / (z - hinge))
  }
  const jawShare = (u: number, v: number) =>
    mix(lipShare(u), 1, smooth(lips, lips + 2.2, v)) * (1 - smooth(8.6, 11.4, u))
  /** How bare the skin is: the nose pad and the edges of the lips. */
  function bare(p: Vector3, u: number, v: number) {
    const x = abs(p.x)
    const pad =
      smooth(-1.4, 1.4, (curve(form.nose.pad, p.y) - x) / broad) *
      smooth(
        -1.6,
        1.6,
        (p.z - form.nose.back) / broad - 0.012 * (x / broad) ** 2 + 8 * smooth(-6, -20, p.y / broad),
      )
    const thin = mix(1, 0.4, smooth(form.mouth - 3, form.mouth, u))
    const lip =
      (1 - smooth(form.mouth - 0.3, form.mouth + 0.15, u)) *
      (1 - smooth(0.07 * thin, 0.26 * thin, abs(v - lips)))
    return max(pad, lip)
  }
  // The ear root shares the coat of the nape. Measure from its final
  // surface, since the ear can extend back over the neck ring.
  const neck = form.neck && { at: vec(form.neck.at), back: vec(form.neck.axis).normalize().negate() }
  function neckFlow(p: Vector3, flow: Vector3, far: number) {
    if (!neck) return
    const ahead = -p.clone().sub(neck.at).dot(neck.back)
    if (ahead < far) flow.lerp(neck.back, 1 - smooth(12, far, ahead)).normalize()
  }
  function skullSite(u: number, v: number): Required<Site> {
    const p = skin(u, v),
      e = 0.03
    const flow = skin(min(lastRow, u + e), v).sub(skin(max(0, u - e), v))
    // Fur grows from the nose back, and leans away from the middle line on the forehead.
    flow.normalize()
    neckFlow(p, flow, 45)
    const naked = bare(p, u, v)
    const lower = v > lips || (v === lips && u > form.mouth)
    return {
      p,
      flow,
      part: lower ? part.jaw : part.skull,
      stuff: naked > 0.5 ? stuff.leather : stuff.fur,
      share: lower ? jawShare(u, v) : 0,
      sky:
        1 -
        0.45 * exp(-(((v - lips) / 0.12) ** 2)) * (1 - smooth(form.mouth - 0.2, form.mouth + 0.4, u)) -
        0.3 * smooth(6.6, 9, v),
      cover: 1 - naked,
      uv: [300 - p.z + 0.3 * p.y, 12 * broad * v],
      dye: undefined,
    }
  }

  // The grid of the skull. The lips are two edges in the same place.
  const inside = (b: { u: readonly number[]; v: readonly number[] }, u: number, v: number) =>
    u > b.u[0]! && u < b.u[1]! && v > b.v[0]! && v < b.v[1]!
  const blocks = [eyeBlock, earBlock, noseBlock]
  const grid = us.map(u => vs.map(v => (blocks.some(b => inside(b, u, v)) ? -1 : vertex(skullSite(u, v)))))
  const split = vs.indexOf(lips),
    corner = us.indexOf(form.mouth)
  const lowerLip = us
    .slice(0, corner)
    .map(u => vertex({ ...skullSite(u, lips), part: part.jaw, share: jawShare(u, lips) }))
  const site = (i: number, j: number, below: boolean) =>
    below && j === split && i < corner ? lowerLip[i]! : grid[i]![j]!
  for (let i = 0; i + 1 < us.length; i++)
    for (let j = 0; j + 1 < vs.length; j++) {
      const u = (us[i]! + us[i + 1]!) / 2,
        v = (vs[j]! + vs[j + 1]!) / 2
      if (blocks.some(b => inside(b, u, v))) continue
      const below = j >= split
      quad(site(i, j, below), site(i, j + 1, below), site(i + 1, j, below), site(i + 1, j + 1, below))
    }

  /** Counterclockwise around a block, seen from outside. */
  function rim(b: { u: readonly number[]; v: readonly number[] }) {
    const [i0, i1] = b.u.map(u => us.indexOf(u)) as [number, number],
      [j0, j1] = b.v.map(v => vs.indexOf(v)) as [number, number]
    const loop: { id: number; u: number; v: number }[] = []
    const add = (i: number, j: number) => loop.push({ id: grid[i]![j]!, u: us[i]!, v: vs[j]! })
    for (let j = j0; j < j1; j++) add(i0, j)
    for (let i = i0; i < i1; i++) add(i, j1)
    for (let j = j1; j > j0; j--) add(i1, j)
    for (let i = i1; i > i0; i--) add(i, j0)
    return loop
  }
  /** Rings from the edge of a block inwards. The last ring is returned. */
  function rings(outer: readonly number[], count: number, at: (t: number, k: number) => Site) {
    let previous = outer
    for (let r = 1; r <= count; r++) {
      const ring = outer.map((_, k) => vertex(at(r / count, k)))
      ring.forEach((id, k) => {
        const next = (k + 1) % ring.length
        quad(previous[k]!, previous[next]!, id, ring[next]!)
      })
      previous = ring
    }
    return previous
  }
  /** Row and point of the skin that lie on a line out of the head. */
  function under(
    b: { u: readonly number[]; v: readonly number[] },
    at: Vector3,
    axis: Vector3,
  ): [number, number] {
    let best = Infinity,
      spot: [number, number] = [0, 0]
    const across = new Vector3()
    for (
      let step = 1, [cu, cv] = [mix(b.u[0]!, b.u[1]!, 0.5), mix(b.v[0]!, b.v[1]!, 0.5)];
      step > 0.004;
      step *= 0.35
    ) {
      for (let i = -4; i <= 4; i++)
        for (let j = -4; j <= 4; j++) {
          const u = cu + (i / 8) * step * (b.u[1]! - b.u[0]!),
            v = cv + (j / 8) * step * (b.v[1]! - b.v[0]!)
          const d = across.copy(skin(u, v)).sub(at).cross(axis).lengthSq()
          if (d < best) {
            best = d
            spot = [u, v]
          }
        }
      ;[cu, cv] = spot
    }
    return spot
  }

  /** Moves a row and point until the skin there lies at `place`, seen along
   * `out` from `center`. Returns them with the height of the skin. */
  function settle(
    place: Vector3,
    center: Vector3,
    out: Vector3,
    right: Vector3,
    up: Vector3,
    u: number,
    v: number,
  ) {
    const seen = (a: number, b: number) => {
      const d = skin(a, b).sub(center)
      return [d.dot(right), d.dot(up), d.dot(out)] as const
    }
    const x = place.dot(right),
      y = place.dot(up),
      e = 0.04
    let [px, py, height] = seen(u, v)
    for (let step = 0; step < 4 && hypot(x - px, y - py) > 0.02; step++) {
      const [ux, uy] = seen(u + e, v),
        [vx, vy] = seen(u, v + e)
      const a = (ux - px) / e,
        b = (vx - px) / e,
        c = (uy - py) / e,
        d = (vy - py) / e,
        det = a * d - b * c
      if (abs(det) < 1e-3) break
      u += clamp((d * (x - px) - b * (y - py)) / det, -0.4, 0.4)
      v += clamp((a * (y - py) - c * (x - px)) / det, -0.4, 0.4)
      ;[px, py, height] = seen(u, v)
    }
    return { u, v, height }
  }

  function eye() {
    const { at, axis, tilt, radius, width, upper, lower } = form.eye
    const center = vec(at),
      out = vec(axis).normalize()
    const level = new Vector3(0, 0, 1).addScaledVector(out, -out.z).normalize()
    const fore = level
      .clone()
      .multiplyScalar(cos(tilt))
      .addScaledVector(out.clone().cross(level), sin(tilt) * (out.clone().cross(level).y > 0 ? -1 : 1))
    const up = out.clone().cross(fore)
    if (up.y < 0) up.negate()
    const loop = rim(eyeBlock)
    // An almond with a long front corner, laid on a ball.
    const almond = loop.map(({ u, v }) => {
      const d = skin(u, v).sub(center)
      const y = d.dot(up),
        a = atan2(y / (y > 0 ? upper : lower), d.dot(fore) / width)
      const front = max(0, cos(a)) ** 8
      // A flatter upper lid over the arc of the lower, tapering into the
      // tear duct. Keep the corners and globe fixed during a blink.
      const height = y > 0 ? 0.88 * upper * abs(sin(a)) ** 1.1 : -lower * abs(sin(a)) ** 1.32
      return { a, x: width * cos(a) * (1 + 0.16 * front), y: height - 1.8 * front }
    })
    // `past` is how far beyond the rim of the lids, in millimetres.
    const ball = (k: number, past: number, r: number) => {
      const { x, y } = almond[k]!,
        l = hypot(x, y),
        turn = (l + past) / radius
      return center
        .clone()
        .addScaledVector(out, r * cos(turn))
        .addScaledVector(fore, (r * sin(turn) * x) / l)
        .addScaledVector(up, (r * sin(turn) * y) / l)
    }
    const flat = (p: Vector3) => p.clone().sub(center).addScaledVector(out, -p.clone().sub(center).dot(out))
    // From the skin around the lids over their rim to the ball: how far out, how high, how much of the skin's own height.
    const folds = [
      [5, 2, 1],
      [3.5, 2.1, 0.85],
      [2.2, 1.9, 0.5],
      [1.15, 1.5, 0.15],
      [0.4, 0.95, 0],
      [-0.1, 0.3, 0],
      [-0.1, -0.4, 0],
    ] as const
    const wide = cells(14),
      count = wide + folds.length
    const crest = radius + folds[0][1]
    const edge = loop.map(({ u, v }) => flat(skin(u, v)))
    const lash = loop.map((_, k) => flat(ball(k, folds[0][0], crest)))
    // Rings leave the block as a rectangle and are ovals before they reach the lids.
    const oval = lash.map(p => p.clone().multiplyScalar(1.5))
    const way = (k: number, s: number) =>
      s < 0.45
        ? edge[k]!.clone().lerp(oval[k]!, 0.5 * smooth(0, 0.45, s) + (0.5 * s) / 0.45)
        : oval[k]!.clone().lerp(lash[k]!, (s - 0.45) / 0.55)
    const spots = loop.map(({ u, v }) => ({ u, v, height: 0 }))
    const lid = sites.length
    rings(
      loop.map(({ id }) => id),
      count,
      (t, k) => {
        const r = Math.round(t * count),
          top = almond[k]!.y > 0,
          bend = abs(sin(almond[k]!.a))
        const joint = top ? part.upperLid : part.lowerLid
        // How far this lid travels, as a part of a quarter turn.
        const travel = ((0.9 * upper + 0.55 * lower) / radius / (PI / 2)) * bend * (top ? 0.86 : 0.2)
        const i = r - wide - 1,
          [past, raise, own] = folds[max(0, i)]!
        const s = min(1, r / (wide + 1)),
          place = i < 0 ? way(k, s) : flat(ball(k, past, radius + raise))
        if (own > 0) spots[k] = settle(place, center, out, fore, up, spots[k]!.u, spots[k]!.v)
        const spot = spots[k]!
        // The lids swell out of brow and cheek: the higher of skin and ball, without an edge between them.
        const dome = sqrt(max(0, (radius + raise) ** 2 - place.lengthSq())),
          soft = 1.6,
          over = (dome - spot.height) / soft
        const swell = spot.height + soft * (over > 30 ? over : Math.log1p(exp(over)))
        const height = i < 0 ? mix(spot.height, swell, smooth(0, 0.4, s)) : mix(dome, swell, own)
        // The fold where the upper lid slides under the brow.
        const fold = i < 0 ? (top ? 1.2 : 0.4) * bend * exp(-(((s - 0.88) / 0.08) ** 2)) : 0
        const here = skullSite(spot.u, spot.v),
          naked = i < 0 ? 0 : smooth(1.5, 3, i)
        here.p
          .copy(center)
          .add(place)
          .addScaledVector(out, height - fold)
        // Hairs part around the eye.
        here.flow.addScaledVector(place.clone().normalize(), 0.9 * smooth(0.2, 0.9, s)).normalize()
        return {
          ...here,
          part: joint,
          share: travel * (i < 0 ? 0.6 * smooth(0.6, 1, s) : mix(0.6, 1, smooth(0, 3, i))),
          stuff: naked > 0.5 ? stuff.rim : stuff.fur,
          cover: 1 - naked,
          sky: 1 - 0.22 * smooth(0.3, 1, s) - 0.25 * fold,
        }
      },
    )
    // The eye itself: white of the eye and the clear dome before the iris.
    const spokes = cells(44),
      hoops = cells(18)
    let previous = [
      vertex({
        p: center.clone().addScaledVector(out, radius + 1.9),
        part: part.eye,
        stuff: stuff.eye,
        cover: 0,
        flow: out,
      }),
    ]
    for (let r = 1; r <= hoops; r++) {
      const turn = (r / hoops) * 1.45,
        height = radius + 1.9 * (1 - smooth(0, 0.72, turn))
      const ring = Array.from({ length: spokes }, (_, k) => {
        const a = (2 * PI * k) / spokes
        const p = center
          .clone()
          .addScaledVector(out, height * cos(turn))
          .addScaledVector(fore, height * sin(turn) * cos(a))
          .addScaledVector(up, height * sin(turn) * sin(a))
        return vertex({ p, part: part.eye, stuff: stuff.eye, cover: 0, flow: out })
      })
      const turnway = fore.clone().cross(up).dot(out) > 0
      ring.forEach((id, k) => {
        const next = (k + 1) % spokes
        const [a, b] = turnway ? [k, next] : [next, k]
        if (previous.length === 1) faces.push(previous[0]!, ring[a]!, ring[b]!)
        else quad(previous[a]!, ring[a]!, previous[b]!, ring[b]!)
        void id
      })
      previous = ring
    }
    // The lashes grow from the outer edge of the rim.
    const root = lid + (wide + 3) * loop.length
    return loop.map((_, n) => root + n)
  }

  function ear() {
    const { shell, root, out, front, across } = earOf(form)
    const loop = rim(earBlock)
    const angle = loop.map(({ u, v }) => {
      const d = skin(u, v).sub(root)
      return atan2(d.dot(across), -d.dot(front)) / PI
    })
    const start = angle.indexOf(min(...angle))
    const turned = <T>(list: readonly T[]) => [...list.slice(start), ...list.slice(0, start)]
    const order = turned(loop),
      lanes = turned(angle)
    const [cu, cv] = under(earBlock, root, out)
    // From the crown of the head up into the foot of the ear.
    const foot = rings(
      order.map(({ id }) => id),
      cells(14),
      (t, k) => {
        const { u, v } = order[k]!
        const here = skullSite(mix(u, cu, 0.62 * t), mix(v, cv, 0.62 * t))
        const w = t ** 2.4
        const flow = here.flow.clone().lerp(out, w).normalize()
        here.p.lerp(shell(-0.16 * (1 - t), lanes[k]!, 0), w)
        neckFlow(here.p, flow, 22)
        return { ...here, flow, part: part.ear, share: 0.3 * w, sky: 1 - 0.3 * w, stuff: stuff.fur, cover: 1 }
      },
    )
    const columns = [...lanes, 1],
      rowsUp = cells(46)
    const share = (s: number) => mix(0.3, 1, smooth(0, 0.16, s))
    function sheet(inner: boolean) {
      const table: number[][] = []
      for (let i = 0; i <= rowsUp; i++) {
        const s = inner && i === 0 ? -0.1 : 1 - (1 - i / rowsUp) ** 1.25
        table.push(
          columns.map((lane, k) => {
            if (!inner && i === 0) return foot[k % foot.length]!
            const a = k === 0 ? -1 : lane,
              edge = max(smooth(0.75, 1, abs(a)) * smooth(0.12, 0.3, s), smooth(0.9, 1, s))
            const thick = inner ? mix(mix(3.4, 1.8, smooth(0, 0.4, s)), 0.7, edge) : 0
            const p = shell(s, a, thick),
              ahead = shell(min(1, s + 0.01), a, thick)
                .sub(shell(s - 0.01, a, thick))
                .normalize()
            const flow = inner
              ? ahead
                  .addScaledVector(across, -0.9 * a)
                  .addScaledVector(front, 0.5)
                  .normalize()
              : ahead.addScaledVector(across, 0.25 * a).normalize()
            return vertex({
              p,
              flow,
              part: part.ear,
              share: share(s),
              stuff: stuff.ear,
              uv: [s, a],
              cover: inner ? 0.999 : 1,
              sky: inner ? mix(0.105, 0.95, smooth(-0.08, 0.53, s) * (0.6 + 0.4 * abs(a))) : 1,
            })
          }),
        )
      }
      for (let i = 0; i < rowsUp; i++)
        for (let k = 0; k < columns.length - 1; k++) {
          const [a, b, c, d] = [table[i]![k]!, table[i]![k + 1]!, table[i + 1]![k]!, table[i + 1]![k + 1]!]
          if (inner) quad(b, a, d, c)
          else quad(a, b, c, d)
        }
      if (inner) {
        const floor = vertex({
          p: shell(-0.2, 0, 0).lerp(shell(-0.2, 1, 0), 0.5),
          part: part.ear,
          stuff: stuff.dark,
          cover: 0,
          sky: 0,
        })
        for (let k = 0; k < columns.length - 1; k++) faces.push(floor, table[0]![k]!, table[0]![k + 1]!)
      }
      return table
    }
    const outer = sheet(false),
      inner = sheet(true)
    for (let i = 0; i < rowsUp; i++) {
      const end = columns.length - 1
      quad(outer[i]![end]!, inner[i]![end]!, outer[i + 1]![end]!, inner[i + 1]![end]!)
      quad(inner[i]![0]!, outer[i]![0]!, inner[i + 1]![0]!, outer[i + 1]![0]!)
    }
    for (let k = 0; k < columns.length - 1; k++)
      quad(outer[rowsUp]![k]!, outer[rowsUp]![k + 1]!, inner[rowsUp]![k]!, inner[rowsUp]![k + 1]!)
  }

  function nostril() {
    const { at, axis, length, height } = form.nose
    const out = vec(axis).normalize()
    const [cu, cv] = under(noseBlock, vec(at), out)
    const center = skin(cu, cv)
    const side = new Vector3(0.86, 0.35, -0.5)
      .addScaledVector(out, -out.dot(new Vector3(0.86, 0.35, -0.5)))
      .normalize()
    const up = out.clone().cross(side)
    if (up.y < 0) up.negate()
    const loop = rim(noseBlock)
    // A comma: round towards the middle, its tail curling up and out.
    const comma = loop.map(({ u, v }) => {
      const d = skin(u, v).sub(center)
      const a = atan2(d.dot(up) / height, d.dot(side) / length)
      const x = length * cos(a),
        y = height * sin(a) * (1 - 0.45 * cos(a))
      return { x, y: y + 0.045 * max(0, x + 3) ** 2 - 1.2 }
    })
    const flat = (k: number, size: number) => {
      const { x, y } = comma[k]!
      return center
        .clone()
        .addScaledVector(side, x * size)
        .addScaledVector(up, y * size)
    }
    const wide = cells(12),
      throat = [
        [1, -0.3],
        [0.95, 0.5],
        [0.87, 2],
        [0.76, 5],
        [0.6, 9.5],
        [0.32, 14],
        [0, 16],
      ] as const
    const count = wide + throat.length
    const spread = loop.map(({ u, v }) => {
      const d = skin(u, v).sub(center)
      return d.addScaledVector(out, -d.dot(out))
    })
    const spots = loop.map(({ u, v }) => ({ u, v, height: 0 }))
    rings(
      loop.map(({ id }) => id),
      count,
      (t, k) => {
        const r = Math.round(t * count),
          { x, y } = comma[k]!
        const pull = side
          .clone()
          .multiplyScalar(x)
          .addScaledVector(up, 1.6 * y)
          .normalize()
        const wing = smooth(-4, 5, x)
        if (r > wide) {
          const i = r - wide - 1,
            [size, depth] = throat[i]!
          // The passage runs in and towards the middle of the nose.
          const p = flat(k, size)
            .addScaledVector(out, 0.8 * wing - depth)
            .addScaledVector(new Vector3(-0.35, 0.1, 0), depth)
          return {
            p,
            flow: pull,
            part: part.nostril,
            share: 1 - 0.1 * i,
            stuff: stuff.leather,
            cover: 0,
            sky: [0.85, 0.6, 0.34, 0.14, 0.05, 0.02, 0.02][i]!,
          }
        }
        // From the skin to a raised, rounded wing around the opening.
        const s = r / (wide + 1),
          place = spread[k]!.clone().lerp(flat(k, 1).sub(center), s)
        const spot = settle(place, center, out, side, up, spots[k]!.u, spots[k]!.v),
          here = skullSite(spot.u, spot.v)
        spots[k] = spot
        const rise = (0.7 + 1.3 * wing) * exp(-(((s - 0.8) / 0.24) ** 2))
        here.p
          .copy(center)
          .add(place)
          .addScaledVector(out, mix(spot.height, 0.8 * wing + 0.3, smooth(0.45, 1, s)) + rise)
        const cover = here.cover * (1 - smooth(0.7, 0.92, s))
        return {
          ...here,
          cover,
          stuff: cover < 0.5 ? stuff.leather : stuff.fur,
          flow: cover > 0.5 ? here.flow : pull,
          part: part.nostril,
          share: smooth(0.2, 1, s),
        }
      },
    )
  }

  /** What an open mouth shows: a ridged palate without front teeth, the tongue,
   * and four lower teeth on each side. All of it lies inside the shut mouth. */
  function mouth() {
    const k = broad,
      steps = cells(7),
      rosy: Color = [0.4, 0.24, 0.22],
      gum: Color = [0.1, 0.075, 0.075],
      tooth: Color = [0.74, 0.69, 0.57]
    const edge = us.slice(0, corner + 1).map(u => ({ u, p: skin(u, lips) }))
    const roof = (below: boolean) => {
      const joint = below ? part.jaw : part.skull
      const rows = [
        ...edge,
        {
          u: form.mouth,
          p: edge
            .at(-1)!
            .p.clone()
            .add(new Vector3(-6 * k, 0, -26 * k)),
        },
      ].map(({ u, p }) =>
        Array.from({ length: steps + 1 }, (_, i) => {
          const t = i / steps,
            deep = smooth(form.mouth - 2.5, form.mouth, u)
          const ridge = below ? 0 : 0.5 * sin((p.z / k) * 1.3) * smooth(0.3, 0.7, t)
          return vertex({
            p: new Vector3(
              p.x * (1 - t),
              p.y + (below ? -5 : 7) * k * sin((t * PI) / 2) + ridge * k,
              p.z - 9 * k * t,
            ),
            part: joint,
            stuff: stuff.mouth,
            share: below ? jawShare(u, lips) : 0,
            cover: 0,
            sky: 0.75 * (1 - 0.85 * deep) * (1 - 0.5 * t),
            dye: blend(gum, rosy, smooth(0.12, 0.45, t)),
          })
        }),
      )
      for (let i = 0; i + 1 < rows.length; i++)
        for (let j = 0; j < steps; j++) {
          const [a, b, c, d] = [rows[i]![j]!, rows[i + 1]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!]
          if (below) quad(a, b, c, d)
          else quad(b, a, d, c)
        }
      return rows.at(-1)!
    }
    const [top, bottom] = [roof(false), roof(true)]
    for (let j = 0; j < steps; j++) quad(top[j]!, top[j + 1]!, bottom[j]!, bottom[j + 1]!)

    // A smooth tongue, blunt in front.
    const lip = edge[0]!.p,
      rear = edge.at(-1)!.p,
      long = lip.z - rear.z - 8 * k,
      around = cells(8),
      rings = cells(14)
    const tongue = Array.from({ length: rings + 1 }, (_, i) => {
      const t = i / rings,
        wide = 9.5 * k * sqrt(max(0, 1 - (1 - min(1, t / 0.35)) ** 2)) + 0.05,
        z = lip.z - 11 * k - long * t
      const floor = skin(form.mouth * min(1, 0.45 + 0.6 * t), lips).y - 2 * k
      return Array.from({ length: around + 1 }, (_, j) => {
        const a = (PI * j) / around
        return vertex({
          p: new Vector3(
            max(0, wide * sin(a)),
            floor + 0.36 * wide * cos(a) - 0.5 * k * exp(-(((wide * sin(a)) / (1.5 * k)) ** 2)),
            z,
          ),
          part: part.jaw,
          share: 1,
          stuff: stuff.mouth,
          cover: 0,
          sky: 0.75 * (1 - 0.8 * t),
          dye: [0.47, 0.3, 0.29],
        })
      })
    })
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < around; j++)
        quad(tongue[i]![j]!, tongue[i]![j + 1]!, tongue[i + 1]![j]!, tongue[i + 1]![j + 1]!)

    // Spade-shaped teeth stand in an arc behind the lower lip.
    for (let i = 0; i < 4; i++) {
      const u = 0.25 + 0.42 * i,
        foot = skin(u, lips),
        next = skin(u + 0.2, lips)
          .sub(skin(max(0, u - 0.2), lips))
          .normalize()
      const half = (2.5 - 0.35 * i) * k,
        inward = new Vector3(-next.z, 0, next.x).normalize().multiplyScalar(foot.x > 0 ? 1 : -1)
      if (inward.z > 0) inward.negate()
      const base = foot.clone().addScaledVector(inward, 4.5 * k)
      const corners = [
        [-0.6, -5],
        [0.6, -5],
        [1, 1.5],
        [0.8, 3.4 - 0.3 * i],
        [-0.8, 3.4 - 0.3 * i],
        [-1, 1.5],
      ] as const
      const [front, behind] = [0, 1.6].map(depth =>
        corners.map(([x, y]) =>
          vertex({
            p: base
              .clone()
              .addScaledVector(next, x * half)
              .addScaledVector(inward, depth * k * (1 - 0.12 * (y + 5)))
              .add(new Vector3(0, y * k, 0)),
            part: part.jaw,
            share: 1,
            stuff: stuff.mouth,
            cover: 0,
            sky: 0.8,
            dye: blend(gum, tooth, smooth(-4, -1, y)),
          }),
        ),
      )
      const outward =
        new Vector3()
          .crossVectors(
            sites[front![1]!]!.p.clone().sub(sites[front![0]!]!.p),
            sites[front![2]!]!.p.clone().sub(sites[front![0]!]!.p),
          )
          .dot(inward) < 0
      const flip = (a: number, b: number, c: number) => (outward ? faces.push(a, b, c) : faces.push(a, c, b))
      for (let n = 1; n < 5; n++) {
        flip(front![0]!, front![n]!, front![n + 1]!)
        flip(behind![0]!, behind![n + 1]!, behind![n]!)
      }
      for (let n = 0; n < 6; n++) {
        const o = (n + 1) % 6
        flip(front![n]!, behind![n]!, front![o]!)
        flip(front![o]!, behind![n]!, behind![o]!)
      }
    }
  }
  const black = [
      [0.09, 0.075, 0.07],
      [0.09, 0.075, 0.07],
    ] as const,
    pale = [
      [0.3, 0.27, 0.24],
      [0.3, 0.27, 0.24],
    ] as const,
    roll = chances(907)
  const bristles: Strand[] = []
  /** Long upper lashes that reach out and curve up, short lower ones. */
  function lashes(rim: readonly number[]) {
    const { at, axis } = form.eye,
      center = vec(at),
      out = vec(axis).normalize()
    rim.forEach((id, k) => {
      const { p, part: joint, share } = sites[id]!,
        next = sites[rim[(k + 1) % rim.length]!]!.p
      const top = joint === part.upperLid,
        away = p.clone().sub(center)
      const beside = away.addScaledVector(out, -away.dot(out)).normalize(),
        along = next.clone().sub(p).normalize()
      // Longest over the middle and the back of the eye.
      const reach = clamp(abs(beside.y) * 1.25 - 0.18) * (beside.z > 0 ? 1 - 0.45 * beside.z : 1)
      for (let i = 0; i < (top ? 2 : 1); i++) {
        const lean = 0.5 * (roll() - 0.5) - 0.25 * beside.z
        bristles.push({
          p: p
            .clone()
            .lerp(next, roll())
            .addScaledVector(out, 0.15 * i),
          n: beside.clone().addScaledVector(out, 0.2).normalize(),
          flow: out
            .clone()
            .addScaledVector(beside, top ? 0.25 : 0.7)
            .addScaledVector(along, lean)
            .normalize(),
          curl: 0.3 * (roll() - 0.5),
          lift: top ? 0.75 : 0.2,
          joint,
          share,
          sky: 0.9,
          chance: 0,
          length: max(1.5, (top ? 11 : 4.5) * reach * (0.8 + 0.35 * roll())),
          width: top ? 0.24 : 0.16,
          dyes: black,
        })
      }
    })
  }
  /** Whiskers in loose rows on the lips and the chin, a few long ones around the eye. */
  function whiskers() {
    const patches = [
      { u: [1.8, 4.2], v: [3.5, 4.7], rows: 4, each: 5, length: 30, fall: 0.35 },
      { u: [1.2, 3.8], v: [5.5, 7.6], rows: 3, each: 5, length: 24, fall: 0.9 },
      { u: [7, 8], v: [1.6, 2], rows: 1, each: 3, length: 23, fall: -0.6 },
      { u: [7.2, 9.2], v: [4.5, 5.1], rows: 2, each: 3, length: 30, fall: 0.6 },
    ] as const
    for (const {
      u: [u0, u1],
      v: [v0, v1],
      rows,
      each,
      length,
      fall,
    } of patches)
      for (let i = 0; i < rows; i++)
        for (let k = 0; k < each; k++) {
          const u = mix(u0, u1, (k + 0.25 + 0.5 * roll()) / each),
            v = mix(v0, v1, (i + 0.25 + 0.5 * roll()) / rows),
            e = 0.03
          const here = skullSite(u, v),
            n = skin(u, v + e)
              .sub(skin(u, v - e))
              .cross(skin(u + e, v).sub(skin(u - e, v)))
              .normalize()
          bristles.push({
            p: here.p,
            n,
            flow: here.flow
              .clone()
              .addScaledVector(n, 1.3)
              .add(new Vector3(0, -fall, 0.2))
              .normalize(),
            curl: 0.5 * (roll() - 0.5),
            lift: -0.15,
            joint: here.part,
            share: here.share,
            sky: 1,
            chance: 0.02 + 0.98 * roll(),
            length: length * (0.6 + 0.6 * roll()),
            width: 0.135,
            dyes: roll() < 0.5 ? black : pale,
          })
        }
  }
  const lids = eye()
  ear()
  nostril()
  if (level) {
    mouth()
    lashes(lids)
    whiskers()
  }
  return finish(form, sites, faces, hairs, bristles)
}

/** A chance that stays the same for the same number. */
function chances(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Mirror the half, shade it, color it and sow the hairs. */
function finish(
  form: HeadForm,
  sites: readonly Required<Site>[],
  half: readonly number[],
  hairs: number,
  bristles: readonly Strand[],
): DeerHead {
  const count = sites.length
  // Vertices in one place share a normal, but the two lips do not.
  const corners = new Map<number, number>(),
    weld = new Int32Array(count)
  const normals: Vector3[] = []
  sites.forEach(({ p, part: joint, stuff: kind }, i) => {
    const key =
      (Math.round(p.x * 64) * 73856093) ^
      (Math.round(p.y * 64) * 19349663) ^
      (Math.round(p.z * 64) * 83492791)
    const lip = (kind === stuff.mouth ? 3 : 0) + (joint === part.jaw ? 1 : kind === stuff.eye ? 2 : 0)
    const id = key * 6 + lip
    let at = corners.get(id)
    if (at === undefined) {
      at = normals.length
      corners.set(id, at)
      normals.push(new Vector3())
    }
    weld[i] = at
  })
  const e1 = new Vector3(),
    e2 = new Vector3()
  for (let i = 0; i < half.length; i += 3) {
    const [a, b, c] = [half[i]!, half[i + 1]!, half[i + 2]!]
    e1.copy(sites[b]!.p).sub(sites[a]!.p).cross(e2.copy(sites[c]!.p).sub(sites[a]!.p))
    for (const k of [a, b, c]) normals[weld[k]!]!.add(e1)
  }
  const normal = sites.map(({ p }, i) => {
    const n = normals[weld[i]!]!.clone()
    if (abs(p.x) < 1e-4) n.x = 0
    // At the tip of the nose and between the lips both halves face only each other.
    return n.lengthSq() > 1e-12 ? n.normalize() : n.set(0, 0, 1)
  })

  const vertices = new ArrayBuffer(2 * count * skinLayout.arrayStride),
    view = new DataView(vertices)
  const coats = [pelt(form, 0), pelt(form, 1)] as const
  const dyes = sites.map((site, i) =>
    coats.map((coat, season) => paint(form, site, normal[i]!, coat, season as 0 | 1)),
  )
  const s16 = (x: number) => Math.round(clamp(x, -1, 1) * 32767),
    u8 = (x: number) => Math.round(clamp(x) * 255)
  for (const side of [1, -1])
    sites.forEach(({ p, flow, part: joint, stuff: kind, share, sky, cover, uv }, i) => {
      let at = (side > 0 ? i : count + i) * skinLayout.arrayStride
      const n = normal[i]!
      for (const x of [side * p.x, p.y, p.z]) {
        view.setFloat32(at, x / 1000, true)
        at += 4
      }
      for (const x of [side * n.x, n.y, n.z, sky, side * flow.x, flow.y, flow.z, cover]) {
        view.setInt16(at, s16(x), true)
        at += 2
      }
      for (const x of [joint, kind, u8(share), side > 0 ? 0 : 1]) view.setUint8(at++, x)
      for (const x of uv) {
        view.setFloat32(at, x, true)
        at += 4
      }
      for (const dye of dyes[i]!) {
        for (const x of dye) view.setUint8(at++, u8(x))
        view.setUint8(at++, 255)
      }
    })
  const indices = new Uint32Array(2 * half.length)
  indices.set(half)
  for (let i = 0; i < half.length; i += 3) {
    indices[half.length + i] = half[i]! + count
    indices[half.length + i + 1] = half[i + 2]! + count
    indices[half.length + i + 2] = half[i + 1]! + count
  }
  return { vertices, indices, hairs: sow(form, sites, normal, dyes, half, hairs, bristles) }
}

function paint(
  form: HeadForm,
  site: Required<Site>,
  n: Vector3,
  coat: (p: Vector3, n: Vector3) => Color,
  season: 0 | 1,
): Color {
  if (site.dye) return site.dye
  if (site.stuff === stuff.leather || site.stuff === stuff.rim) return [0.11, 0.095, 0.09]
  if (site.stuff !== stuff.ear) return coat(site.p, n)
  const { earBack, earRim, earInside } = form.coat
  const [s, a] = site.uv,
    edge = max(smooth(0.8, 1, abs(a)) * smooth(0.2, 0.4, s), smooth(0.86, 1, s))
  if (site.cover < 1) return blend(rgb(earInside[season]), rgb(earRim[season]), 0.75 * smooth(0.35, 1, edge))
  const back = blend(rgb(earBack[season]), rgb(earRim[season]), 0.85 * edge)
  return blend(coat(site.p, n), back, smooth(0, 0.12, s))
}

/** Length and width of a hair, how far it stands off, and how thick it grows. */
function hairAt(form: HeadForm, { p, stuff: kind, cover, uv, part: joint }: Required<Site>, n: Vector3) {
  if (kind === stuff.ear) {
    const [s, a] = uv
    // Inside, long pale hair fringes the edges and fills the base. The middle is almost bare.
    if (cover < 1) {
      const fringe = max(smooth(0.45, 0.9, abs(a)), 1 - smooth(0.12, 0.4, s))
      return {
        length: mix(26, 9, max(smooth(0.6, 1, abs(a)), smooth(0.7, 1, s))),
        width: 0.2,
        lift: 0.55,
        dense: mix(0.14, 0.6, fringe),
      }
    }
    return { length: mix(8, 5, smooth(0, 0.3, s)), width: 0.24, lift: 0.22, dense: 1 }
  }
  const { plain, home } = form.from ?? { plain: form, home: (q: Vector3) => q }
  const back = plain.nose.at[2] - home(p).z
  let length = mix(2.2, 6.5, smooth(12, 110, back))
  length = mix(length, 9.5, smooth(0.4, 0.95, n.y) * smooth(170, 240, back))
  length = mix(length, 15, smooth(0.1, 0.8, -n.y) * smooth(130, 230, back))
  length = mix(length, 13, smooth(255, 300, back))
  if (joint === part.upperLid || joint === part.lowerLid) length = min(length, 3.4)
  return { length, width: mix(0.2, 0.3, smooth(2, 9, length)), lift: 0.24, dense: smooth(0.35, 0.9, cover) }
}

interface Strand {
  p: Vector3
  n: Vector3
  flow: Vector3
  curl: number
  lift: number
  joint: number
  share: number
  sky: number
  /** 0, or for a whisker which ones go first when they are too fine to draw. */
  chance: number
  /** Millimetres. */
  length: number
  width: number
  dyes: readonly (readonly number[])[]
}

/** Writes strands into a buffer in the order of `hairLayout`. */
function weaver(count: number) {
  const buffer = new ArrayBuffer(count * hairLayout.arrayStride),
    view = new DataView(buffer)
  const s8 = (x: number) => Math.round(clamp(x, -1, 1) * 127),
    u8 = (x: number) => Math.round(clamp(x) * 255)
  function put(
    place: number,
    { p, n, flow, curl, lift, joint, share, sky, chance, length, width, dyes: [summer, winter] }: Strand,
    side: number,
  ) {
    let at = place * hairLayout.arrayStride
    for (const x of [side * p.x, p.y, p.z]) {
      view.setFloat32(at, x / 1000, true)
      at += 4
    }
    for (const x of [side * n.x, n.y, n.z, curl, side * flow.x, flow.y, flow.z, lift])
      view.setInt8(at++, s8(x))
    for (const x of [joint, u8(share), u8(sky), u8(chance)]) view.setUint8(at++, x)
    for (const x of [...summer!, sqrt(length / 100), ...winter!, width]) view.setUint8(at++, u8(x))
  }
  return { buffer, put }
}

/** Hairs over all the fur of both halves, after the `bristles`, which are lashes and whiskers of one half. */
function sow(
  form: HeadForm,
  sites: readonly Required<Site>[],
  normal: readonly Vector3[],
  dyes: readonly Color[][],
  faces: readonly number[],
  count: number,
  bristles: readonly Strand[],
) {
  const first = 2 * bristles.length,
    { buffer, put } = weaver(first + count)
  bristles.forEach((bristle, i) => {
    put(2 * i, bristle, 1)
    put(2 * i + 1, bristle, -1)
  })
  if (!count) return buffer
  const kinds = sites.map((site, i) =>
    site.cover > 0.3 && (site.stuff === stuff.fur || site.stuff === stuff.ear)
      ? hairAt(form, site, normal[i]!)
      : undefined,
  )
  // Short hair needs more of them to cover the same skin.
  const sum = new Float64Array(faces.length / 3)
  const e1 = new Vector3(),
    e2 = new Vector3()
  let total = 0
  for (let i = 0; i < sum.length; i++) {
    const ids = [faces[3 * i]!, faces[3 * i + 1]!, faces[3 * i + 2]!] as const
    const area =
      e1
        .copy(sites[ids[1]]!.p)
        .sub(sites[ids[0]]!.p)
        .cross(e2.copy(sites[ids[2]]!.p).sub(sites[ids[0]]!.p))
        .length() / 2
    let dense = 0
    for (const id of ids) {
      const k = kinds[id]
      if (k) dense += k.dense / (k.length * k.width) / 3
    }
    total += area * dense
    sum[i] = total
  }
  const roll = chances(4117)
  // A stride with no common factor visits every place once, in no visible order.
  let stride = Math.round(count * 0.618)
  const divides = (a: number, b: number): number => (b ? divides(b, a % b) : a)
  while (divides(stride, count) > 1) stride++
  let face = 0
  for (let i = 0; i < count; i++) {
    const goal = ((i + roll()) / count) * total
    while (face < sum.length - 1 && sum[face]! < goal) face++
    let b = roll(),
      c = roll()
    if (b + c > 1) {
      b = 1 - b
      c = 1 - c
    }
    const mixers = [
      [faces[3 * face]!, 1 - b - c],
      [faces[3 * face + 1]!, b],
      [faces[3 * face + 2]!, c],
    ] as const
    const p = new Vector3(),
      n = new Vector3(),
      flow = new Vector3(),
      dye = [0, 0, 0, 0, 0, 0]
    let length = 0,
      width = 0,
      lift = 0,
      share = 0,
      sky = 0,
      weight = 0
    for (const [id, w] of mixers) {
      const site = sites[id]!,
        k = kinds[id]
      p.addScaledVector(site.p, w)
      n.addScaledVector(normal[id]!, w)
      flow.addScaledVector(site.flow, w)
      share += w * site.share
      sky += w * site.sky
      dyes[id]!.flat().forEach((x, n) => {
        dye[n]! += w * x
      })
      if (k) {
        length += w * k.length
        width += w * k.width
        lift += w * k.lift
        weight += w
      }
    }
    const side = roll() < 0.5 ? 1 : -1,
      vary = 0.8 + 0.4 * roll()
    length *= vary / weight
    width /= weight
    lift /= weight
    n.normalize()
    // Each hair leaves the common direction a little.
    flow
      .addScaledVector(n, -flow.dot(n))
      .normalize()
      .addScaledVector(e1.copy(n).cross(flow), 0.42 * (roll() - 0.5))
      .normalize()
    const tone = 0.91 + 0.18 * roll()
    const shaded = dye.map(x => x * tone)
    put(
      first + ((i * stride) % count),
      {
        p,
        n,
        flow,
        curl: roll() - 0.5,
        lift: lift * (0.7 + 0.6 * roll()),
        joint: sites[mixers[0][0]]!.part,
        share,
        sky,
        chance: 0,
        length,
        width,
        dyes: [shaded.slice(0, 3), shaded.slice(3)],
      },
      side,
    )
  }
  return buffer
}
