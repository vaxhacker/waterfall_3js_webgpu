import {
  fieldOf,
  heightIn,
  standReach,
  type Field,
  type Gift,
} from '@waterfallsim/studio/graphics/christmas/heap'
import type { ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'

/** The skirt: a round cloth, `size` meters from the trunk to its edge, in rings, each ring with
 * the same columns. At a ring and a column it has a distance from the trunk, a
 * height, and how freely it can fold there. */
export interface Skirt {
  size: number
  columns: number
  rings: number
  out: Float32Array
  up: Float32Array
  loose: Float32Array
}
export const skirtColumns = 48,
  skirtRings = 10
/** Cloth over the ground, and the hole in its middle. */
export const lift = 0.012
export const holeOf = ({ trunk }: ChristmasTree) => 1.3 * trunk + 0.015
/** Height of the ring that holds the trunk. */
export const collarOf = ({ height }: ChristmasTree) => 0.05 + 0.02 * height

/** The ground around a tree, looked up once. */
export const groundOf = (tree: ChristmasTree) => {
  const reach = 1.6 * tree.radius + 0.5
  return fieldOf(reach, Math.max(0.05, reach / 40), tree.ground)
}

/** The highest of the ground close around each place. Between its samples a ledge is higher than it seems. */
export function crests({ side, heights, ...field }: Field): Field {
  const along = (list: Float32Array, step: number) =>
    list.map((y, k) => Math.max(y, list[k - step] ?? y, list[k + step] ?? y))
  return { ...field, side, heights: along(along(heights, 1), side) }
}
/** Lay the cloth from the trunk outward: flat over hollows, down over an edge, but
 * no farther than the foot of a rock, and tucked under where it would hang.
 * Without a decent rest there is none. */
export function laySkirt(tree: ChristmasTree, ground: Field, air: number): Skirt | undefined {
  const crest = crests(ground)
  for (const share of [0.92, 0.74, 0.58, 0.44]) {
    const skirt = spread(tree, Math.min(1.8, share * tree.radius), crest, air)
    if (skirt) return skirt
  }
}
function spread(tree: ChristmasTree, size: number, ground: Field, air: number): Skirt | undefined {
  const hole = holeOf(tree),
    stand = 0.6 * standReach(tree),
    collar = 0.55 * collarOf(tree),
    fine = 24,
    step = size / fine
  /** Under the cloth: the ground, and near the trunk the legs of the stand. */
  const under = (r: number, cos: number, sin: number) => {
    const y = heightIn(ground, r * cos, r * sin)
    return r < stand ? Math.max(y, collar * (1 - r / stand)) + lift : y + lift
  }
  const paths: { r: number; y: number }[][] = []
  for (let i = 0; i < skirtColumns; i++) {
    const a = (2 * Math.PI * i) / skirtColumns,
      cos = Math.cos(a),
      sin = Math.sin(a),
      path = [{ r: hole, y: Math.max(under(hole, cos, sin), collar) }]
    let hanging = 0
    for (let k = 0; k < fine; k++) {
      const { r, y } = path.at(-1)!
      let next: { r: number; y: number } | undefined
      for (let slope = -1.2; slope < 0.85 && !next; slope += 0.08) {
        const at = { r: r + step * Math.cos(slope), y: y + step * Math.sin(slope) }
        if (at.y >= under(at.r, cos, sin) && (y + at.y) / 2 >= under((r + at.r) / 2, cos, sin) - 0.4 * lift) {
          next = at
          hanging = slope < -0.55 ? hanging + step : 0
        }
      }
      if (!next || next.y < air || hanging > 0.08 + 0.06 * size) break
      path.push(next)
    }
    paths.push(path)
  }
  // The edge runs smoothly past a rock that stops it.
  const reach = paths.map(path => path.length - 1)
  for (let turn = 0; turn < 2; turn++)
    for (let i = 0; i < 2 * skirtColumns; i++)
      for (const side of [-1, 1]) {
        const k = i % skirtColumns,
          by = (k + side + skirtColumns) % skirtColumns
        reach[k] = Math.min(reach[k]!, reach[by]! + 1.6)
      }
  const mean = reach.reduce((sum, r) => sum + r, 0) / skirtColumns / fine
  if (mean < 0.56 || Math.min(...reach) < 0.16 * fine) return
  const many = skirtColumns * (skirtRings + 1),
    out = new Float32Array(many),
    up = new Float32Array(many),
    loose = new Float32Array(many).fill(1)
  for (const [i, path] of paths.entries())
    for (let j = 0; j <= skirtRings; j++) {
      const s = (reach[i]! * j) / skirtRings,
        k = Math.min(path.length - 2, Math.floor(s)),
        t = s - k
      out[j * skirtColumns + i] = path[k]!.r * (1 - t) + path[k + 1]!.r * t
      up[j * skirtColumns + i] = path[k]!.y * (1 - t) + path[k + 1]!.y * t
    }
  // Cloth is stiff across as well. It never sinks into the ground for that.
  for (let turn = 0; turn < 3; turn++)
    for (let j = 1; j <= skirtRings; j++) {
      const row = j * skirtColumns,
        was = up.slice(row, row + skirtColumns),
        far = out.slice(row, row + skirtColumns)
      for (let i = 0; i < skirtColumns; i++) {
        const a = (2 * Math.PI * i) / skirtColumns,
          before = (i + skirtColumns - 1) % skirtColumns,
          after = (i + 1) % skirtColumns
        out[row + i] = 0.5 * far[i]! + 0.25 * (far[before]! + far[after]!)
        up[row + i] = Math.max(
          under(out[row + i]!, Math.cos(a), Math.sin(a)),
          0.5 * was[i]! + 0.25 * (was[before]! + was[after]!),
        )
      }
    }
  return { size, columns: skirtColumns, rings: skirtRings, out, up, loose }
}

/** Height of the cloth at a place, or nothing beside it. */
export function skirtAt({ columns, rings, out, up }: Skirt, x: number, z: number) {
  const r = Math.hypot(x, z),
    turn = (Math.atan2(z, x) / (2 * Math.PI) + 1) * columns,
    i = Math.floor(turn) % columns,
    next = (i + 1) % columns,
    t = turn - Math.floor(turn)
  const across = (list: Float32Array, j: number) =>
    list[j * columns + i]! * (1 - t) + list[j * columns + next]! * t
  if (r < across(out, 0) || r > across(out, rings)) return
  let j = 1
  while (j < rings && across(out, j) < r) j++
  const a = across(out, j - 1),
    b = across(out, j),
    s = b > a ? (r - a) / (b - a) : 1
  return across(up, j - 1) * (1 - s) + across(up, j) * s
}

/** The ground with the skirt on it, where presents lie. */
export function floorOf(ground: Field, skirt: Skirt | undefined): Field {
  if (!skirt) return ground
  const far = Math.max(...skirt.out)
  return fieldOf(ground.reach, ground.step, (x, z) => {
    const y = heightIn(ground, x, z)
    return Math.hypot(x, z) > far ? y : Math.max(y, skirtAt(skirt, x, z) ?? y)
  })
}

/** Presents and the track press the folds flat. */
export function press(
  skirt: Skirt,
  gifts: readonly Gift[],
  track?: { radius: number; x: number; z: number; wide: number },
): Skirt {
  const { columns, out } = skirt,
    loose = skirt.loose.map((_, k) => {
      const a = (2 * Math.PI * (k % columns)) / columns,
        x = out[k]! * Math.cos(a),
        z = out[k]! * Math.sin(a)
      let free = track
        ? Math.min(
            1,
            Math.max(
              0,
              (Math.abs(Math.hypot(x - track.x, z - track.z) - track.radius) - 0.55 * track.wide) / 0.1,
            ),
          )
        : 1
      for (const { at, wide, deep, on } of gifts)
        if (on !== 'gift')
          free = Math.min(
            free,
            Math.max(0, (Math.hypot(x - at[0], z - at[2]) - 0.5 * Math.hypot(wide, deep)) / 0.12),
          )
      return free
    })
  return { ...skirt, loose }
}

/** One tile of the skirt, for the shader: 4 × 4 points around it, as distance and height, and the folds at its corners. */
export function skirtTiles({ columns, rings, out, up, loose }: Skirt) {
  const tiles: number[][] = [],
    row = (j: number) => Math.min(rings, Math.max(0, j))
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < columns; i++) {
      const points: number[] = []
      for (let b = -1; b < 3; b++)
        for (let a = -1; a < 3; a++) {
          const at = row(j + b) * columns + ((i + a + columns) % columns)
          points.push(out[at]!, up[at]!)
        }
      tiles.push([
        ...points,
        i,
        j,
        columns,
        rings,
        ...[
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ].map(([a, b]) => loose[(j + b!) * columns + ((i + a!) % columns)]!),
      ])
    }
  return tiles
}

