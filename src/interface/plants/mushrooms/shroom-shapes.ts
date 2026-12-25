/**
 * Drawings of the kinds of mushroom for the row in SHROOMZ, seen from the
 * side and in the proportions of the mushrooms in the scene (botany.wgsl).
 */
import type { mushrooms } from '../../../simulation/objects/life'

export type MushroomKind = (typeof mushrooms)[number]
interface Outline {
  /** Half the width of the cap and its height over the rim, for u from rim to top. */
  cap: (u: number) => readonly [half: number, rise: number]
  stalk: number
  girth: number
}
export interface ShroomDrawing { cap: string; stem: string; x: number; size: number; kind: Single }
type Single = Exclude<MushroomKind, 'Mixed grove'>
type Domed = Exclude<Single, 'Chanterelle'>

const dome = (half: number, rise: number) => (u: number) => [half * Math.cos(u * Math.PI / 2), rise * Math.sin(u * Math.PI / 2)] as const
const outlines: Readonly<Record<Domed, Outline>> = {
  Prism: { cap: dome(.39, .24), stalk: .61, girth: .05 },
  Cubensis: { cap: (u) => [.38 * Math.cos(u * Math.PI / 2), .19 * Math.sin(u * Math.PI / 2) + .038 * u ** 5], stalk: .61, girth: .05 },
  'Liberty cap': { cap: (u) => [.176 * (1 - u) ** .65, .36 * u + .062 * u ** 6], stalk: .68, girth: .024 },
  'Fly agaric': { cap: dome(.47, .31), stalk: .61, girth: .085 },
  Inkcap: { cap: dome(.235, .42), stalk: .46, girth: .034 },
  Amethyst: { cap: dome(.36, .15), stalk: .41, girth: .04 },
}
/** A funnel with a wavy rim, which runs into its stem without an edge. */
const chanterelle = {
  cap: 'M-44 -61Q-31 -73 -17 -64Q0 -57 16 -65Q32 -73 44 -60Q20 -52 11 -32L-11 -32Q-20 -52 -44 -61Z',
  stem: 'M-6 0Q-7 -18 -11 -33L11 -33Q7 -18 6 0Z',
} as const
const point = (x: number, y: number) => `${(100 * x).toFixed(1)} ${(-100 * y).toFixed(1)}`

function draw(kind: Single, x = 0, size = 1): ShroomDrawing {
  if (kind === 'Chanterelle') return { kind, x: 100 * x, size, ...chanterelle }
  const { cap, stalk, girth } = outlines[kind], rows = 18, rim = stalk + .05
  const side = Array.from({ length: rows + 1 }, (_, i) => cap(i / rows))
  const right = side.map(([half, rise]) => point(half, rim + rise)), left = side.map(([half, rise]) => point(-half, rim + rise)).reverse()
  // The rim hangs a little below its ends, where the gills are.
  const under = `Q${point(0, rim - .07)} ${point(side[0]![0], rim + side[0]![1])}`
  const foot = 1.35 * girth
  return {
    kind, x: 100 * x, size, cap: `M${[...right, ...left].join('L')}${under}Z`,
    stem: `M${point(-foot, 0)}Q${point(-.7 * girth, stalk / 2)} ${point(-girth, rim + .02)}L${point(girth, rim + .02)}Q${point(.7 * girth, stalk / 2)} ${point(foot, 0)}Z`,
  }
}

/** One mushroom of its kind, or three kinds side by side for the mixed grove. */
export const shroomDrawings = (kind: MushroomKind): readonly ShroomDrawing[] =>
  kind === 'Mixed grove' ? [draw('Inkcap', -.29, .72), draw('Amethyst', .29, .7), draw('Fly agaric', 0, .8)] : [draw(kind)]
