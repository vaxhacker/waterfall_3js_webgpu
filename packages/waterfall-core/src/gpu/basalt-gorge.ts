/**
 * The mesh of the Basalt gorge formation: three sheets of stone that run on
 * inside one another, and a coarser copy behind them that water, thrown things
 * and the shore of the pool are measured against.
 */
import { crossing, gorgeForm, leaning, type GorgeForm } from '@waterfallsim/studio/scene/basalt-gorge'
import { wetByLowerFall, wetByUpperFall } from '@waterfallsim/studio/scene/gorge-places'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Finish } from '@waterfallsim/studio/graphics/architecture'
import { OVERHANG } from '@waterfallsim/studio/graphics/lake-cliff'

type Point = [x: number, y: number, z: number]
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
/** Columns from left to right, each from its lowest row up. */
type Sheet = Point[][]

/** What a sheet is, carried in the shade of each vertex as halves of one. The
 * rest of the half says how wet the stone is. basalt-gorge.wgsl reads both.
 * `core` is the hidden stone, which the shader leaves out. */
const parts = { shore: 0, front: 1, wall: 2 }
const code = (part: keyof typeof parts, wet: number) =>
  (parts[part] + 0.05 + 0.9 * Math.min(1, Math.max(0, wet))) / 2
const hidden = 1

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Places along the falls: `fine` metres apart from `left` to `right`, then farther and farther. */
function spread(left: number, right: number, fine: number, end: number, growth: number, widest: number) {
  const list: number[] = []
  for (let x = left; x < right; x += fine) list.push(x)
  const out = (from: number, way: number) => {
    const more: number[] = []
    for (let x = from, step = fine; Math.abs(x) < end; ) {
      // Out of the picture of any scene they thin out faster.
      step = Math.min(widest, step * (Math.abs(x) < 7.5 ? growth : 1 + 2.6 * (growth - 1)))
      x += way * step
      more.push(x)
    }
    return more
  }
  return [...out(left, -1).reverse(), ...list, ...out(right - fine, 1)]
}

/** Which way each point of a sheet faces, from its neighbours. */
function facing(sheet: Sheet, i: number, j: number): Point {
  const l = sheet[Math.max(0, i - 1)]![j]!,
    r = sheet[Math.min(sheet.length - 1, i + 1)]![j]!
  const column = sheet[i]!,
    d = column[Math.max(0, j - 1)]!,
    u = column[Math.min(column.length - 1, j + 1)]!
  const ax = r[0] - l[0],
    ay = r[1] - l[1],
    az = r[2] - l[2],
    bx = u[0] - d[0],
    by = u[1] - d[1],
    bz = u[2] - d[2]
  const x = ay * bz - az * by,
    y = az * bx - ax * bz,
    z = ax * by - ay * bx,
    n = Math.sqrt(x * x + y * y + z * z) || 1
  return [x / n, y / n, z / n]
}

/** Push every point of a sheet out along its normal. */
const carve = (sheet: Sheet, relief: (i: number, j: number, normal: Point) => number): Sheet =>
  sheet.map((column, i) =>
    column.map((p, j): Point => {
      const n = facing(sheet, i, j),
        d = relief(i, j, n)
      return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]
    }),
  )

/** What stands above one point, summed up over the points around it. */
const above = { rise: 0, far: 0 }
function look(p: Point, q: Point | undefined, n: Point) {
  if (!q) return
  const x = q[0] - p[0],
    y = q[1] - p[1],
    z = q[2] - p[2],
    d = x * x + y * y + z * z
  // A long triangle far away says nothing about this place.
  if (d > 1) return
  above.rise += x * n[0] + y * n[1] + z * n[2]
  above.far += Math.sqrt(d)
}
/** The share of the sky that points this many steps away take from it. */
function covered(sheet: Sheet, i: number, j: number, n: Point, reach: number) {
  const column = sheet[i]!,
    p = column[j]!
  above.rise = 0
  above.far = 1e-6
  look(p, sheet[i - reach]?.[j], n)
  look(p, sheet[i + reach]?.[j], n)
  look(p, column[j - reach], n)
  look(p, column[j + reach], n)
  return Math.max(-0.12, above.rise / above.far)
}
/** How open to the sky each point is, 1 on flat stone and less in every hollow.
 * The normals are this long, and the shader takes its shade from them. */
function openness(sheet: Sheet, i: number, j: number, n: Point) {
  // Nobody sees the hollows out there.
  if (Math.abs(sheet[i]![j]![0]) > 9) return 1
  const open =
    1 -
    0.35 * covered(sheet, i, j, n, 1) -
    0.55 * covered(sheet, i, j, n, 3) -
    0.65 * covered(sheet, i, j, n, 8)
  return Math.min(1.1, Math.max(0.25, open))
}

