import shader from './trunk.wgsl'
import bake from './trunk-bake.wgsl'
import type { Grove, RedwoodImage, RedwoodPart, Sight } from './parts'
import { buried, trunkAt, type Redwood } from './sites'

export const bark: RedwoodImage = {
  label: 'Redwood bark', shader: bake, size: [[768, 1536], [1536, 3072]], layers: 3,
  scratch: 'bakeBarkRough', draw: 'bakeBark', halve: 'bakePlain',
}

/** Cells along one side of a patch of bark, without its skirt, for small and for ordinary patches. */
const small = 8, cells = 20
/** Bark runs upright, so cells are taller than wide, the more so from afar. The same as redTall in trunk.wgsl. */
const tallness = (far: number) => Math.min(10, Math.max(2, .25 * far))
/** Pixels between two corners for previews, Low, High and Ultra. */
const apart = [12, 10, 5.5, 4.5] as const
/** Metres between two corners in the sun's depth map and in the small pictures all around. */
const still = { sun: .4, around: .9 } as const
/** Corners stand closer along the outline of a trunk, by the cosine at which it is seen. The same as redEdge in trunk.wgsl. */
const edging = (facing: number) => { const s = Math.min(1, Math.max(0, (facing - .12) / .38)); return .4 + .6 * s * s * (3 - 2 * s) }
/** Loose slabs, strips and fibres: how far away they show, the size of one patch of them and how many it holds. */
const loose = [{ reach: 26, wide: 2.4, count: 24 }, { reach: 12, wide: .6, count: 5 }, { reach: 2.6, wide: .3, count: 80 }] as const

/** One patch: bearings and heights it runs between. */
interface Patch { a0: number; a1: number; h0: number; h1: number; far: number; seen: boolean; facing: number }

/** The frame of a trunk: where bearings 0 and 90 degrees point, as redFrame in shape.wgsl. */
function bearings({ axis: [ax, ay, az] }: Redwood) {
  const upright = Math.abs(ay) >= .7, dot = upright ? ax : ay
  const x = [(upright ? 1 : 0) - ax * dot, (upright ? 0 : 1) - ay * dot, -az * dot], norm = Math.hypot(...x)
  const [ux, uy, uz] = x.map((v) => v / norm) as [number, number, number]
  return [ux, uy, uz, uy * az - uz * ay, uz * ax - ux * az, ux * ay - uy * ax] as const
}

