import { tileNoise } from '../reference/noise'
import { cells, clamp, mix, paintRelief, smooth } from '../reference/relief'

type Rgb = readonly [r: number, g: number, b: number]
interface Bedding {
  seed: number
  light: Rgb
  dark: Rgb
  /** Beds in one tile, and joints along each bed. */
  beds: number
  joints: number
  /** How deep the cracks cut and how much thin layering shows between them. */
  crack: number
  laminae: number
  depth: number
  size?: number
}

/** Uneven divisions of 0–1, so no two beds or blocks match. */
function courses(random: () => number, count: number) {
  const sizes = Array.from({ length: count }, () => 0.35 + random())
  const total = sizes.reduce((sum, size) => sum + size, 0)
  let edge = 0
  return sizes.map((size) => (edge += size / total))
}
function sequence(seed: number) {
  let state = seed % 2147483647 || 1
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}

// Rock that was laid down flat. One recipe covers a massive cap of
// dolostone and the paper-thin sheets of a shale.
function bedded({ seed, light, dark, beds, joints, crack, laminae, depth, size = 256 }: Bedding) {
  const noise = tileNoise(seed)
  const random = sequence(seed * 7919)
  const tops = courses(random, beds)
  const splits = tops.map(() => courses(random, Math.max(1, joints)))
  const shifts = tops.map(() => random())
  const tones = tops.map(() => splits[0]!.map(() => random()))
  const grid = size / 256
  return paintRelief(size, depth, (u, v, out) => {
    const rough = noise(u, v, 6 * grid, 6 * grid, 5)
    let y = v + (noise(u, v, 2 * grid, 3 * grid, 3) - 0.5) * (0.05 / grid)
    y -= Math.floor(y)
    let bed = 0
    while (bed < beds - 1 && y > tops[bed]!) bed++
    const above = bed ? tops[bed - 1]! : 0
    const seam = Math.min(y - above, tops[bed]! - y) * beds
    let split = 1
    let joint = 0
    if (joints) {
      let x = u + shifts[bed]! + (noise(u, v, 5 * grid, 9 * grid, 3) - 0.5) * (0.06 / grid)
      x -= Math.floor(x)
      const edges = splits[bed]!
      while (joint < joints - 1 && x > edges[joint]!) joint++
      split = Math.min(x - (joint ? edges[joint - 1]! : 0), edges[joint]! - x) * beds
    }
    const block = smooth(0, 0.17, Math.min(seam, split))
    const sheet = laminae ? noise(u, v, 2 * grid, 46 * grid, 2) : 0
    const stain = noise(u, v, 3, 2, 3) - 0.5
    const tone = tones[bed]![joint]!
    out.h = rough * 0.6 + block * crack + sheet * laminae + tone * 0.1
    const t = clamp(rough * 0.8 + tone * 0.34 - 0.14 + stain * 0.5 + sheet * laminae * 0.5 - (1 - block) * 0.4)
    out.r = mix(dark[0], light[0], t)
    out.g = mix(dark[1], light[1], t)
    out.b = mix(dark[2], light[2], t)
  })
}

/** Rock with no bedding: a coarse grain and a few long curved cracks. */
function massive(seed: number, light: Rgb, dark: Rgb, across: number, crack: number) {
  const noise = tileNoise(seed)
  const slabs = cells(seed + 3, across, across + 1)
  return paintRelief(256, 15, (u, v, out) => {
    const rough = noise(u, v, 5, 5, 6)
    const speck = noise(u, v, 90, 90, 1)
    const bend = (noise(u, v, 3, 3, 3) - 0.5) * 0.24
    const { gap, id } = slabs(u + bend, v + bend * 0.6)
    const open = smooth(0, 0.07, gap)
    out.h = rough * 0.85 + open * crack + id * 0.12
    const t = clamp(rough * 0.8 + id * 0.24 + speck * 0.24 - 0.16 - (1 - open) * 0.3)
    out.r = mix(dark[0], light[0], t)
    out.g = mix(dark[1], light[1], t)
    out.b = mix(dark[2], light[2], t)
  })
}

/** A weathered cliff: upright ribs and gullies, stained where water runs. */
function crag(seed: number, light: Rgb, dark: Rgb, moss: Rgb) {
  const noise = tileNoise(seed)
  const rib = (u: number, v: number, x: number, y: number) => 1 - Math.abs(noise(u, v, x, y, 2) - 0.5) * 2
  return paintRelief(512, 22, (u, v, out) => {
    const bend = noise(u, v, 4, 4, 3) - 0.5
    const x = u + bend * 0.05
    const folds = rib(x, v, 7, 2) * 0.55 + rib(x, v + bend * 0.05, 17, 5) * 0.32 + rib(x, v, 38, 13) * 0.16
    const rough = noise(u, v, 26, 20, 4)
    const ledge = smooth(0.62, 0.72, noise(u, v, 3, 15, 3))
    out.h = folds * 1.5 + rough * 0.4 + ledge * 0.34
    const stain = noise(u, v, 22, 2, 3)
    const t = clamp(folds * 0.7 + rough * 0.5 - 0.34 - smooth(0.52, 0.7, stain) * 0.32)
    const green = smooth(0.52, 0.68, noise(u, v, 5, 7, 4)) * (0.35 + 0.65 * ledge) * 0.8
    out.r = mix(mix(dark[0], light[0], t), moss[0], green)
    out.g = mix(mix(dark[1], light[1], t), moss[1], green)
    out.b = mix(mix(dark[2], light[2], t), moss[2], green)
  })
}

