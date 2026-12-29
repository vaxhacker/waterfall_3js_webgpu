import type { XmasLightColor, XmasLightShow } from '@waterfallsim/studio/scene/christmas'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { waveRound, type XmasPart } from '@waterfallsim/studio/graphics/christmas/parts'
import {
  boughPoint,
  dice,
  habits,
  skinAt,
  twigPoint,
  twigsOf,
  type ChristmasTree,
  type Point3,
} from '@waterfallsim/studio/graphics/christmas/shape'
import { drawings } from '@waterfallsim/studio/graphics/christmas/passes'

type Color = readonly [number, number, number]
/** Bulbs of each string in linear light, in the order they sit on the wire. */
export const lampColors: Readonly<Record<XmasLightColor, readonly Color[]>> = {
  'Warm white': [[1, 0.47, 0.13]],
  'Classic colors': [
    [1, 0.022, 0.012],
    [1, 0.36, 0.02],
    [0.02, 0.62, 0.06],
    [0.03, 0.13, 1],
    [1, 0.07, 0.36],
  ],
  'Candle gold': [[1, 0.32, 0.035]],
  'Ice white': [[0.5, 0.74, 1]],
  'Red and white': [
    [1, 0.02, 0.012],
    [1, 0.72, 0.46],
  ],
}
const shows: readonly XmasLightShow[] = ['Steady', 'Twinkle', 'Breathe', 'Chase']

/** How bright all lamps of a tree are together: the mean of xmasLampShow. */
export function showLevel(show: XmasLightShow, beat: number) {
  return show === 'Twinkle'
    ? 0.75
    : show === 'Breathe'
      ? 0.74 + 0.21 * Math.sin(0.6 * beat - 1.1)
      : show === 'Chase'
        ? 0.49
        : 1
}
function meanColor(s: Settings, beat: number) {
  const colors = lampColors[s.xmasLightColor],
    level = showLevel(s.xmasLightShow, beat) / colors.length
  return [0, 1, 2].map(i => level * colors.reduce((sum, color) => sum + color[i]!, 0))
}

// The string climbs evenly around the tree, so that lights.wgsl can tell from
// a height and a bearing which lamps are near. Heights go from 0 at the foot to
// 1 at the tip. It ends below the topper.
const stringEnd = 0.955
/** Trees below 3 m carry fewer lamps, and smaller ones, so that their garland,
 * balls and green show too. The same as xmasLampCount and xmasLampScale. */
export const lampCount = (s: Settings, height: number) =>
  Math.floor(Math.round(s.xmasLights) * Math.min(1, height / 3) + 0.5)
const lampScale = (height: number) => Math.min(1, height / 3) ** 0.8
/** Turns for the whole height, and meters from lamp to lamp for each meter of
 * the tree. One turn lies about 1.3 of these above the other. */
function winding(s: Settings, lamps: number) {
  const { wide, belly } = habits[s.xmasKind],
    slope = wide * s.xmasWidth,
    many = Math.max(1, lamps)
  const area = (0.89 ** (1 + belly) - (1 - stringEnd) ** (1 + belly)) / (1 + belly)
  const turns = Math.sqrt((many * Math.hypot(1, slope)) / (2 * Math.PI * 1.3 * slope * area))
  return { turns, belly, spacing: (2 * Math.PI * turns * slope * area) / many }
}
/** How a hand leads it: how deep into the tree, and how far off the even climb,
 * in turns. The same as xmasLampStray. */
function stray(order: number) {
  return {
    deep: 0.44 * (0.5 + 0.5 * Math.sin(0.83 * order + 2 * Math.sin(0.19 * order))) ** 2,
    off: 0.2 * Math.sin(0.47 * order + 1.7 * Math.sin(0.13 * order)),
  }
}

/** A lamp: where its socket meets the wire, and which way it points. */
export interface Lamp {
  at: Point3
  along: Point3
}
const bands = 40
const known = new WeakMap<ChristmasTree, readonly (readonly Point3[])[]>()
/** Places on boughs and twigs that a wire can lie on, in bands from the foot
 * up. Only twigs that no tree is without, however open. */
