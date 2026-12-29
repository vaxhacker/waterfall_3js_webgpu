import type { XmasTheme } from '@waterfallsim/studio/scene/christmas'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { themeColors } from '@waterfallsim/studio/graphics/christmas/baubles'
import {
  cross,
  giftUnit,
  heightIn,
  layGifts,
  reachOf,
  standReach,
  type Field,
  type Gift,
} from '@waterfallsim/studio/graphics/christmas/heap'
import type { XmasPart } from '@waterfallsim/studio/graphics/christmas/parts'
import { dice, type ChristmasTree, type Point3 } from '@waterfallsim/studio/graphics/christmas/shape'
import {
  collarOf,
  crests,
  floorOf,
  groundOf,
  groundTiles,
  laySkirt,
  press,
  skirtTiles,
  tileCells,
  type Skirt,
} from '@waterfallsim/studio/graphics/christmas/skirt'
import {
  airRow,
  bedRows,
  cars,
  lap,
  railRows,
  tracksOf,
  trainRows,
  type Track,
} from '@waterfallsim/studio/graphics/christmas/train'
import { drawings } from '@waterfallsim/studio/graphics/christmas/passes'

/** Colors by number: four of the theme, then kraft paper and white. */
type Paint = 0 | 1 | 2 | 3 | 4 | 5
const prints = ['plain', 'stripes', 'dots', 'stars', 'trees', 'plaid'] as const
interface Wrap {
  paper: Paint
  ink: Paint
  ribbon: Paint
  foil: 0 | 1
  print: (typeof prints)[number]
  tie: 'cross' | 'band' | 'aside' | 'twine'
  bow: 'loops' | 'pompon' | 'curls'
}
/** What a shop has: paper, print, its color, and the ribbon that goes with it. */
const wraps: readonly Wrap[] = [
  { paper: 0, ink: 1, ribbon: 1, foil: 0, print: 'stars', tie: 'cross', bow: 'loops' },
  { paper: 5, ink: 0, ribbon: 0, foil: 0, print: 'stripes', tie: 'band', bow: 'loops' },
  { paper: 1, ink: 0, ribbon: 0, foil: 1, print: 'plain', tie: 'cross', bow: 'pompon' },
  { paper: 4, ink: 5, ribbon: 0, foil: 0, print: 'trees', tie: 'aside', bow: 'loops' },
  { paper: 0, ink: 2, ribbon: 5, foil: 0, print: 'plaid', tie: 'cross', bow: 'loops' },
  { paper: 2, ink: 5, ribbon: 1, foil: 0, print: 'dots', tie: 'cross', bow: 'curls' },
  { paper: 5, ink: 1, ribbon: 1, foil: 0, print: 'stars', tie: 'cross', bow: 'pompon' },
  { paper: 0, ink: 0, ribbon: 5, foil: 1, print: 'plain', tie: 'aside', bow: 'curls' },
  { paper: 4, ink: 0, ribbon: 2, foil: 0, print: 'plain', tie: 'twine', bow: 'loops' },
  { paper: 3, ink: 0, ribbon: 0, foil: 0, print: 'dots', tie: 'aside', bow: 'loops' },
  { paper: 2, ink: 1, ribbon: 1, foil: 0, print: 'stripes', tie: 'band', bow: 'pompon' },
  { paper: 5, ink: 0, ribbon: 2, foil: 0, print: 'trees', tie: 'cross', bow: 'loops' },
  { paper: 1, ink: 5, ribbon: 5, foil: 1, print: 'dots', tie: 'band', bow: 'loops' },
]
/** A hat box has stripes on its wall, and the color of those on its lid. */
const hatBox = ({ paper, ...wrap }: Wrap): Wrap => {
  const ink = paper > 3 ? 0 : paper
  return { ...wrap, paper: 5, ink, ribbon: ink === 1 ? 0 : 1, foil: 0, print: 'stripes', tie: 'cross' }
}
const ties = ['cross', 'band', 'aside', 'twine'] as const
/** Cloth, trim and needlework of the skirt, and whether the stand is of wood. */
const cloths: Readonly<Record<XmasTheme, readonly [Paint, Paint, Paint, 0 | 1]>> = {
  'Red and gold': [0, 5, 1, 0],
  'Silver and blue': [1, 5, 0, 0],
  Nordic: [5, 0, 0, 1],
  Jewels: [1, 3, 3, 0],
  Candy: [5, 0, 1, 0],
  Woodland: [2, 3, 0, 1],
}

