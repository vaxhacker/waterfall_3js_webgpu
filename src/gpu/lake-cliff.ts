import {
  bedHeight,
  capFoot,
  cliffForm,
  cliffVeer,
  hasLakeCliff,
  shelfTop,
  type CliffForm,
} from '@waterfallsim/studio/scene/lake-cliff'
import { shaped } from '@waterfallsim/studio/scene/river-line'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { authored, authoredSettings } from '@waterfallsim/studio/scene/authored-settings'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish } from '@waterfallsim/studio/graphics/architecture'

type Point = [number, number, number]
type Triangle = (
  a: Point,
  b: Point,
  c: Point,
  material: Finish,
  shade: Finish,
  na?: Point,
  nb?: Point,
  nc?: Point,
) => void
/** Bedrock that overhangs. It is drawn like the banks but left out of the
 * height raster, where a core inside the cliff stands in for it. The fraction
 * also says how far the water on it has veered, see cliffVeer. */
export const OVERHANG = 0.25
const veering = (metres: number) => OVERHANG + 0.07 * metres
export const overhangs = (kind: number) => kind > 0.03 && kind < 0.47
const { sin, cos, PI } = Math

// The notch, the hollow behind the falls and the bed of the river are cut for
// these. They can all move while the scene runs.
const cutFor = ['lip', 'reach', 'riverWidth', 'riverDepth', 'riverLength', 'riverGrade', 'meander'] as const
/** How strongly a curved crest bends the shore, 0 for all falls with a straight one. */
const crest = (s: Settings) => (shaped(s) ? s.waterfallShape + s.fallStrength : '')
/** The settings to build the land from. A lake cliff is built once, for the
 * scene as it was made: a modulator or a morph moves the water and not the rock. */
export function landSettings(s: Settings): Settings {
  if (!hasLakeCliff(s)) return s
  const own = authoredSettings(s)
  if (cutFor.every(key => s[key] === own[key]) && crest(s) === crest(own)) return s
  // Flat, for the worker: a frame inherits most of its settings.
  const land: Record<string, unknown> = {}
  for (const key in s) land[key] = s[key as keyof Settings]
  for (const key of [...cutFor, 'waterfallShape', 'fallStrength'] as const) land[key] = own[key]
  authored.set(land as Settings, own)
  return land as Settings
}
export { lakeLand } from '@waterfallsim/studio/scene/lake-cliff'
export function cliffKey(s: Settings) {
  const own = authoredSettings(s)
  return [...cutFor.slice(0, s.riverEnabled ? undefined : 2).map(key => own[key]), crest(own)]
}

/** Where a place lies along the shore, carried in the shade of each vertex. */
const code = (along: number) => 1 + along / 128
/** The normal of a patch from its two diagonals. */
function facing(a: Point, b: Point, c: Point, d: Point): Point {
  const ux = c[0] - a[0],
    uy = c[1] - a[1],
    uz = c[2] - a[2]
  const vx = d[0] - b[0],
    vy = d[1] - b[1],
    vz = d[2] - b[2]
  const x = uy * vz - uz * vy,
    y = uz * vx - ux * vz,
    z = ux * vy - uy * vx
  const n = Math.sqrt(x * x + y * y + z * z) || 1
  return [x / n, y / n, z / n]
}

/** Follow gentle bends along each bed. At a joint of 45 degrees or more
 * each side keeps its own normal, as it does where the other side ends. */
function sharedNormal(a: Point, b: Point): Point | undefined {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  if (dot <= Math.SQRT1_2) return
  const n = Math.sqrt(2 + 2 * dot)
  return [(a[0] + b[0]) / n, (a[1] + b[1]) / n, (a[2] + b[2]) / n]
}

/** A twisted patch can fold so far that one triangle faces away from a
 * shared normal. Give just that triangle its own direction. */
function foldedNormal(a: Point, b: Point, c: Point, l: Point, r: Point): Point | undefined {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2]
  const vx = c[0] - a[0],
    vy = c[1] - a[1],
    vz = c[2] - a[2]
  const x = uy * vz - uz * vy,
    y = uz * vx - ux * vz,
    z = ux * vy - uy * vx
  if (x * l[0] + y * l[1] + z * l[2] > 0 && x * r[0] + y * r[1] + z * r[2] > 0) return
  const n = Math.sqrt(x * x + y * y + z * z)
  if (n) return [x / n, y / n, z / n]
}

/** Close together in front of the falls, farther apart where the shore recedes. */
function columns(form: CliffForm, preview: boolean) {
  const near = preview ? 0.2 : 0.1
  const walk = (side: number) => {
    const list: number[] = []
    let at = 0,
      step = near
    while (at < form.reach) {
      list.push(side * at)
      if (at > 9) step = Math.min(preview ? 4 : 2, step * (preview ? 1.09 : 1.045))
      // Fine enough at the mouth of a cave to draw its broken outline.
      const mouth = !preview && at < 22 && form.mouths.some(m => Math.abs(side * at - m.at) < m.wide)
      at += mouth ? Math.min(step, 0.034 + 0.0016 * at) : step
    }
    return [...list, side * form.reach]
  }
  return [...walk(-1).slice(1).reverse(), ...walk(1)]
}

/** Heights of one column from the bottom up. Two rows hold the face of a bed,
 * and the step to the next one lies between them. */
