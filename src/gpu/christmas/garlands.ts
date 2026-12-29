import type { XmasGarland, XmasTheme } from '@waterfallsim/studio/scene/christmas'
import { themeColors, type Color } from '@waterfallsim/studio/graphics/christmas/baubles'
import type { Sight, XmasPart } from '@waterfallsim/studio/graphics/christmas/parts'
import {
  boughPoint,
  dice,
  outline,
  skinAt,
  twigPoint,
  twigsOf,
  type ChristmasTree,
  type Point3,
} from '@waterfallsim/studio/graphics/christmas/shape'
import { drawings } from '@waterfallsim/studio/graphics/christmas/passes'

const gold: Color = [1, 0.7, 0.3],
  silver: Color = [0.78, 0.82, 0.88]
/** What each theme leads around the tree: the color of tinsel and beads, how
 * matte the beads are, the color of the ribbon, whether it is velvet or satin,
 * and the metal of its edges and its back. */
const dress: Readonly<
  Record<XmasTheme, { string: Color; matte: number; ribbon: Color; velvet: number; trim: Color }>
> = {
  'Red and gold': {
    string: gold,
    matte: 0.09,
    ribbon: themeColors['Red and gold'][0],
    velvet: 1,
    trim: gold,
  },
  'Silver and blue': {
    string: silver,
    matte: 0.08,
    ribbon: themeColors['Silver and blue'][1],
    velvet: 0,
    trim: silver,
  },
  Nordic: {
    string: themeColors.Nordic[0],
    matte: 0.4,
    ribbon: themeColors.Nordic[0],
    velvet: 1,
    trim: themeColors.Nordic[1],
  },
  Jewels: { string: gold, matte: 0.09, ribbon: themeColors.Jewels[1], velvet: 0, trim: gold },
  Candy: { string: themeColors.Candy[2], matte: 0.16, ribbon: themeColors.Candy[0], velvet: 0, trim: silver },
  Woodland: {
    string: themeColors.Woodland[2],
    matte: 0.34,
    ribbon: themeColors.Woodland[3],
    velvet: 1,
    trim: gold,
  },
}

/** One place on a line that something soft follows. */
export interface Mark {
  at: Point3
  /** Which way its face looks. */
  out: Point3
  /** Its thickness, or the width of a ribbon there. */
  wide: number
}
/** A place on a garland: which swag, and how far along it from 0 to 1. */
export interface SwagMark extends Mark {
  swag: number
  t: number
}
/** 0 where a garland rests on a bough, 1 in the middle of a swag. It bends softly
 * over the twig that carries it. */
const hangAt = (t: number) => 2 * t * (1 - t) + 0.5 * Math.sin(Math.PI * t) ** 2

/** How far a swag sinks, in lengths of the swag. */
const slack: Readonly<Record<XmasGarland, number>> = { Tinsel: 0.2, Beads: 0.25, Ribbon: 0.165, None: 0 }
/** Marks from one place of rest to the next. */
const steps = 8

/** Take the corners out of a row of numbers. Its ends stay. */
function soften(list: number[], times: number) {
  for (let k = 0; k < times; k++) {
    let before = list[0]!
    for (let i = 1; i < list.length - 1; i++) {
      const own = list[i]!
      list[i] = 0.25 * before + 0.5 * own + 0.25 * list[i + 1]!
      before = own
    }
  }
}

/** The line of a garland, from its lowest end up: even rounds that lie on the
 * dense foliage, with soft swags from one twig to the next. */
