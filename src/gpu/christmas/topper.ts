import type { XmasTheme } from '../../sim/christmas'
import type { Settings } from '../../sim/settings'
import { themeColors, type Color } from './baubles'
import { cutLine, lengthOf, pieceRow, pieceRows, ribbonMesh, type Cut, type Mark } from './garlands'
import type { XmasPart } from './parts'
import { dice, skinAt, type ChristmasTree, type Point3 } from './shape'
import shader from './topper.wgsl'

const gold: Color = [.92, .56, .15]
/** The metal of the star, and of the trim on the angel and the spire. */
const metals: Readonly<Record<XmasTheme, Color>> = {
  'Red and gold': gold, 'Silver and blue': [.84, .78, .66], Nordic: gold, Jewels: gold, Candy: [.94, .6, .42], Woodland: [.86, .5, .17],
}

/** Meters from the middle of the star to its tips. Everything else goes by it. */
export const topperSize = (height: number, scale: number) => .064 * height ** .88 * scale
/** Heights of the angel and the spire, and the length of a loop of the bow, in sizes. */
const tall = { Angel: 2.5, 'Glass spire': 3, Bow: 1.25 } as const
/** No topper reaches higher above the tip than this. */
export const topperReach = (height: number, scale: number) => tall['Glass spire'] * topperSize(height, scale)
/** How far it is pushed down over the leader, in its own lengths. */
const sunk: Partial<Record<Settings['xmasTopper'], number>> = { Angel: .15, 'Glass spire': .045 }

/** The shapes that xmasFormAt in topper.wgsl knows. */
const forms = { coil: 0, spire: 1, gown: 2, sleeve: 3, ball: 4, hair: 5, feather: 6, ring: 7 } as const
/** One shape: which, where, two directions or sizes with a number each, and its
 * finest mesh. All in lengths of the whole piece, from the tip of the leader. */
interface Form { form: keyof typeof forms; at: Point3; a: Point3; a4: number; b: Point3; b4: number; mesh: readonly [number, number] }
const shape = (form: Form['form'], mesh: Form['mesh'], at: Point3, a: Point3 = [0, 0, 0], a4 = 0, b: Point3 = [0, 0, 0], b4 = 0): Form => ({ form, at, a, a4, b, b4, mesh })

/** The feathers of one wing, the ones underneath first. The wing opens to the
 * side and a little back, so that it shows from the front and from the side. */
function wing(side: number): Form[] {
  const back = .5, away: Point3 = [side * Math.cos(back), 0, -Math.sin(back)], face: Point3 = [side * Math.sin(back), 0, Math.cos(back)], list: Form[] = []
  /** `x` and `y` in the wing, the angle against level, and how far in front it lies. */
  const feather = (x: number, y: number, angle: number, length: number, wide: number, front: number) => {
    const c = Math.cos(angle), s = Math.sin(angle)
    list.push(shape('feather', [4, 8], [.022 * side + away[0] * x + face[0] * front, .7 + y, -.05 + away[2] * x + face[2] * front], [away[0] * c, s, away[2] * c], length, face, wide))
  }
  /** The bone, from the shoulder over the wrist to the end. */
  const bone = (t: number) => [.245 * t, .2 * Math.sin(1.45 * t) * (1 + .1 * t)] as const
  for (let i = 0; i < 9; i++) {
    const t = i / 8, [x, y] = bone(.7 + .3 * t)
    feather(x, y, -1.02 + 2.12 * t ** .95, .25 + .12 * Math.sin(.5 + 2.1 * t), .025, -.002 * i)
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 7, [x, y] = bone(.08 + .62 * t)
    feather(x, y, -1.42 + .36 * t, .2 + .09 * t, .029, .004 + .001 * i)
  }
  for (let i = 0; i < 12; i++) {
    const t = i / 11, [x, y] = bone(.06 + .94 * t)
    feather(x, y, -1.4 + 2.2 * t ** 1.7, .125 + .04 * t, .024, .012)
  }
  for (let i = 0; i < 11; i++) {
    const t = i / 10, [x, y] = bone(.04 + .96 * t)
    feather(x, y + .006, -1.3 + 2 * t ** 1.8, .075, .02, .019)
  }
  return list
}
/** Pleats of the gown. Keep in step with xmasGown. */
const pleats = 18
/** She stands on the tip with the leader inside her gown, hands together, head
 * a little bowed, without a face. */
