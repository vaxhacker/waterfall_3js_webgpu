import shader from './foot.wgsl'
import type { Grove, RedwoodPart } from './parts'
import { dice, type Land, type Redwood } from './sites'

/** Points along the middle of one root. */
const knots = 5
interface Root { x: number; y: number; z: number; reach: number; row: number[] }

/** Bearings where the buttresses stand out, as `lobe` in foot.wgsl. */
function crests({ seed, folds }: Redwood) {
  const count = 180, out = Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * i / count, w = a + .17 * Math.sin(2 * a + seed * 17) + .1 * Math.sin(3 * a + seed * 41)
    return Math.abs(Math.sin(.5 * folds * w + seed * 9))
  })
  return out.flatMap((v, i) => v >= out.at(i - 1)! && v > out[(i + 1) % count]! ? [2 * Math.PI * i / count] : [])
}

/** Roots that carry the buttresses on over the ground, fork, and dive under the litter. */
function rootsOf(tree: Redwood, index: number, flare: number, land: Land, taken: (x: number, z: number) => boolean): Root[] {
  const { seed, radius, scar, hollow } = tree, random = dice(Math.round(seed * 1e6) + 31), list: Root[] = []
  const grow = (x: number, z: number, way: number, long: number, wide: number, forks: boolean) => {
    const points: number[][] = []
    let at = { x, z }, heading = way
    for (let j = 0; j < knots; j++) {
      const ground = land(at.x, at.z) - tree.y, last = points.at(-1)
      // Where the ground falls away or climbs, or a log lies, the root goes under.
      const steep = last && (Math.abs(ground - last[1]!) > .28 * long || taken(at.x, at.z))
      if (steep && j < 3) return
      points.push([at.x - tree.x, steep ? last[1]! - .5 : ground, at.z - tree.z, wide * (1 - .8 * (j / (knots - 1)) ** .7)])
      heading += (random() - .5) * .7
      at = { x: at.x + Math.cos(heading) * long / (knots - 1), z: at.z + Math.sin(heading) * long / (knots - 1) }
    }
    list.push({ x: tree.x, y: tree.y, z: tree.z, reach: Math.hypot(x - tree.x, z - tree.z) + long, row: [index, random(), long, +forks, ...points.flat()] })
    if (!forks || random() > .65) return
    const [px = 0, , pz = 0, width = 0] = points[1 + Math.floor(2 * random())]!
    grow(tree.x + px, tree.z + pz, way + (random() < .5 ? -1 : 1) * (.45 + .4 * random()), long * (.45 + .25 * random()), .8 * width, false)
  }
  for (const a of crests(tree)) {
    const strong = .72 + .28 * Math.sin(a + seed * 23) + .2 * Math.sin(2 * a + seed * 31), away = Math.abs(Math.atan2(Math.sin(a - scar), Math.cos(a - scar)))
    if (hollow && away < .3 + .4 * hollow || random() < .12) continue
    // The first point lies inside the flare.
    const start = radius * (1 + flare * (.13 + .46 * strong)) * .78
    grow(tree.x + Math.cos(a) * start, tree.z + Math.sin(a) * start, a, radius ** .6 * (1.2 + 1.6 * random()) * strong, radius ** .7 * (.20 + .08 * random()) * Math.sqrt(flare), true)
  }
  return list
}

export const foot: RedwoodPart = {
  shader,
  passes: { root: { vertex: 'redRootVS', fragment: 'redRootFS', sun: 'redRootSun', rows: 7 } },
  create() {
    let roots: Root[] = []
    return {
      grow({ s, wood, land }: Grove) {
        const logs = wood.filter((one) => one.wood === 'log')
        const taken = (x: number, z: number) => logs.some(({ x: fx, z: fz, axis: [ax, , az], length, radius }) => {
          const flat = Math.hypot(ax, az) || 1, along = ((x - fx) * ax + (z - fz) * az) / flat, beside = ((x - fx) * az - (z - fz) * ax) / flat
          return along > -1 && along < length * flat + 1 && Math.abs(beside) < radius + .5
        })
        roots = !s.redwoodFlare ? [] : wood.flatMap((tree, i) => tree.wood === 'tree' && tree.radius > .5 ? rootsOf(tree, i, s.redwoodFlare, land, taken) : [])
      },
      aim({ eye, pixels, level, sees }, draw) {
        for (const { x, y, z, reach, row } of roots) {
          const far = Math.max(.5, Math.hypot(x - eye.x, y - eye.y, z - eye.z) - reach), size = pixels * reach / far
          if (size < 14 || !sees(x, y, z, reach)) continue
          const mesh = level > 1 && size > 420 ? [16, 40] as const : size > 120 ? [10, 18] as const : [6, 8] as const
          draw('root', { grid: mesh }, [...row, ...mesh, 0, 0])
        }
      },
    }
  },
}