function heights(form: CliffForm, along: number, depth: number, preview: boolean) {
  const list = [-depth - 0.3, -1.3, -0.62, -0.28, -0.08, 0.02]
  for (const y of preview ? [6.3, 6.42] : [6.3, 6.34, 6.375, 6.4, 6.42, 6.434, 6.44])
    list.push(y + (form.bedTop - 6.44))
  if (!preview) {
    for (let i = -4; i < 3; i++) list.push(shelfTop + 0.03 * i)
    // The roofs of the caves.
    for (let y = 0.06; y < 1.4; y += 0.04) list.push(y)
  }
  const last = Math.ceil(9.4 / bedHeight)
  for (let bed = 1; bed < last; bed++) {
    const y = form.bedLine(along, bed)
    list.push(y + 0.72 * bedHeight)
    if (!preview) list.push(y + 0.01)
  }
  return list.sort((a, b) => a - b)
}

export function lakeCliffMesh(scene: Settings, tri: Triangle, preview = false) {
  const s = landSettings(scene),
    form = cliffForm(s),
    veer = cliffVeer(form),
    across = columns(form, preview)
  let rim = 0,
    deepest = 0
  const walls = across.map(along => {
    const { x, z, nx, nz } = form.spot(along),
      ground = form.top(x + 0.4 * nx, z + 0.4 * nz)
    const limit = ground - form.broken(along) * (1 - form.notch(along))
    const column = heights(form, along, s.depth, preview).map((y): Point => {
      const h = Math.min(y, limit),
        d = form.out(along, h)
      if (h < capFoot) deepest = Math.min(deepest, d)
      return [x + nx * d, h, z + nz * d]
    })
    rim = column.length - 1
    return column
  })
  // The meadow starts behind the deepest bowl and cave, or its end would stand
  // in front of the wall. The strip along the edge reaches back as much farther.
  const start = Math.max(0.7, 0.3 - deepest),
    behind = start - 0.7,
    last = 7 + behind
  const back = [0.08, 0.3, 0.7, 1.4, 2.5, 4.2, ...(behind ? [4.2 + behind] : []), last]
  // One column of the visible face, then the ground on top of it.
  const face = walls.map((column, i) => {
    const { nx, nz } = form.spot(across[i]!)
    const edge = column[rim]!,
      ix = -0.8 * nx,
      iz = -0.8 * nz - 0.35,
      n = Math.hypot(ix, iz)
    for (const d of back) {
      const px = edge[0] + (ix / n) * d,
        pz = edge[2] + (iz / n) * d
      // The last row goes under the meadow.
      column.push([px, form.top(px, pz) - (d === last ? 0.15 : 0), pz])
    }
    const end = column.at(-1)!
    column.push([end[0], -s.depth - 0.3, end[2]])
    return column
  })
  // Start with the actual patch. Spanning both neighbours misses a narrow
  // block entirely when the cap drops away on both sides of it.
  const normals = (i: number) => {
    const column = face[i]!,
      l = face[Math.max(0, i - 1)]!,
      r = face[Math.min(face.length - 1, i + 1)]!
    return column.slice(1).map((p, j) => {
      if (j < rim) return facing(column[j]!, r[j]!, r[j + 1]!, p)
      if (j < rim + back.length) return level(form, p[0], p[2])
      return facing(l[j]!, r[j]!, r[j + 1]!, l[j + 1]!)
    })
  }
  const same = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1] && p[2] === q[2]
  const shared: (Point | undefined)[] = []
  let before: number[] = [],
    right = normals(0)
  for (let i = 1; i < across.length; i++) {
    const l = face[i - 1]!,
      r = face[i]!,
      u = code(across[i - 1]!),
      v = code(across[i]!)
    const kinds = (column: Point[], along: number) =>
      column.map((p, j) => (j > rim ? OVERHANG : veering(veer(along, p[1]))))
    const kl = i > 1 ? before : kinds(l, across[0]!),
      kr = kinds(r, across[i]!)
    before = kr
    const left = right
    right = normals(i)
    for (let j = 1; j < l.length; j++) {
      const a = l[j - 1]!,
        b = r[j - 1]!,
        c = r[j]!,
        d = l[j]!,
        patch = left[j - 1]!,
        next = right[j - 1]!
      // Keep the ledges sharp vertically. Each bed shares just the edge
      // with the next patch along the shore.
      const nl = shared[j] ?? patch
      if (j <= rim) shared[j] = sharedNormal(patch, next)
      const nr = j <= rim ? (shared[j] ?? patch) : next
      if (!same(b, c)) {
        const flat = j <= rim ? foldedNormal(a, b, c, nl, nr) : undefined
        tri(a, b, c, [kl[j - 1]!, kr[j - 1]!, kr[j]!], [u, v, v], flat ?? nl, flat ?? nr, flat ?? nr)
      }
      if (!same(a, d)) {
        const flat = j <= rim ? foldedNormal(a, c, d, nl, nr) : undefined
        tri(a, c, d, [kl[j - 1]!, kr[j]!, kl[j]!], [u, v, u], flat ?? nl, flat ?? nr, flat ?? nl)
      }
    }
  }
  // Close both far ends.
  for (const i of [0, across.length - 1]) {
    const column = face[i]!,
      middle = column[rim + back.length]!,
      shade = code(across[i]!)
    const foot: Point = [middle[0], -s.depth - 0.3, middle[2]]
    for (let j = 1; j < column.length; j++) {
      const p = column[j - 1]!,
        q = column[j]!
      if (i) tri(foot, q, p, OVERHANG, shade)
      else tri(foot, p, q, OVERHANG, shade)
    }
  }
  meadow(s, form, tri, preview, start)
  core(s, form, tri)
  if (s.beachWidth > 0) {
    const distance = shoreDistance(form, 48)
    beach(s, distance, tri, preview)
    blocks(s, form, tri, preview, distance)
  } else {
    shelf(s, form, tri, preview)
    blocks(s, form, tri, preview)
  }
}

