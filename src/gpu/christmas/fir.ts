import type { XmasKind } from '../../sim/christmas'
import type { Settings } from '../../sim/settings'
import type { XmasPart } from './parts'
import { boughPoint, dice, twigPoint, twigsOf, yearOf, type Bough, type ChristmasTree, type Point3 } from './shape'
import shader from './fir.wgsl'

type Color = readonly [number, number, number]
/** The needles of a kind. Colors are in linear light. */
interface Needles {
  /** Meters, and how many grow on a meter of twig. */
  long: number; wide: number; many: number
  /** 1 combed flat to both sides, 0 all around. */
  flat: number
  /** Radians between needle and twig, and how far they bend toward its tip. */
  spread: number; curl: number
  old: Color; young: Color; under: Color; wood: Color
  /** Shine, and light that comes through. */
  gloss: number; thin: number
}
const needlesOf: Readonly<Record<XmasKind, Needles>> = {
  'Nordmann fir': { long: .027, wide: .0023, many: 950, flat: 1, spread: 1.08, curl: .16, old: [.042, .1, .034], young: [.1, .2, .05], under: [.14, .22, .17], wood: [.17, .1, .05], gloss: .6, thin: .6 },
  'Norway spruce': { long: .018, wide: .0014, many: 1400, flat: .12, spread: .95, curl: .22, old: [.046, .1, .026], young: [.1, .185, .04], under: [.055, .115, .034], wood: [.19, .095, .04], gloss: .4, thin: .6 },
  'Blue spruce': { long: .023, wide: .0016, many: 1200, flat: .06, spread: 1.05, curl: .1, old: [.085, .15, .145], young: [.18, .27, .28], under: [.13, .2, .2], wood: [.2, .125, .065], gloss: .3, thin: .4 },
  'Slender fir': { long: .021, wide: .0019, many: 1200, flat: .6, spread: .95, curl: .3, old: [.05, .11, .055], young: [.105, .2, .07], under: [.15, .22, .18], wood: [.18, .115, .055], gloss: .5, thin: .55 },
}

/** What grew in one year from one bud: a shoot with a side shoot to each hand,
 * all with needles. The rows of an instance, see XmasForkIn. */
type Fork = number[]
/** Places in the rows. */
const treeAt = 7, lightAt = 9, sidesAt = 11, countAt = 15, columnsAt = 11
/** Added to the length of the side shoots: at the end of a twig, and up the leader. */
const tip = 4, leader = 8

export function forksOf(tree: ChristmasTree, at: number, full: number): Fork[] {
  const year = yearOf(tree), forks: Fork[] = [], { height, radius } = tree
  /** `side` is the length of the side shoots against the one in the middle. */
  const grow = (from: Point3, to: Point3, side: number, end: number, thick: number, seed: number) => {
    const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2], l = Math.sqrt(x * x + y * y + z * z) || 1e-3
    // It turns its upper side to the light: up, and away from the trunk.
    const r = Math.sqrt(from[0] * from[0] + from[2] * from[2]) || 1, level = Math.sqrt(x * x + z * z) || 1e-3, lean = .8 * (from[2] * x - from[0] * z) / (r * level)
    const upright = level / l - .8 * (from[0] * x + from[2] * z) / (r * level) * y / l
    forks.push([from[0], from[1], from[2], l, x / l, y / l, z / l, at, seed, 1, 1, side + end, Math.atan2(lean, upright) + .7 * ((seed * 71) % 1 - .5), 0, thick, 0])
  }
  /** Walk along wood of some length, a year at a time. */
  const years = (length: number, visit: (from: number, to: number, left: number) => void) => {
    const many = Math.max(1, Math.round(length / year))
    for (let i = 0; i < many; i++) visit(i / many, (i + 1) / many, many - 1 - i)
  }
  for (const bough of tree.boughs) {
    // Its inner part is bare wood, and twigs take the place of side shoots.
    const roll = dice(bough.seed * .83 + .05), bare = Math.min(.3, .55 * year / bough.length), on = (t: number) => boughPoint(bough, bare + (1 - bare) * t)
    years((1 - bare) * bough.length, (a, b, left) => grow(on(a), on(b), left ? 0 : (.55 + .3 * full) * (.8 + .4 * roll()), left ? 0 : tip, .0014 + .003 * (bough.length / radius) * (1 - a), roll()))
  }
  for (const twig of twigsOf(tree)) {
    const roll = dice(twig.dice * .77 + .13), kept = Math.min(1, Math.max(0, (.3 + .8 * full ** .8 - twig.dice) / .05))
    if (!kept) continue
    const shorter = { ...twig, length: twig.length * (.6 + .4 * kept) }
    years(shorter.length, (a, b, left) => {
      const own = roll(), side = a || !left ? Math.min(1.25, .6 + .28 * left) * (.8 + .4 * roll()) * Math.min(1, Math.max(0, (.35 + .8 * full - own) / .15)) : 0
      grow(twigPoint(shorter, a), twigPoint(shorter, b), a ? side : .7 * side, left ? 0 : tip, .001 + .0012 * (1 - a), roll())
    })
  }
  // The young trunk above the topmost whorl, with a few short shoots of its own.
  const low = .86 * height, own = dice(tree.seed + .7), turn = 2 * Math.PI * own()
  years(height - low, (a, b) => grow([0, low + (height - low) * a, 0], [0, low + (height - low) * b, 0], 0, leader, .001, own()))
  for (let i = 0; i < 9; i++) {
    const y = height * (.93 + .006 * i), a = turn + 2.4 * i, long = year * (1.05 - .085 * i) * (.8 + .4 * own()), steep = .75 + .3 * own()
    grow([0, y, 0], [long * Math.cos(steep) * Math.cos(a), y + long * Math.sin(steep), long * Math.cos(steep) * Math.sin(a)], .3 * full, tip, .001, own())
  }
  return forks
}