const along = (a: Point3, b: Point3, t: number): Point3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t]

/** The numbers of one present for its shader. */
function giftRow(
  { shape, at, up, side, wide, deep, tall, seed }: Gift,
  id: number,
  { paper, ink, ribbon, foil, print, tie }: Wrap,
  columns: number,
) {
  const aside = tie === 'aside' ? -0.42 : tie === 'twine' ? 0.2 : 0
  return [
    ...at,
    id,
    ...up,
    ['box', 'round', 'soft'].indexOf(shape),
    ...side,
    prints.indexOf(print),
    wide / 2,
    tall,
    deep / 2,
    seed,
    paper,
    ink,
    ribbon,
    foil,
    columns,
    ties.indexOf(tie) + 1,
    0,
    aside,
  ]
}

const ribbonKinds = ['loop', 'tail', 'curl', 'knot', 'tag'] as const
/** One ribbon: where it is tied, which way it goes, its measures, and how many pieces it is drawn with. */
interface Ribbon {
  kind: (typeof ribbonKinds)[number]
  at: Point3
  up: Point3
  out: Point3
  form: readonly [number, number, number]
  more: readonly [number, number, number]
  paint: Paint
  pieces: number
}

/** The bow of a present, tied where its ribbons cross. */
function bowOf(gift: Gift, { ribbon, tie, bow }: Wrap): Ribbon[] {
  if (gift.loaded) return []
  const { shape, at, up, side, wide, deep, tall, seed } = gift,
    front = cross(side, up),
    roll = dice(seed * 0.37 + 0.4),
    ribbons: Ribbon[] = []
  const aside = tie === 'aside' ? -0.42 : tie === 'twine' ? 0.2 : 0,
    u = (aside * wide) / 2,
    v = tie === 'band' ? 0 : (0.6 * aside * deep) / 2
  const knot = along(along(along(at, up, tall * (shape === 'soft' ? 0.9 : 1)), side, u), front, v),
    narrow = Math.min(wide, deep),
    twine = tie === 'twine'
  const size = Math.min(0.15, Math.max(0.035, 0.3 * narrow)) * (twine ? 0.6 : 1),
    half = twine ? 0.002 : Math.min(0.017, Math.max(0.006, 0.06 * narrow)),
    pieces = 14
  /** Meters from the knot to the edge of the top. */
  const edge = (a: number) => {
    const c = Math.cos(a),
      s = Math.sin(a)
    if (shape === 'round') return wide / 2
    return Math.min(
      ((c > 0 ? wide / 2 - u : wide / 2 + u) - 0.001) / Math.max(1e-3, Math.abs(c)),
      ((s > 0 ? deep / 2 - v : deep / 2 + v) - 0.001) / Math.max(1e-3, Math.abs(s)),
    )
  }
  const tieOn = (
    kind: Ribbon['kind'],
    a: number,
    form: Ribbon['form'],
    more: Ribbon['more'],
    paint = ribbon,
    high = 0,
    many = pieces,
  ) =>
    ribbons.push({
      kind,
      at: along(knot, up, high),
      up,
      out: along([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], front, Math.sin(a)),
      form,
      more,
      paint,
      pieces: many,
    })
  const turn = (roll() - 0.5) * 0.5
  if (bow === 'pompon' && !twine)
    for (const [n, long, rise] of [
      [7, 1, 0.22],
      [6, 0.82, 0.68],
      [4, 0.6, 1.12],
    ] as const)
      for (let i = 0; i < n; i++)
        tieOn(
          'loop',
          turn + n + (2 * Math.PI * (i + 0.2 * roll())) / n,
          [0.72 * size * long, half * 0.85, rise],
          [0.8, 0, 0],
        )
  else {
    for (const s of [0, Math.PI]) {
      tieOn(
        'loop',
        turn + s + 0.1 * roll(),
        [size * (0.95 + 0.15 * roll()), half, 0.42 + 0.12 * roll()],
        [1.05, 0.1, 0],
      )
      if (!twine)
        tieOn('loop', turn + s + 0.85 + 0.2 * roll(), [0.62 * size, half * 0.9, 0.8], [0.9, -0.1, 0])
    }
    for (const s of bow === 'curls' && !twine ? [] : [1.05, 2.1]) {
      const a = turn + s + 0.35 * (roll() - 0.5)
      tieOn(
        'tail',
        a,
        [Math.min(1.7 * size + 0.02, edge(a) + 0.5 * tall), half * 0.95, 0],
        [edge(a), 0.25 * (roll() - 0.5), roll()],
      )
    }
    tieOn('knot', turn, [0.13 * size + 0.002, half * 0.8, 0], [0, 0, 0], ribbon, 0.001)
  }
  if (bow === 'curls' && !twine)
    for (let i = 0; i < 6; i++) {
      const a = turn + 1.05 * i + 0.5 * roll()
      tieOn(
        'curl',
        a,
        [size * (1.1 + 0.8 * roll()), 0.0032, 0.008 + 0.004 * roll()],
        [edge(a), 3 + Math.floor(3 * roll()), 6 * roll()],
        ribbon,
        0,
        44,
      )
    }
  if (twine || roll() < 0.3)
    tieOn(
      'tag',
      turn + 1.5 + 0.4 * (roll() - 0.5),
      [Math.min(0.1, 0.62 * size + 0.03), 0.02, 0],
      [0, 0, 0],
      ribbon,
      0.002,
    )
  return ribbons
}

