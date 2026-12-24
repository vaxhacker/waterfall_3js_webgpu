import type { XmasKind } from '../../sim/christmas'
import type { Settings } from '../../sim/settings'
import type { XmasPart } from './parts'
import { boughPoint, dice, outline, twigPoint, twigsOf, yearOf, type Bough, type ChristmasTree, type Point3, type Twig } from './shape'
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
  'Nordmann fir': { long: .027, wide: .00156, many: 950, flat: 1, spread: 1.08, curl: .16, old: [.043, .09, .037], young: [.098, .172, .058], under: [.09, .145, .1], wood: [.115, .085, .055], gloss: .34, thin: .6 },
  'Norway spruce': { long: .018, wide: .00095, many: 1400, flat: .12, spread: .95, curl: .22, old: [.036, .074, .03], young: [.074, .13, .042], under: [.042, .08, .035], wood: [.14, .088, .05], gloss: .26, thin: .6 },
  'Blue spruce': { long: .023, wide: .00108, many: 1200, flat: .06, spread: 1.05, curl: .1, old: [.078, .128, .132], young: [.165, .238, .252], under: [.105, .16, .168], wood: [.135, .1, .066], gloss: .22, thin: .4 },
  'Slender fir': { long: .021, wide: .00128, many: 1200, flat: .6, spread: .95, curl: .3, old: [.045, .092, .047], young: [.098, .17, .07], under: [.095, .148, .112], wood: [.125, .09, .058], gloss: .3, thin: .55 },
}

/** What grew in one year from one bud: a shoot with side shoots to each hand,
 * all with needles. */
interface Fork {
  /** The rows of an instance, see XmasForkIn. */
  row: number[]
  /** The number of its twig, from 0 to 1. Snow stays longest on the lowest. */
  own: number
  /** How much of the snow gets there, and stays on it. */
  bare: number
}
/** Places in the rows. */
const treeAt = 7, lightAt = 9, sidesAt = 11, snowAt = 13, countAt = 15, columnsAt = 11
/** Added to the length of the side shoots: at the end of a twig, and up the leader. */
const tip = 4, leader = 8
/** Long shoots carry two or three pairs of side shoots, so that large trees are as full as small ones. */
const pairsOf = (row: readonly number[]) => 1 + Math.min(2, Math.floor(row[3]! / .19))
/** Meters of all shoots of a fork, as xmasSides in the shader has them. */
const reachOf = (row: readonly number[]) => { const pairs = pairsOf(row); return row[3]! * (1 + 2 * pairs * (row[sidesAt]! % 4) * (1.2 - .2 * pairs)) }

const snowOnBough = ({ seed }: Bough) => .8 * ((seed * 57.3) % 1), snowOnTwig = ({ dice: own }: Twig) => (own * 71.7) % 1
/** How white the upper needles are, and how thick it lies on an end, both from 0
 * to 1. A dusting reaches nearly every twig in the open and lies thick on none. */
const dustOf = (snow: number, bare: number, own: number) => Math.max(0, Math.min(1, 2.2 * snow * bare ** .6 - .25 * own))
const loadOf = (snow: number, bare: number, own: number) => Math.max(0, Math.min(1, 1.5 * (snow - .2) * bare - .35 * own))