export const trunk: RedwoodPart = {
  shader,
  passes: {
    bark: { vertex: 'redTrunkVS', fragment: 'redTrunkFS', sun: 'redTrunkSun', rows: 2 },
    loose: { vertex: 'redLooseVS', fragment: 'redLooseFS', rows: 2, cut: true },
  },
  create() {
    let wood: Grove['wood'] = []
    return {
      grow(grove) { wood = grove.wood },
      aim({ view, eye, pixels, level, sees }: Sight, draw) {
        const parts: { far: number; cells: number; row: number[] }[] = []
        const tatters: { far: number; count: number; row: number[] }[] = []
        const fixed = view === 'sun' || view === 'around' ? still[view] : 0
        const each = fixed ? 0 : apart[level]! / pixels
        for (const [i, tree] of wood.entries()) {
          const { radius, length } = tree
          const [ux, uy, uz, vx, vy, vz] = bearings(tree)
          // How far the flare, the burls and the bark reach beyond the plain taper.
          const swell = (h: number) => h < 1.5 * radius ? .95 : .4
          const look = (a0: number, a1: number, h0: number, h1: number): Patch => {
            const a = (a0 + a1) / 2, h = (h0 + h1) / 2, middle = trunkAt(tree, h), r = middle.radius
            const c = Math.cos(a), s = Math.sin(a), nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s
            const more = swell(h0) * radius, half = (a1 - a0) / 2
            const reach = Math.hypot(Math.min(half, 1.6) * (r + more), (h1 - h0) / 2) + more
            const x = middle.x + nx * r, y = middle.y + ny * r, z = middle.z + nz * r
            const dx = eye.x - x, dy = eye.y - y, dz = eye.z - z, away = Math.hypot(dx, dy, dz)
            let seen = sees(x, y, z, reach)
            // Inside the burnt hollow the walls face every way.
            const burnt = tree.hollow > 0 && h0 < 1.9 * radius && Math.cos(a - tree.scar) > Math.cos(Math.min(Math.PI, half + .75))
            // The far side of the trunk. Ridges and folds may show a little past its edge.
            if (seen && !fixed && half < 1 && !burnt) {
              const slack = Math.sin(Math.min(1.5, half + (h0 < 1.5 * radius ? .75 : .42)))
              seen = nx * dx + ny * dy + nz * dz > -slack * away - r * (1 - Math.cos(half))
            }
            // The least cosine at which any of it can be seen: the flare leans up to .15 more.
            const facing = Math.max(0, Math.abs(nx * dx + ny * dy + nz * dz) / Math.max(.01, away) - half - .15)
            return { a0, a1, h0, h1, far: Math.max(.3, away - reach), seen, facing }
          }
          const visit = (a0: number, a1: number, h0: number, h1: number, depth: number) => {
            const patch = look(a0, a1, h0, h1)
            if (!patch.seen) return
            const wide = (a1 - a0) * (trunkAt(tree, h0).radius + (h0 < radius ? .35 * radius : 0)), tall = (h1 - h0) / (fixed ? 4 : tallness(patch.far))
            const cell = Math.max(fixed, each * patch.far * edging(patch.facing))
            if (Math.max(wide, tall) > cells * cell && depth < 16) {
              if (wide > tall) {
                const a = (a0 + a1) / 2
                visit(a0, a, h0, h1, depth + 1)
                visit(a, a1, h0, h1, depth + 1)
              } else {
                const h = (h0 + h1) / 2
                visit(a0, a1, h0, h, depth + 1)
                visit(a0, a1, h, h1, depth + 1)
              }
            } else {
              const n = Math.max(wide, tall) > small * cell ? cells : small
              parts.push({ far: patch.far, cells: n, row: [i, h0, h1, fixed, a0, a1, n, each] })
            }
          }
          for (let quarter = 0; quarter < 4; quarter++) visit(quarter * Math.PI / 2, (quarter + 1) * Math.PI / 2, -buried(tree), length, 0)
          if (view !== 'camera' || level < 2 || tree.wood !== 'tree') continue
          // The slabs, strips and fibres that have come loose. Their patches stay where
          // they are, however the bark is divided.
          for (const [kind, { reach, wide, count }] of loose.entries()) {
            // The bark of a sequoia crumbles, it does not peel.
            if (tree.column && kind < 2) continue
            const around = Math.max(4, Math.round(2 * Math.PI * radius / wide)), da = 2 * Math.PI / around
            const start = trunkAt(tree, 0), beside = Math.hypot(eye.x - start.x, eye.z - start.z) - 2 * radius
            if (beside > reach) continue
            const middle = (eye.y - tree.y) / Math.max(.2, tree.axis[1]), rows = Math.floor(length / wide)
            for (let y = Math.max(0, Math.floor((middle - reach) / wide)); y <= Math.min(rows, (middle + reach) / wide); y++) for (let x = 0; x < around; x++) {
              const { seen, far } = look(x * da, (x + 1) * da, y * wide, (y + 1) * wide)
              if (seen && far < reach) tatters.push({ far, count, row: [i, x * da, y * wide, 1 + (131 * y + 7 * x + 53 * kind) % 997, da, wide, 1 / pixels, kind] })
            }
          }
        }
        parts.sort((a, b) => a.far - b.far)
        for (const { cells, row } of parts) draw('bark', { grid: [cells + 2, cells + 2] }, row)
        tatters.sort((a, b) => a.far - b.far)
        for (const { count, row } of tatters) draw('loose', { quads: 3 * count }, row)
      },
    }
  },
}