/** So many presents, and the track that they leave free. */
interface Heap {
  most: number
  gifts: readonly Gift[]
  track: Track | undefined
}
/** The foot of a tree, with a heap for when no train runs and one for when it does. */
interface Foot {
  ground: Field
  skirt: Skirt | undefined
  floor: Field
  tiles: number[][]
  heaps: [plain?: Heap, train?: Heap]
}
/** Meters over the still pool that everything keeps. */
const dry = 0.04
/** Every other car of a red train is green, so that it stands out from the cloth. Other themes have a color for it. */
const pine = [0.012, 0.13, 0.05] as const
/** The number of presents that a track is chosen for. */
const usual = 14
function footOf(tree: ChristmasTree): Foot {
  const air = dry - tree.y,
    ground = groundOf(tree),
    skirt = laySkirt(tree, ground, air),
    floor = floorOf(ground, skirt)
  return { ground, skirt, floor, tiles: groundTiles(tree, floor, air), heaps: [] }
}
/** At least so many presents. Only as many as asked for are laid at first, and all of them once more are wanted. */
function heapOf(tree: ChristmasTree, foot: Foot, many: number, train: boolean): Heap {
  const { floor, skirt, heaps } = foot,
    at = train ? 1 : 0,
    known = heaps[at]
  if (known && known.most >= many) return known
  const lay = (most: number, track?: Track): Heap => ({
    most,
    track,
    gifts: layGifts(
      tree,
      { floor, air: dry - tree.y, stand: standReach(tree) * (skirt ? 0.6 : 1), track },
      most,
    ),
  })
  let heap: Heap | undefined
  if (!train) heap = lay(known ? Infinity : many)
  else if (known?.track) heap = lay(Infinity, known.track)
  else {
    // A train runs only where the presents have room beside it.
    const wish = Math.min(many, usual)
    let tries = 3
    if (!known)
      for (const track of tracksOf(tree, crests(floor))) {
        const one = lay(Math.max(many, usual), track),
          count = one.gifts.length
        if (
          count >= 0.6 * wish ||
          count >= 0.6 * Math.min(wish, heapOf(tree, foot, many, false).gifts.length)
        ) {
          heap = one
          break
        }
        if (!--tries) break
      }
    heap ??= heapOf(tree, foot, many, false)
  }
  heaps[at] = heap
  return heap
}

/** Whether the ground around a tree carries a track for the toy train. Takes
 * several milliseconds, so ask once for each place. */
export const carriesTrain = (tree: ChristmasTree, presents: number) =>
  !!heapOf(tree, footOf(tree), Math.round(presents), true).track