export function garlandLine(tree: ChristmasTree, turns: number, kind: XmasGarland): SwagMark[] {
  if (turns < 1 || kind === 'None') return []
  const { height, radius, skirt } = tree,
    roll = dice(tree.seed * 0.37 + 0.17),
    way = 2 * Math.PI * turns
  const low = skirt + 0.045 * height,
    high = 0.915 * height,
    climb = high - low,
    start = 2 * Math.PI * roll()
  // It passes by single tips that stand far out of the outline.
  const bed = (y: number, angle: number) =>
    Math.min(skinAt(tree, y, angle), 1.13 * radius * outline(tree.kind, y / height))
  const twigs = [
    ...tree.boughs.map(bough => boughPoint(bough, 0.9)),
    ...twigsOf(tree).map(twig => twigPoint(twig, 0.8)),
  ].flatMap(([x, y, z]) => {
    const angle = Math.atan2(z, x)
    return Math.abs(Math.hypot(x, z) - bed(y, angle)) < 0.09 * radius ? [{ y, angle }] : []
  })
  const rests: { angle: number; y: number }[] = []
  for (let u = 0; ; ) {
    const angle = start + way * u,
      y = low + climb * u,
      r = bed(y, angle)
    const span = (0.13 + 0.115 * height) * (0.4 + (0.6 * r) / radius) * (0.92 + 0.16 * roll()),
      step = Math.min(0.85 / way, span / Math.hypot(way * r, climb))
    // A twig close by carries it. The rounds stay even: it moves aside for one, and up or down only a little.
    const reach = Math.min((0.12 * climb) / turns, 0.09 * span)
    let shift = 0,
      turn = 0,
      least = 1
    for (const twig of twigs) {
      const up = (twig.y - y) / reach
      if (Math.abs(up) > 1) continue
      const da = Math.atan2(Math.sin(twig.angle - angle), Math.cos(twig.angle - angle)),
        far = up * up + (da / (0.2 * step * way)) ** 2
      if (far < least) {
        least = far
        shift = twig.y - y
        turn = da
      }
    }
    rests.push({ angle: angle + turn, y: y + shift })
    if (u >= 1) break
    u = u + 1.5 * step > 1 ? 1 : u + step
  }
  const angles: number[] = [],
    ys: number[] = [],
    out: number[] = []
  for (const [swag, b] of rests.entries()) {
    const a = rests[swag - 1]
    if (!a) continue
    const level = (b.angle - a.angle) * bed(0.5 * (a.y + b.y), 0.5 * (a.angle + b.angle)),
      sag = (slack[kind] * (0.85 + 0.3 * roll()) * level * level) / Math.hypot(level, b.y - a.y)
    for (let i = swag > 1 ? 1 : 0; i <= steps; i++) {
      const t = i / steps,
        hang = hangAt(t)
      angles.push(a.angle + t * (b.angle - a.angle))
      ys.push(a.y + t * (b.y - a.y) - sag * hang)
      out.push(height ** 0.5 * (0.008 + 0.012 * hang))
    }
  }
  soften(ys, 2)
  const rs = ys.map((y, i) => bed(y, angles[i]!) + out[i]!)
  // It is too stiff to follow every dip between the twigs.
  soften(rs, 24)
  return ys.map((y, i) => {
    // Both ends are tucked into the tree.
    const angle = angles[i]!,
      r = rs[i]! * (i && i < ys.length - 1 ? 1 : 0.8),
      swag = Math.min(rests.length - 2, Math.floor(i / steps))
    return {
      at: [r * Math.cos(angle), y, r * Math.sin(angle)],
      out: [0.94 * Math.cos(angle), 0.34, 0.94 * Math.sin(angle)],
      wide: 1,
      swag,
      t: i / steps - swag,
    }
  })
}

/** A place where a line is cut, with its direction times the length of a piece. */
export interface Cut extends Mark {
  way: Point3
  far: number
}
const blend = (a: Point3, b: Point3, t: number): Point3 => [
  a[0] + t * (b[0] - a[0]),
  a[1] + t * (b[1] - a[1]),
  a[2] + t * (b[2] - a[2]),
]

export function lengthOf(line: readonly Mark[]) {
  let sum = 0
  for (let i = 1; i < line.length; i++)
    sum += Math.hypot(
      line[i]!.at[0] - line[i - 1]!.at[0],
      line[i]!.at[1] - line[i - 1]!.at[1],
      line[i]!.at[2] - line[i - 1]!.at[2],
    )
  return sum
}
/** Cut a line into pieces of one length. */
export function cutLine(line: readonly Mark[], pieces: number): Cut[] {
  const far = [0]
  for (let i = 1; i < line.length; i++) far.push(far[i - 1]! + lengthOf([line[i - 1]!, line[i]!]))
  const total = far.at(-1)!,
    piece = total / pieces
  let k = 1
  const mark = (s: number): Mark => {
    while (k > 1 && far[k - 1]! > s) k--
    while (k < far.length - 1 && far[k]! < s) k++
    const a = line[k - 1]!,
      b = line[k]!,
      t = Math.max(0, Math.min(1, (s - far[k - 1]!) / Math.max(1e-6, far[k]! - far[k - 1]!)))
    return { at: blend(a.at, b.at, t), out: blend(a.out, b.out, t), wide: a.wide + t * (b.wide - a.wide) }
  }
  return Array.from({ length: pieces + 1 }, (_, i) => {
    const s = i * piece,
      before = mark(Math.max(0, s - 0.4 * piece)).at,
      after = mark(Math.min(total, s + 0.4 * piece)).at
    const way: Point3 = [after[0] - before[0], after[1] - before[1], after[2] - before[2]],
      size = piece / (Math.hypot(...way) || 1)
    return { ...mark(s), way: [way[0] * size, way[1] * size, way[2] * size], far: s }
  })
}
/** One piece between two cuts, as the shader takes it. `fine` is the columns of
 * its mesh or its number of strips, `full` the width of the whole ribbon,
 * `notch` how deep its end is cut, and `lit` how much of the light at the top
 * is its own. */
export const pieceRow = (
  a: Cut,
  b: Cut,
  tree: number,
  fine: number,
  full: number,
  seed: number,
  notch = 0,
  lit = 0,
) => [
  ...a.at,
  tree,
  ...a.way,
  a.far,
  ...b.at,
  full,
  ...b.way,
  b.far,
  ...a.out,
  a.wide,
  ...b.out,
  b.wide,
  fine,
  seed,
  notch,
  lit,
]
/** The mesh of one piece of ribbon. */
export function ribbonMesh({ pixels, view }: Sight, full: number) {
  const across = view === 'sun' || pixels * full < 14 ? 2 : pixels * full < 60 ? 4 : 8
  return { grid: [across, across + 2] as const }
}

