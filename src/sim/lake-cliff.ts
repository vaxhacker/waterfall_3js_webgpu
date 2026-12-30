/**
 * The sandstone shore of the Lake cliff formation: its settings, its shape and
 * the numbers its shader reads.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { hasLakeCliff } from '@waterfallsim/studio/scene/coastal-water'
import { rockNoise, rockOut, type RockProfile } from '@waterfallsim/studio/scene/rock-profile'
import { beforeCrest, crestAt, riverSection, riverShoulder, shaped, shift, wideHalf } from '@waterfallsim/studio/scene/river-line'
import { slideFront, slides, slideTop } from '@waterfallsim/studio/scene/rock-slide'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'
export { coastalWater, hasLakeCliff, lakeLand, oceanAmplitude } from '@waterfallsim/studio/scene/coastal-water'

/** The sandstone shore of the Lake cliff formation. No other formation reads
 * these, so they can hold a finished cliff instead of zeros. */
export const lakeCliff = defineDials({
  cliffBelly: [62, 'Cliff face', -100, 100, 1, '%',
    'Turn the face from an undercut bowl into a bulging slope. Zero stands it upright.'],
  cliffShore: [-62, 'Shoreline', -100, 100, 1, '%',
    'Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove.'],
  cliffCap: [0.8, 'Cap overhang', 0, 1.5, 0.01, 'm',
    'Let the hard gray beds at the top reach out over the softer stone below them.'],
  cliffLedges: [50, 'Ledges', 0, 100, 1, '%',
    'Wear the soft beds back so that the hard ones stand out as ledges. Lower this for smoother layers.'],
  cliffSeeps: [60, 'Mineral stripes', 0, 100, 1, '%',
    'Stain the cliff with iron, manganese and algae where water seeps out between the beds.'],
  cliffCaves: [50, 'Shore caves', 0, 100, 1, '%',
    'Let the waves cut caves and a notch into the foot of the cliff.'],
  cliffTrees: [60, 'Trees on the edge', 0, 100, 1, '%',
    'Grow birch, maple and spruce along the top. Some lean out over the lake.'],
  cliffShallows: [4, 'Shallow water', 0, 14, 0.1, 'm',
    'Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue.'],
})

const shoreTerrain = [
  'cliffBelly', 'cliffShore', 'cliffCap', 'cliffLedges', 'cliffCaves', 'cliffShallows',
] as const satisfies readonly (keyof typeof lakeCliff.defaults)[]
export const cliffSettings = settingGroup({
  lock: 'Landscape',
  dials: lakeCliff,
  ground: shoreTerrain,
  words: 'sandstone lake shore headland',
})

// Append these as their own group. Saved links already address the groups
// that follow the original cliff controls by position.
export const coast = defineDials({
  beachWidth: [0, 'Beach width', 0, 10, 0.1, 'm',
    'Raise a strip of sand on each side of the waterfall. The middle stays open for the plunge. Zero restores the submerged shelf.'],
  oceanSwell: [0, 'Ocean swell', 0, 0.4, 0.01, 'm',
    'Send long crests in from the horizon. Ripple strength scales their height, Wave travel sets their pace and Shore foam colors the breakers.'],
})
export const coastSettings = settingGroup({
  lock: 'Landscape',
  dials: coast,
  ground: ['beachWidth'],
  words: 'lake cliff beach ocean sea coast tide surf waves wet sand breakers',
})

export const cliffSurface = defineDials({
  cliffFracture: [46, 'Cliff fractures', 0, 100, 1, '%',
    'Split the sandstone into blocks. Raise this to deepen the cracks between them.'],
  cliffGrain: [65, 'Rock grain', 0, 100, 1, '%',
    'Bring out the fine texture of photographed rock on the cliff face.'],
  cliffLichen: [25, 'Cliff lichen', 0, 100, 1, '%',
    'Spread patches of lichen across the stone. Set this to zero to remove them.'],
})
const surfaceTerrain = ['cliffFracture'] as const satisfies readonly (keyof typeof cliffSurface.defaults)[]
export const cliffSurfaceSettings = settingGroup({
  lock: 'Landscape',
  dials: cliffSurface,
  ground: surfaceTerrain,
  words: 'lake cliff sandstone rock texture surface weathering',
})