/** Which way the ground on top faces. */
function level(form: CliffForm, x: number, z: number): Point {
  const d = 0.12,
    nx = form.top(x - d, z) - form.top(x + d, z),
    nz = form.top(x, z - d) - form.top(x, z + d),
    n = Math.hypot(nx, 2 * d, nz)
  return [nx / n, (2 * d) / n, nz / n]
}

/** The ground behind the edge, as far back as a raised camera sees. It is one
 * sheet for the whole shore, so no bend leaves a gap in it. It begins `start`
 * metres behind the shoreline. */
function meadow(s: Settings, form: CliffForm, tri: Triangle, preview: boolean, start: number) {
  const far = -118,
    rim: { x: number; z: number }[] = []
  for (let along = -form.reach; along <= form.reach; along += 1) rim.push(form.spot(along))
  const land = [...rim, { x: rim.at(-1)!.x, z: far }, { x: rim[0]!.x, z: far }]
  // Metres from the shoreline, or -1 for a place outside.
  const inland = (x: number, z: number) => {
    let inside = false,
      best = Infinity
    for (let i = 0, j = land.length - 1; i < land.length; j = i++) {
      const a = land[j]!,
        b = land[i]!
      if (a.z > z !== b.z > z && x < a.x + ((z - a.z) / (b.z - a.z)) * (b.x - a.x)) inside = !inside
      if (i && i < rim.length) {
        const ux = b.x - a.x,
          uz = b.z - a.z,
          t = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz)))
        best = Math.min(best, (x - a.x - t * ux) ** 2 + (z - a.z - t * uz) ** 2)
      }
    }
    return inside ? Math.sqrt(best) : -1
  }
  // Close together around the falls and the river.
  const walk = (from: number, to: number, fine: number, spread: number) => {
    const list = [from],
      way = Math.sign(to - from),
      step = preview ? 2 : 1
    while ((to - list.at(-1)!) * way > 0) {
      const at = list.at(-1)!,
        off = Math.max(0, Math.abs(at - from) - fine)
      list.push(at + way * Math.min(4, step * (0.8 + spread * off)))
    }
    return list
  }
  const right = walk(-0.72, 112, 13, 0.07),
    left = walk(-0.72, -112, 13, 0.07),
    across = [...left.slice(1).reverse(), ...right]
  const down = walk(16, far, 40, 0.09).reverse()
  const spots = down.map(z =>
    across.map(x => {
      const deep = inland(x, z)
      if (deep < start) return undefined
      // Near the edge it lies inside the rock.
      const under =
        0.07 * (1 - Math.min(1, Math.max(0, (deep - start - 3.5) / 1.6))) + 0.35 * Math.max(0, 2.6 - deep)
      const point: Point = [x, form.top(x, z) - under, z]
      return { point, normal: level(form, x, z) }
    }),
  )
  const cell = (i: number, j: number) => {
    const a = spots[j]?.[i],
      b = spots[j]?.[i + 1],
      c = spots[j + 1]?.[i + 1],
      d = spots[j + 1]?.[i]
    return a && b && c && d && ([a, b, c, d] as const)
  }
  const foot = ([x, , z]: Point): Point => [x, -s.depth - 0.3, z],
    shade = (p: Point) => code(Math.max(-109, Math.min(109, p[0] + 0.72)))
  for (let j = 0; j < down.length - 1; j++)
    for (let i = 0; i < across.length - 1; i++) {
      const found = cell(i, j)
      if (!found) continue
      const [a, b, c, d] = found,
        tones = found.map(({ point }) => shade(point))
      tri(
        a.point,
        d.point,
        c.point,
        OVERHANG,
        [tones[0]!, tones[3]!, tones[2]!],
        a.normal,
        d.normal,
        c.normal,
      )
      tri(
        a.point,
        c.point,
        b.point,
        OVERHANG,
        [tones[0]!, tones[2]!, tones[1]!],
        a.normal,
        c.normal,
        b.normal,
      )
      // Where it ends it goes down into the rock.
      for (const [p, q, beyond] of [
        [a, b, cell(i, j - 1)],
        [b, c, cell(i + 1, j)],
        [c, d, cell(i, j + 1)],
        [d, a, cell(i - 1, j)],
      ] as const) {
        if (beyond) continue
        tri(p.point, q.point, foot(q.point), OVERHANG, [shade(p.point), shade(q.point), shade(q.point)])
        tri(p.point, foot(q.point), foot(p.point), OVERHANG, [shade(p.point), shade(q.point), shade(p.point)])
      }
    }
}

/** Solid ground for the water and everything thrown: the part of the cliff
 * with open air above it. It stays inside the stone. */