function weave(sheet: Sheet, tri: Triangle, shadeOf: (p: Point, i: number, j: number) => number) {
  let last: Point[] = [],
    tones: number[] = []
  sheet.forEach((column, i) => {
    const shades = column.map((p, j) => shadeOf(p, i, j)),
      normals = column.map((_, j): Point => {
        const n = facing(sheet, i, j),
          k = openness(sheet, i, j, n)
        return [n[0] * k, n[1] * k, n[2] * k]
      })
    if (i)
      for (let j = 1; j < column.length; j++) {
        const before = sheet[i - 1]!,
          a = before[j - 1]!,
          b = column[j - 1]!,
          c = column[j]!,
          d = before[j]!
        tri(
          a,
          b,
          c,
          OVERHANG,
          [tones[j - 1]!, shades[j - 1]!, shades[j]!],
          last[j - 1]!,
          normals[j - 1]!,
          normals[j]!,
        )
        tri(a, c, d, OVERHANG, [tones[j - 1]!, shades[j]!, tones[j]!], last[j - 1]!, normals[j]!, last[j]!)
      }
    last = normals
    tones = shades
  })
}

/** Solid ground just inside a sheet. It never hangs over, since the height map
 * holds one height for each place. Between two of its points it runs straight,
 * so each lies behind the hollows on the way to the next ones. */
function core(sheet: Sheet, tri: Triangle, half: number) {
  const chosen: number[] = []
  for (const [i, column] of sheet.entries()) {
    const x = column[0]![0]
    if (Math.abs(x) <= half && (!chosen.length || x - sheet[chosen.at(-1)!]![0]![0] >= 0.085)) chosen.push(i)
  }
  let last: Point[] | undefined
  for (const [k, i] of chosen.entries()) {
    const from = chosen[k - 1] ?? i,
      to = chosen[k + 1] ?? i,
      column = sheet[i]!,
      end = column.length - 1,
      rows: Point[] = []
    let front = Infinity
    for (let j = 0; ; j = Math.min(end, j + 2)) {
      // The way inward, from a wider look than one cell.
      const p = column[j]!,
        low = Math.max(0, j - 2),
        high = Math.min(end, j + 2),
        d = column[low]!,
        u = column[high]!,
        l = sheet[from]![j]!,
        r = sheet[to]![j]!
      const ax = r[0] - l[0],
        ay = r[1] - l[1],
        az = r[2] - l[2],
        bx = u[0] - d[0],
        by = u[1] - d[1],
        bz = u[2] - d[2]
      let x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx
      const size = Math.sqrt(x * x + y * y + z * z) || 1
      x /= size
      y /= size
      z /= size
      let deep = 0
      for (let m = from; m <= to; m++)
        for (let q = low; q <= high; q++) {
          const o = sheet[m]![q]!
          deep = Math.max(deep, (p[0] - o[0]) * x + (p[1] - o[1]) * y + (p[2] - o[2]) * z)
        }
      // Drops and the shore of the pool lie against it down there, so it stays close.
      deep = Math.min(deep, p[1] < 1.2 ? 0.08 : 0.4) + 0.012
      const at = p[2] - z * deep
      // The foot is undercut, and nobody sees how far under the belly of the rock.
      if (p[1] > 0.12) front = Math.min(front, at)
      rows.push([p[0] - x * deep, p[1] - y * deep, Math.min(front, at)])
      if (j === end) break
    }
    if (last)
      for (let j = 1; j < rows.length; j++) {
        tri(last[j - 1]!, rows[j - 1]!, rows[j]!, 0, hidden)
        tri(last[j - 1]!, rows[j]!, last[j]!, 0, hidden)
      }
    last = rows
  }
}

/** How many rows a stretch gets, for a full, a light and a small picture. */
interface Detail {
  fine: number
  rows: number
}

/** The lower wall, both shoulders with the V between them, and the ground back
 * to the foot of the high wall. */