export const tileCells = 3
/** Tiles of the ground around a tree for what lies on it: snow, needles and
 * shade. Each has its corner and step, then 6 × 6 heights in whole millimeters,
 * with the cover there as the fraction. Nothing covers a steep place. */
export function groundTiles(tree: ChristmasTree, floor: Field, air: number) {
  const reach = 1.45 * tree.radius + 0.15,
    step = Math.max(0.08, reach / 24),
    n = Math.ceil(reach / step / tileCells) * tileCells,
    tiles: number[][] = []
  const grid = fieldOf((n + 2) * step, step, (x, z) => heightIn(floor, x, z)),
    middle = (grid.side - 1) / 2
  const heightAt = (i: number, j: number) => grid.heights[(j + middle) * grid.side + i + middle]!
  const cover = (i: number, j: number) => {
    const y = heightAt(i, j),
      rise =
        Math.max(
          Math.abs(heightAt(i + 1, j) - y),
          Math.abs(heightAt(i - 1, j) - y),
          Math.abs(heightAt(i, j + 1) - y),
          Math.abs(heightAt(i, j - 1) - y),
        ) / step
    return y < air
      ? 0
      : Math.min(1, Math.max(0, 1.9 - 1.5 * rise)) *
          Math.min(1, Math.max(0, (reach - Math.hypot(i, j) * step) / (0.3 * reach)))
  }
  for (let j = -n; j < n; j += tileCells)
    for (let i = -n; i < n; i += tileCells) {
      const tile = [i * step, j * step, step, 0]
      let most = 0
      for (let b = -1; b <= tileCells + 1; b++)
        for (let a = -1; a <= tileCells + 1; a++) {
          const c = cover(i + a, j + b)
          if (a >= 0 && b >= 0 && a <= tileCells && b <= tileCells) most = Math.max(most, c)
          tile.push(Math.floor(1000 * heightAt(i + a, j + b)) + 0.9 * c)
        }
      if (most > 0) tiles.push(tile)
    }
  return tiles
}