function core(s: Settings, form: CliffForm, tri: Triangle) {
  const levels = [-s.depth - 0.2, -0.12, 0.15, 0.4, 0.7, 1.05, 1.4, 1.9, 2.5, 3.1, 3.7, 4.3, 4.9, 5.4]
  // The last row rises vertically to the underside of the bed. A slide can
  // have a whole ledge above that row, so include its undercut in the setback.
  const cover = 0.08
  const lip = slides(s) ? form.bedTop - cover : 0
  const pitch = Math.max(0.16, s.basin / 256),
    reach = 0.75 * s.basin + 4
  let last: Point[] | undefined,
    before = 0
  // Between two levels the core runs straight, so each keeps behind the
  // deepest notch from the one below it to the one above.
  const deepest = (along: number) =>
    levels.map((y, i) => {
      const low = levels[i - 1] ?? y,
        high = levels[i + 1] ?? Math.max(y, lip),
        n = Math.ceil((high - low) / 0.1)
      let d = form.out(along, y)
      // The throat of a narrow cave can pass between two columns. Sample
      // half a step ahead here. The next column also sees it via prior.
      const cave = s.cliffCaves > 0 && y >= 0 && low < 1.7
      if (i)
        for (let k = 0; k <= n; k++) {
          const h = low + ((high - low) * k) / n
          d = Math.min(d, form.out(along, h))
          if (cave && h < 1.7) d = Math.min(d, form.out(along + pitch / 2, h))
        }
      return d - 0.09
    })
  let here = deepest(-reach - pitch),
    next = deepest(-reach)
  for (let along = -reach; along <= reach; along += pitch) {
    const { x, z, nx, nz } = form.spot(along),
      prior = here
    here = next
    next = deepest(along + pitch)
    let d = Infinity
    const column = levels.map((y, i): Point => {
      const at = Math.min(prior[i]!, here[i]!, next[i]!)
      if (y > -0.2) d = Math.min(d, at)
      return [x + nx * (y > -0.2 ? d : at), y, z + nz * (y > -0.2 ? d : at)]
    })
    const rim = column.at(-1)!
    for (const q of [0, 0.6, 2, 5, 10, 20]) {
      const px = rim[0] - 0.4 * nx * q,
        pz = rim[2] - q
      column.push([px, form.top(px, pz) - cover, pz])
    }
    if (last)
      for (let j = 1; j < column.length; j++) {
        const u = code(before),
          v = code(along)
        tri(last[j - 1]!, column[j - 1]!, column[j]!, 0, [u, v, v])
        tri(last[j - 1]!, column[j]!, last[j]!, 0, [u, v, u])
      }
    last = column
    before = along
  }
}

/** How far a place on the lake lies from the foot of the cliff. */
function shoreDistance(form: CliffForm, span: number) {
  const foot: { x: number; z: number; nx: number; nz: number }[] = []
  for (let along = -1.6 * span; along <= 1.6 * span; along += 0.5) {
    const { x, z, nx, nz } = form.spot(along),
      d = form.face(along, 0)
    foot.push({ x: x + nx * d, z: z + nz * d, nx, nz })
  }
  return (x: number, z: number) => {
    let best = Infinity,
      sign = 1
    for (const p of foot) {
      const dx = x - p.x,
        dz = z - p.z,
        d = dx * dx + dz * dz
      if (d >= best) continue
      best = d
      sign = dx * p.nx + dz * p.nz < 0 ? -1 : 1
    }
    return sign * Math.sqrt(best)
  }
}

/** A sandy shelf at the foot, worn deeper where the falls land, then the drop. */
export function lakeFloor(s: Settings, d: number, x: number, z: number) {
  // Sand lies farther out in some places than in others.
  const drifted = 1 + 0.32 * sin(0.41 * x + 0.17 * z + 1.1) + 0.2 * sin(0.93 * x - 0.52 * z)
  const wide = Math.max(0.2, s.cliffShallows),
    far = (Math.max(0, d) / wide) * drifted
  const swell = 0.12 * sin(0.9 * x + 0.5 * z) + 0.09 * cos(1.3 * z - 0.7 * x)
  // It ends before the pool does. Beyond that the lake is only deep.
  const edge = Math.min(1, Math.max(0, (z - s.basin + 19) / 6)) ** 2
  const plunge = 1.15 * Math.exp(-(((x + 0.72) / 2.6) ** 2) - ((z + 0.9) / 1.7) ** 2)
  const bed = Math.max(
    -s.depth,
    -2.6 * edge -
      0.42 -
      swell * Math.min(1, far + 0.4) -
      2.35 * (1 - Math.exp(-0.62 * far)) -
      0.1 * Math.max(0, d - wide) -
      plunge,
  )
  if (!s.beachWidth) return bed

  // The plunge scours a channel through the strand. Let the banks fan out
  // towards the sea, even on a wide lip or when the stream is turned off.
  const mouth = Math.max(0, z)
  const channel = Math.abs(x + 0.72 - 0.27 * sin(0.81 * z)) - 1.38 * s.lip - 0.19 - 0.09 * mouth
  const t = Math.min(1, Math.max(0, channel / (3.5 + 0.16 * mouth)))
  const bank = t * t * (3 - 2 * t)
  const width = s.beachWidth * (1.04 + 0.12 * sin(0.46 * x + 0.1 * z) + 0.06 * cos(0.86 * x - 0.33 * z))
  // Gentle foreshore, then a steeper descent to the original sandy shelf.
  // The outlying beach tapers into deep water instead of ending at the grid.
  const run = Math.max(0, d) - width
  const drop = Math.max(0, run - 0.15 * wide)
  const rim = Math.max(0, Math.abs(x) - 34, Math.abs(z) - 22)
  const sand = Math.min(0.78, -0.13 * run) + 0.19 * swell - 0.048 * drop ** 2 - 0.09 * rim ** 2
  const slope = Math.min(sand, 0.26 * (channel - 2.25) + 0.1 * swell)
  const strand = slope + (sand - slope) * bank
  return bed + Math.max(0, strand - bed) * Math.min(1, s.beachWidth / 0.5) * Math.min(1, 3 * t)
}

/** A single beach mesh crosses the pool boundary. Turning a strip along each
 * cliff normal would fold the dry sand back on itself in a tight cove.
 * Material 0 writes the collision raster. Shade 2 is beyond the last cliff
 * coordinate and marks sand for the bank shader, independent of the rock. */