/** Turn a direction around an axis of length 1. */
export function turned(v: Point3, axis: Point3, angle: number): Point3 {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    along = (1 - c) * (v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2])
  return [
    v[0] * c + (axis[1] * v[2] - axis[2] * v[1]) * s + axis[0] * along,
    v[1] * c + (axis[2] * v[0] - axis[0] * v[2]) * s + axis[1] * along,
    v[2] * c + (axis[0] * v[1] - axis[1] * v[0]) * s + axis[2] * along,
  ]
}
/** Lay a ribbon along a garland. It is gathered where it rests, billows in
 * between, and now and then winds once around itself, which shows its back for a moment. */
export function drape(line: readonly SwagMark[], full: number, seed: number): Mark[] {
  const roll = dice(seed)
  let over = 0,
    next = 0,
    lean = 0,
    leanTo = 0,
    billow = 0,
    swag = -1
  return line.map((mark, i) => {
    if (mark.swag !== swag) {
      swag = mark.swag
      over = next
      lean = leanTo
      leanTo = (roll() - 0.5) * 1.7
      billow = (roll() - 0.5) * 0.7
      if (roll() < 0.3) next = over + (roll() < 0.5 ? -2 : 2)
    }
    const a = line[Math.max(0, i - 1)]!.at,
      b = line[Math.min(line.length - 1, i + 1)]!.at,
      size = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1
    const { t } = mark,
      hang = hangAt(t),
      ease = t * t * (3 - 2 * t)
    const angle = (over + (next - over) * ease) * Math.PI + lean + (leanTo - lean) * ease + billow * hang
    const push = 0.32 * full * hang,
      at: Point3 = [
        mark.at[0] + push * mark.out[0],
        mark.at[1] + push * mark.out[1],
        mark.at[2] + push * mark.out[2],
      ]
    return {
      at,
      out: turned(mark.out, [(b[0] - a[0]) / size, (b[1] - a[1]) / size, (b[2] - a[2]) / size], angle),
      wide: full * (0.5 + 0.5 * Math.sqrt(hang)),
    }
  })
}

/** Sizes for a tree of this height, in meters. */
export const garlandSize = (kind: XmasGarland, height: number) =>
  kind === 'Tinsel'
    ? 0.02 + 0.0058 * height
    : kind === 'Beads'
      ? 0.0095 + 0.0021 * height
      : 0.034 + 0.0105 * height
/** A group of beads is one large and three small ones. Keep in step with xmasBead. */
const beadGroup = 6.1

export const garlands: XmasPart = {
  ...drawings.garlands,
  grows: ['xmasGarland', 'xmasGarlands'],
  look(s) {
    const { string, matte, ribbon, velvet, trim } = dress[s.xmasTheme]
    return [...string, matte, ...ribbon, velvet, ...trim, 0]
  },
  create() {
    let grown = new Map<ChristmasTree, Cut[]>(),
      kind: XmasGarland = 'None'
    return {
      grow(trees, s) {
        kind = s.xmasGarland
        grown = new Map(
          trees.map(tree => {
            const line = garlandLine(tree, Math.round(s.xmasGarlands), kind),
              size = garlandSize(kind, tree.height)
            if (!line.length) return [tree, []]
            const shaped =
              kind === 'Ribbon'
                ? drape(line, size, tree.seed + 0.3)
                : line.map(mark => ({
                    ...mark,
                    wide: size * (kind === 'Tinsel' ? 0.72 + 0.34 * hangAt(mark.t) : 1),
                  }))
            const piece =
              kind === 'Beads'
                ? beadGroup * size
                : (0.011 + 0.021 * tree.height) * (kind === 'Ribbon' ? 0.8 : 1)
            return [tree, cutLine(shaped, Math.min(1400, Math.round(lengthOf(shaped) / piece)))]
          }),
        )
      },
      aim(tree, at, sight, draw) {
        const cuts = grown.get(tree) ?? [],
          size = garlandSize(kind, tree.height),
          { pixels, view } = sight
        const piece = cuts[1]?.far ?? 0,
          columns = pixels * size < 3 ? 6 : pixels * size < 9 ? 10 : 18
        const strips = Math.max(16, Math.min(260, Math.round((5.6 * piece) / Math.max(0.0036, 1.7 / pixels))))
        for (let i = 1; i < cuts.length; i++) {
          const a = cuts[i - 1]!,
            b = cuts[i]!,
            seed = (i * 0.618034 + tree.seed) % 1
          if (kind === 'Ribbon')
            draw(
              'ribbon',
              ribbonMesh(sight, size),
              pieceRow(a, b, at, ribbonMesh(sight, size).grid[0], size, seed),
            )
          else if (view === 'sun') continue
          else if (kind === 'Beads')
            draw('beads', { grid: [columns, 2 * columns + 3] }, pieceRow(a, b, at, columns, size, seed))
          else draw('tinsel', { quads: strips }, pieceRow(a, b, at, strips, size, seed))
        }
      },
    }
  },
}
