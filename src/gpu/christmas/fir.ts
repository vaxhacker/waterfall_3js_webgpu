import type { Settings } from '../../sim/settings'
import type { XmasPart } from './parts'
import { boughPoint, dice, type ChristmasTree, type Point3 } from './shape'
import shader from './fir.wgsl'

/** A twig with needles all around: from, length, along, seed. */
interface Twig { from: Point3; along: Point3; length: number; tier: number; seed: number }

function twigsOf(tree: ChristmasTree, full: number): Twig[] {
  const roll = dice(tree.seed + .5), twigs: Twig[] = []
  for (const bough of tree.boughs) {
    const many = Math.round((7 + 12 * full) * (.5 + .5 * bough.length / tree.radius)), cos = Math.cos(bough.azimuth), sin = Math.sin(bough.azimuth)
    for (let i = 0; i <= many; i++) {
      const t = .12 + .86 * i / many, from = boughPoint(bough, t), ahead = boughPoint(bough, Math.min(1.02, t + .04))
      const f = [ahead[0] - from[0], ahead[1] - from[1], ahead[2] - from[2]] as const, size = Math.hypot(...f) || 1
      for (const side of i === many ? [0] : [-1, 1]) {
        const open = side * (.75 + .3 * roll()), along: Point3 = [f[0] / size * .72 - open * sin, f[1] / size - .12 + .1 * roll(), f[2] / size * .72 + open * cos], l = Math.hypot(...along)
        twigs.push({ from, along: [along[0] / l, along[1] / l, along[2] / l], length: (.1 + .34 * bough.length * (1.12 - t)) * (.8 + .4 * roll()), tier: bough.tier, seed: roll() })
      }
    }
  }
  return twigs
}

export const fir: XmasPart = {
  shader,
  passes: {
    trunk: { vertex: 'xmasTrunkVS', fragment: 'xmasTrunkFS', sun: 'xmasTrunkSun', rows: 1 },
    twig: { vertex: 'xmasTwigVS', fragment: 'xmasTwigFS', sun: 'xmasTwigSun', rows: 3 },
  },
  grows: ['xmasFull'],
  create() {
    let grown = new Map<ChristmasTree, Twig[]>()
    return {
      grow(trees, s: Settings) { grown = new Map(trees.map((tree) => [tree, twigsOf(tree, s.xmasFull)])) },
      aim(tree, at, { view, pixels }, draw) {
        draw('trunk', { grid: [10, 12] }, [at, 0, 0, 0])
        const needles = view === 'sun' ? 12 : Math.min(72, Math.max(14, Math.round(pixels / 5)))
        for (const { from, along, length, tier, seed } of grown.get(tree) ?? [])
          draw('twig', { quads: needles }, [...from, length, ...along, at, seed, tier, needles, 0])
      },
    }
  },
}
