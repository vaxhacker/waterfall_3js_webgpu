import type { XmasTheme } from '@waterfallsim/studio/scene/christmas'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Mesh, XmasPart } from '@waterfallsim/studio/graphics/christmas/parts'
import {
  dice,
  hooks,
  skinAt,
  type ChristmasTree,
  type Hook,
  type Point3,
} from '@waterfallsim/studio/graphics/christmas/shape'
import { drawings } from '@waterfallsim/studio/graphics/christmas/passes'

export type Color = readonly [number, number, number]
/** The colors of a theme in linear light: the first is the most common. Garlands,
 * ribbons and wrapping paper take theirs from here too. */
export const themeColors: Readonly<Record<XmasTheme, readonly [Color, Color, Color, Color]>> = {
  'Red and gold': [
    [0.72, 0.008, 0.014],
    [1, 0.69, 0.3],
    [0.3, 0.003, 0.02],
    [0.97, 0.86, 0.68],
  ],
  'Silver and blue': [
    [0.84, 0.88, 0.94],
    [0.03, 0.13, 0.74],
    [0.3, 0.62, 0.95],
    [0.95, 0.97, 1],
  ],
  Nordic: [
    [0.7, 0.012, 0.012],
    [0.95, 0.92, 0.86],
    [0.86, 0.56, 0.25],
    [0.34, 0.52, 0.36],
  ],
  Jewels: [
    [0.012, 0.48, 0.17],
    [0.46, 0.03, 0.6],
    [0.02, 0.16, 0.85],
    [1, 0.56, 0.14],
  ],
  Candy: [
    [1, 0.26, 0.48],
    [0.36, 0.95, 0.78],
    [0.97, 0.94, 0.91],
    [1, 0.6, 0.27],
  ],
  Woodland: [
    [0.82, 0.32, 0.09],
    [0.42, 0.5, 0.13],
    [0.9, 0.76, 0.54],
    [0.52, 0.035, 0.025],
  ],
}

/** In the order of the XMAS_ numbers in baubles.wgsl, with the length from the loop
 * down and the width to either side, in sizes. */
const figures = {
  cane: [2.05, 0.55],
  bell: [1.6, 0.88],
  star: [1.85, 1],
  rods: [2.05, 1],
  icicle: [2.4, 0.22],
  cone: [2.05, 0.6],
  heart: [1.95, 0.96],
  cookie: [2, 0.9],
  acorn: [1.72, 0.68],
  mushroom: [1.72, 0.86],
  sweet: [1, 1.08],
} as const satisfies Record<string, readonly [length: number, wide: number]>
type FigureName = keyof typeof figures
const figureNames = Object.keys(figures) as FigureName[]
/** What a figure is made of: the numbers that xmasFigureFS knows. */
const metal = 0,
  lacquer = 1,
  wood = 2,
  felt = 3
/** `tips`: points of a star, or 1 for a snowflake of rods. */
interface Figure {
  name: FigureName
  paint: Color
  accent: Color
  made: number
  tips?: number
}

const gold: Color = [1, 0.7, 0.32],
  silver: Color = [0.82, 0.86, 0.92],
  white: Color = [0.88, 0.87, 0.84],
  twine: Color = [0.4, 0.27, 0.13],
  dough: Color = [0.5, 0.21, 0.065]