/** The mesh and its ice ledges depend on these. Grain, stripes and lichen can change live. */
export const lakeCliffTerrain = [...shoreTerrain, ...surfaceTerrain] as const

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// The falls leave the rock here, as in rock-contact.ts.
const outletX = -0.72, brinkZ = -3.26, brinkY = 6.48
/** The gray cap begins at this height, and the hard beds at the foot end at this one. */
export const capFoot = 5.62, shelfTop = 1.12
/** One bed, in metres. */
export const bedHeight = 0.15

const rockSeed = (s: Settings) => Math.round(s.terrainSeed) % 997 + 11

/** The front of the whole cliff. `x` runs along the shore, and in front of the
 * falls it is x of the world, so water laid on this profile lies on the stone. */
export function lakeCliffProfile(s: Settings): RockProfile {
  const slope = Math.max(0, s.cliffBelly / 100), bowl = Math.max(0, -s.cliffBelly / 100), wear = s.cliffLedges / 50
  return {
    x: outletX, top: 6.44, z: brinkZ + 0.06, foot: -s.depth - 0.4,
    // Wider than anyone sees. lakeCliffForm() ends it.
    half: 400, fade: 1, back: 0,
    // A slope grows flatter toward the lake, a bowl is deepest halfway down.
    run: 0.55 + 5.4 * slope - 0.2 * bowl, bulge: -1.15 * slope - 1.75 * bowl,
    notch: 0, beds: 0.03 + (0.085 - 0.04 * slope) * wear, bed: bedHeight, lumps: 0.1 + 0.05 * slope, wander: 0.06, bow: 0,
    seed: rockSeed(s),
    steps: [
      { y: 6.44, nose: 0.14, depth: 2.4, curve: 5, middle: 0, half: 400, cut: 0.2 + 0.5 * Math.min(1, s.cliffCap), flare: 1 },
      { y: shelfTop, nose: 0.12, depth: 0.16 + 0.12 * wear, curve: 3, middle: 0, half: 400, cut: 0.95 * slope, flare: 1 },
    ],
  }
}

type Spot = { x: number, z: number, nx: number, nz: number }

/** The shape of the whole shore. `along` counts metres of shoreline from the
 * falls, positive to the right as seen from the lake. */
