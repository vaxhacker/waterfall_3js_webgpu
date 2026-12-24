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

/** A sword fern or a mat of sorrel, drawn as one instance. */
interface Plant { x: number; y: number; z: number; size: number; row: readonly number[] }

/** Whatever grows on the ground: ferns in the shelter of the trunks and in groups between
 * them, sorrel in wide mats, and ferns that have seeded themselves on a log. */
function plantFloor({ s, wood, land }: Grove) {
  const ferns: Plant[] = [], mats: Plant[] = [], much = s.redwoodFerns
  const posts = wood.filter(({ wood: kind }) => kind === 'tree' || kind === 'stump')
  const free = (x: number, z: number) => posts.every((one) => Math.hypot(one.x - x, one.z - z) > 1.25 * one.radius)
  const fern = (x: number, y: number, z: number, size: number, seed: number) => ferns.push({ x, y, z, size, row: [x, y, z, seed] })
  for (const tree of wood) {
    const random = dice(Math.round(tree.seed * 1e6) + 5)
    if (tree.wood === 'log') {
      for (let h = .8 + random(); h < tree.length - .5; h += .7 + 1.7 * random()) {
        const at = trunkAt(tree, h), side = at.radius * .5 * (random() - .5), size = .35 + .35 * random(), seed = random()
        if (random() < .8 * much) fern(at.x - tree.axis[2] * side, at.y + .93 * at.radius, at.z + tree.axis[0] * side, size, seed)
      }
      continue
    }
    if (tree.wood !== 'tree') continue
    const giant = tree.radius > 1, out = tree.radius * (1 + .5 * s.redwoodFlare)
    // Every place is rolled, also those left empty, so that more ferns never move the first ones.
    const spots = Array.from({ length: giant ? 22 : 7 }, (_, i) => {
      const group = giant && i > 12, turn = 2 * Math.PI * random(), far = out + (group ? 2.5 + 5 * random() : .15 + 2.4 * random() ** 1.4)
      return { x: tree.x + Math.cos(turn) * far, z: tree.z + Math.sin(turn) * far, size: .75 + .65 * random(), seed: random(), mat: random() }
    })
    for (const [i, { x, z, size, seed, mat }] of spots.entries()) {
      const y = land(x, z)
      if (y < .04 || !free(x, z)) continue
      if (i < spots.length * much) fern(x, y - .03, z, size, seed)
      if (!giant || mat > .85 * much) continue
      // Sorrel keeps to gentle ground.
      const dx = land(x + .5, z) - land(x - .5, z), dz = land(x, z + .5) - land(x, z - .5)
      if (Math.hypot(dx, dz) < .9) mats.push({ x, y, z, size: 1 + .9 * seed, row: [x, y, z, mat, dx, dz] })
    }
  }
  return { ferns, mats }
}

export const floor: RedwoodPart = {
  shader,
  passes: {
    fern: { vertex: 'redFernVS', fragment: 'redFernFS', rows: 2 },
    sorrel: { vertex: 'redSorrelVS', fragment: 'redSorrelFS', rows: 3 },
    cut: { vertex: 'redCutVS', fragment: 'redCutFS', sun: 'redCutSun', rows: 1 },
    soil: { vertex: 'redSoilVS', fragment: 'redSoilFS', rows: 1, alone: true },
  },
  create() {
    let ferns: Plant[] = [], mats: Plant[] = []
    let wood: Grove['wood'] = [], soil = 0
    return {
      grow(grove) {
        wood = grove.wood
        soil = grove.soil
        const plants = plantFloor(grove)
        ferns = plants.ferns
        mats = plants.mats
      },
      aim({ view, eye, pixels, level, sees }, draw) {
        for (const [i, tree] of wood.entries()) {
          const ends = [...tree.wood === 'log' ? [0] : [], ...tree.broken || tree.wood === 'stump' ? [tree.length] : []]
          for (const h of ends) {
            const at = trunkAt(tree, h)
            if (sees(at.x, at.y, at.z, 3 * tree.radius)) draw('cut', { grid: [48, 12] }, [i, h, 48, 12])
          }
        }
        if (view === 'sun' || view === 'around') return
        if (soil) draw('soil', { grid: [96, 40] }, [96, 40, soil, 0])
        const near = (plants: readonly Plant[]) => plants
          .map((plant) => ({ ...plant, shown: pixels * plant.size / Math.max(.4, Math.hypot(plant.x - eye.x, plant.y - eye.y, plant.z - eye.z)) }))
          .filter(({ x, y, z, size, shown }) => shown > 7 && sees(x, y, z, 1.3 * size)).sort((a, b) => b.shown - a.shown)
        for (const { size, shown, row } of near(ferns)) {
          // Fronds, and pieces along one: fewer and simpler where they are small.
          const [fronds, pieces] = shown > 260 && level > 1 ? [19, 9] as const : shown > 70 ? [15, 5] as const : shown > 24 ? [11, 3] as const : [8, 2] as const
          draw('fern', { quads: 2 * fronds * pieces }, [...row, size, fronds, pieces, 1 / pixels])
        }
        if (level < 1) return
        for (const { size, shown, row } of near(mats)) {
          const leaves = shown > 500 && level > 1 ? 150 : shown > 160 ? 80 : shown > 40 ? 36 : 14
          draw('sorrel', { quads: leaves }, [...row, size, leaves, 1 / pixels, 0, 0, 0])
        }
      },
    }
  },
}