/** The small ornaments of a theme, and the metal of its caps and hooks. */
const dressed: Readonly<Record<XmasTheme, { cap: Color; figures: readonly Figure[] }>> = {
  'Red and gold': {
    cap: gold,
    figures: [
      { name: 'cane', paint: white, accent: [0.62, 0.008, 0.012], made: lacquer },
      { name: 'star', paint: gold, accent: gold, made: metal, tips: 5 },
      { name: 'bell', paint: gold, accent: [0.6, 0.01, 0.012], made: metal },
      { name: 'cookie', paint: dough, accent: white, made: felt },
      { name: 'icicle', paint: [1, 0.95, 0.86], accent: gold, made: lacquer },
    ],
  },
  'Silver and blue': {
    cap: silver,
    figures: [
      { name: 'icicle', paint: [0.9, 0.97, 1], accent: silver, made: lacquer },
      { name: 'rods', paint: [0.8, 0.88, 1], accent: silver, made: lacquer, tips: 1 },
      { name: 'star', paint: silver, accent: silver, made: metal, tips: 8 },
      { name: 'bell', paint: silver, accent: [0.03, 0.1, 0.5], made: metal },
    ],
  },
  Nordic: {
    cap: twine,
    figures: [
      { name: 'rods', paint: [0.86, 0.5, 0.16], accent: [0.55, 0.01, 0.01], made: wood },
      { name: 'heart', paint: [0.55, 0.012, 0.012], accent: white, made: felt },
      { name: 'star', paint: [0.66, 0.36, 0.13], accent: twine, made: wood, tips: 5 },
      { name: 'rods', paint: [0.92, 0.62, 0.28], accent: [0.55, 0.01, 0.01], made: wood },
      { name: 'heart', paint: [0.64, 0.35, 0.13], accent: [0.8, 0.74, 0.62], made: wood },
      { name: 'cone', paint: [0.26, 0.13, 0.06], accent: [0.72, 0.66, 0.56], made: wood },
    ],
  },
  Jewels: {
    cap: gold,
    figures: [
      { name: 'star', paint: gold, accent: gold, made: metal, tips: 8 },
      { name: 'icicle', paint: [1, 0.93, 0.82], accent: gold, made: lacquer },
      { name: 'bell', paint: gold, accent: [0.3, 0.02, 0.42], made: metal },
      { name: 'cone', paint: gold, accent: [1, 0.85, 0.5], made: metal },
      { name: 'mushroom', paint: [0.6, 0.006, 0.02], accent: [0.9, 0.82, 0.66], made: lacquer },
    ],
  },
  Candy: {
    cap: silver,
    figures: [
      { name: 'cane', paint: white, accent: [0.7, 0.01, 0.03], made: lacquer },
      { name: 'sweet', paint: [0.95, 0.2, 0.4], accent: white, made: lacquer },
      { name: 'cookie', paint: dough, accent: white, made: felt },
      { name: 'cane', paint: white, accent: [0.05, 0.5, 0.4], made: lacquer },
      { name: 'sweet', paint: [0.14, 0.68, 0.58], accent: white, made: lacquer },
      { name: 'heart', paint: [0.95, 0.16, 0.36], accent: white, made: lacquer },
    ],
  },
  Woodland: {
    cap: twine,
    figures: [
      { name: 'cone', paint: [0.25, 0.12, 0.05], accent: [0.66, 0.55, 0.4], made: wood },
      { name: 'acorn', paint: [0.5, 0.24, 0.07], accent: [0.2, 0.1, 0.04], made: lacquer },
      { name: 'mushroom', paint: [0.6, 0.012, 0.012], accent: [0.85, 0.78, 0.64], made: lacquer },
      { name: 'cone', paint: [0.3, 0.15, 0.06], accent: [0.8, 0.74, 0.64], made: wood },
      { name: 'rods', paint: [0.76, 0.44, 0.16], accent: twine, made: wood },
      { name: 'acorn', paint: [0.42, 0.17, 0.05], accent: [0.24, 0.13, 0.06], made: lacquer },
    ],
  },
}
/** The foil in the dent of a ball: gold or silver, whatever hangs around it. */
const foilOf = (theme: XmasTheme) => (dressed[theme].cap === silver ? silver : gold)
/** Glass bodies in the order of xmasGlassSkin: from the middle to the cap, and down to the end, in sizes. */
const bodies = [
  [1, 1],
  [1.33, 1.1],
  [0.84, 1.64],
  [1, 1],
] as const