/** How far the presents of a tree lie from its trunk, in meters. Takes as long. */
export function heapReach(
  tree: ChristmasTree,
  { xmasGifts, xmasTrain }: Pick<Settings, 'xmasGifts' | 'xmasTrain'>,
) {
  const many = Math.round(xmasGifts)
  return Math.max(
    0,
    ...heapOf(tree, footOf(tree), many, xmasTrain > 0)
      .gifts.slice(0, many)
      .map(gift => reachOf(gift)),
  )
}

/** The stand: what, and its measures. */
function standRows(tree: ChristmasTree, { ground, skirt }: Foot, id: number) {
  const ring = 1.06 * tree.trunk + 0.004,
    high = collarOf(tree),
    rows = [[id, 0, 0, 0, ring, high, 0.1 * ring + 0.004, 0.012 + 0.004 * tree.height]]
  for (let i = 0; i < 4; i++) {
    const a = 6.28 * tree.seed + (Math.PI * i) / 2
    rows.push([id, 2, a + 0.785, 0, ring, high, 0.4 * ring + 0.012, 0.004 + 0.02 * ring])
    if (skirt) continue
    // A leg reaches only as far as there is ground for its foot.
    let reach = standReach(tree),
      foot = 0
    for (; reach > 1.5 * ring; reach *= 0.85) {
      foot = heightIn(ground, reach * Math.cos(a), reach * Math.sin(a))
      if (Math.abs(foot) < 0.8 * high + 0.05) break
    }
    rows.push([id, 1, a, 1, ring, high, reach, Math.max(foot, -2 * high)])
  }
  return rows
}

/** What lies around the foot of a tree on its ground, which takes longest. */
const feet = new WeakMap<ChristmasTree, Foot>()