export function forksOf(tree: ChristmasTree, at: number, full: number): Fork[] {
  const year = yearOf(tree), forks: Fork[] = [], { height, radius } = tree
  /** `side` is the length of the side shoots against the one in the middle. */
  const grow = (from: Point3, to: Point3, side: number, end: number, thick: number, seed: number, own: number) => {
    const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2], l = Math.sqrt(x * x + y * y + z * z) || 1e-3
    // It turns its upper side to the light: up, and away from the trunk.
    const r = Math.sqrt(from[0] * from[0] + from[2] * from[2]) || 1, level = Math.sqrt(x * x + z * z) || 1e-3, lean = .8 * (from[2] * x - from[0] * z) / (r * level)
    const upright = level / l - .8 * (from[0] * x + from[2] * z) / (r * level) * y / l
    forks.push({ row: [from[0], from[1], from[2], l, x / l, y / l, z / l, at, seed, 1, 1, side + end, Math.atan2(lean, upright) + .7 * ((seed * 71) % 1 - .5), 0, thick, 0], own, bare: 0 })
  }
  /** Walk along wood of some length, a year at a time. `at` is how far along a year begins, from 0 to 1. */
  const years = (length: number, point: (t: number) => Point3, visit: (from: Point3, to: Point3, at: number, left: number) => void) => {
    const many = Math.max(1, Math.round(length / year))
    for (let i = 0, from = point(0); i < many; i++) {
      const to = point((i + 1) / many)
      visit(from, to, i / many, many - 1 - i)
      from = to
    }
  }
  for (const bough of tree.boughs) {
    // Its inner part is bare wood, and twigs take the place of side shoots.
    const roll = dice(bough.seed * .83 + .05), bare = Math.min(.3, .55 * year / bough.length)
    years((1 - bare) * bough.length, (t) => boughPoint(bough, bare + (1 - bare) * t), (from, to, a, left) => grow(from, to, left ? 0 : (.55 + .3 * full) * (.8 + .4 * roll()), left ? 0 : tip, .0011 + .0018 * (bough.length / radius) * (1 - a), roll(), snowOnBough(bough)))
  }
  for (const twig of twigsOf(tree)) {
    const roll = dice(twig.dice * .77 + .13), kept = Math.min(1, Math.max(0, (.3 + .8 * full ** .8 - twig.dice) / .05))
    if (!kept) continue
    const shorter = { ...twig, length: twig.length * (.6 + .4 * kept) }
    years(shorter.length, (t) => twigPoint(shorter, t), (from, to, a, left) => {
      const own = roll(), side = a || !left ? Math.min(1.25, .6 + .28 * left) * (.7 + .3 * full + .3 * full ** 6) * (.8 + .4 * roll()) * Math.min(1, Math.max(0, (.35 + .8 * full - own) / .15)) : 0
      grow(from, to, a ? side : .7 * side, left ? 0 : tip, .001 + .0012 * (1 - a), roll(), snowOnTwig(twig))
    })
  }
  // The young trunk above the topmost whorl, with a few short shoots of its own.
  const low = .86 * height, own = dice(tree.seed + .7), turn = 2 * Math.PI * own()
  years(height - low, (t) => [0, low + (height - low) * t, 0], (from, to) => grow(from, to, 0, leader, .001, own(), 1))
  for (let i = 0; i < 9; i++) {
    const y = height * (.93 + .006 * i), a = turn + 2.4 * i, long = year * (1.05 - .085 * i) * (.8 + .4 * own()), steep = .75 + .3 * own()
    grow([0, y, 0], [long * Math.cos(steep) * Math.cos(a), y + long * Math.sin(steep), long * Math.cos(steep) * Math.sin(a)], .3 * full, tip, .001, own(), own())
  }
  return forks
}

const wide = 38, tall = 58, layer = wide * wide
/** Used again for every tree: what gets through each box, and the light from the sky and from the sides. */
const through = new Float32Array(layer * tall), sky = new Float32Array(layer * tall), beside = new Float32Array(layer * tall)
/** Thin the needles out in small boxes, and see how much light comes through to
 * each: from the sky and the sides into all shoots, and straight from above,
 * where snow falls. */