/** One thing that hangs on a tree. */
export interface Ornament {
  figure?: Figure
  /** Place in `bodies` or in `figures`. */
  kind: number
  /** The hook on the twig, in tree space. */
  at: Point3
  /** Radius of a glass body, or half the length of a figure, in meters. */
  size: number
  /** Meters straight below the hook: the cap or the loop, and the lowest point. */
  neck: number
  low: number
  /** Meters to either side. */
  wide: number
  paint: Color
  accent: Color
  finish: number
  pattern: number
  /** Bearing of its front. */
  face: number
  /** Sky and lamps that reach it. */
  open: number
  seed: number
}

const tinted = (color: Color, roll: () => number): Color => {
  const light = 0.86 + 0.26 * roll(),
    warm = 1 + 0.1 * (roll() - 0.5)
  return [
    Math.min(1, color[0] * light * warm),
    Math.min(1, color[1] * light),
    Math.min(1, (color[2] * light) / warm),
  ]
}
/** What a hook has for its piece before the kind is known. Large ones hang below
 * and deep in the tree, small ones above and at the tips, and each grows or
 * shrinks to the air under its twig. */
function placeAt({ at, bough: { tier }, room, out, dice: seed }: Hook, tree: ChristmasTree) {
  const reach = Math.hypot(at[0], at[2]),
    depth = Math.max(0, 1 - reach / skinAt(tree, at[1], Math.atan2(at[2], at[0]))),
    roll = dice(seed)
  const grown =
      (0.011 + 0.0099 * tree.height) * (1.26 - 0.66 * tier) * (0.84 + 0.32 * roll()) * (1 + 0.4 * depth),
    least = 0.62,
    most = 1.3
  return {
    at,
    tier,
    seed,
    open: Math.max(0.3, 1 - 1.5 * depth),
    face: Math.atan2(out[2], out[0]) + 1.1 * (roll() - 0.5),
    roomy: room > 3 * most * grown,
    /** Its size, when it would be `long` at size 1. */
    sized: (long: number) => grown * Math.min(most, Math.max(least, (room - 0.014) / (long * grown))),
    /** From 1 in the open down to .2 deep in the needles or close above the next twig. */
    worth: Math.max(0.2, Math.min(1, 1.2 - 4 * depth) * Math.min(1, room / (2.4 * least * grown))),
  }
}
type Place = ReturnType<typeof placeAt>

function glass({ at, tier, seed, open, face, roomy, sized }: Place, i: number, s: Settings): Ornament {
  const roll = dice(seed + 0.5),
    colors = themeColors[s.xmasTheme],
    color = [0, 1, 0, 2, 1, 3][i % 6]!
  const form = roll(),
    showy = roomy && tier < 0.6 && roll() < 0.45,
    kind = showy ? (form < 0.6 ? 3 : 2) : form < 0.78 ? 0 : form < 0.92 ? 1 : 2
  const [top, bottom] = bodies[kind]!,
    size = sized(0.32 + top + bottom) * s.xmasBaubleSize * (kind === 1 ? 0.9 : 1)
  // A white ball with a dent looks like an eye, and on a gold one a gold star is lost.
  const foil = foilOf(s.xmasTheme),
    full = colors.filter(
      one => Math.min(...one) < 0.5 && Math.hypot(one[0] - foil[0], one[1] - foil[1], one[2] - foil[2]) > 0.3,
    ),
    paint = kind === 3 ? full[i % full.length]! : colors[color]!
  // Mirror glass, satin and glitter by the shine that is asked for.
  const dull = (i * 0.618034 + 0.31) % 1 >= s.xmasShine,
    glitter = roll() < 0.4,
    vary = roll(),
    neck = 0.014 + 0.32 * size
  return {
    kind,
    at,
    size,
    neck,
    low: neck + (top + bottom) * size,
    wide: size * (kind === 1 ? 0.97 : 1),
    open,
    face,
    seed,
    paint: tinted(paint, roll),
    accent: kind === 3 ? foil : colors[[1, 3, 3, 2][color]!]!,
    finish: dull ? (glitter ? 2 : 0.75 + 0.25 * vary) : 0.12 * vary * (1 - s.xmasShine),
    pattern: kind === 3 ? 0 : showy || roll() < 0.42 ? 1 + Math.floor(5 * roll()) : 0,
  }
}
function figure({ at, seed, open, face, sized }: Place, i: number, s: Settings): Ornament {
  const all = dressed[s.xmasTheme].figures,
    one = all[i % all.length]!,
    [length, wide] = figures[one.name]
  // A cane hangs by its crook, all others by a hook of their own.
  const crook = one.name === 'cane',
    size = sized(crook ? length : length + 0.3) * (one.name === 'sweet' ? 0.85 : 1.1),
    neck = crook ? 0 : 0.014 + 0.3 * size
  return {
    figure: one,
    kind: figureNames.indexOf(one.name),
    at,
    size,
    neck,
    low: neck + length * size,
    wide: wide * size,
    open,
    face,
    seed,
    paint: tinted(one.paint, dice(seed + 0.5)),
    accent: one.accent,
    finish: one.made,
    pattern: one.tips ?? 0,
  }
}

