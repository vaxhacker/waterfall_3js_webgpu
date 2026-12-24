import shader from './floor.wgsl'
import bake from './floor-bake.wgsl'
import type { Settings } from '../../sim/settings'
import type { Grove, RedwoodImage, RedwoodPart } from './parts'
import { dice, trunkAt, type Land, type Redwood } from './sites'

export const floorLeaves: RedwoodImage = {
  label: 'Redwood floor', shader: bake, size: [[128, 512], [256, 1024]], layers: 2, draw: 'bakeFloor', halve: 'bakeCut',
}

/** The fallen log, and stumps with their rings of young trees. */
export function fallenWood(s: Settings, standing: readonly Redwood[], land: Land): Redwood[] {
  if (s.redwoodLog === 'None' || !standing.length) return []
  const radius = .36 * s.redwoodGirth * .5 + .35
  // A stand-in: one log from the right bank into the pool, or over the falls.
  const [from, to] = s.redwoodLog === 'Bridge'
    ? [[6.4, land(6.4, -5.2) + radius * .8, -5.2], [-8.6, land(-8.6, -4.4) + radius * .8, -4.4]] as const
    : [[8.6, land(8.6, 7.4) + radius * .7, 7.4], [.8, -.35, 3.2]] as const
  const span = [to[0] - from[0], to[1] - from[1], to[2] - from[2]] as const, length = Math.hypot(...span)
  return [{ wood: 'log', x: from[0], y: from[1], z: from[2], axis: [span[0] / length, span[1] / length, span[2] / length],
    radius, length, height: length * 3.2, broken: true, seed: .37, folds: 5, scar: 0, hollow: 0, bend: .1, ground: Array(8).fill(0) }]
}

interface Plant { x: number; y: number; z: number; tall: number; row: number[] }
export const floor: RedwoodPart = {
  shader,
  passes: {
    fern: { vertex: 'redFernVS', fragment: 'redFernFS', rows: 2 },
    cut: { vertex: 'redCutVS', fragment: 'redCutFS', sun: 'redCutSun', rows: 1 },
    soil: { vertex: 'redSoilVS', fragment: 'redSoilFS', rows: 1, alone: true },
  },
  create() {
    let plants: Plant[] = []
    let wood: Grove['wood'] = [], soil = 0
    return {
      grow(grove) {
        ({ wood, soil } = grove)
        // Stand-ins: ferns around the foot of each tree.
        plants = wood.flatMap((tree) => {
          if (tree.wood !== 'tree') return []
          const random = dice(Math.round(tree.seed * 1e6) + 5)
          return Array.from({ length: Math.round(14 * grove.s.redwoodFerns) }, () => {
            const turn = 2 * Math.PI * random(), far = tree.radius * 1.7 + 2.2 * random()
            const x = tree.x + Math.cos(turn) * far, z = tree.z + Math.sin(turn) * far, y = grove.land(x, z) - .03
            return y < .02 ? [] : Array.from({ length: 11 }, (_, k): Plant => {
              const tall = .8 + .5 * random()
              return { x, y, z, tall, row: [x, y, z, random(), k * .571 + .4 * random(), tall, 0, .8 + .7 * random()] }
            })
          }).flat()
        })
      },
      aim({ view, eye, pixels, sees }, draw) {
        for (const [i, tree] of wood.entries()) {
          const ends = [...tree.wood === 'log' ? [0] : [], ...tree.broken || tree.wood === 'stump' ? [tree.length] : []]
          for (const h of ends) {
            const at = trunkAt(tree, h)
            if (sees(at.x, at.y, at.z, 3 * tree.radius)) draw('cut', { grid: [48, 12] }, [i, h, 48, 12])
          }
        }
        if (view === 'sun' || view === 'around') return
        if (soil) draw('soil', { grid: [96, 40] }, [96, 40, soil, 0])
        for (const { x, y, z, tall, row } of plants)
          if (pixels * tall / Math.hypot(x - eye.x, y - eye.y, z - eye.z) > 6 && sees(x, y, z, tall)) draw('fern', { grid: [2, 6] }, row)
      },
    }
  },
}
