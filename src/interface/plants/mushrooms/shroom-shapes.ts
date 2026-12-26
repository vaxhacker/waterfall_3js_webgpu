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
export interface ShroomDrawing { cap: string; stem: string; detail?: string; x: number; size: number; kind: Single }
type Single = Exclude<MushroomKind, 'Mixed grove'>
type Domed = Exclude<Single, 'Chanterelle' | 'Morel' | 'Liberty cap' | 'Cubensis' | 'Fly agaric'>

const dome = (half: number, rise: number) => (u: number) => [half * Math.cos(u * Math.PI / 2), rise * Math.sin(u * Math.PI / 2)] as const
const outlines: Readonly<Record<Domed, Outline>> = {
  Prism: { cap: dome(.36, .18), stalk: .60, girth: .043 },
  Inkcap: { cap: dome(.197, .41), stalk: .44, girth: .026 },
  Amethyst: { cap: dome(.226, .10), stalk: .48, girth: .039 },
}
/** A funnel with a wavy rim, which runs into its stem without an edge. */
const chanterelle = {
  cap: 'M-44 -61Q-31 -73 -17 -64Q0 -57 16 -65Q32 -73 44 -60Q20 -52 11 -32L-11 -32Q-20 -52 -44 -61Z',
  stem: 'M-6 0Q-7 -18 -11 -33L11 -33Q7 -18 6 0Z',
} as const
// Keep the short collar, curved bell and pitted cap readable at picker size.
const silhouettes = {
  Chanterelle: chanterelle,
  'Fly agaric': {
    cap: 'M-42 -63C-42 -77 -21 -89 0 -89S42 -77 42 -63Q0 -57 -42 -63Z',
    stem: 'M-14 0C-14 -17 -6 -17 -6 -41L-13 -42L-7 -51L-7 -65L7 -65L7 -51L13 -42L6 -41C6 -17 14 -17 14 0Z',
    detail: 'M-28 -72h.3M-15 -80h.3M-6 -70h.3M5 -83h.3M15 -74h.3M30 -70h.3',
  },
  Cubensis: {
    cap: 'M-34 -67C-34 -82 -15 -81 -6 -88Q0 -93 6 -88C14 -81 34 -82 34 -67Q2 -62 -34 -67Z',
    stem: 'M-7 0Q-9 -21 -4 -47L-10 -56L-4 -55L-4 -69L4 -69L4 -55L11 -56L5 -47Q0 -21 7 0Z',
    detail: 'M-29 -68Q0 -64 29 -68',
  },
  'Liberty cap': {
    cap: 'M-16 -72C-20 -86 -9 -97 -4 -101Q0 -112 4 -101C10 -96 20 -85 16 -73Q0 -68 -16 -72Z',
    stem: 'M-5 0C3 -29 -10 -44 -2 -74L3 -74C-4 -45 9 -34 1 0Z',
    detail: 'M-11 -74L-10 -82M-5 -73L-4 -86M2 -73L2 -83M9 -74L8 -84',
  },
  Morel: {
    cap: 'M-13 -33C-30 -39 -20 -60 -17 -69C-12 -86 -7 -96 1 -94C13 -94 18 -68 22 -55Q25 -31 10 -32Q0 -29 -13 -33Z',
    stem: 'M-13 0Q-8 -18 -10 -36H10Q8 -17 13 0Z',
    detail: 'M-10 -36L-13 -51L-5 -60L-8 -72L0 -86L6 -76L3 -65L11 -54L7 -42L-1 -37L-4 -53L-13 -51M-4 -53L3 -65M-15 -65L-8 -72M6 -76L14 -68M11 -54L19 -57M7 -42L16 -40',
  },
} as const
const point = (x: number, y: number) => `${(100 * x).toFixed(1)} ${(-100 * y).toFixed(1)}`

function draw(kind: Single, x = 0, size = 1): ShroomDrawing {
  if (kind === 'Chanterelle' || kind === 'Cubensis' || kind === 'Liberty cap' || kind === 'Morel' || kind === 'Fly agaric')
    return { kind, x: 100 * x, size, ...silhouettes[kind] }
  const { cap, stalk, girth } = outlines[kind], rows = 18, rim = stalk + .05
  const side = Array.from({ length: rows + 1 }, (_, i) => cap(i / rows))
  const right = side.map(([half, rise]) => point(half, rim + rise)), left = side.map(([half, rise]) => point(-half, rim + rise)).reverse()
  // The rim hangs a little below its ends, where the gills are.
  const under = `Q${point(0, rim - .07)} ${right[0]}`
  const foot = 1.35 * girth
  return {
    kind, x: 100 * x, size, cap: `M${[...right, ...left].join('L')}${under}Z`,
    stem: `M${point(-foot, 0)}Q${point(-.7 * girth, stalk / 2)} ${point(-girth, rim + .02)}L${point(girth, rim + .02)}Q${point(.7 * girth, stalk / 2)} ${point(foot, 0)}Z`,
  }
}

/** One mushroom of its kind, or three kinds side by side for the mixed grove. */
export const shroomDrawings = (kind: MushroomKind): readonly ShroomDrawing[] =>
  kind === 'Mixed grove' ? [draw('Inkcap', -.29, .72), draw('Amethyst', .29, .7), draw('Fly agaric', 0, .8)] : [draw(kind)]