/** Hang everything on a tree: each piece where the largest gap is, so that the
 * small ornaments fill what the glass leaves bare. Nothing touches the trunk or
 * the ground, and nothing its neighbor while there are places for all. */
export function dress(tree: ChristmasTree, s: Settings): Ornament[] {
  const hung: Ornament[] = [],
    taken = new Set<Point3>(),
    solids: { x: number; y: number; z: number; wide: number; tall: number }[] = []
  for (const [make, seed, setting] of [
    [glass, 0.11, s.xmasBaubles],
    [figure, 0.37, s.xmasFigures],
  ] as const) {
    const first = hung.length,
      end = first + Math.round(setting)
    if (end === first) continue
    const places = hooks(tree, seed, Math.ceil(2.2 * setting) + 24 + 2 * first)
      .filter(({ at }) => !taken.has(at))
      .map(hook => placeAt(hook, tree))
    // Square of the distance to the nearest piece, less where the place is poor.
    const worth = Float64Array.from(places, place => place.worth ** 2),
      gap = worth.map(value => value * tree.height ** 2)
    const close = (x: number, y: number, z: number) => {
      for (let i = 0; i < places.length; i++) {
        const { at } = places[i]!,
          value = ((at[0] - x) ** 2 + (at[1] - y) ** 2 + (at[2] - z) ** 2) * worth[i]!
        if (value < gap[i]!) gap[i] = value
      }
    }
    for (const { x, y, z } of solids) close(x, y, z)
    // Those that would touch another piece wait until all other places are taken.
    const waiting: number[] = []
    while (hung.length < end) {
      let next = -1,
        most = 0
      for (let i = 0; i < gap.length; i++)
        if (gap[i]! > most) {
          most = gap[i]!
          next = i
        }
      const touching = next < 0
      if (touching) next = waiting.shift() ?? -1
      if (next < 0) break
      const one = make(places[next]!, hung.length - first, s),
        {
          at: [x, top, z],
          neck,
          low,
          wide,
        } = one,
        y = top - 0.5 * (neck + low),
        tall = 0.5 * (low - neck)
      gap[next] = 0
      if (
        y - tall < tree.ground(x, z) + 0.02 ||
        Math.hypot(x, z) - wide < tree.trunk * (1 - (0.9 * (y - tall)) / tree.height) + 0.01
      )
        continue
      if (
        !touching &&
        solids.some(
          other =>
            Math.abs(y - other.y) < tall + other.tall &&
            (x - other.x) ** 2 + (z - other.z) ** 2 < (wide + other.wide) ** 2,
        )
      ) {
        waiting.push(next)
        continue
      }
      hung.push(one)
      solids.push({ x, y, z, wide, tall })
      taken.add(one.at)
      close(x, y, z)
    }
  }
  return hung
}