const angel: readonly Form[] = [
  shape('gown', [7 * pleats, 30], [0, 0, 0]),
  ...[-1, 1].flatMap((side) => [
    ...wing(side),
    shape('sleeve', [16, 14], [.07 * side, .742, 0], [.13 * side, .575, .06], side, [.026 * side, .652, .112]),
    shape('ball', [10, 8], [.0095 * side, .692, .124], [.0095, .043, .013], .3),
  ]),
  shape('ball', [12, 8], [0, .806, .002], [.019, .05, .019], 0),
  shape('ball', [24, 16], [0, .866, .016], [.041, .054, .046], .16),
  shape('hair', [40, 24], [0, .876, .002]),
  shape('ring', [48, 8], [0, .975, -.02], [.078, .0055, 0], .3),
]

/** Loops, knot and tails of the bow, as lines that a ribbon follows. */
export function bowLines(tree: ChristmasTree, size: number) {
  const long = tall.Bow * size, wide = .5 * long, y = tree.height + .2 * long, roll = dice(tree.seed + .77), lines: { line: Mark[]; full: number; notch: number }[] = []
  const loop = (side: number, tilt: number, length: number, lean: number, back: number) => {
    const c = Math.cos(tilt), s = Math.sin(tilt), cl = Math.cos(lean), sl = Math.sin(lean)
    const d: Point3 = [side * c, s, 0], q: Point3 = [-side * s * sl, c * sl, cl]
    lines.push({
      full: wide * (.6 + .4 * length), notch: 0, line: Array.from({ length: 25 }, (_, i) => {
        const t = i / 24, a = 2 * Math.PI * t, x = .5 * (1 - Math.cos(a)), b = .3 * Math.sin(a) * (.45 + .55 * x), dx = Math.PI * Math.sin(a), db = .6 * Math.PI * Math.cos(a) * (.45 + .55 * x)
        const l = long * length, size = Math.hypot(dx, db) || 1, nd = -db / size, nq = dx / size
        return {
          at: [l * (d[0] * x + q[0] * b), y + l * (d[1] * x + q[1] * b - .1 * x * x), l * (q[2] * b) - back * long],
          out: [d[0] * nd + q[0] * nq, d[1] * nd + q[1] * nq, q[2] * nq], wide: wide * (.6 + .4 * length) * (.32 + .68 * Math.sin(Math.PI * t) ** .7),
        }
      }),
    })
  }
  for (const side of [-1, 1]) {
    loop(side, .95 + .06 * side, .74, -.55, .1)
    loop(side, -.42 + .05 * side, .8, -.3, .07)
    loop(side, .24 - .04 * side, 1, -.42, 0)
  }
  // The tails fall over the topmost boughs and lie on them.
  for (const [turn, share] of [[-.36, .3], [.44, .25], [-1.3, .22], [1.42, .26], [2.8, .24]] as const) {
    const length = share * tree.height * Math.min(1.3, .4 + .6 * size / topperSize(tree.height, 1)), phase = 6.3 * roll(), marks = 18
    lines.push({
      full: .56 * wide, notch: .8, line: Array.from({ length: marks + 1 }, (_, i) => {
        const t = i / marks, angle = Math.PI / 2 - turn + .3 * Math.sin(5 * t + phase) * t, down = y - .1 * long - length * t, open = Math.min(1, 5 * t)
        const r = .1 * long * (1 - t) + open * (skinAt(tree, down, angle) + wide * (.26 + .22 * Math.sin(15 * t + phase)))
        return { at: [r * Math.cos(angle), down, r * Math.sin(angle)], out: [Math.cos(angle), .3, Math.sin(angle)], wide: .56 * wide * (.4 + .6 * Math.min(1, 6 * t)) }
      }),
    })
  }
  // The knot goes over all of them.
  lines.push({
    full: .42 * wide, notch: 0, line: Array.from({ length: 13 }, (_, i) => {
      const a = 2 * Math.PI * i / 12
      return { at: [0, y - .02 * long + .15 * long * Math.cos(a), .13 * long * Math.sin(a) + .02 * long], out: [0, Math.cos(a), Math.sin(a)], wide: .42 * wide }
    }),
  })
  return lines
}

