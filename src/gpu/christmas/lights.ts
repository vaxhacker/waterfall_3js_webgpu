import type { XmasLightColor, XmasLightShow } from '../../sim/christmas'
import type { Settings } from '../../sim/settings'
import type { XmasPart } from './parts'
import { boughPoint, dice, habits, skinAt, type ChristmasTree, type Point3 } from './shape'
import shader from './lights.wgsl'

type Color = readonly [number, number, number]
/** Bulbs of each string in linear light, in the order they sit on the wire. */
export const lampColors: Readonly<Record<XmasLightColor, readonly Color[]>> = {
  'Warm white': [[1, .47, .13]],
  'Classic colors': [[1, .022, .012], [1, .36, .02], [.02, .62, .06], [.03, .13, 1], [1, .07, .36]],
  'Candle gold': [[1, .32, .035]],
  'Ice white': [[.5, .74, 1]],
  'Red and white': [[1, .02, .012], [1, .72, .46]],
}
const shows: readonly XmasLightShow[] = ['Steady', 'Twinkle', 'Breathe', 'Chase']

/** How bright all lamps of a tree are together: the mean of xmasLampShow. */
export function showLevel(show: XmasLightShow, beat: number) {
  return show === 'Twinkle' ? .75 : show === 'Breathe' ? .74 + .21 * Math.sin(.6 * beat - 1.1) : show === 'Chase' ? .49 : 1
}
function meanColor(s: Settings, beat: number) {
  const colors = lampColors[s.xmasLightColor], level = showLevel(s.xmasLightShow, beat) / colors.length
  return [0, 1, 2].map((i) => level * colors.reduce((sum, color) => sum + color[i]!, 0))
}

// The string climbs evenly around the tree, so that lights.wgsl can tell from
// a height and a bearing which lamps are near. Heights go from 0 at the foot to
// 1 at the tip. It ends below the topper.
const stringEnd = .955
/** Turns for the whole height, and meters from lamp to lamp for each meter of
 * the tree. One turn lies about 1.3 of these above the other. */
function winding(s: Settings) {
  const { wide, belly } = habits[s.xmasKind], slope = wide * s.xmasWidth, many = Math.max(1, Math.round(s.xmasLights))
  const area = (.89 ** (1 + belly) - (1 - stringEnd) ** (1 + belly)) / (1 + belly)
  const turns = Math.sqrt(many * Math.hypot(1, slope) / (2 * Math.PI * 1.3 * slope * area))
  return { turns, belly, spacing: 2 * Math.PI * turns * slope * area / many }
}
/** How a hand leads it: how deep into the tree, and how far off the even climb,
 * in turns. The same as xmasLampStray. */
function stray(order: number) {
  return { deep: .44 * (.5 + .5 * Math.sin(.83 * order + 2 * Math.sin(.19 * order))) ** 2, off: .2 * Math.sin(.47 * order + 1.7 * Math.sin(.13 * order)) }
}

/** A lamp: where its socket meets the wire, and which way it points. */
export interface Lamp { at: Point3; along: Point3 }
/** The lamps of a tree in their order on the wire, from the bottom up. */
export function lampsOf(tree: ChristmasTree, s: Settings): Lamp[] {
  const many = Math.round(s.xmasLights), { turns, belly } = winding(s), { height, boughs, seed } = tree, power = 1 + belly
  const low = tree.skirt / height, whole = (1 - low) ** power, span = whole - (1 - stringEnd) ** power, roll = dice(seed + .23)
  // skinAt looks a tenth of the height up and down. Only boughs in reach of each twentieth are asked.
  const levels = boughs.map((bough) => 20 * boughPoint(bough, .8)[1] / height)
  const floors = Array.from({ length: 21 }, (_, i) => ({ ...tree, boughs: boughs.filter((_, k) => Math.abs(levels[k]! - i - .5) < 2.6) }))
  return Array.from({ length: many }, (_, order) => {
    const h = 1 - (whole - span * (order + .5) / many) ** (1 / power), turn = 2 * Math.PI * (turns * (h - low) + seed), { deep, off } = stray(order)
    const cos = Math.cos(turn), sin = Math.sin(turn)
    let y = Math.max(tree.skirt, (h + off / turns) * height)
    const near = floors[Math.min(20, Math.floor(20 * y / height))]!, r = skinAt(near, y, turn) * (.97 - deep) + .02
    // Lay it on the nearest bough that has twigs here.
    let lift = .3 * height / turns, found = false
    for (const bough of near.boughs) {
      const c = Math.cos(bough.azimuth), n = Math.sin(bough.azimuth), t = r * (c * cos + n * sin) / bough.length
      if (t < .1 || t > 1.05 || Math.abs(r * (c * sin - n * cos)) > .32 * bough.length * (1.15 - t)) continue
      const up = boughPoint(bough, t)[1] + .014 - y
      if (Math.abs(up) < Math.abs(lift)) { lift = up; found = true }
    }
    if (found) y += lift
    // Sockets point every way, more often out and up than into the tree.
    const a = 2 * Math.PI * roll(), b = 2 * roll() - 1, flat = Math.sqrt(1 - b * b)
    const x = flat * Math.cos(a) + .45 * cos, up = b + .25, z = flat * Math.sin(a) + .45 * sin, l = Math.hypot(x, up, z) || 1
    return { at: [r * cos, y, r * sin], along: [x / l, up / l, z / l] }
  })
}