function beach(s: Settings, distance: (x: number, z: number) => number, tri: Triangle, preview: boolean) {
  const axis = (end: number) => {
    const half = []
    for (let x = 0; x < end; x += (preview ? 0.56 : 0.3) * Math.max(1, x / 9)) half.push(x)
    return [
      ...half
        .slice(1)
        .reverse()
        .map(x => -x),
      ...half,
    ]
  }
  const xs = axis(46),
    zs = axis(34)
  const grid = zs.map(z => xs.map((x): Point => [x, lakeFloor(s, distance(x, z), x, z), z]))
  const normals = grid.map((row, j) =>
    row.map((p, i) => facing(row[i - 1] ?? p, grid[j + 1]?.[i] ?? p, row[i + 1] ?? p, grid[j - 1]?.[i] ?? p)),
  )
  for (let j = 1; j < grid.length; j++) {
    const top = grid[j - 1]!,
      bottom = grid[j]!,
      up = normals[j - 1]!,
      down = normals[j]!
    for (let i = 1; i < xs.length; i++) {
      const a = top[i - 1]!,
        b = top[i]!,
        c = bottom[i]!,
        d = bottom[i - 1]!
      if (Math.max(a[1], b[1], c[1], d[1]) <= -s.depth + 0.001) continue
      tri(a, d, c, 0, 2, up[i - 1], down[i - 1], down[i])
      tri(a, c, b, 0, 2, up[i - 1], down[i], up[i])
    }
  }
}

function shelf(s: Settings, form: CliffForm, tri: Triangle, preview: boolean) {
  const distance = shoreDistance(form, 0.5 * s.basin + 6),
    n = Math.ceil(s.basin / (preview ? 1.2 : 0.6))
  const at = (i: number, j: number): Point => {
    const x = s.basin * (i / n - 0.5),
      z = -12 + (s.basin * j) / n
    return [x, lakeFloor(s, distance(x, z), x, z), z]
  }
  let last = Array.from({ length: n + 1 }, (_, i) => at(i, 0))
  for (let j = 1; j <= n; j++) {
    const next = last.map((_, i) => at(i, j))
    for (let i = 1; i <= n; i++) {
      const a = last[i - 1]!,
        b = last[i]!,
        c = next[i]!,
        d = next[i - 1]!
      // The flat floor of the basin already lies under the deep part.
      if (Math.max(a[1], b[1], c[1], d[1]) <= -s.depth + 0.001) continue
      tri(a, d, c, 0, 1)
      tri(a, c, b, 0, 1)
    }
    last = next
  }
  // The shallows run on along the shore beyond the pool. Only the eye meets them there.
  const wide = Math.min(30, 3.4 * s.cliffShallows) + 2,
    half = 0.5 * s.basin,
    span = preview ? 40 : 70
  const across = (along: number) => {
    const { x, z, nx, nz } = form.spot(along),
      foot = form.face(along, 0) - 0.6
    return Array.from({ length: 11 }, (_, i): Point => {
      const d = wide * (i / 10) ** 1.4,
        px = x + nx * (foot + d),
        pz = z + nz * (foot + d)
      return [px, lakeFloor(s, d - 0.6, px, pz), pz]
    })
  }
  // The two reach over one another a little, so that no gap shows between them.
  const inside = (p: Point) => Math.abs(p[0]) < half - 1.5 && p[2] > -10.5 && p[2] < s.basin - 13.5
  for (const side of [-1, 1]) {
    let before = across(side * 8)
    for (let along = 9; along <= span; along += 1) {
      const next = across(side * along),
        l = side < 0 ? next : before,
        r = side < 0 ? before : next
      for (let i = 1; i < next.length; i++) {
        const a = l[i - 1]!,
          b = r[i - 1]!,
          c = r[i]!,
          d = l[i]!
        if ([a, b, c, d].every(inside)) continue
        tri(a, d, c, OVERHANG, 1)
        tri(a, c, b, OVERHANG, 1)
      }
      before = next
    }
  }
}

/** Slabs that broke off the cap and lie at the foot of the cliff. */
function blocks(
  s: Settings,
  form: CliffForm,
  tri: Triangle,
  preview: boolean,
  distance?: (x: number, z: number) => number,
) {
  const n = preview ? 3 : 5
  for (let k = 0; k < 74; k++) {
    const r = (id: number) => form.chance(k, 20 + id)
    const heap = Math.floor(k / 7),
      side = heap % 2 ? 1 : -1
    const along = side * (3.4 + 3.1 * Math.floor(heap / 2) + 2.4 * form.chance(heap, 19)) + (r(1) - 0.5) * 3.2
    const { x, z, nx, nz } = form.spot(along),
      foot = form.face(along, 0),
      d = foot + 0.1 + 2.3 * r(2) ** 1.7
    const cx = x + nx * d,
      cz = z + nz * d
    if (Math.abs(cx + 0.72) < 2.3 && cz < 4) continue
    const size = 0.12 + 0.46 * r(3) ** 2.6,
      w = size * (0.8 + 0.7 * r(4)),
      h = size * (0.35 + 0.45 * r(5)),
      t = size * (0.7 + 0.5 * r(6))
    const y = lakeFloor(s, distance?.(cx, cz) ?? d - foot, cx, cz) + h * 0.55,
      yaw = r(7) * PI,
      pitch = (r(8) - 0.5) * 0.7,
      roll = (r(9) - 0.5) * 0.7
    const cy = cos(yaw),
      sy = sin(yaw)
    const place = (u: number, v: number, q: number): Point => {
      // A box with worn corners, broken along its beds.
      const l = (Math.abs(u) ** 9 + Math.abs(v) ** 9 + Math.abs(q) ** 9) ** (-1 / 9)
      const chip =
        1 +
        0.22 * (form.noise(3 * (u + 2 * q) + 9 * k, 30) - 0.5) +
        0.12 * (form.chance(Math.floor(v * 2.4 + 9) + 20 * k, 31) - 0.5) * (1 - Math.abs(v))
      const px = u * l * w * chip,
        py = v * l * h,
        pz = q * l * t * chip
      const ax = px - py * roll,
        az = pz - py * pitch
      return [cx + ax * cy + az * sy, y + py + px * roll + pz * pitch, cz - ax * sy + az * cy]
    }
    const sides: ((a: number, b: number) => Point)[] = [
      (a, b) => place(a, b, 1),
      (a, b) => place(-a, b, -1),
      (a, b) => place(1, b, -a),
      (a, b) => place(-1, b, a),
      (a, b) => place(a, 1, -b),
      (a, b) => place(a, -1, b),
    ]
    // Its own stretch of the pattern in the stone, not that of the cliff behind it.
    const grain = (p: Point) => code(along + 2 * (r(10) - 0.5) + p[0] - cx + 0.7 * (p[2] - cz))
    const f = (m: number) => (2 * m) / n - 1
    for (const at of sides)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const a = at(f(i), f(j)),
            b = at(f(i + 1), f(j)),
            c = at(f(i + 1), f(j + 1)),
            e = at(f(i), f(j + 1)),
            normal = facing(a, b, c, e)
          tri(a, b, c, 0, [grain(a), grain(b), grain(c)], normal)
          tri(a, c, e, 0, [grain(a), grain(c), grain(e)], normal)
        }
  }
}