export const topper: XmasPart = {
  shader,
  passes: {
    star: { vertex: 'xmasStarVS', fragment: 'xmasStarFS', sun: 'xmasStarSun', rows: 1 },
    form: { vertex: 'xmasFormVS', fragment: 'xmasFormFS', sun: 'xmasFormSun', rows: 4 },
    bow: { vertex: 'xmasRibbonVS', fragment: 'xmasRibbonFS', sun: 'xmasRibbonSun', rows: pieceRows },
    halo: { vertex: 'xmasGloryVS', fragment: 'xmasGloryFS', rows: 1, blend: 'glow' },
  },
  grows: ['xmasTopper', 'xmasTopperSize'],
  look(s) {
    const [first, second, third] = themeColors[s.xmasTheme], light: Color = s.xmasTheme === 'Silver and blue' ? [1, .72, .42] : [1, .58, .2]
    return [s.xmasTopper === 'None' ? 0 : s.xmasTopperGlow, sunk[s.xmasTopper] ?? 0, 0, 0, ...light, 0, ...metals[s.xmasTheme], 0, ...first, 0, ...second, 0, ...third, 0]
  },
  create() {
    let kind: Settings['xmasTopper'] = 'None', scale = 1
    let bows = new Map<ChristmasTree, { cuts: Cut[]; full: number; notch: number }[]>()
    return {
      grow(trees, s) {
        kind = s.xmasTopper
        scale = s.xmasTopperSize
        bows = new Map(kind === 'Bow' ? trees.map((tree) => [tree, bowLines(tree, topperSize(tree.height, scale)).map(({ line, full, notch }) =>
          ({ cuts: cutLine(line, Math.max(4, Math.round(lengthOf(line) / (.55 * full)))), full, notch }))]) : [])
      },
      aim(tree, at, sight, draw) {
        if (kind === 'None') return
        const { pixels, view } = sight, size = topperSize(tree.height, scale), seen = view === 'sun' ? 20 : pixels * size
        const put = ({ form, at: place, a, a4, b, b4, mesh }: Form, length: number) => {
          // Every pleat of the gown keeps the same columns.
          const share = Math.max(.34, Math.min(1, seen / 160)), step = form === 'gown' ? pleats : 1
          const grid = [Math.max(3, step * Math.round(mesh[0] * share / step)), Math.max(3, Math.round(mesh[1] * share))] as const
          draw('form', { grid }, [forms[form], at, length, grid[0], ...place, grid[1], ...a, a4, ...b, b4])
        }
        if (kind === 'Star') {
          draw('star', { grid: [10, 13] }, [at, size, 0, 0])
          put(shape('coil', [220, 6], [0, 0, 0]), size)
        } else if (kind === 'Bow') {
          for (const { cuts, full, notch } of bows.get(tree) ?? []) for (let i = 1; i < cuts.length; i++) {
            const mesh = ribbonMesh(sight, full)
            draw('bow', mesh, pieceRow(cuts[i - 1]!, cuts[i]!, at, mesh.grid[0], full, .5, i + 1 === cuts.length ? notch : 0, 1))
          }
        } else if (kind === 'Angel') for (const one of angel) put(one, tall.Angel * size)
        else put(shape('spire', [44, 96], [0, 0, 0]), tall['Glass spire'] * size)
        if (view === 'camera' || view === 'mirror') {
          const middle = kind === 'Star' ? .52 : kind === 'Bow' ? .1 : kind === 'Angel' ? 1.75 : .42
          draw('halo', { quads: 1 }, [at, size, middle, kind === 'Star' ? 1 : kind === 'Bow' ? .1 : .6])
        }
      },
    }
  },
}