export function shade(tree: ChristmasTree, forks: readonly Fork[]) {
  const span = 1.45 * tree.radius, side = 2 * span / wide, step = 1.02 * tree.height / tall
  const above = new Float32Array(layer * tall).fill(1), open = new Float32Array(layer * tall).fill(1)
  through.fill(0)
  sky.fill(1)
  const box = (x: number, y: number, z: number) => {
    const i = Math.floor((x + span) / side), j = Math.floor(y / step), k = Math.floor((z + span) / side)
    return i < 0 || k < 0 || j < 0 || i >= wide || k >= wide || j >= tall ? -1 : (j * wide + k) * wide + i
  }
  for (const { row } of forks) {
    const l = .5 * row[3]!, b = box(row[0]! + row[4]! * l, row[1]! + row[5]! * l, row[2]! + row[6]! * l)
    if (b >= 0) through[b]! += .5 * reachOf(row)
  }
  const thick = .038 / (side * Math.sqrt(side * step))
  for (let j = tall - 1; j >= 0; j--) {
    // Around the tree all boxes lie in the open.
    const reach = Math.min(wide / 2 - 1, Math.ceil(1.35 * tree.radius * outline(tree.kind, (j + .5) * step / tree.height) / side) + 1), first = wide / 2 - reach, end = wide / 2 + reach
    for (let k = first; k < end; k++) for (let i = first; i < end; i++) {
      const b = (j * wide + k) * wide + i, up = b + layer
      through[b] = through[b] ? Math.exp(-through[b]! * thick) : 1
      beside[b] = 0
      if (j === tall - 1) continue
      sky[b] = through[b]! * (.28 * sky[up]! + .18 * (sky[up - 1]! + sky[up + 1]! + sky[up - wide]! + sky[up + wide]!))
      above[b] = through[b]! * above[up]!
    }
    // From each of the four sides through all of them.
    for (const [stride, across, from] of [[1, wide, first], [-1, wide, end - 1], [wide, 1, first], [-wide, 1, end - 1]] as const) for (let k = first; k < end; k++) {
      let light = 1
      for (let i = 0, b = j * layer + k * across + from * Math.abs(stride); i < 2 * reach; i++, b += stride) {
        light *= through[b]!
        beside[b]! += light
      }
    }
    for (let k = first; k < end; k++) for (let i = first; i < end; i++) {
      const b = (j * wide + k) * wide + i
      open[b] = Math.min(1, .3 * above[b]! + .4 * sky[b]! + .42 * beside[b]!)
    }
  }
  const lit = (b: number) => b < 0 ? 1 : open[b]!
  /** Steep twigs hold no snow. */
  const holds = (b: number, slope: number) => (b < 0 ? 1 : above[b]!) * Math.max(0, 1 - slope * slope)
  for (const fork of forks) {
    const { row } = fork, l = row[3]!, end = box(row[0]! + row[4]! * l, row[1]! + row[5]! * l, row[2]! + row[6]! * l)
    row[lightAt] = lit(box(row[0]!, row[1]!, row[2]!))
    row[lightAt + 1] = lit(end)
    fork.bare = holds(end, row[5]!)
  }
  return {
    light: ([x, y, z]: Point3) => lit(box(x, y, z)),
    bare: ([x, y, z]: Point3, slope: number) => holds(box(x, y, z), slope),
  }
}

/** Snow that lies along the end of a bough or a twig, on a line through three
 * places: first a thin broken crust between the needles, then a soft pad, and
 * at last all pads of a bough are one. The rows of an instance, see XmasPadIn. */
export function padsOf(tree: ChristmasTree, at: number, snow: number, { light, bare }: ReturnType<typeof shade>): number[][] {
  const pads: number[][] = [], year = yearOf(tree), big = (year / .12) ** .6
  const lay = (length: number, own: number, size: number, point: (t: number) => Point3) => {
    const end = point(1), root = point(Math.max(0, 1 - year / length)), l = Math.min(year, length)
    const load = loadOf(snow, bare(end, (end[1] - root[1]) / l), own)
    if (load < .03) return
    const from = Math.max(0, 1 - (year * (.7 + 1.1 * load) + .75 * load * load * length) / length), over = Math.min(1.03, 1 + .02 * load)
    const a = point(from), b = point(.5 * (from + over)), c = point(over)
    pads.push([...a, at, ...b, own, ...c, 0, big * size * (.012 + .04 * load ** .8), big * size * (.003 + .052 * load ** 1.4), light(a), light(c)])
  }
  for (const bough of tree.boughs) lay(bough.length, snowOnBough(bough), 1.25, (t) => boughPoint(bough, t))
  for (const twig of twigsOf(tree)) if (twig.dice < .8) lay(twig.length, snowOnTwig(twig), 1, (t) => twigPoint(twig, t))
  return pads
}