export function cliffForm(s: Settings) {
  const front = lakeCliffProfile(s), plain = { ...front, beds: 0 }, { seed } = front
  // The rock of a slide has a mesh of its own. The cliff stays just behind it.
  const slide = slides(s) ? slideFront(s) : undefined
  const bedTop = slide && slide.top < slideTop ? slide.top + 0.01 : 6.44
  // Horseshoe and Victoria falls have a wide crest, and the ends of a horseshoe
  // stand out toward the lake. The shore follows it. Neither runs down a slide.
  const curved = !slide && shaped(s), lipHalf = 1.95 * s.lip + (curved ? shift(s, 0, 0.5) : 0)
  const beside = slide ? slide.half - 0.6 : lipHalf + 0.5
  // The same front without its ends. The cliff leaves it little by little, so
  // the slide runs down a nose of the cliff and not down a pillar.
  const nose = slide && { ...slide, half: 400, bow: 0 }
  // It takes over just before that rock bends back, where both face one way.
  const slideFace = (along: number, y: number) => rockOut(nose!, outletX + along, y) - brinkZ +
    mix(-0.07, 0.04, smooth(slide!.half - 0.7, slide!.half - 0.05, Math.abs(along))) +
    slide!.bow * (1 - Math.min(1, Math.abs(along) / slide!.half) ** 2)
  const noise = (x: number, id: number, y = 0) => rockNoise(x, y + 100 * id, seed)
  const chance = (i: number, id: number) => rockNoise(i, 100 * id, seed)
  const shore = s.cliffShore / 100, slope = Math.max(0, s.cliffBelly / 100), sea = s.cliffCaves / 100
  // Walk the shoreline once. Its heading bends beside the falls and wanders
  // farther out. Every point keeps its own direction toward the lake.
  const pace = 0.25, reach = 110, steps = reach / pace, phase = 0.61 * seed
  // It runs straight for as far as the rock of a slide or a wide crest reaches.
  let apart = slide ? Math.max(0, slide.half - 2.6) : curved ? Math.max(0, lipHalf - 1.4) : 0
  const heading = (along: number) => {
    const side = Math.sign(along), r = Math.abs(along), turn = Math.max(0, r - apart)
    const bend = shore < 0
      ? (side < 0 ? 1.75 : 0.16) * -shore * smooth(3.6, 9.2, turn)
      : 0.98 * side * shore * smooth(2.6, 8.2, turn)
    const settle = smooth(side < 0 ? 15 : 22, side < 0 ? 30 : 40, r)
    const bay = 0.42 * Math.sin(0.113 * r + 0.7 * side + phase) * smooth(9, 26, r) + 0.2 * Math.sin(0.31 * r + 2 * phase) * smooth(6, 14, r)
    // Far away the shore turns inland, so that no end of it shows.
    return bend * (1 - (shore < 0 && side < 0 ? 0.66 : 0.86) * settle) + bay - 1.25 * side * smooth(82, 102, r)
  }
  // Outside the water the shore goes back to its own line over a few metres. The
  // rock still stands out the way it did: turned with the short waves of Victoria
  // or in a deep bowl, places next to each other would cross.
  const crested = (spots: Spot[]) => spots.map((p): Spot =>
    ({ ...p, z: p.z + crestAt(s, p.x) * (1 - smooth(lipHalf + 0.8, lipHalf + 8, Math.abs(p.x - outletX))) }))
  const walk = (side: number) => {
    const spots: Spot[] = [{ x: outletX, z: 0, nx: 0, nz: 1 }]
    let x = outletX, z = 0
    for (let i = 1; i <= steps; i++) {
      const mid = heading(side * (i - 0.5) * pace)
      x += side * Math.cos(mid) * pace
      z += side * Math.sin(mid) * pace
      const at = heading(side * i * pace)
      spots.push({ x, z, nx: -Math.sin(at), nz: Math.cos(at) })
    }
    return curved ? crested(spots) : spots
  }
  let left = walk(-1), right = walk(1)
  // A river keeps land on both sides. Beside a wide or winding one the shore
  // turns away farther from the falls.
  const crowded = (side: number, list: Spot[]) => list.some(({ x, z }) => {
    if (z > -1 || z < -s.riverLength - 2) return false
    return side * (x - riverSection(s, -z).x) < wideHalf(s, -z) + 3.4
  })
  while (s.riverEnabled && apart < 14 && (crowded(-1, left) || crowded(1, right))) {
    apart++
    left = walk(-1)
    right = walk(1)
  }
  // Bend the face about a line inside the cliff. Measured from the lake
  // instead, the turns of a cove would fold over each other.
  function spot(along: number): Spot {
    const list = along < 0 ? left : right
    const t = Math.min(steps - 1e-6, Math.abs(along) / pace), i = Math.floor(t), f = t - i
    const a = list[i]!, b = list[i + 1]!
    const nx = mix(a.nx, b.nx, f), nz = mix(a.nz, b.nz, f), n = Math.hypot(nx, nz)
    return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) + brinkZ, nx: nx / n, nz: nz / n }
  }
  // Each cave is a few hollows that have grown into one another, some no more
  // than a slot between two beds.
  const caves = Array.from({ length: 34 }, (_, i) => {
    const side = i % 2 ? 1 : -1, slot = chance(i, 33) < 0.4
    const wide = (0.4 + 0.9 * chance(i, 2) ** 2) * (slot ? 1.8 : 1), high = (0.45 + 0.75 * chance(i, 3)) * (slot ? 0.45 : 1)
    const at = side * (4.1 + 2.9 * Math.floor(i / 2) + 2.2 * chance(i, 1))
    return [0, 1, 2].map((k) => ({
      at: at + k * (k % 2 ? 1 : -1) * wide * (0.45 + 0.5 * chance(3 * i + k, 34)),
      wide: wide * (k ? 0.45 + 0.6 * chance(3 * i + k, 35) : 1), high: high * (k ? 0.35 + 0.75 * chance(3 * i + k, 36) : 1),
      deep: (0.9 + 1.2 * chance(i, 4)) * (k ? 0.5 + 0.5 * chance(3 * i + k, 37) : 1), lean: 1.5 * (chance(3 * i + k, 42) - 0.5),
    }))
  }).flat()
  // Each metre of shoreline only needs the hollows that can reach it.
  // Below y = 1.7 the offset from raggedness and lean is at most
  // 0.3 * 0.56 + 0.75 * 1.7 < 1.45 m, in addition to the width test on u below.
  const nearby = new Map<number, typeof caves>()
  if (sea > 0) for (const cave of caves) {
    const reach = 1.4 * cave.wide * (0.55 + 0.75 * sea) + 1.45
    for (let i = Math.floor(cave.at - reach); i <= cave.at + reach; i++) {
      const list = nearby.get(i)
      if (list) list.push(cave)
      else nearby.set(i, [cave])
    }
  }
  /** Beds come in courses of one to four, each with joints of its own. */
  const courseOf = (index: number) => Math.floor(index * 0.43 + 0.8 * chance(Math.floor(index / 5), 4))
  /** Upright joints split a course of the cap into blocks. */
  function joint(along: number, course: number) {
    const wide = 0.55 + 0.95 * chance(course, 5), line = (x: number) => x / wide + 2.7 * noise(x * 0.21, 6) + 5 * chance(course, 3)
    const at = line(along), near = Math.abs(at - Math.round(at)) * wide
    // Where the pattern stretches, a joint keeps its width. Wide and low it would
    // look like a window in the wall.
    const pace = near < 0.08 ? Math.abs(line(along + 0.02) - line(along - 0.02)) * wide / 0.04 : 1
    return { crack: near / Math.min(1, Math.max(0.01, pace)), id: Math.floor(at) + 131 * course }
  }
  /** Blocks are missing here and there along the top edge. */
  const broken = (along: number) => 0.42 * chance(joint(along, 90).id, 15) ** 2 + 0.16 * noise(along * 2.3, 16)
  /** 1 inside the bed of the stream, 0 where the cap stands beside it. */
  const notch = (along: number) => 1 - smooth(lipHalf + 0.1, lipHalf + 0.55, Math.abs(along))
  /** 0 where the falls run down the face: there it is the shared profile and nothing else. */
  const free = (along: number) => smooth(beside, beside + 2.8, Math.abs(along))
  const feedHalf = (back: number) => 1.95 * s.lip + (lipHalf - 1.95 * s.lip) * (1 - smooth(0, 5, back))
  /** The ground on top, as a height over the map, so that every way across it agrees. */
  function top(x: number, shown: number) {
    const z = curved ? beforeCrest(s, x, shown) : shown
    const back = Math.max(0, brinkZ - z), r = Math.abs(x - outletX)
    const roll = 0.5 * Math.sin(0.21 * x + 0.13 * z + phase) + 0.32 * Math.sin(0.47 * x - 0.3 * z + 1.3) + 0.09 * Math.sin(1.9 * x + 1.1 * z)
    const rise = 7.5 + 0.034 * clamp(x, -10, 26) + 0.34 * roll + 0.05 * Math.min(back, 14)
    if (!s.riverEnabled) {
      // A short feed rises out of the ground.
      const bed = feedHalf(back) + 0.12 + 0.2 * Math.sin(back)
      return mix(rise, bedTop + 0.3 * smooth(1.9, 3.4, back), (1 - smooth(bed, bed + 0.45, r)) * (1 - smooth(4, 7, back)))
    }
    // A river brings its own bed and banks. The ground runs in under them,
    // follows every bend and leaves room for the bed.
    const river = smooth(0.12, 0.6, back), { x: middle, y } = riverSection(s, back), edge = Math.abs(x - middle) - wideHalf(s, back)
    const beside = mix(riverShoulder(s, x, z) - 0.05, rise, Math.max(smooth(3.8, 9, edge), smooth(18, 21.5, back)))
    const bed = mix(0.12 + 0.2 * Math.sin(back), 0.9, river)
    const cut = (1 - smooth(bed, bed + mix(0.45, 0.8, river), edge)) * (1 - smooth(s.riverLength, s.riverLength + 2, back))
    return mix(mix(rise, beside, river), mix(6.44, Math.min(brinkY - 1.05, y - s.riverDepth - 0.3), river), cut)
  }
  /** Metres from the water of the river, or of the short feed, to a place on top. */
  function bankEdge(x: number, z: number) {
    const back = Math.max(0, brinkZ - (curved ? beforeCrest(s, x, z) : z))
    return s.riverEnabled ? Math.abs(x - riverSection(s, back).x) - wideHalf(s, back) : Math.abs(x - outletX) - feedHalf(back)
  }
  /** The bed of a river lies in a trench right behind the edge, deeper than the
   * foot of the cap. A wall that recedes stays in front of it and goes back
   * below it, or the trench would hang out of the rock. */
  const trench = s.riverEnabled ? Math.min(brinkY - 1.05, riverSection(s, 0).y - s.riverDepth - 0.3) : Infinity
  let columnAt = NaN, floors: number[] = []
  function underTrench(along: number, y: number, d: number) {
    const { x, z, nx, nz } = spot(along)
    // Many heights of one column ask for the same ground.
    if (along !== columnAt) floors = []
    columnAt = along
    let front = d
    for (let back = 0.16, i = 0; -back > front - 0.1; back += 0.08, i++) {
      // The ground on top still slopes down into the trench here. The bed below
      // it already has its full depth.
      const deep = back + 0.4, floor = floors[i] ?? top(x - nx * deep, z - nz * deep), room = floor - 0.12 - y
      floors[i] = floor
      front = Math.max(front, 0.1 - back - 2.5 * Math.max(0, room))
    }
    return front
  }
  /** How far a bed has grown together with the one below it, 0 to 1. It changes
   * along the shore, so thin beds run out into thick ones. lakeBed in
   * lake-cliff.wgsl colors the stone by the same rule. */
  const closed = (bed: number, along: number) => smooth(0.36, 0.5, rockNoise(0.13 * along, 6000.5 + 3.7 * bed, seed))
  const fracture = s.cliffFracture / 100, lean = 0.48 * (chance(0, 63) - 0.5)
  const rake = (chance(1, 63) < 0.5 ? -1 : 1) * (0.23 + 0.35 * chance(2, 63))
  /** Upright joints run through several beds. A second set cuts across them
   * on a slant. Each block has its own face, bevelled back to the shared
   * joints and chipped more deeply where the two cuts meet. */
  function fractured(along: number, y: number, beds: number) {
    const mass = noise(0.46 * along, 64, 0.57 * y), chips = noise(2.7 * along, 65, 3.6 * y)
    const x = 0.68 * along + lean * y + 0.65 * mass + 0.08 * chips
    const i = Math.floor(x), u = x - i
    // A slant ends at an upright split and resumes at a different height.
    const z = 0.86 * y + rake * along + 0.62 * noise(0.55 * along, 66, 0.8 * y) - 0.09 * chips + chance(i, 67)
    const j = Math.floor(z), v = z - j
    const side = Math.min(u, 1 - u), end = Math.min(v, 1 - v)
    const bevel = clamp(Math.min(5 * side, 6 * end, 3.3 * (side + end) - 0.35), 0, 1)
    const hard = rockNoise(i, j + 6800, seed)
    const slab = 0.39 * (hard - 0.38) + 0.16 * (u - v) * (2 * hard - 1)
    const split = 0.03 + 0.22 * smooth(0.24, 0.78, 1 - mass) + 0.1 * (chips - 0.5)
    // Soft layers crumble at a joint. Harder ones can carry a shelf across
    // most of a block, even where its neighbours have lost that bed.
    const shelf = smooth(0.21, 0.85, hard + 0.55 * (chips - 0.5))
    return 0.24 * (mass - 0.45) + mix(-split, slab + beds * shelf, bevel)
  }
  // The wall and the solid core sample several heights on the same bed in one column.
  let lastAlong = NaN, lastBed = NaN, lastDepth = 0
  /** What thick and thin beds, hard and soft ones, add to a plain face. */
  function courses(along: number, y: number) {
    const k = y / bedHeight + 0.5 * rockNoise(0.6 * along, 21.5, seed), at = Math.floor(k), step = smooth(0.72, 1, k - at)
    const own = (bed: number) => {
      const hard = chance(bed, 61)
      // One bed in six is hard and stands far out, for as long as it lasts.
      return 1.5 * (chance(bed, 60) - 0.5) + (hard > 0.8 ? 2 * smooth(0.4, 0.75, rockNoise(0.16 * along, 6200.5 + 2.9 * bed, seed)) : 0)
    }
    const depth = (bed: number) => {
      if (along === lastAlong && bed === lastBed) return lastDepth
      lastAlong = along
      lastBed = bed
      lastDepth = mix(own(bed), mix(own(bed - 1), mix(own(bed - 2), own(bed - 3), closed(bed - 2, along)), closed(bed - 1, along)), closed(bed, along))
      return lastDepth
    }
    const out = step > 0 ? mix(depth(at), depth(at + 1), step) : depth(at)
    // Right under the cap the rain never reaches the stone, and it stays smoother.
    return front.beds * out * mix(1, 0.35, smooth(capFoot - 1.3, capFoot - 0.5, y)) * (0.2 + 1.5 * rockNoise(0.9 * along, 0.7 * at + 6400, seed))
  }
  /** A short joint in the middle of a level face looks like a hole in one large
   * block. There it is only a line. */
  const lines = levelJoints()
  function levelJoints() {
    const found: { at: number, low: number, high: number, depth: number }[] = [], span = 45, courses: { course: number, low: number, high: number }[] = []
    for (let index = Math.ceil(capFoot / bedHeight); index < 8.4 / bedHeight; index++) {
      const course = courseOf(index), last = courses.at(-1)
      if (last?.course === course) last.high = index
      else courses.push({ course, low: index, high: index })
    }
    const stands = (course: number, along: number) => 0.34 * chance(joint(along, course).id, 7) + 0.13 * chance(course, 9)
    for (let i = 1; i < courses.length - 1; i++) {
      const { course, low, high } = courses[i]!, under = courses[i - 1]!.course, over = courses[i + 1]!.course
      if (high - low > 2) continue
      let id = joint(-span, course).id
      for (let along = -span; along < span; along += 0.05) {
        const next = joint(along, course).id
        if (next === id) continue
        id = next
        const around = [stands(course, along - 0.1), stands(course, along + 0.1), stands(under, along), stands(over, along)]
        const level = 1 - smooth(0.08, 0.18, Math.max(...around) - Math.min(...around))
        if (level > 0) found.push({ at: along, low, high, depth: 1 - 0.85 * level })
      }
    }
    return found
  }
  function depth(along: number, index: number) {
    for (const line of lines) if (index >= line.low && index <= line.high && Math.abs(along - line.at) < 0.3) return line.depth
    return 1
  }
  /** The cliff before the waves have worked on it: how far its face lies in
   * front of the shoreline, toward the lake. */
  function face(along: number, y: number) {
    const clear = notch(along), open = free(along)
    let d = rockOut(open < 1 ? front : plain, outletX + along, y) - brinkZ
    const beds = open > 0 ? courses(along, y) : 0
    if (open > 0) d = open < 1 ? mix(d, rockOut(plain, outletX + along, y) - brinkZ + beds, open) : d + beds
    // Leave the cave roofs and the cap supporting the trees intact. Far
    // down the shore the mesh gets too coarse to resolve individual blocks.
    let cuts = 0
    if (fracture && open > 0 && y > 1.7 && y < capFoot && Math.abs(along) < 24) {
      const exposed = smooth(1.7, 2.25, y) * smooth(capFoot, 5.25, y) * smooth(24, 14, Math.abs(along))
      cuts = fracture * exposed * (fractured(along, y, beds) - beds)
    }
    d += open * cuts
    if (y > capFoot - 0.25 && clear < 1) {
      // Beside the stream the cap stands higher than the lip, and breaks
      // along upright joints into blocks.
      const level = y / bedHeight + 0.5 * rockNoise(0.6 * along, 21.5, seed), bed = Math.floor(level), step = smooth(0.72, 1, level - bed)
      const block = (index: number) => {
        const course = courseOf(index), { crack, id } = joint(along, course)
        return 0.34 * (chance(id, 7) - 0.55) - 0.13 * (crack < 0.08 ? (1 - smooth(0, 0.08, crack)) * depth(along, index) : 0) + 0.13 * (chance(course, 9) - 0.5) +
          0.07 * (chance(index, 10) - 0.5) * (0.3 + 1.4 * noise(along * 1.4 + 7 * index, 10))
      }
      const over = s.cliffCap * (0.5 + 0.8 * noise(along * 0.33, 8))
      const cap = over + mix(block(bed), block(bed + 1), step) - 0.25 * smooth(6.9, 7.7, y) ** 2
      d = mix(d, slide ? Math.max(cap, slideFace(along, y) + 0.2 + 0.5 * cap) : cap, smooth(capFoot - 0.16, capFoot + 0.02, y) * (1 - clear))
    }
    if (open > 0 && y < 2.1 && slope > 0) {
      // Hard beds stand out again near the water, in broken ledges.
      const level = y / 0.31 + 0.8 * rockNoise(0.35 * along, 41.5, seed), bed = Math.floor(level), step = smooth(0.66, 1, level - bed)
      const ledge = mix(chance(bed, 17), chance(bed + 1, 17), step) * (0.35 + noise(along * 0.8 + 5 * bed, 18))
      d += open * 0.42 * (s.cliffLedges / 50) * slope * smooth(2.1, 1.1, y) * (ledge - 0.3)
    }
    if (open > 0 && y < capFoot) {
      // Broad ribs and hollows, more of them where the slope is long.
      const down = clamp((capFoot - y) / capFoot, 0, 1), swell = noise(along * 0.13, 11) - 0.45
      d += open * down * (3 * slope * swell + 0.8 * (noise(along * 0.42, 12) - 0.5) + 0.3 * (noise(along * 1.6, 13, 0.3 * y) - 0.5))
      // The nose of a headland stands out farthest, beside the falls.
      d += open * down ** 1.4 * 2 * slope * Math.max(0, -shore) * Math.exp(-(((along + 4.6) / 3.2) ** 2))
    }
    if (s.beachWidth > 0 && open > 0) {
      // Wind and runoff cut flutes down the bluff. Keep the falling
      // stream's contact profile intact inside the notch.
      const cut = along + 0.28 * noise(along * 0.8, 51, 0.65 * y)
      const rill = Math.abs(noise(cut * 0.64, 52, y * 0.084) - 0.5)
      const ridge = 0.7 * noise(cut * 1.29, 53, 0.12 * y) - 0.95 * Math.exp(-12 * rill)
      d += open * smooth(0, 3, s.beachWidth) * (ridge + 0.68 * smooth(5.8, 0.8, y))
    }
    if (slide) {
      const away = smooth(beside, beside + 6.5, Math.abs(along))
      if (away < 1) {
        // The shoulder shares the wall's joints until the slide takes over.
        // Let them die out just outside the water-bearing mesh.
        const shoulder = smooth(slide.half + 0.1, slide.half + 1.15, Math.abs(along))
        d = mix(slideFace(along, y) + shoulder * cuts, d, mix(away, 1, smooth(capFoot - 0.16, capFoot + 0.02, y) * (1 - clear)))
      }
    } else if (open < 1 && y < 6.2) {
      // Falling water needs air in front of the rock. Its splash hollows
      // the slope out behind it, as at Miners Falls.
      const room = 1.42 * s.reach * Math.sqrt(1 - Math.max(0, y) / brinkY) - 0.42
      const over = Math.max(0, d - room + 0.12)
      d -= (1 - open) * (over * over) / (over + 0.24)
    }
    return d < 0 && y < 6.2 && y > trench - 0.9 ? underTrench(along, y, d) : d
  }
  /** The face with the caves and the notch at the waterline. */
  function out(along: number, y: number) {
    let d = face(along, y)
    const open = free(along)
    if (open <= 0 || y >= 1.7) return d
    const cut = (0.1 + 0.6 * sea * noise(along * 0.38, 14)) * Math.exp(-(((Math.max(y, -0.1) - 0.05) / 0.27) ** 2))
    let hollow = 0
    const local = nearby.get(Math.floor(along))
    if (local) {
      // The stone breaks off in pieces of many sizes, so no edge runs smooth.
      const ragged = 0.62 * (noise(along * 1.9, 38, 0.8 * y) - 0.5) + 0.34 * (noise(along * 4.3, 39, 2.6 * y) - 0.5) + 0.16 * (noise(along * 9.7, 40, 6.5 * y) - 0.5)
      for (const c of local) {
        const u = (along - c.at + 0.3 * ragged + c.lean * Math.max(0, y)) / (c.wide * (0.55 + 0.75 * sea))
        if (Math.abs(u) >= 1.4) continue
        // A flat floor just under the waves and a broken roof.
        const roof = c.high * (0.5 + 0.8 * sea), v = y > 0 ? y / roof : 0, e = u * u + v * v + 0.9 * ragged
        // A low roof slopes back over several rows of the mesh, or it would show them as steps.
        if (e < 1) hollow = Math.max(hollow, c.deep * sea * smooth(0, Math.max(0.3, 0.27 / roof), 1 - e) * (0.8 + 0.4 * noise(along * 2.7, 41, 2 * y)))
      }
    }
    d -= open * (cut + hollow)
    return d
  }
  /** The height of a line in the beds, so that a row of the mesh keeps to it. */
  const bedLine = (along: number, count: number) => bedHeight * (count - 0.5 * rockNoise(0.6 * along, 21.5, seed))
  /** 0 on the rock of a slide, whose stains run straight down, 1 on the cliff. */
  const veers = (along: number) => slide ? smooth(slide.half - 0.6, slide.half + 2.5, Math.abs(along)) : 1
  /** Places where the mouth of a cave begins or ends, and how wide that part is. */
  const mouths = sea > 0 ? caves.flatMap((c) => [-1, 1].map((side) => {
    const wide = c.wide * (0.55 + 0.75 * sea)
    return { at: c.at + side * wide, wide: 0.45 * wide + 0.2 }
  })) : []
  return { seed, bedTop, front, spot, notch, top, bankEdge, broken, mouths, face, out, veers, bedLine, chance, noise, reach: reach - 1 }
}
export type CliffForm = ReturnType<typeof cliffForm>