/** Meshes by how many pixels a size covers. */
const round = (pixels: number) =>
  pixels < 7 ? 10 : pixels < 18 ? 16 : pixels < 60 ? 28 : pixels < 160 ? 48 : 72
function figureMesh(
  { figure: one }: Ornament,
  pixels: number,
): { mesh: Mesh; columns: number; part: number } {
  const { name, tips = 0 } = one!,
    near = pixels > 40,
    grid = (columns: number, rows: number, part = tips) => ({
      mesh: { grid: [columns, rows] as const },
      columns,
      part,
    })
  if (name === 'cane') return grid(near ? 12 : 6, 26)
  if (name === 'star') return grid(2 * tips, 2)
  if (name === 'rods') return grid(4, 4 * (tips ? (pixels > 14 ? 27 : 15) : pixels > 14 ? 12 : 8) - 1)
  if (name === 'icicle') return grid(near ? 18 : 8, 22)
  if (name === 'cone') {
    const scales = pixels > 90 ? 90 : pixels > 14 ? 60 : 34
    return { mesh: { quads: 2 * scales }, columns: 0, part: scales }
  }
  if (name === 'heart' || name === 'cookie') return grid(near ? 56 : 28, 7)
  return grid(near ? 28 : 12, { bell: 18, acorn: 14, mushroom: 14, sweet: 11 }[name])
}

export const baubles: XmasPart = {
  ...drawings.baubles,
  grounded: true,
  grows: ['xmasBaubles', 'xmasBaubleSize', 'xmasFigures', 'xmasShine', 'xmasTheme'],
  // Lamps in reflections: the share of their places that are taken, and the light of all.
  look: ({ xmasLights }) => [
    Math.min(0.9, 0.6 * Math.sqrt(xmasLights / 380)),
    Math.min(1, Math.sqrt(xmasLights / 380)),
    0,
    0,
  ],
  create() {
    let grown = new Map<ChristmasTree, { hung: Ornament[]; cap: Color }>()
    return {
      grow(trees, s) {
        grown = new Map(trees.map(tree => [tree, { hung: dress(tree, s), cap: dressed[s.xmasTheme].cap }]))
      },
      aim(tree, at, { view, pixels }, draw) {
        const { hung, cap } = grown.get(tree)!
        for (const one of hung) {
          const seen = view === 'sun' ? Math.min(20, pixels * one.size) : pixels * one.size,
            place = [...one.at, one.size] as const
          if (one.figure) {
            const { mesh, columns, part } = figureMesh(one, seen)
            draw(one.figure.name === 'icicle' ? 'clear' : 'figure', mesh, [
              ...place,
              ...one.paint,
              at,
              ...one.accent,
              one.finish,
              one.kind,
              one.seed,
              one.face,
              one.neck,
              columns,
              one.open,
              part,
              0,
            ])
          } else {
            const fine = round(seen)
            draw('glass', { grid: [fine, fine / 2] }, [
              ...place,
              ...one.paint,
              at,
              ...one.accent,
              one.finish,
              one.kind,
              one.seed,
              one.face,
              one.neck + bodies[one.kind]![0] * one.size,
              fine,
              one.open,
              one.pattern,
              0,
            ])
          }
          // Far away the wire is finer than a pixel, and then the cap too.
          if (seen < 6 || !one.neck || (one.figure && seen < 12)) continue
          const columns = seen > 40 ? 12 : 6
          draw('hook', { grid: [columns, seen < 12 ? 4 : 27] }, [
            ...place,
            ...cap,
            at,
            0,
            0,
            0,
            0,
            +!one.figure,
            one.seed,
            one.face,
            one.neck,
            columns,
            one.open,
            0,
            0,
          ])
        }
      },
    }
  },
}