/** The wood of each shoot and the needles, in steps, because every number of quads is a mesh of its own. */
const quadsFor = (needles: number, pairs: number) => 1 + 2 * pairs + Math.ceil(1.12 ** Math.ceil(Math.log(needles) / Math.log(1.12)))

/** The wood of a bough. */
const limb = ({ root, length, azimuth, rise, drop, lift, sweep, seed }: Bough, at: number, tree: ChristmasTree) =>
  [...root, length, azimuth, rise, drop, lift, sweep, .002 + .13 * tree.trunk * (length / tree.radius), at, seed]

interface Grown { forks: readonly Fork[]; shade: ReturnType<typeof shade>; pads: readonly number[][] }
/** The shoots of each tree without snow, which take longest. */
const greens = new WeakMap<ChristmasTree, Pick<Grown, 'forks' | 'shade'> & { full: number }>()
function greenOf(tree: ChristmasTree, full: number) {
  let green = greens.get(tree)
  if (green?.full !== full) {
    const forks = forksOf(tree, tree.slot, full)
    green = { full, forks, shade: shade(tree, forks) }
    greens.set(tree, green)
  }
  return green
}

export const fir: XmasPart = {
  shader,
  passes: {
    trunk: { vertex: 'xmasTrunkVS', fragment: 'xmasTrunkFS', sun: 'xmasTrunkSun', rows: 1 },
    limb: { vertex: 'xmasLimbVS', fragment: 'xmasLimbFS', sun: 'xmasLimbSun', rows: 3 },
    fork: { vertex: 'xmasForkVS', fragment: 'xmasForkFS', sun: 'xmasForkSun', rows: 4 },
    snow: { vertex: 'xmasPadVS', fragment: 'xmasPadFS', sun: 'xmasPadSun', cut: true, rows: 4 },
  },
  grows: ['xmasFull', 'xmasSnow'],
  look: (s) => {
    const { long, wide: across, many, flat, spread, curl, old, young, under, wood, gloss, thin } = needlesOf[s.xmasKind]
    return [long, across, many, flat, spread, curl, gloss, thin, ...old, 0, ...young, 0, ...under, 0, ...wood, 0]
  },
  create() {
    let grown = new Map<ChristmasTree, Grown>()
    return {
      grow(trees, s: Settings) {
        grown = new Map(trees.map((tree) => {
          const { forks, shade: light } = greenOf(tree, s.xmasFull)
          return [tree, { shade: light, pads: s.xmasSnow > 0 ? padsOf(tree, tree.slot, s.xmasSnow, light) : [], forks: forks.map((fork) => {
            const row = fork.row.slice()
            row[snowAt] = dustOf(s.xmasSnow, fork.bare, fork.own)
            return { ...fork, row }
          }) }]
        }))
      },
      aim(tree, at, { view, pixels }, draw) {
        const { forks, pads, shade: { light } } = grown.get(tree)!, { many, wide: across } = needlesOf[tree.kind], sun = view === 'sun'
        draw('trunk', { grid: [12, 16] }, [at, ...[.02, .5, .98].map((up) => light([0, up * tree.height, 0]))])
        for (const bough of tree.boughs) draw('limb', { grid: [5, 8] }, limb(bough, at, tree))
        // As many needles as are still one pixel wide, and fewer inside the tree, where nobody can tell.
        const most = many * Math.min(1, sun ? .12 : pixels * across)
        for (const { row } of forks) {
          const lit = row[lightAt + 1]!, share = sun || lit > .45 ? 1 : lit > .2 ? .7 : .4
          const needles = Math.max(6, Math.round(most * share * reachOf(row)))
          row[treeAt] = at
          row[countAt] = needles
          draw('fork', { quads: quadsFor(needles, pairsOf(row)) }, row)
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