function frontSheet(s: Settings, form: GorgeForm, tri: Triangle, { fine, rows }: Detail) {
  const across = spread(-3.4, 2.1, 0.026 * fine, 110, 1 + 0.035 * fine, 3.5)
  const count = (n: number) => Math.max(4, Math.round(n * rows))
  const face = count(30),
    bank = count(38),
    back = count(46),
    deep = [-s.depth - 0.35, -1.4, -0.7, -0.36, -0.16, -0.05]
  const base = across.map(x => {
    const column: Point[] = [],
      put = (at: number, y: number, z: number) => {
        column.push([at + leaning(z), y, z])
      }
    const [step, stepZ] = form.slope(x, 0),
      line = form.shoulderZ(x)
    for (const y of deep) put(x, y, form.cliffZ(x, y))
    for (let j = 1; j <= face; j++)
      put(x, (step * j) / face, j === face ? stepZ : form.cliffZ(x, (step * j) / face))
    for (let j = 1; j <= bank; j++) {
      const [y, z] = form.slope(x, j / bank)
      put(x, y, z)
    }
    const end = form.wallLine(x) + 0.35
    for (let j = 1; j <= back; j++) {
      const z = line + (end - line) * (j / back) ** 1.35
      put(x, form.glen(x, z), z)
    }
    return column
  })
  const run = across.map(form.coveRun)
  const sheet = carve(base, (i, j, n) => {
    const p = base[i]![j]!,
      x = across[i]!
    // Behind the shoulders the ground turns away from the viewer, and so does the rock.
    return form.frontRelief(
      x,
      run[i]! + Math.max(0, form.shoulderZ(x) - p[2]),
      p[1],
      p[2],
      1 - smooth(0.3, 0.75, n[1]),
    )
  })
  for (const [i, column] of sheet.entries())
    for (const [j, p] of column.entries()) {
      // Flattening an overhang onto a sloping cut can turn its triangles
      // inside out. Preserve the original grid across the bearing and soften
      // the transition to displaced rock beyond the approach.
      if (s.bridgeModel !== 'None' && base[i]![j]![1] > 1.64) {
        const [x, y, z] = base[i]![j]!
        const cut =
          smooth(1.64, 1.94, y) *
          smooth(1.38, 0.76, Math.abs(x - crossing.x)) *
          smooth(0.92, 0.53, Math.abs(z - crossing.z))
        p[0] += cut * (x - p[0])
        p[2] += cut * (z - p[2])
      }
      p[1] = form.trailHeight(...p)
    }
  const line = deep.length + face + bank
  weave(sheet, tri, (p, i, j) =>
    code('front', j > line && p[1] < form.water.foot.y + 0.06 ? 1 : wetByLowerFall(across[i]!, p[1])),
  )
  core(sheet, tri, 0.75 * s.basin)
}

/** The high wall, its rim and the hill behind it. */
function wallSheet(s: Settings, form: GorgeForm, tri: Triangle, { fine, rows }: Detail) {
  const across = spread(-4.4, 2.9, 0.04 * fine, 110, 1 + 0.03 * fine, 3.5)
  // Below 1.9 the shoulders hide it from the viewer.
  const low = Math.max(5, Math.round(14 * rows)),
    high = Math.round(132 * rows),
    foot = 0.4,
    sight = 1.9
  const behind = [
    0.05, 0.12, 0.22, 0.34, 0.48, 0.64, 0.82, 1.02, 1.26, 1.55, 1.9, 2.3, 2.8, 3.4, 4.2, 5.2, 6.6, 8.6, 12,
    17, 24, 34, 48, 66, 90, 118,
  ]
  const base = across.map(x => {
    const rim = form.rim(x),
      column: Point[] = []
    for (let j = 0; j <= low + high; j++) {
      const y = j < low ? foot + (sight - foot) * (j / low) : sight + (rim - sight) * ((j - low) / high),
        z = form.wallAt(x, y)
      column.push([x + leaning(z), y, z])
    }
    const edge = column.at(-1)!
    for (const back of behind) {
      const z = edge[2] - back
      column.push([x + leaning(z), form.hill(x, back), z])
    }
    return column
  })
  const top = low + high,
    run = across.map(form.wallRun)
  // The edge itself is worn round, and the ground behind it is smooth.
  const sheet = carve(base, (i, j) =>
    j > top ? 0 : form.wallRelief(across[i]!, run[i]!, base[i]![j]![1]) * Math.min(1, (top - j + 1) / 5),
  )
  // The ground behind the rim counts as wet all over, and the shader lays the forest floor there.
  weave(sheet, tri, (p, i, j) => code('wall', j > top ? 1 : wetByUpperFall(across[i]!, p[1])))
  core(sheet, tri, 0.75 * s.basin)
}

/** The near side of the pool, its bed and the valley floor behind the viewer. */
function shoreSheet(form: GorgeForm, tri: Triangle, { fine }: Detail) {
  const across = spread(-4, 4, 0.13 * fine, 90, 1 + 0.06 * fine, 5),
    down: number[] = []
  for (let z = 1.6, step = 0.13 * fine; z < 90; ) {
    down.push(z)
    if (z > 10) step = Math.min(5, step * (1 + (z < 13 ? 0.07 : 0.14) * fine))
    z += step
  }
  // From the far edge toward the wall, so that the ground faces up.
  down.reverse()
  const sheet: Sheet = across.map(x => down.map((z): Point => [x, form.nearShore(x, z), z]))
  const flat: Triangle = (a, b, c, _m, shade, na, nb, nc) => tri(a, b, c, 0, shade, na, nb, nc)
  weave(sheet, flat, p => code('shore', smooth(0.09, 0.01, p[1])))
}

export function basaltGorgeMesh(s: Settings, tri: Triangle, preview = false, light = preview) {
  const form = gorgeForm(s),
    detail: Detail = preview
      ? { fine: 2.6, rows: 0.4 }
      : light
        ? { fine: 1.6, rows: 0.62 }
        : { fine: 1, rows: 1 }
  frontSheet(s, form, tri, detail)
  wallSheet(s, form, tri, detail)
  shoreSheet(form, tri, detail)
}