function boulders(seed: number, light: Rgb, dark: Rgb, across: number) {
  const noise = tileNoise(seed)
  const rocks = cells(seed + 5, across)
  return paintRelief(256, 26, (u, v, out) => {
    const grain = noise(u, v, 10, 10, 4)
    const { near, gap, id } = rocks(u + (grain - 0.5) * 0.02, v)
    const round = smooth(0, 0.42, gap)
    out.h = round * 0.62 * (1 - near * 0.5) + grain * 0.22
    const t = clamp(id * 0.7 + grain * 0.45 - (1 - round) * 0.75)
    out.r = mix(dark[0], light[0], t)
    out.g = mix(dark[1], light[1], t)
    out.b = mix(dark[2], light[2], t)
  })
}

function turf(seed: number, light: Rgb, dark: Rgb) {
  const noise = tileNoise(seed)
  const tufts = cells(seed + 9, 22)
  return paintRelief(256, 20, (u, v, out) => {
    const patch = noise(u, v, 4, 4, 4)
    const blade = noise(u, v, 70, 26, 2)
    const { near, id } = tufts(u, v)
    out.h = (1 - near) * 0.55 + blade * 0.3
    const t = clamp(patch * 0.7 + id * 0.35 + blade * 0.35 - 0.25)
    out.r = mix(dark[0], light[0], t)
    out.g = mix(dark[1], light[1], t)
    out.b = mix(dark[2], light[2], t)
  })
}

/** Tree crowns seen from the side and a little above. */
function canopy(seed: number, light: Rgb, dark: Rgb) {
  const noise = tileNoise(seed)
  const crowns = cells(seed + 3, 9, 8)
  const leaves = cells(seed + 7, 44)
  return paintRelief(256, 17, (u, v, out) => {
    const { near, id, dy } = crowns(u, v)
    const ball = Math.sqrt(clamp(1 - near * near * 1.7))
    const leaf = 1 - leaves(u, v).near
    const patch = noise(u, v, 5, 5, 3)
    out.h = ball * 1.15 + leaf * 0.3 + patch * 0.2
    const t = clamp(ball * 0.5 + dy * 0.36 + id * 0.3 + leaf * 0.24 + patch * 0.3 - 0.42)
    out.r = mix(dark[0], light[0], t)
    out.g = mix(dark[1], light[1], t)
    out.b = mix(dark[2], light[2], t)
  })
}

const recipes = {
  cap: () => bedded({ seed: 11, light: [214, 201, 176], dark: [112, 99, 83], beds: 9, joints: 6, crack: 0.4, laminae: 0.06, depth: 12, size: 512 }),
  shale: () => bedded({ seed: 23, light: [126, 128, 128], dark: [50, 54, 61], beds: 27, joints: 0, crack: 0.26, laminae: 0.55, depth: 8, size: 512 }),
  lime: () => bedded({ seed: 37, light: [205, 206, 197], dark: [128, 131, 130], beds: 8, joints: 5, crack: 0.42, laminae: 0.12, depth: 11 }),
  sand: () => bedded({ seed: 41, light: [214, 170, 128], dark: [134, 88, 62], beds: 6, joints: 3, crack: 0.34, laminae: 0.3, depth: 10 }),
  red: () => bedded({ seed: 53, light: [170, 98, 78], dark: [90, 42, 40], beds: 21, joints: 0, crack: 0.28, laminae: 0.5, depth: 9, size: 512 }),
  basalt: () => massive(67, [116, 123, 133], [36, 40, 49], 5, 0.42),
  crag: () => crag(61, [176, 166, 148], [44, 44, 46], [74, 96, 50]),
  granite: () => massive(71, [214, 209, 203], [112, 111, 116], 2, 0.16),
  talus: () => boulders(83, [196, 184, 162], [62, 58, 56], 9),
  gravel: () => boulders(97, [168, 160, 146], [54, 54, 56], 22),
  turf: () => turf(101, [142, 176, 74], [36, 76, 30]),
  wood: () => canopy(113, [128, 158, 74], [22, 52, 30]),
} as const
export type Rock = keyof typeof recipes
const tiles = new Map<Rock, HTMLCanvasElement>()

/** Rock is painted the first time a diagram needs it, then kept. */
export function rock(name: Rock) {
  const kept = tiles.get(name)
  if (kept) return kept
  const tile = recipes[name]()
  tiles.set(name, tile)
  return tile
}