const wide = 30, tall = 44, layer = wide * wide
/** Thin the needles out in small boxes, and see how much light comes through to
 * each: from the sky and the sides into all shoots, and straight from above,
 * where snow falls. */
export function shade(tree: ChristmasTree, forks: readonly Fork[]) {
  const span = 1.45 * tree.radius, side = 2 * span / wide, step = 1.02 * tree.height / tall
  const through = new Float32Array(layer * tall), sky = new Float32Array(layer * tall), above = new Float32Array(layer * tall), beside = new Float32Array(layer * tall)
  const box = (x: number, y: number, z: number) => {
    const i = Math.floor((x + span) / side), j = Math.floor(y / step), k = Math.floor((z + span) / side)
    return i < 0 || k < 0 || j < 0 || i >= wide || k >= wide || j >= tall ? -1 : (j * wide + k) * wide + i
  }
  for (const row of forks) {
    const l = .5 * row[3]!, b = box(row[0]! + row[4]! * l, row[1]! + row[5]! * l, row[2]! + row[6]! * l)
    if (b >= 0) through[b]! += l * (1 + 2 * (row[sidesAt]! % 4))
  }
  const thick = .032 / (side * Math.sqrt(side * step))
  for (let b = 0; b < through.length; b++) through[b] = through[b] ? Math.exp(-through[b]! * thick) : 1
  for (let j = tall - 1; j >= 0; j--) for (let k = 0; k < wide; k++) for (let i = 0; i < wide; i++) {
    const b = (j * wide + k) * wide + i, up = b + layer, inside = i > 0 && k > 0 && i < wide - 1 && k < wide - 1 && j < tall - 1
    sky[b] = through[b]! * (inside ? .28 * sky[up]! + .18 * (sky[up - 1]! + sky[up + 1]! + sky[up - wide]! + sky[up + wide]!) : 1)
    above[b] = through[b]! * (inside ? above[up]! : 1)
  }
  // From each of the four sides through all boxes.
  for (const [stride, across, forward] of [[1, wide, true], [1, wide, false], [wide, 1, true], [wide, 1, false]] as const) for (let j = 0; j < tall; j++) for (let k = 0; k < wide; k++) {
    let light = 1
    for (let i = 0; i < wide; i++) {
      const b = j * layer + k * across + (forward ? i : wide - 1 - i) * stride
      light *= through[b]!
      beside[b]! += light
    }
  }
  const lit = (b: number) => b < 0 ? 1 : Math.min(1, .62 * sky[b]! + .5 * beside[b]!)
  for (const row of forks) {
    const l = row[3]!
    row[lightAt] = lit(box(row[0]!, row[1]!, row[2]!))
    row[lightAt + 1] = lit(box(row[0]! + row[4]! * l, row[1]! + row[5]! * l, row[2]! + row[6]! * l))
  }
  return {
    light: ([x, y, z]: Point3) => lit(box(x, y, z)),
    /** How much of the snow gets there. */
    bare: ([x, y, z]: Point3) => { const b = box(x, y, z); return b < 0 ? 1 : above[b]! },
  }
}

/** Snow that lies along the end of a bough or a twig: a soft pad over a line
 * through three places. More snow lies on more ends, and longer, wider and
 * higher, until all pads of a bough are one. The rows of an instance, see XmasPadIn. */
