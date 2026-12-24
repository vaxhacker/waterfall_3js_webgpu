import shader from './trunk.wgsl'
import bake from './trunk-bake.wgsl'
import type { Grove, RedwoodImage, RedwoodPart, Sight } from './parts'
import { buried, trunkAt, type Redwood } from './sites'

export const bark: RedwoodImage = {
  label: 'Redwood bark', shader: bake, size: [[768, 1536], [1536, 3072]], layers: 1,
  scratch: 'bakeBarkRough', draw: 'bakeBark', halve: 'bakePlain',
}

/** Cells along one side of a length of trunk, coarse to fine. */
const cells = [10, 24, 56, 120, 250] as const
/** The finest of them for previews, Low, High and Ultra. */
const finest = [1, 2, 4, 4] as const
/** Where one length of trunk ends and the next begins, in metres. */
const storeys = [5, 13, 27, 52, 200] as const
/** Half the bearing that is drawn when only the near side shows. */
const facing = 1.72

function* lengths(tree: Redwood) {
  const { length, radius } = tree
  for (let from = -buried(tree), i = 0; from < length; i++) {
    const to = Math.min(length, storeys[i]! * (.35 + .65 * Math.min(1, radius)))
    yield [from, to] as const
    from = to
  }
}

export const trunk: RedwoodPart = {
  shader,
  passes: { bark: { vertex: 'redTrunkVS', fragment: 'redTrunkFS', sun: 'redTrunkSun', rows: 2 } },
  create() {
    let wood: Grove['wood'] = []
    return {
      grow(grove) { wood = grove.wood },
      aim({ view, eye, pixels, level, sees }: Sight, draw) {
        const parts: { far: number; n: number; row: number[] }[] = []
        for (const [i, tree] of wood.entries()) {
          const { x, y, z, axis, radius } = tree
          const beside = Math.hypot(eye.x - x, eye.z - z)
          const round = view === 'sun' || view === 'around' || tree.wood === 'log'
          // Someone who stands inside the wood sees none of it.
          if (!round && beside < radius * .8 && eye.y < y + tree.length) continue
          for (const [from, to] of lengths(tree)) {
            const a = trunkAt(tree, from), b = trunkAt(tree, to)
            const wide = radius * (from < 2 ? 1.9 : 1.15)
            if (!sees((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.hypot((to - from) / 2 + .2, wide))) continue
            const nearest = Math.min(to, Math.max(from, (eye.y - y) / Math.max(.2, axis[1])))
            const far = Math.max(.4, Math.hypot(Math.max(.2, beside - radius), eye.y - y - nearest * axis[1]))
            const half = round ? Math.PI : facing
            // A cell covers about five pixels, or three on its narrow side.
            const want = Math.max(2 * half * radius, .55 * (to - from)) * pixels / far / 5
            const fine = view === 'sun' ? 2 : view === 'around' ? 1 : cells.findIndex((n) => n >= want)
            const n = cells[Math.min(finest[level]!, fine < 0 ? cells.length - 1 : fine)]!
            // Turn by whole cells, so that no corner slides over the bark.
            const step = 2 * half / n, turn = round ? 0 : Math.round(Math.atan2(eye.z - z, eye.x - x) / step) * step
            const end = Math.min(tree.length, to + .12)
            parts.push({ far, n, row: [i, from - .02, end, Math.max(2 * half * radius, end - from) / n, turn, half, n, 0] })
          }
        }
        parts.sort((a, b) => a.far - b.far)
        for (const { n, row } of parts) draw('bark', { grid: [n, n] }, row)
      },
    }
  },
}
