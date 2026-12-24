import type { XmasLightColor } from '../../sim/christmas'
import type { Settings } from '../../sim/settings'
import type { XmasPart } from './parts'
import { skinAt, type ChristmasTree, type Point3 } from './shape'
import shader from './lights.wgsl'

type Color = readonly [number, number, number]
/** Bulbs of each string, in linear light. */
export const lampColors: Readonly<Record<XmasLightColor, readonly Color[]>> = {
  'Warm white': [[1, .56, .2]],
  'Classic colors': [[1, .09, .04], [.08, .8, .12], [.07, .2, 1], [1, .5, .05], [.9, .1, .75]],
  'Candle gold': [[1, .42, .09]],
  'Ice white': [[.62, .8, 1]],
  'Red and white': [[1, .06, .03], [1, .78, .55]],
}

/** Light that the trees throw on the scene: treeLamps in common.wgsl, two rows a tree. */
export function treeLampUniforms(s: Settings, trees: readonly ChristmasTree[], _beat: number) {
  const colors = lampColors[s.xmasLightColor], mean = [0, 1, 2].map((i) => colors.reduce((sum, color) => sum + color[i]!, 0) / colors.length)
  const power = s.xmasGlow * Math.sqrt(s.xmasLights / 380)
  return trees.flatMap(({ x, y, z, height, radius }) => power > 0
    ? [x, y + .12 * height, z, height * .7, ...mean.map((c) => c * power * .28 * height ** 1.2), .7 * radius] : [0, 0, 0, 0, 0, 0, 0, 0])
}

export const lights: XmasPart = {
  shader,
  passes: {
    bulb: { vertex: 'xmasBulbVS', fragment: 'xmasBulbFS', rows: 2 },
    halo: { vertex: 'xmasHaloVS', fragment: 'xmasHaloFS', rows: 2, blend: 'glow' },
  },
  grows: ['xmasLights', 'xmasLightColor'],
  rate: (s) => .2 + 1.3 * s.xmasTempo,
  look: (s, _time, beat) => {
    const colors = lampColors[s.xmasLightColor], mean = [0, 1, 2].map((i) => colors.reduce((sum, color) => sum + color[i]!, 0) / colors.length)
    return [s.xmasLights ? s.xmasGlow : 0, s.xmasBulb, ['Steady', 'Twinkle', 'Breathe', 'Chase'].indexOf(s.xmasLightShow), beat,
      ...mean, 0, ...[0, 1, 2, 3, 4].flatMap((i) => [...colors[i % colors.length]!, 0])]
  },
  create() {
    let grown = new Map<ChristmasTree, { at: Point3; color: number; order: number }[]>()
    return {
      grow(trees, s) {
        const many = Math.round(s.xmasLights), colors = lampColors[s.xmasLightColor].length
        grown = new Map(trees.map((tree) => [tree, Array.from({ length: many }, (_, i) => {
          const t = (i + .5) / many, h = 1 - Math.sqrt(1 - t * .995), y = tree.skirt * 1.1 + h * (tree.height * .97 - tree.skirt * 1.1), turn = 2 * Math.PI * 15 * h * 1.1 + tree.seed * 6
          const r = skinAt(tree, y, turn) * .97
          return { at: [r * Math.cos(turn), y, r * Math.sin(turn)] as const, color: i % colors, order: i }
        })]))
      },
      aim(tree, at, { view }, draw) {
        if (view === 'sun') return
        for (const { at: p, color, order } of grown.get(tree) ?? []) {
          const row = [...p, at, color, order, 0, 0]
          draw('bulb', { grid: [6, 4] }, row)
          if (view === 'camera') draw('halo', { quads: 1 }, row)
        }
      },
    }
  },
}