export function padsOf(tree: ChristmasTree, at: number, snow: number, { light, bare }: ReturnType<typeof shade>): number[][] {
  const pads: number[][] = [], year = yearOf(tree), big = (year / .12) ** .6
  const lay = (length: number, own: number, size: number, point: (t: number) => Point3) => {
    const end = point(1), root = point(Math.max(0, 1 - year / length)), l = Math.min(year, length)
    // Steep twigs hold none.
    const slope = Math.abs(end[1] - root[1]) / l, free = Math.min(bare(end), 1) * Math.max(0, 1 - slope * slope)
    const load = Math.min(1, 1.9 * snow * free - .75 * own)
    if (load <= .02) return
    const from = Math.max(0, 1 - (year * (.7 + 1.1 * load) + .75 * load * load * length) / length), over = Math.min(1.03, 1 + .02 * load)
    const a = point(from), b = point(.5 * (from + over)), c = point(over)
    pads.push([...a, at, ...b, own, ...c, 0, big * size * (.013 + .034 * load), big * size * (.007 + .046 * load), light(a), light(c)])
  }
  for (const bough of tree.boughs) lay(bough.length, (bough.seed * 57.3) % 1 * .8, 1.25, (t) => boughPoint(bough, t))
  for (const twig of twigsOf(tree)) if (twig.dice < .8) lay(twig.length, (twig.dice * 71.7) % 1, 1, (t) => twigPoint(twig, t))
  return pads
}

/** Three pieces of wood and the needles, in steps, because every number of quads is a mesh of its own. */
const quadsFor = (needles: number) => 3 + Math.ceil(1.12 ** Math.ceil(Math.log(needles) / Math.log(1.12)))

/** The wood of a bough. */
const limb = ({ root, length, azimuth, rise, drop, lift, sweep, seed }: Bough, at: number, tree: ChristmasTree) =>
  [...root, length, azimuth, rise, drop, lift, sweep, .003 + .13 * tree.trunk * (length / tree.radius), at, seed]

interface Grown { forks: readonly Fork[]; shade: ReturnType<typeof shade>; pads: readonly number[][] }
export const fir: XmasPart = {
  shader,
  passes: {
    trunk: { vertex: 'xmasTrunkVS', fragment: 'xmasTrunkFS', sun: 'xmasTrunkSun', rows: 1 },
    limb: { vertex: 'xmasLimbVS', fragment: 'xmasLimbFS', sun: 'xmasLimbSun', rows: 3 },
    fork: { vertex: 'xmasForkVS', fragment: 'xmasForkFS', sun: 'xmasForkSun', rows: 4 },
    snow: { vertex: 'xmasPadVS', fragment: 'xmasPadFS', sun: 'xmasPadSun', rows: 4 },
  },
  grows: ['xmasFull', 'xmasSnow'],
  look: (s) => {
    const { long, wide: across, many, flat, spread, curl, old, young, under, wood, gloss, thin } = needlesOf[s.xmasKind]
    return [long, across, many, flat, spread, curl, gloss, thin, ...old, 0, ...young, 0, ...under, 0, ...wood, 0]
  },
  create() {
    let grown = new Map<ChristmasTree, Grown>(), full = -1
    return {
      grow(trees, s: Settings) {
        const same = full === s.xmasFull
        full = s.xmasFull
        grown = new Map(trees.map((tree, at) => {
          const known = same ? grown.get(tree) : undefined, forks = known?.forks ?? forksOf(tree, at, full), light = known?.shade ?? shade(tree, forks)
          return [tree, { forks, shade: light, pads: s.xmasSnow > 0 ? padsOf(tree, at, s.xmasSnow, light) : [] }]
        }))
      },
      aim(tree, at, { view, pixels }, draw) {
        const { forks, pads } = grown.get(tree)!, { many, wide: across } = needlesOf[tree.kind], sun = view === 'sun'
        draw('trunk', { grid: [12, 16] }, [at, 0, 0, 0])
        for (const bough of tree.boughs) draw('limb', { grid: [5, 8] }, limb(bough, at, tree))
        // As many needles as are still one pixel wide, and fewer inside the tree, where nobody can tell.
        const most = many * Math.min(1, sun ? .12 : 1.15 * pixels * across)
        for (const row of forks) {
          const light = row[lightAt + 1]!, share = sun || light > .45 ? 1 : light > .2 ? .7 : .4
          const needles = Math.max(6, Math.round(most * share * row[3]! * (1 + 2 * (row[sidesAt]! % 4))))
          row[treeAt] = at
          row[countAt] = needles
          draw('fork', { quads: quadsFor(needles) }, row)
        }
        const columns = sun || pixels < 120 ? 6 : 10
        for (const row of pads) {
          row[columnsAt] = columns
          draw('snow', { grid: [columns, 1.5 * columns] }, row)
        }
      },
    }
  },
}