export const gifts: XmasPart = {
  ...drawings.gifts,
  // Presents make room for the track. How fast the train runs changes none of them.
  grounded: true,
  grows: ['xmasGifts', s => s.xmasTrain > 0],
  // Widths of a car in a second
  rate: s => s.xmasTrain && 0.7 + 5 * s.xmasTrain,
  look: (s, _time, beat) => [
    ...cloths[s.xmasTheme],
    ...themeColors[s.xmasTheme].flatMap(color => [...color, 0]),
    beat % lap,
    ...(s.xmasTheme === 'Red and gold' ? pine : themeColors[s.xmasTheme][2]),
  ],
  create() {
    let grown = new Map<
      ChristmasTree,
      {
        foot: Foot
        track: Track | undefined
        laid: readonly { gift: Gift; wrap: Wrap; bow: Ribbon[] }[]
        cloth: number[][]
        bed: number[][]
        toy: number[][]
      }
    >()
    return {
      grow(trees, s) {
        grown = new Map(
          trees.map(tree => {
            const foot = feet.get(tree) ?? footOf(tree)
            feet.set(tree, foot)
            // A present that carries a later one keeps its bow until that one comes.
            const many = Math.round(s.xmasGifts),
              { gifts, track } = heapOf(tree, foot, many, s.xmasTrain > 0),
              some = gifts.slice(0, many),
              first = Math.floor(tree.seed * wraps.length)
            const laid = some
              .map((gift, i) => ({
                ...gift,
                loaded: some.some(({ on, rest }) => on === 'gift' && rest === i),
              }))
              .map((gift, i) => {
                const paper = wraps[(first + i) % wraps.length]!,
                  wrap = gift.shape === 'round' ? hatBox(paper) : paper
                return { gift, wrap, bow: bowOf(gift, wrap) }
              })
            return [
              tree,
              {
                foot,
                track,
                laid,
                cloth: foot.skirt ? skirtTiles(press(foot.skirt, some, track)) : [],
                bed: track ? bedRows(track, foot.floor) : [],
                toy: track ? trainRows(track) : [],
              },
            ]
          }),
        )
      },
      aim(tree, id, { view, pixels }, draw) {
        const { foot, track, laid, cloth, bed, toy } = grown.get(tree)!,
          unit = giftUnit(tree.height),
          columns = view === 'sun' || view === 'around' || pixels * unit < 60 ? 16 : 32
        const seen = view === 'camera' || view === 'mirror'
        for (const { gift, wrap, bow } of laid) {
          const row = giftRow(gift, id, wrap, columns),
            { at, up, side, wide, deep, tall, on } = gift
          draw('gift', { grid: [columns, columns > 16 ? 11 : 7] }, row)
          if (!seen) continue
          if (pixels * unit > 14)
            for (const { kind, at: knot, up, out, form, more, paint, pieces } of bow) {
              const many = kind === 'curl' ? pieces : pixels * unit < 40 ? 8 : pieces
              if (kind !== 'curl' || pixels > 90)
                draw('bow', { grid: [many, 2] }, [
                  ...knot,
                  id,
                  ...up,
                  ribbonKinds.indexOf(kind),
                  ...out,
                  0,
                  ...form,
                  0,
                  ...more,
                  0,
                  paint,
                  many,
                  0,
                  0,
                ])
            }
          if (on !== 'lean' && !gift.loaded && gift.shape !== 'soft')
            draw('cap', { grid: [16, 7] }, [
              ...along(at, up, tall),
              ...row.slice(3, 12),
              wide / 2,
              0.02 + 0.06 * unit,
              ...row.slice(14, 20),
              16,
              ...row.slice(21),
            ])
          const flat: Point3 = on === 'lean' ? [0, 1, 0] : up,
            foreshort = on === 'lean' ? up[1] : 1,
            low: Point3 = on === 'lean' ? along(at, cross(side, up), deep / 2) : at
          const middle: Point3 = on === 'lean' ? [at[0], low[1], at[2]] : low
          draw('shade', { quads: 1 }, [
            ...middle,
            id,
            ...flat,
            on === 'gift' ? 0.05 : 0.065,
            ...side,
            on === 'gift' ? 0.6 : 0.82,
            wide / 2,
            (foreshort * deep) / 2,
            on === 'gift' ? 0.028 : 0.035 + 0.16 * Math.min(tall, 0.4),
            0,
          ])
        }
        if (track && view !== 'around') {
          const size = pixels * track.wide,
            fine = view === 'sun' || size < 24 ? 16 : 32
          const add = (pass: 'bed' | 'toy', columns: number, row: readonly number[]) =>
            draw(pass, { grid: [columns, columns > 16 ? 11 : 7] }, [
              ...row.slice(0, 10),
              id,
              columns,
              ...row.slice(12),
            ])
          for (const row of bed) add('bed', 8, row)
          if (seen) {
            for (const row of toy) add('toy', fine, row)
            for (const row of railRows(track, id)) draw('rail', { grid: [6, 3] }, row)
            for (const [behind, half] of cars) draw('under', { quads: 1 }, airRow(track, id, 0, behind, half))
          }
          if (view === 'camera') {
            for (const kind of [0, 1]) draw('beam', { grid: [8, 2] }, airRow(track, id, kind, -0.04, 0))
            for (let i = 0; i < 9; i++) draw('steam', { quads: 1 }, airRow(track, id, 0, 0.41, i / 9))
          }
        }
        if (view === 'sun') return
        for (const tile of cloth)
          draw('skirt', { grid: [4, 4] }, [
            ...tile.slice(0, 34),
            id,
            (track ? -1 : 1) * foot.skirt!.size,
            ...tile.slice(36),
          ])
        if (!seen) return
        for (const row of standRows(tree, foot, id)) draw('stand', { grid: [8, 8] }, row)
        for (const [x, z, step, , ...heights] of foot.tiles)
          draw('ground', { grid: [tileCells, tileCells] }, [x!, z!, step!, id, ...heights])
        if (foot.skirt) return
        // The shade of the stand lies on the slope.
        const ring = 1.2 * tree.trunk,
          far = standReach(tree),
          [rise, fall] = [
            heightIn(foot.ground, far, 0) - heightIn(foot.ground, -far, 0),
            heightIn(foot.ground, 0, far) - heightIn(foot.ground, 0, -far),
          ].map(y => y / (2 * far)) as [number, number]
        const l = Math.hypot(1, rise),
          side: Point3 = [1 / l, rise / l, 0],
          up = cross([0, fall, 1], side),
          high = Math.hypot(...up)
        draw('shade', { quads: 1 }, [
          0,
          0,
          0,
          id,
          up[0] / high,
          up[1] / high,
          up[2] / high,
          0.05,
          ...side,
          0.7,
          ring,
          ring,
          0.5 * far,
          0,
        ])
      },
    }
  },
}