/** How far along the shore the water has veered on its way down to a place.
 * It takes the steepest way, so it leaves the ribs and gathers in the hollows. */
export function cliffVeer({ face, veers }: CliffForm) {
  const wide = 60, cell = 0.75, rise = 0.4, rows = 15, count = Math.round((2 * wide) / cell) + 1
  const table = new Float32Array(count * rows)
  const read = (row: number, along: number) => {
    const u = clamp((along + wide) / cell, 0, count - 1.001), i = Math.floor(u), f = u - i, k = row * count + i
    return mix(table[k]!, table[k + 1]!, f)
  }
  // From the foot of the cap down to the water, one row after the other.
  for (let row = 1; row < rows; row++) {
    const y = capFoot - (row - 0.5) * rise
    for (let i = 0; i < count; i++) {
      const along = i * cell - wide
      const aside = (face(along + 0.6, y) - face(along - 0.6, y)) / 1.2, down = (face(along, y - 0.45) - face(along, y + 0.3)) / 0.75
      const higher = along + rise * clamp((aside * Math.max(0, down)) / (1 + aside * aside), -0.9, 0.9)
      table[row * count + i] = clamp(read(row - 1, higher) + higher - along, -2.9, 2.9)
    }
  }
  return (along: number, y: number) => {
    const u = clamp((capFoot - y) / rise, 0, rows - 1.001), row = Math.floor(u)
    return veers(along) * mix(read(row, along), read(row + 1, along), u - row)
  }
}

/** strength of the stripes, width of the shallow shelf, seed of the beds, height of one */
export const lakeCliffUniforms = (s: Settings) => hasLakeCliff(s)
  ? [s.cliffSeeps / 100, s.cliffShallows, rockSeed(s), bedHeight] : [0, 0, 0, 0]