const LEAF = 1,
  WOOD = 2
const species = { maple: 0, birch: 1, spruce: 2, bush: 3, dead: 4 } as const
type Species = keyof typeof species
/** Shade in steps of 1/32. The bits below hold the species and one of six tones of green. */
const tint = (shade: number, kind: Species, tone = 2) =>
  Math.round(Math.max(0.1, shade) * 32) / 32 + (species[kind] + 5 * tone) / 1024

/** A place on top, `d` metres behind the edge. */
const behind = (form: CliffForm) => (along: number, d: number) => {
  const { x, z, nx, nz } = form.spot(along),
    rim = form.out(along, form.top(x, z) - 0.1)
  return { x: x + nx * (rim - 0.45 * d), z: z + nz * rim - (0.45 * nz + 0.9) * d, nx, nz }
}

/** Where plants with sites of their own stand. The falls keep their edge free. */
export function cliffSites(scene: Settings) {
  const form = cliffForm(landSettings(scene)),
    at = behind(form)
  return (along: number, d: number) => {
    let found = at(along, d)
    for (let i = 0; i < 12 && form.bankEdge(found.x, found.z) < 0.7; i++) {
      along += 0.5 * Math.sign(along)
      found = at(along, d)
    }
    const { x, z } = found,
      slope = (dx: number, dz: number) => (form.top(x + dx, z + dz) - form.top(x - dx, z - dz)) / 0.3
    return { x, y: form.top(x, z), z, dx: slope(0.15, 0), dz: slope(0, 0.15) }
  }
}

/** The ground on top at a place, or none in the river. */
export function cliffGround(scene: Settings) {
  const form = cliffForm(landSettings(scene))
  return (x: number, z: number) => (form.bankEdge(x, z) < 0.5 ? undefined : { x, y: form.top(x, z), z })
}

/** Where palms that were moved stand along the edge. Their settings mean what they
 * mean on a bank. Far shore and On the cliff are the same ground here. */
export function cliffPalms(s: Settings, count: number, hash: (n: number) => number, top = cliffSites(s)) {
  const { palmPlace, palmSeed, palmSide, palmSpread, palmDistance } = s
  return Array.from({ length: count }, (_, i) => {
    const dealt = (i + palmSeed) % 2 ? 1 : -1,
      crosses = palmSide * dealt < 0 && hash(5.7 * i + 1.3) < Math.abs(palmSide)
    const side = crosses ? -dealt : dealt,
      part = (0.35 + 0.618034 * i + 0.2371 * palmSeed) % 1,
      own = hash(3.1 * i + 17.3 * palmSeed + 0.4)
    const over = palmPlace === 'Over the water'
    const along =
      palmPlace === 'In groves'
        ? 4.6 + 5.5 * (i % 4 > 1 ? 1 : 0) + 2.2 * part * palmSpread
        : 3.6 + (palmPlace === 'Framing the falls' ? 3 : 11) * part * palmSpread
    const back = (over ? 0.35 : 0.9 + 2.6 * own) + (palmDistance < 0 ? 1.4 : 3.5) * palmDistance
    const { x, y, z } = top(side * along, Math.max(0.3, back))
    return { x, y, z, toward: [-0.4 * side, over ? 1.15 : 0.6] as const }
  })
}

