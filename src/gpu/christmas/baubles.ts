import type { XmasTheme } from '../../sim/christmas'
import type { XmasPart } from './parts'
import { hooks, type ChristmasTree, type Hook } from './shape'
import shader from './baubles.wgsl'

export type Color = readonly [number, number, number]
/** The colors of a theme in linear light: the first is the most common. Garlands,
 * ribbons and wrapping paper take theirs from here too. */
export const themeColors: Readonly<Record<XmasTheme, readonly [Color, Color, Color, Color]>> = {
  'Red and gold': [[.55, .012, .015], [.83, .5, .13], [.3, .008, .02], [.9, .82, .66]],
  'Silver and blue': [[.72, .76, .82], [.02, .09, .42], [.2, .45, .75], [.93, .95, .97]],
  Nordic: [[.6, .02, .02], [.92, .9, .86], [.62, .42, .2], [.25, .28, .26]],
  Jewels: [[.02, .3, .13], [.28, .02, .35], [.02, .12, .5], [.85, .48, .1]],
  Candy: [[.95, .22, .42], [.3, .8, .75], [.95, .92, .9], [.98, .62, .2]],
  Woodland: [[.45, .16, .05], [.2, .25, .09], [.8, .62, .38], [.35, .04, .03]],
}

export const baubles: XmasPart = {
  shader,
  passes: { glass: { vertex: 'xmasGlassVS', fragment: 'xmasGlassFS', sun: 'xmasGlassSun', rows: 3 } },
  grows: ['xmasBaubles', 'xmasBaubleSize', 'xmasFigures', 'xmasShine', 'xmasTheme'],
  create() {
    let grown = new Map<ChristmasTree, { hook: Hook; size: number; color: Color; rough: number }[]>()
    return {
      grow(trees, s) {
        grown = new Map(trees.map((tree) => [tree, hooks(tree, .11, Math.round(s.xmasBaubles)).map((hook, i) => ({
          hook, size: (.022 + .008 * tree.height) * s.xmasBaubleSize * (.7 + .5 * hook.dice) * (1.15 - .5 * hook.bough.tier),
          color: themeColors[s.xmasTheme][[0, 1, 0, 2, 1, 3][i % 6]!]!, rough: (i * .618) % 1 < s.xmasShine ? .05 : .42,
        }))]))
      },
      aim(tree, at, { view, pixels }, draw) {
        for (const { hook, size, color, rough } of grown.get(tree) ?? []) {
          const fine = view === 'sun' || pixels * size < 9 ? 10 : pixels * size < 40 ? 20 : 40
          draw('glass', { grid: [fine, fine / 2] }, [hook.at[0], hook.at[1] - 1.35 * size, hook.at[2], size, ...color, at, rough, hook.dice, fine, 0])
        }
      },
    }
  },
}
