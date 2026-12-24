import shader from './foot.wgsl'
import type { Grove, RedwoodPart } from './parts'
import { dice } from './sites'

/** Stand-ins: roots that leave the flare and dive into the ground. */
export const foot: RedwoodPart = {
  shader,
  passes: { root: { vertex: 'redRootVS', fragment: 'redRootFS', sun: 'redRootSun', rows: 3 } },
  create() {
    let grove: Grove | undefined
    let roots: { x: number; y: number; z: number; long: number; row: number[] }[] = []
    return {
      grow(next) {
        grove = next
        roots = grove.wood.flatMap((tree, i) => {
          if (tree.wood !== 'tree' || !next.s.redwoodFlare) return []
          const random = dice(Math.round(tree.seed * 1e6) + 31)
          return Array.from({ length: tree.folds }, (_, k) => k).flatMap((k) => {
            const bearing = (k + .5 * random()) * 2 * Math.PI / tree.folds, long = tree.radius * (1 + 1.4 * random())
            const level = [0, 1, 2, 3, 4].map((j) => {
              const far = tree.radius * 1.3 + long * j / 4
              return next.land(tree.x + Math.cos(bearing) * far, tree.z + Math.sin(bearing) * far) - tree.y
            })
            // Not where the ground falls away.
            if (level.some((h, j) => j && Math.abs(h - level[j - 1]!) > .5)) return []
            return { x: tree.x, y: tree.y, z: tree.z, long: long + 2 * tree.radius,
              row: [i, bearing, long, tree.radius * (.10 + .08 * random()) * next.s.redwoodFlare, ...level, random()] }
          })
        })
      },
      aim({ level, sees }, draw) {
        const mesh = level > 1 ? [10, 14] as const : [6, 8] as const
        for (const { x, y, z, long, row } of roots) if (sees(x, y, z, long)) draw('root', { grid: mesh }, [...row, ...mesh])
      },
    }
  },
}