/** The forest on top. It ends in single trees at the edge, some of them leaning out. */
export function lakeCliffTrees(scene: Settings, tri: Triangle, preview = false) {
  if (scene.cliffTrees <= 0) return
  const s = landSettings(scene)
  const form = cliffForm(s),
    share = s.cliffTrees / 100,
    dense = preview ? 0.3 : 1
  let seed = 1,
    sprays = dense,
    tone = 2
  const r = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const start = (key: number) => {
    seed = (Math.imul(key + 1, 0x85ebca6b) + Math.imul(form.seed, 0x9e3779b1)) >>> 0
    r()
  }
  // One ragged spray of leaves. Its light comes from the shape of the crown.
  function leaf(at: Point, out: Point, size: number, shade: number, kind: Species) {
    const a = r() * 2 * PI,
      tilt = (r() - 0.5) * 1.5,
      rise = size * (0.5 + 0.5 * r())
    const ux = cos(a) * size,
      uy = tilt * size * 0.6,
      uz = sin(a) * size
    const n = Math.hypot(...out) || 1,
      [x, y, z] = at
    tri(
      [x - ux, y - uy, z - uz],
      [x + ux, y + uy, z + uz],
      [x - uz * 0.8, y + rise, z + ux * 0.8],
      LEAF,
      tint(shade, kind, tone),
      [out[0] / n, out[1] / n, out[2] / n],
    )
  }
  function limb(a: Point, b: Point, ra: number, rb: number, kind: Species) {
    const sides = ra < 0.02 ? 3 : 5,
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      n = Math.hypot(dx, dy, dz) || 1
    // Two directions across the limb.
    const upright = Math.abs(dy / n) > 0.9
    let ux = upright ? 0 : -dz,
      uy = upright ? dz : 0,
      uz = upright ? -dy : dx
    const l = Math.hypot(ux, uy, uz) || 1
    ux /= l
    uy /= l
    uz /= l
    const vx = (dy * uz - dz * uy) / n,
      vy = (dz * ux - dx * uz) / n,
      vz = (dx * uy - dy * ux) / n
    const ring = (p: Point, radius: number, i: number): [Point, Point] => {
      const q = (2 * PI * i) / sides,
        c = cos(q),
        t = sin(q),
        m: Point = [c * ux + t * vx, c * uy + t * vy, c * uz + t * vz]
      return [[p[0] + radius * m[0], p[1] + radius * m[1], p[2] + radius * m[2]], m]
    }
    for (let i = 0; i < sides; i++) {
      const [p, pn] = ring(a, ra, i),
        [q, qn] = ring(a, ra, i + 1),
        [m, mn] = ring(b, rb, i + 1),
        [o, on] = ring(b, rb, i)
      tri(p, q, m, WOOD, tint(1, kind), pn, qn, mn)
      tri(p, m, o, WOOD, tint(1, kind), pn, mn, on)
    }
  }
  function bush(x: number, z: number, high: number, y = form.top(x, z) - 0.05) {
    tone = Math.floor(6 * r())
    for (let i = 0; i < 46 * sprays; i++) {
      const a = r() * 2 * PI,
        e = r(),
        w = Math.sqrt(1 - e * e),
        q = high * (0.55 + 0.45 * r()),
        m: Point = [cos(a) * w, e, sin(a) * w]
      leaf(
        [x + m[0] * q * 1.3, y + m[1] * q, z + m[2] * q * 1.3],
        m,
        (high * 0.17) / Math.sqrt(sprays),
        0.5 + 0.55 * e,
        'bush',
      )
    }
  }
  function tree(x: number, z: number, high: number, kind: Species, leanX: number, leanZ: number) {
    const y = form.top(x, z) - 0.05,
      girth = high * (kind === 'birch' ? 0.013 : 0.017)
    const trunk = (t: number): Point => {
      const lean = high * t * (1.4 - 0.4 * t)
      return [x + leanX * lean, y + high * t * (1 - 0.22 * Math.hypot(leanX, leanZ)), z + leanZ * lean]
    }
    const parts = preview ? 2 : 4
    for (let i = 0; i < parts; i++)
      limb(
        trunk(i / parts),
        trunk((i + 1) / parts),
        girth * (1 - i / parts) + 0.004,
        girth * (1 - (i + 1) / parts) + 0.004,
        kind,
      )
    if (kind === 'spruce') {
      const total = 210 * sprays
      for (let i = 0; i < total; i++) {
        // Boughs hang in tiers around a narrow cone.
        const t = 0.1 + 0.9 * (i / total),
          tier = Math.abs(((t * 11) % 1) - 0.5),
          a = i * 2.4 + r()
        const reach = high * 0.17 * (1 - t) ** 0.8 * (0.62 + 0.75 * tier) + 0.015,
          c = trunk(t),
          q = reach * (0.45 + 0.55 * r())
        leaf(
          [c[0] + cos(a) * q, c[1] - q * 0.5, c[2] + sin(a) * q],
          [cos(a), 0.45, sin(a)],
          ((0.015 + 0.046 * (1 - t)) * high) / Math.sqrt(sprays),
          0.42 + 0.6 * (q / (reach + 0.01)) * (0.5 + 0.5 * t),
          kind,
        )
      }
      return
    }
    const birch = kind === 'birch',
      boughs = birch ? 9 : 8,
      middle = trunk(0.62)
    for (let k = 0; k < boughs; k++) {
      const t = (birch ? 0.4 : 0.34) + 0.6 * ((k + r() * 0.8) / boughs),
        a = k * 2.4 + r() * 0.9,
        base = trunk(t)
      const reach = high * (birch ? 0.2 : 0.26) * Math.sqrt(1.12 - t) * (0.7 + 0.6 * r()),
        rise = reach * (0.55 + 0.5 * r())
      const end: Point = [base[0] + cos(a) * reach, base[1] + rise, base[2] + sin(a) * reach]
      if (!preview) limb(base, end, girth * 0.42 * (1.1 - t) + 0.003, 0.0025, kind)
      if (kind === 'dead') continue
      // Leaves gather in a cloud around the end of each bough.
      const size = high * (birch ? 0.115 : 0.155) * (0.8 + 0.5 * r()),
        leaves = (birch ? 44 : 64) * sprays
      for (let i = 0; i < leaves; i++) {
        const h = 2 * r() - 1,
          b = r() * 2 * PI,
          w = Math.sqrt(1 - h * h),
          q = size * (0.5 + 0.5 * Math.cbrt(r()))
        const m: Point = [cos(b) * w, h, sin(b) * w],
          p: Point = [end[0] + m[0] * q * 1.15, end[1] + h * q * 0.8, end[2] + m[2] * q * 1.15]
        const outward: Point = [
          m[0] + (3.6 * (p[0] - middle[0])) / high,
          h + 0.35 + (2 * (p[1] - middle[1])) / high,
          m[2] + (3.6 * (p[2] - middle[2])) / high,
        ]
        leaf(
          p,
          outward,
          (high * (birch ? 0.03 : 0.037)) / Math.sqrt(sprays),
          0.5 + 0.34 * (h + 1) * (q / size),
          kind,
        )
      }
    }
  }
  const back = behind(form)
  const inStream = (x: number, z: number, room: number) =>
    s.riverEnabled
      ? form.bankEdge(x, z) < (z < -3.6 ? 0.9 : 0) + room && z > -s.riverLength - 4
      : form.bankEdge(x, z) < room && z > -8
  // Every tree keeps its place. The setting only adds more between them.
  for (let i = 0; i < 760; i++) {
    start(i)
    const side = i % 2 ? 1 : -1,
      near = i % 5 < 2,
      along = side * (1.5 + 58 * r() ** 1.5),
      rank = r(),
      type = r(),
      tall = r(),
      deep = r()
    // Old trees stand in groups, with young ones and gaps between the groups.
    const stand = form.noise(0.19 * along, 50 + (near ? 1 : 0)),
      group = Math.min(1, Math.max(0, 2.2 * stand - 0.6))
    if (rank > share * (near ? 0.35 + 0.8 * group : 0.75 + 0.45 * group)) continue
    const at = back(along, near ? 0.12 + 0.6 * deep : 0.7 + 12 * deep ** 1.3)
    if (inStream(at.x, at.z, 0.5)) continue
    const kind: Species =
      type < 0.36 || type > 0.93 ? 'maple' : type < 0.7 ? 'birch' : type < 0.86 ? 'spruce' : 'dead'
    const grown = (0.25 + 0.75 * group) * (0.3 + 0.7 * tall)
    const high =
        (kind === 'spruce' ? 1.1 : kind === 'birch' ? 1.25 : 0.95) +
        (kind === 'spruce' ? 3.3 : 2.4) * grown * (near ? 0.72 : 1),
      out = near ? 0.32 * r() ** 2 : 0.05 * (r() - 0.5)
    // Fewer and larger sprays make up the trees that stand far away.
    sprays = dense * Math.max(0.3, Math.min(1, 1.15 - Math.abs(along) / 45)) * (near || deep < 0.25 ? 1 : 0.6)
    const lean = near && i % 45 === 5 ? 0.75 : out
    tone = Math.min(5, Math.floor(6 * (0.55 * r() + 0.5 * form.noise(0.31 * along + 9, 52))))
    tree(at.x, at.z, high, kind, at.nx * lean + 0.06 * (r() - 0.5), at.nz * lean + 0.06 * (r() - 0.5))
    if (!near || deep > 0.7 || preview) continue
    // The soil has fallen away from the roots, which hang over the edge.
    const y = form.top(at.x, at.z),
      girth = high * 0.009
    for (let k = 0; k < 4; k++) {
      const next = along + (k - 1.5) * 0.16 * (0.6 + r()),
        { x, z, nx, nz } = form.spot(next),
        level = form.top(x, z) - 0.02
      const rim = form.out(next, level - 0.1) + 0.03,
        drop = 0.12 + 0.4 * r() ** 2,
        wave = 0.12 * (r() - 0.5)
      const over: Point = [x + nx * rim, level - 0.04, z + nz * rim]
      const hung: Point = [over[0] + nz * wave, level - drop, over[2] - nx * wave]
      limb([at.x, y + 0.03, at.z], over, girth, girth * 0.7, kind)
      limb(over, hung, girth * 0.7, 0.004, kind)
    }
  }
  // Behind them the forest closes. Little of each tree shows, so few and
  // large sprays do.
  for (let i = 0; i < 300; i++) {
    start(30000 + i)
    const side = i % 2 ? 1 : -1,
      along = side * (1.5 + 62 * r() ** 1.3),
      rank = r(),
      type = r(),
      tall = r(),
      deep = r()
    if (rank > 1.4 * share) continue
    const at = back(along, 0.9 + 4.2 * deep)
    if (inStream(at.x, at.z, 0.7)) continue
    const kind: Species = type < 0.5 ? 'maple' : type < 0.75 ? 'birch' : 'spruce'
    sprays = (Math.abs(along) < 9 ? 1 : Math.abs(along) < 18 ? 0.6 : 0.3) * dense
    tone = Math.min(5, Math.floor(6 * (0.55 * r() + 0.5 * form.noise(0.31 * along + 9, 52))))
    tree(
      at.x,
      at.z,
      1.5 + 1.1 * tall + 1.1 * deep + (kind === 'spruce' ? 0.5 : 0),
      kind,
      0.05 * (r() - 0.5),
      0.05 * (r() - 0.5),
    )
  }
  sprays = dense
  for (let i = 0; i < 620; i++) {
    start(10000 + i)
    const side = i % 2 ? 1 : -1,
      along = side * (1 + 42 * r() ** 1.4),
      rank = r(),
      deep = r(),
      tall = r()
    if (rank > 0.35 + 0.65 * share) continue
    const at = back(along, -0.02 + 1.5 * deep ** 1.6)
    if (!inStream(at.x, at.z, 0.25)) bush(at.x, at.z, 0.12 + 0.24 * tall)
  }
  // A few have taken hold on the slope below.
  for (let i = 0; i < 26; i++) {
    start(20000 + i)
    const along = (i % 2 ? 1 : -1) * (4.5 + 26 * r()),
      y = 1.2 + 2.2 * r() ** 2,
      { x, z, nx, nz } = form.spot(along)
    const d = form.out(along, y),
      level = form.out(along, y - 0.2) - d
    if (level > 0.16 && r() < share) bush(x + nx * d, z + nz * d, 0.14 + 0.2 * r(), y - 0.03)
  }
}