/** Light that the trees throw on the scene: treeLamps in common.wgsl, two rows
 * a tree. `beat` is the clock of the light show. */
export function treeLampUniforms(s: Settings, trees: readonly ChristmasTree[], beat: number) {
  const mean = meanColor(s, beat), power = .6 * s.xmasGlow * Math.sqrt(s.xmasLights / 380)
  // Dark trees are in it too: no grass grows up through what lies under them.
  return trees.flatMap(({ x, y, z, height, radius }) =>
    [x, y + .1 * height, z, height * .72, ...mean.map((c) => c * power * height), .7 * radius])
}

export const lights: XmasPart = {
  shader,
  passes: {
    wire: { vertex: 'xmasWireVS', fragment: 'xmasWireFS', rows: 4 },
    bulb: { vertex: 'xmasBulbVS', fragment: 'xmasBulbFS', rows: 2 },
    halo: { vertex: 'xmasHaloVS', fragment: 'xmasHaloFS', rows: 2, blend: 'glow' },
  },
  grows: ['xmasLights', 'xmasBulb'],
  rate: (s) => .08 + 2.6 * s.xmasTempo ** 1.4,
  look: (s, _time, beat) => {
    const colors = lampColors[s.xmasLightColor], { turns, belly, spacing } = winding(s)
    return [
      s.xmasGlow, s.xmasBulb, shows.indexOf(s.xmasLightShow), beat,
      ...meanColor(s, beat), Math.round(s.xmasLights),
      ...[0, 1, 2, 3, 4].flatMap((i) => [...colors[i % colors.length]!, 0]),
      colors.length, turns, belly, spacing,
    ]
  },
  create() {
    let grown = new Map<ChristmasTree, Lamp[]>(), size = 1
    return {
      grow(trees, s) {
        size = s.xmasBulb
        grown = new Map(trees.map((tree) => [tree, lampsOf(tree, s)]))
      },
      aim(tree, at, { view, pixels }, draw) {
        if (view === 'sun') return
        const lamps = grown.get(tree) ?? []
        // Farther away the halo alone draws the lamp, as a point of light.
        const solid = view === 'around' || pixels * size > 110, wired = view === 'camera' && pixels > 150
        for (const [order, { at: p, along }] of lamps.entries()) {
          const row = [...p, at, ...along, order]
          if (solid) draw('bulb', { grid: [12, 14] }, row)
          if (view !== 'around') draw('halo', { quads: 1 }, row)
          const next = lamps[order + 1]
          if (!wired || !next) continue
          const before = lamps[order - 1] ?? lamps[order]!, after = lamps[order + 2] ?? next
          draw('wire', { grid: [6, 12] }, [...p, at, ...next.at, order,
            ...[0, 1, 2].map((i) => .5 * (next.at[i]! - before.at[i]!)), 0, ...[0, 1, 2].map((i) => .5 * (after.at[i]! - p[i]!)), 0])
        }
      },
    }
  },
}
