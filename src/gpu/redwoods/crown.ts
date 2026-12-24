import shader from './crown.wgsl'
import bake from './crown-bake.wgsl'
import type { Settings } from '../../sim/settings'
import type { Grove, RedwoodImage, RedwoodPart } from './parts'
import { dice, trunkAt, type Land, type Redwood } from './sites'

export const leaves: RedwoodImage = {
  label: 'Redwood sprays', shader: bake, size: [[256, 512], [512, 1024]], layers: 2, draw: 'bakeSprays', halve: 'bakeCut',
}

/** How much of a trunk still stands, and whether its top has snapped off. */
export function redwoodTop(chance: number, whole: boolean) {
  return !whole && chance < .28 ? { share: .62 + .7 * chance, broken: true } : { share: .985, broken: false }
}
/** Second tops and other trunks that rise from the standing ones. */
export function crownWood(_s: Settings, _standing: readonly Redwood[], _land: Land): Redwood[] {
  return []
}

interface Limb { x: number; y: number; z: number; long: number; row: number[] }
/** Stand-ins: single limbs with flat sprays, dead ones below the first living branches. */
export const crown: RedwoodPart = {
  shader,
  passes: {
    limb: { vertex: 'redLimbVS', fragment: 'redLimbFS', sun: 'redLimbSun', rows: 3 },
    spray: { vertex: 'redSprayVS', fragment: 'redSprayFS', sun: 'redSpraySun', sunCut: 'redSprayCut', rows: 3 },
  },
  create() {
    let limbs: Limb[] = []
    return {
      grow({ s, wood, sequoia }: Grove) {
        limbs = wood.flatMap((tree, i) => {
          if (tree.wood === 'stump' || tree.wood === 'log') return []
          const random = dice(Math.round(tree.seed * 1e6) + 77)
          const first = s.redwoodLimbs / 100, count = 34
          return Array.from({ length: count }, (_, k): Limb => {
            const up = Math.min(tree.length - .5, tree.height * (first * .55 + (1 - first * .55) * (k + random()) / count))
            const share = up / tree.height, dead = share < first
            const at = trunkAt(tree, up)
            const long = tree.height * (dead ? .012 + .02 * random() : (sequoia ? .13 : .085) * (1.15 - share) * (.7 + .6 * random()))
            const thick = Math.min(at.radius * .4, long * (dead ? .035 : .022))
            return { x: at.x, y: at.y, z: at.z, long: long + at.radius, row: [i, up, 2.39996 * k + random(), long,
              dead ? .1 : .05 + .5 * share, dead ? .1 : .45 - .3 * share, thick, random(), dead ? 0 : 1, sequoia ? 1.6 : 2.2] }
          })
        })
      },
      aim({ view, eye, pixels, level, sees }, draw) {
        const shown = limbs.filter(({ x, y, z, long }) => sees(x, y, z, long))
          .map((limb) => ({ limb, far: Math.hypot(limb.x - eye.x, limb.y - eye.y, limb.z - eye.z) })).sort((a, b) => a.far - b.far)
        for (const { limb: { long, row }, far } of shown) {
          const near = level > 1 && long * pixels / far > 160
          const mesh = near ? [7, 12] as const : [4, 5] as const
          draw('limb', { grid: mesh }, [...row, ...mesh])
          if (!row[8]) continue
          const quads = view === 'sun' || !near ? 10 : 22
          draw('spray', { quads }, [...row.slice(0, 8), quads, row[9]! * (near ? 1 : 1.5), 0, 0])
        }
      },
    }
  },
}