function perchesOf(tree: ChristmasTree) {
  const before = known.get(tree)
  if (before) return before
  const perches: Point3[][] = Array.from({ length: bands }, () => [])
  const add = (at: Point3) =>
    perches[Math.min(bands - 1, Math.max(0, Math.floor((bands * at[1]) / tree.height)))]!.push(at)
  for (const bough of tree.boughs) for (let t = 0.25; t < 1; t += 0.09) add(boughPoint(bough, t))
  for (const twig of twigsOf(tree))
    if (twig.dice < 0.5) for (const t of [0.25, 0.45, 0.65, 0.85]) add(twigPoint(twig, t))
  known.set(tree, perches)
  return perches
}
/** The lamps of a tree in their order on the wire, from the bottom up. */
export function lampsOf(tree: ChristmasTree, s: Settings): Lamp[] {
  const { height, seed } = tree,
    many = lampCount(s, height),
    { turns, belly, spacing } = winding(s, many),
    power = 1 + belly,
    perches = perchesOf(tree)
  const low = tree.skirt / height,
    whole = (1 - low) ** power,
    span = whole - (1 - stringEnd) ** power,
    roll = dice(seed + 0.23),
    apart = (0.4 * spacing * height) ** 2
  let last: Point3 = [0, 0, 0]
  return Array.from({ length: many }, (_, order) => {
    const h = 1 - (whole - (span * (order + 0.5)) / many) ** (1 / power),
      turn = 2 * Math.PI * (turns * (h - low) + seed),
      { deep, off } = stray(order)
    const cos = Math.cos(turn),
      sin = Math.sin(turn),
      y = Math.max(tree.skirt, (h + off / turns) * height),
      r = skinAt(tree, y, turn) * (1 - deep)
    let at: Point3 = [r * cos, y, r * sin],
      nearest = (0.2 * Math.min(1, height / 3)) ** 2
    // Lay it over the nearest twig, on top of the needles. Farther in or out
    // counts half: the light in xmasLampLight follows it there.
    const band = Math.floor((bands * y) / height),
      target = at
    for (let i = Math.max(0, band - 1); i <= Math.min(bands - 1, band + 1); i++)
      for (const perch of perches[i]!) {
        const x = perch[0] - target[0],
          z = perch[2] - target[2],
          far = x * x + (perch[1] - target[1]) ** 2 + z * z - 0.9 * (x * cos + z * sin) ** 2
        // Never where the lamp before is.
        if (
          far < nearest &&
          (perch[0] - last[0]) ** 2 + (perch[1] - last[1]) ** 2 + (perch[2] - last[2]) ** 2 > apart
        ) {
          nearest = far
          at = [perch[0] + 0.012 * cos, perch[1] + 0.02, perch[2] + 0.012 * sin]
        }
      }
    last = at
    // Sockets point every way, more often out and up than into the tree.
    const a = 2 * Math.PI * roll(),
      b = 2 * roll() - 1,
      flat = Math.sqrt(1 - b * b)
    const x = flat * Math.cos(a) + 0.45 * cos,
      up = b + 0.25,
      z = flat * Math.sin(a) + 0.45 * sin,
      l = Math.hypot(x, up, z) || 1
    return { at, along: [x / l, up / l, z / l] }
  })
}

/** Light that the trees throw on the scene: treeLamps in common.wgsl, two rows
 * a tree. `beat` is the clock of the light show. */
export function treeLampUniforms(s: Settings, trees: readonly ChristmasTree[], beat: number) {
  const mean = meanColor(s, beat),
    power = 0.6 * s.xmasGlow * Math.sqrt(s.xmasLights / 380)
  // Dark trees are in it too: no grass grows up through what lies under them.
  return trees.flatMap(({ x, y, z, height, radius }) => [
    x,
    y + 0.1 * height,
    z,
    height * 0.72,
    ...mean.map(c => c * power * height),
    0.7 * radius,
  ])
}

export const lights: XmasPart = {
  ...drawings.lights,
  grows: ['xmasLights', 'xmasBulb'],
  rate: s => 0.08 + 2.6 * s.xmasTempo ** 1.4,
  look: (s, _time, beat) => {
    const colors = lampColors[s.xmasLightColor],
      { turns, belly, spacing } = winding(s, Math.round(s.xmasLights))
    return [
      s.xmasGlow,
      s.xmasBulb,
      shows.indexOf(s.xmasLightShow),
      beat % waveRound,
      ...meanColor(s, beat),
      Math.round(s.xmasLights),
      ...[0, 1, 2, 3, 4].flatMap(i => [...colors[i % colors.length]!, 0]),
      colors.length,
      turns,
      belly,
      spacing,
    ]
  },
  create() {
    let grown = new Map<ChristmasTree, Lamp[]>(),
      size = 1
    return {
      grow(trees, s) {
        size = s.xmasBulb
        grown = new Map(trees.map(tree => [tree, lampsOf(tree, s)]))
      },
      aim(tree, at, { view, pixels }, draw) {
        if (view === 'sun') return
        const lamps = grown.get(tree) ?? [],
          scale = lampScale(tree.height)
        // Farther away the halo alone draws the lamp, as a point of light, and
        // the wire would be finer than a pixel.
        const solid = view === 'around' || pixels * size * scale > 110,
          wired = view === 'camera' && pixels * scale > 300
        if (solid)
          for (const [order, lamp] of lamps.entries())
            draw('bulb', { grid: [12, 14] }, [...lamp.at, at, ...lamp.along, order])
        // Four halos in one, and none for a place that stays empty.
        if (view !== 'around')
          for (let i = 0; i < lamps.length; i += 4)
            draw(
              'halo',
              { quads: 4 },
              [i, i + 1, i + 2, i + 3].flatMap(order => {
                const lamp = lamps[order]
                return lamp ? [...lamp.at, at, ...lamp.along, order] : [0, 0, 0, -1, 0, 1, 0, 0]
              }),
            )
        // The wire past three lamps, with the lamps before and after for its way.
        if (wired)
          for (let i = 0; i < lamps.length - 1; i += 3)
            draw(
              'wire',
              { grid: [6, 36] },
              [at, i, 0, 0, 0, 0].flatMap((more, k) => [
                ...lamps[Math.min(lamps.length - 1, Math.max(0, i + k - 1))]!.at,
                more,
              ]),
            )
      },
    }
  },
}
