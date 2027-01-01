import { freeOfBuildings } from '@waterfallsim/studio/scene/built-space'
import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { gorgeGround } from '@waterfallsim/studio/scene/gorge-places'
import { palmKinds, palmsUnmoved, type PalmKind } from '@waterfallsim/studio/scene/palms'
import { authoredSettings, defaults, draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import { waterMark } from '@waterfallsim/studio/scene/shot'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { cliffGround, cliffPalms, lakeLand } from '@waterfallsim/studio/graphics/lake-cliff'
import { palmForms } from '@waterfallsim/studio/graphics/palm-kinds'
import { alongTrunk, fallsInView, openingView, type Spot } from '@waterfallsim/studio/graphics/palm-view'
import { ownSites, plantSite } from '@waterfallsim/studio/graphics/planting'
import { bankPlan } from '@waterfallsim/studio/graphics/bank-plan'
import { trunkGround } from '@waterfallsim/studio/graphics/redwoods/sites'
import { hash } from '@waterfallsim/studio/graphics/tree-roots'

/** One palm where it stands. A clump is one palm with several trunks. */
export interface Palm {
  kind: PalmKind
  x: number
  y: number
  z: number
  height: number
  /** How far the crown stands from the foot, in trunk heights. */
  lean: readonly [x: number, z: number]
  bend: number
  phase: number
}
/** A plant with big leaves under the palms. */
export interface Shrub {
  x: number
  y: number
  z: number
  size: number
  form: 0 | 1 | 2
  turn: number
  dice: number
  leaves: number
}

/** How deep a trunk goes into the ground. */
const root = 0.18
type Side = -1 | 1
type Ground = { x: number; y: number; z: number }
/** Ground for a palm, and which way it leans. */
type Stand = Ground & { toward: Spot /** No place clear of the falls was left for it. */; tight?: boolean }
/** Where a palm would like to stand, and between which heights. */
type Wish = {
  x: number
  z: number
  toward: Spot
  low?: number
  high?: number /** Move as little as possible with the wish, among buildings. */
  steady?: boolean /** The place it has while no slider moves it. */
  usual?: Ground /** Its bank, if not the one of the place. */
  home?: Side
}
/** What sets palm number `i` apart from the others. */
const phaseOf = (i: number) => 13.71 * i + 0.7
/** Its height before any setting changes it. */
const tallness = (i: number) => 2.8 + 1.7 * hash(phaseOf(i))

/** A chain of numbers that is the same every time, whatever the settings. */
export function dice(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
const middle = -0.5
/** Half the width of the river above the falls, with room for a trunk. */
const river = 4.1
/** Where the bank leaves the water, looking out from the middle of the pool. */
function shoreline(terrain: Terrain, side: Side, z: number) {
  for (let out = 0.4; out < 9; out += 0.05)
    if (terrain.at(middle + side * out, z) > 0.06) return middle + side * out
  return middle + 3 * side
}
const wideKeys = [
  'waterfallShape',
  'fallStrength',
  'fallFlare',
  'fallTwist',
  'fallSpread',
  'lip',
  'reach',
  'riverEnabled',
  'riverWidth',
] as const
/** What makes the falls wide. Trees would jump with anything automated, and
 * with the flow, so the water always counts as high. */
export function fallsWidth(s: Settings) {
  const automated: Partial<Record<string, number>> = s.routes
  return Object.fromEntries(wideKeys.map(key => [key, (automated[key] ? defaults : s)[key]]))
}
const sightKeys = [
  'palmKind',
  'palmOther',
  'palmShare',
  'fallBend',
  'fallWave',
  'fallArch',
  'pattern',
  'space',
  'warp',
  'amplitude',
  'frequency',
  'folds',
  'pi',
] as const
/** What else decides which palms would hide the falls, as the scene has it.
 * An LFO or a morph takes no palm away. */
export function fallsSight(s: Settings) {
  const scene = authoredSettings(s)
  return Object.fromEntries(sightKeys.map(key => [key, scene[key]])) as Pick<
    Settings,
    (typeof sightKeys)[number]
  >
}
/** The falls seen from above, and the river that feeds them. */
function fallsPlan(s: Settings) {
  const high = Object.assign(draftFrame(defaults), fallsWidth(s), { flow: 24, wind: 0 })
  const marks = Array.from({ length: 21 }, (_, i) => i / 10 - 1).flatMap(across => [
    waterMark(high, 'Lip', across),
    waterMark(high, 'Impact', across),
  ])
  const left = Math.min(...marks.map(({ x }) => x)),
    right = Math.max(...marks.map(({ x }) => x))
  const banks = Math.max(river, high.riverEnabled ? high.riverWidth / 2 + 0.4 : 0)
  return {
    /** Whether a place lies under the falling water or closer to it than `room`. */
    under: (x: number, z: number, room: number) =>
      x > left - room &&
      x < right + room &&
      marks.some(mark => Math.abs(mark.x - x) < Math.max(0.6, 2 * room) && z < mark.z + room),
    /** The falls and the river above them are no ground for a palm. */
    near(x: number, z: number) {
      return (z < -1 && Math.abs(x - middle) < (z < -3 ? banks : 2.7)) || this.under(x, z, 0.45)
    },
  }
}

/** No palm of the banks stands higher. */
const banksEnd = 3.6
/** The land ends a little farther out. A palm that stands there already may stay. */
const onLand = (at: number, usual = 0) =>
  Math.max(Math.min(-10.5, usual), Math.min(Math.max(10.5, usual), at))
/** Rings around a place, and on each first the way outward. */
function* rings(outward: number) {
  for (let ring = 0; ring < 28; ring++) {
    const ways = ring ? Math.min(20, 6 + 2 * ring) : 1
    for (let k = 0; k < ways; k++) {
      const turn = outward + ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2 * Math.PI) / ways
      yield [0.4 * ring * Math.cos(turn), 0.4 * ring * Math.sin(turn)] as const
    }
  }
}
/** Ways to step aside from a building: outward if that is not much farther, and rather to the
 * side than along the pool. So a palm goes around it once while a slider moves, and not to and fro. */
const lattice = 0.4
const asides = Array.from({ length: 56 * 71 }, (_, i) => {
  const out = lattice * ((i % 56) - 25),
    along = lattice * (Math.floor(i / 56) - 35)
  return { out, along, far: Math.hypot(out < 0 ? 2 * out : out, 2 * along) }
}).sort((a, b) => a.far - b.far)
/** In a city and under a sea arch there is no going around, so a palm only takes the best place close by. */
const strayed = 2.5
const nearby = asides
  .filter(({ out, along }) => Math.hypot(out, along) < strayed + lattice)
  .sort((a, b) => Math.hypot(a.out, a.along) - Math.hypot(b.out, b.along))

/** The nearest free ground to where a palm would like to stand. If buildings leave none, the
 * nearest where they are least in its way, as `crowd` counts it, and nothing worse than `most`. */
function settle(
  s: Settings,
  terrain: Terrain,
  wish: Wish,
  taken: Ground[],
  free: (site: Ground, wish: Wish) => boolean,
  crowd: (site: Ground) => number,
  most = Infinity,
) {
  const { low = 0, high, steady } = wish,
    x = onLand(wish.x, wish.usual?.x),
    z = onLand(wish.z, wish.usual?.z),
    plan = bankPlan(s),
    side = wish.home ?? (Math.sign(x - middle) || 1)
  let best: (Ground & { crowd: number }) | undefined
  const look = (dx: number, dz: number) => {
    const site = plantSite(terrain, x + dx, z + dz, 'palm', s, 1, taken, plan, high)
    if (!site || site.y < low) return
    const inWay = crowd(site)
    if (inWay < (best?.crowd ?? most) && free(site, wish)) best = { ...site, crowd: inWay }
  }
  if (steady) {
    look(0, 0)
    // From here on by places that do not move with the wish, or a palm would go to and fro.
    const x0 = lattice * Math.round(x / lattice) - x,
      z0 = lattice * Math.round(z / lattice) - z
    const { close } = terrain.buildings!
    for (const { out, along } of close ? nearby : asides) {
      if (best?.crowd === 0) break
      if (!close || Math.hypot(x0 + side * out, z0 + along) < strayed) look(x0 + side * out, z0 + along)
    }
  } else
    for (const [dx, dz] of rings(Math.atan2(0, x - middle))) {
      look(dx, dz)
      if (best?.crowd === 0) break
    }
  return best
}

/** Tight groups, tallest in the middle and leaning away from each other. */
const groves = [
  [1, 1.6, 0.9],
  [-1, 2.4, 0.8],
  [1, 5.6, 1],
  [-1, -0.9, 0.7],
] as const
const groveOf = [0, 0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 3, 2, 0, 1, 3] as const

/** Where each palm would like to stand. Another arrangement deals other numbers. */
function wishes(s: Settings, terrain: Terrain, view: ReturnType<typeof openingView>, roots: Float32Array) {
  const { palmSide, palmDistance, palmSpread, palmSeed } = s
  /** Moving the side takes palms across one by one, until all stand on it. */
  const sided = (i: number, side: Side) =>
    palmSide && Math.sign(palmSide) !== side && hash(5.7 * i + 1.3) < Math.abs(palmSide)
      ? (-side as Side)
      : side
  const away = (out: number) =>
    palmDistance < 0 ? out + (0.15 - out) * -palmDistance : out + 4 * palmDistance
  /** A place on one bank, with the sliders applied around the middle of the group. */
  const bank = (side: Side, along: number, out: number, center: number, usual = 0): Spot => {
    const z = Math.max(
      Math.min(-2.7, usual),
      Math.min(Math.max(10, usual), center + (along - center) * palmSpread),
    )
    return [shoreline(terrain, side, z) + side * away(out * palmSpread), z]
  }
  const built = !!terrain.buildings?.space
  return (i: number): Wish => {
    const even = i % 2 ? 1 : -1,
      along = (0.35 + 0.618034 * i + 0.2371 * palmSeed) % 1,
      own = hash(3.1 * i + 17.3 * palmSeed + 0.4)
    const side = sided(i, palmSeed % 2 ? (-even as Side) : even)
    switch (s.palmPlace) {
      case 'Along the banks': {
        const [x = 0, y = -99, z = 0, first = even] = roots.subarray(4 * i, 4 * i + 4)
        const kept = !palmSeed && y > -50,
          from = first < 0 ? -1 : 1,
          to = kept ? sided(i, from) : side
        if (kept && y > banksEnd) {
          // In the opening of an arch there is little room to go anywhere.
          const own = x < middle ? -1 : 1,
            far = Math.abs(x - middle),
            step = far * (palmSpread - 1) + 2 * palmDistance
          return {
            x: middle + sided(i, own) * (far + Math.max(-0.75, Math.min(0.75, step))),
            z,
            toward: [-from, 0],
            low: 3.2,
            high: 10,
            usual: { x, y, z },
          }
        }
        // One that stands far back beside the river stays there. Between it and the pool there is no place for it.
        const at = kept
          ? bank(to, z, from * (x - shoreline(terrain, from, z)), built && z < -2.7 ? z : 3, built ? z : 0)
          : bank(to, -1.4 + 8.4 * along, 0.4 + 2.4 * own, 3)
        return {
          x: at[0],
          z: at[1],
          toward: [-to, 0],
          ...(kept && built ? { usual: { x, y, z }, high: banksEnd } : {}),
        }
      }
      case 'In groves': {
        const grove = groves[groveOf[i % 16]!]!,
          to = sided(i, palmSeed % 2 ? (-grove[0] as Side) : grove[0])
        const shift = palmSeed ? 2.4 * (hash(7.9 * grove[1] + palmSeed) - 0.5) : 0
        const angle = 2.39996 * i + 1.7 * palmSeed,
          far = (0.5 + 0.12 * i) * palmSpread
        const z = grove[1] + shift,
          x = shoreline(terrain, to, z) + to * away(grove[2])
        return {
          x: x + far * Math.cos(angle),
          z: z + far * Math.sin(angle),
          toward: [0.75 * Math.cos(angle) - 0.6 * to, 0.75 * Math.sin(angle)],
        }
      }
      case 'Over the water': {
        const [x, z] = bank(side, -0.6 + 7.6 * along, 0.3, 3.2)
        return { x, z, toward: [-1.15 * side, 0.4 * Math.sin(5 * i + palmSeed)] }
      }
      case 'Framing the falls': {
        // Spread sets how far into the picture they reach, distance how far aside.
        const row = i >> 1,
          depth = 0.4 + 0.05 * palmSpread * (row + (palmSeed ? own : 0))
        const aside = 0.13 * ((row + palmSeed) % 4)
        const [x, z] = view.at(
          depth,
          side * (0.82 + palmSpread * aside) * (1 + (palmDistance < 0 ? 0.25 : 0.6) * palmDistance),
        )
        // Seen from beside the pool, the wish can cross its middle while a slider moves. The palm keeps its bank.
        const home: Side = view.at(0.4 + 0.05 * row, side * (0.82 + aside))[0] < middle ? -1 : 1
        return {
          x,
          z,
          toward: [-1.2 * side * view.right[0], -1.2 * side * view.right[1]],
          ...(built ? { home } : {}),
        }
      }
      case 'Far shore': {
        const [x, z] = bank(side, -2.4 + 2.5 * along, 0.3 + 2.2 * own, -1.2)
        return { x, z, toward: [-0.7 * side, 0.55], high: 3.4 }
      }
      case 'On the cliff': {
        // The brink faces the pool, so farther back is away from it.
        const back = Math.max(
          0.1,
          0.5 + 1.5 * own * palmSpread + (palmDistance < 0 ? 0.5 : 2.4) * palmDistance,
        )
        return {
          x: middle + side * (river + 0.2 + 3.6 * along * palmSpread),
          z: -3 - back,
          toward: [-0.4 * side, 0.7],
          low: 3.2,
          high: 10,
        }
      }
    }
  }
}

const around = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const
/** Points of a trunk above its foot. */
type Trunk = readonly { x: number; up: number; z: number; near: number }[]
/** The trunk palm number `i` would have at its usual size, along the curve of gvAxis in palm-grove.wgsl. */
function trunkOf(i: number, toward: Spot, palmKind: PalmKind, palmLean: number): Trunk {
  const usual = { palmKind, palmOther: palmKind, palmShare: 0, palmHeight: 1, palmLean, palmCurve: 1 }
  const palm = growPalm(usual, i, { x: 0, y: -root, z: 0, toward })
  // Closer together near the foot, where a trunk passes low over the ground.
  return [0.12, 0.16, 0.2, 0.24, 0.28, 0.34, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(t => {
    const [x, up, z] = alongTrunk(palm, t)
    return { x, up, z, near: Math.min(1, 2 * t) }
  })
}
/** Whether a trunk meets no rock on its way, with this much room around it. */
const open = (terrain: Terrain, { x, y, z }: Ground, trunk: Trunk, room: number) =>
  trunk.every(at =>
    around.every(
      ([dx, dz]) => terrain.at(x + at.x + room * at.near * dx, z + at.z + room * at.near * dz) < y + at.up,
    ),
  )
/** The highest deck of a city that a palm comes up through. */
const deck = 1.3
/** How much buildings are in the way of palm number `i`, with this much room around it: 0 if they
 * are clear of it, a little if they only reach into its crown, and more for each part of its trunk.
 * Judged at its usual size, or it would step aside while a slider moves. */
const crowding = (
  terrain: Terrain,
  i: number,
  { x, y, z }: Ground,
  toward: Spot,
  lean: number,
  room: number,
) => {
  const { buildings } = terrain
  if (!buildings?.space) return 0
  const up = tallness(i)
  const free = (t: number, radius: number) =>
    freeOfBuildings(
      terrain,
      x + lean * t * up * toward[0],
      y + t * up,
      z + lean * t * up * toward[1],
      radius + room,
    )
  // The decks of a city lie over the ground, and a palm may come up through one.
  const low = buildings.city ? deck / up : 0
  const parts = [0.12, 0.25, 0.4, 0.55, 0.7, 0.85].filter(t => t > low && !free(t, 0.15)).length
  if (parts) return 2 + parts
  return free(0.93, 1.7) ? 0 : buildings.city && free(0.93, 0.9) ? 1 : 2
}

/** More than any number of fronds. */
const walled = 100
/** How many fronds a plain palm has in the rock of an arch, and `walled` if its trunk is in it. It has
 * the shape palms.wgsl gives it by default. Hardly a place under an arch is clear of every frond, so
 * there a palm moves for its trunk only, to where the fewest of them are in the way. */
function inRock(terrain: Terrain, i: number, { x, y, z }: Ground, lean: number, room: number) {
  const up = tallness(i),
    phase = phaseOf(i),
    free = ([x, y, z]: readonly [number, number, number], radius: number) =>
      freeOfBuildings(terrain, x, y, z, radius)
  const axis = (t: number) =>
    [
      x + lean * up * 0.2 * (t - 0.65 * t * (1 - t)),
      y - root + up * t,
      z + 0.31 * Math.sin(4 * t + phase) * t,
    ] as const
  const bark = (t: number) => 0.146 * (1 - defaults.palmTaper * t) + 0.084 * Math.exp(-12 * t)
  // A palm may well grow at the foot of the rock, so its lowest half meter does not count. Nor does the
  // very top, where the fronds begin.
  for (let t = 2 / 12; t < 0.95; t += 1 / 12) if (!free(axis(t), bark(t) + room)) return walled
  let hit = 0
  for (let k = 1; k <= defaults.palmFronds; k++) {
    const age = k / defaults.palmFronds,
      angle = phase + 2.39996 * k,
      own = hash(angle),
      a = Math.cos(angle),
      b = Math.sin(angle)
    const reach = 1.18 + 0.43 * own + 0.83 * age,
      aside = 0.3 * reach * (((7 * own) % 1) - 0.5),
      fall = 0.96 + 1.48 * age,
      foot = axis(1 - 0.05 * age)
    hit += +![0.3, 0.5, 0.7, 0.85, 1].every(t =>
      free(
        [
          foot[0] + t * (a * reach - t * b * aside),
          foot[1] + t * (1.95 - 0.67 * age - t * fall),
          foot[2] + t * (b * reach + t * a * aside),
        ],
        0.1,
      ),
    )
  }
  return hit
}

/** Where the palms stood before they could be placed. */
const plainPlaces = (roots: Float32Array) =>
  Array.from({ length: 16 }, (_, i): Stand => {
    const [x = 0, y = 0, z = 0, side = 1] = roots.subarray(4 * i, 4 * i + 4)
    return { x, y, z, toward: [-side, 0] }
  })
/** A palm that grew into a temple stands to its side instead. The farther back, the farther
 * out, so that no column is before or behind it as one looks over the pool. */
const besideRuins = ({ x, z }: Ground): Wish => {
  const side = Math.sign(x - middle)
  return { x: side * (7.4 + 0.6 * Math.max(0, 2.8 - z)) - 0.7, z, toward: [-side, 0], high: banksEnd }
}
/** The shortest of the first four stands on the cliff, in the opening of the arch. An upright
 * picture shows no more than that and the falls. */
const behindArch = (s: Settings): Wish => ({
  x: s.riverEnabled ? middle + river : -1.6,
  z: -7.5,
  toward: [-1, 0],
  low: 3.2,
  high: 10,
})
/** Rooted places with those of palms clear of every building. The heights of a land know
 * nothing of what is built on it, so a palm whose place is in a column or under an arch gets the
 * nearest free one farther from the falls. If there is none it takes the best there is, or keeps
 * its old one. This goes by the land alone, like the places themselves. */
export function palmRoots(
  s: Settings,
  terrain: Terrain,
  rooted: Float32Array<ArrayBuffer>,
): Float32Array<ArrayBuffer> {
  if (lakeLand(s)) return rooted
  const { bare } = terrain
  if (bare) {
    // The rock of a slope covers some. Those alone move, and look as they always did.
    // All places are looked at, because a hand can add palms while the land stands.
    const own = palmRoots(s, bare, rooted),
      covered = (i: number) =>
        own[4 * i + 1]! > -50 &&
        terrain.at(own[4 * i]!, own[4 * i + 2]!) > bare.at(own[4 * i]!, own[4 * i + 2]!) + 0.05
    const hidden = Array.from({ length: 16 }, (_, i) => i).filter(covered)
    if (!hidden.length) return own
    const roots = own.slice(),
      stands = findGround(Object.assign(draftFrame(s), { palms: 16 }), terrain, own)
    for (const i of hidden)
      roots.set(stands[i] ? [stands[i].x, stands[i].y, stands[i].z] : [0, -99, 0], 4 * i)
    return roots
  }
  if (!terrain.buildings?.space) return rooted
  const roots = rooted.slice()
  const places = plainPlaces(roots).map(at => ({ ...at, y: at.y + root }))
  const { close, city } = terrain.buildings,
    arched = close && !city
  const kept = places.map(
    (at, i) =>
      at.y < -50 ||
      !(arched
        ? inRock(terrain, i, at, at.toward[0], 0) >= walled
        : crowding(terrain, i, at, at.toward, 0.2, 0)),
  )
  const taken: Ground[] = places.filter((_, i) => kept[i])
  for (const [i, at] of places.entries()) {
    if (kept[i]) continue
    const ruined = s.region === 'Ancient ruins',
      apart = (place: Ground) => taken.every(({ x, z }) => Math.hypot(place.x - x, place.z - z) > 2)
    const far = (place: Ground) => Math.hypot(place.x - at.x, place.z - at.z)
    // A meter away counts like two fronds.
    const crowd = (place: Ground) =>
      arched
        ? inRock(terrain, i, place, at.toward[0], 0.03) + 2 * far(place)
        : crowding(terrain, i, place, at.toward, 0.2, close ? 0.1 : 0.3)
    const site =
      (ruined && i === 3 && settle(s, terrain, behindArch(s), taken, apart, crowd, 1)) ||
      settle(
        s,
        terrain,
        ruined ? besideRuins(at) : { ...at, steady: close },
        taken,
        place =>
          at.toward[0] * (place.x - at.x) <= (close ? 0.8 : 0) &&
          apart(place) &&
          // Behind the arch nobody would see it.
          (!arched || place.z > at.z - 0.5),
        crowd,
        arched ? walled : crowding(terrain, i, at, at.toward, 0.2, 0),
      )
    taken.push(site ?? at)
    if (site) roots.set([site.x, site.y - root, site.z], 4 * i)
  }
  return roots
}

/** The ground of every palm, with a gap for one that finds none. What the palms
 * look like never moves them. `roots` are the places palms always had on the banks. */
export function findGround(
  s: Settings,
  terrain: Terrain,
  roots: Float32Array,
): readonly (Stand | undefined)[] {
  const count = Math.min(16, Math.floor(s.palms)),
    taken: Ground[] = [],
    wood = trunkGround(s, terrain)
  /** Whether the rock of a slope covers a place. */
  const { bare } = terrain,
    rock = (x: number, z: number) => !!bare && terrain.at(x, z) > bare.at(x, z) + 0.05
  if (!count) return []
  const top = ownSites(s)
  if (top) {
    const places = palmsUnmoved(s)
      ? plainPlaces(roots).slice(0, count)
      : cliffPalms(s, count, hash, top).map(at => ({ ...at, y: at.y - root }))
    return places.map(at => (wood(at.x, at.z, 0.35) ? undefined : at))
  }
  const falls = fallsPlan(s),
    view = openingView(s),
    steady = !!terrain.buildings?.space
  /** Only a palm that would stand in the falls, in a trunk or grow into rock gives up the place it had. */
  const fits = (site: Ground, i: number, toward: Spot) =>
    (site.y > banksEnd + root || !falls.under(site.x, site.z, 0)) &&
    !wood(site.x, site.z, 0.35) &&
    !rock(site.x, site.z) &&
    open(terrain, site, trunkOf(i, toward, 'Coconut', 0.3), 0)
  const atHome = (site: Ground, usual: Ground) => Math.hypot(site.x - usual.x, site.z - usual.z) < 0.8
  const stand = (want: Wish, i: number): Stand | undefined => {
    // Judge a place by the trunks of every kind, or a palm would step aside while a slider moves.
    const up = tallness(i),
      plain = trunkOf(i, want.toward, 'Coconut', 0.3)
    const trunks = palmKinds.flatMap(kind => [0.1, 0.3, 0.5].map(lean => trunkOf(i, want.toward, kind, lean)))
    const crown = ({ x, z }: Ground, lean: number): Spot => [
      x + lean * up * want.toward[0],
      z + lean * up * want.toward[1],
    ]
    const firm = (site: Ground, { low }: Wish) =>
      !wood(site.x, site.z, 0.35) &&
      !rock(site.x, site.z) &&
      !falls.near(site.x, site.z) &&
      !view.blocked(site.x, site.z) &&
      // Up on the cliff a crown is above the water.
      (!!low || !falls.under(...crown(site, 0.3), 0.2)) &&
      open(terrain, site, plain, 0.35)
    const clear = (site: Ground, wish: Wish) =>
      !view.blocked(...crown(site, 0.5), true) &&
      firm(site, wish) &&
      trunks.every(trunk => open(terrain, site, trunk, 0.35))
    const beside = (site: Ground) => (site.x - middle) * (want.home ?? want.x - middle) > 0
    const own = (site: Ground, wish: Wish) => beside(site) && clear(site, wish)
    /** Good enough for the places palms always had. Close to its own a palm keeps what it had there, so the first step of a slider takes none away. */
    const mild = (site: Ground, { low, usual }: Wish) =>
      usual && atHome(site, usual)
        ? fits(site, i, toward)
        : beside(site) &&
          !wood(site.x, site.z, 0.35) &&
          !rock(site.x, site.z) &&
          !((!usual || !low || s.riverEnabled) && falls.near(site.x, site.z)) &&
          !view.blocked(site.x, site.z) &&
          !view.blocked(...crown(site, 0.5), true) &&
          (!!low || !falls.under(...crown(site, 0.3), 0.2)) &&
          open(terrain, site, plain, 0)
    /** On its own bank if it can, then on the other one. In a narrow place it may
     * stand before the falls, with room for a plain trunk only. */
    const { x, z, toward } = want,
      above = terrain.buildings?.city ? deck : 0
    const crowd = (site: Ground) => {
      if (want.usual && atHome(site, want.usual)) return crowding(terrain, i, site, toward, 0.2, 0)
      const most = Math.max(...[0.1, 0.3].map(lean => crowding(terrain, i, site, toward, lean, 0.1)))
      if (!steady || most > 2) return most && most + 3
      const walled = trunks.filter(
        trunk =>
          !trunk.every(
            at =>
              at.up < above || freeOfBuildings(terrain, site.x + at.x, site.y + at.up, site.z + at.z, 0.2),
          ),
      ).length
      return walled ? 3 + walled / 6 : most
    }
    const find = (wish: Wish): Stand | undefined => {
      let best: ReturnType<typeof settle>,
        tight = false
      const look = (steady: boolean, crowd: (site: Ground) => number) => {
        for (const free of steady ? [mild, clear, firm] : [own, clear, firm]) {
          const site = settle(s, terrain, { ...wish, steady }, taken, free, crowd, best?.crowd)
          if (site) {
            best = site
            tight = free === firm
          }
          // Rather a frond at a wall than a palm that jumps to the other bank.
          if (best && best.crowd <= 2) break
        }
      }
      if (steady) look(true, crowd)
      if (!best) look(false, () => 0)
      if (!best) return undefined
      taken.push(best)
      return { x: best.x, y: best.y - root, z: best.z, toward, tight }
    }
    // Land without a cliff has the banks to offer.
    return find(want) ?? (want.low ? find({ x, z, toward }) : undefined)
  }
  const place = () => {
    const wish = wishes(s, terrain, view, roots)
    return Array.from({ length: count }, (_, i) => stand(wish(i), i))
  }
  const asBefore = () => {
    const places = plainPlaces(roots)
    const kept = places.map((at, i) => at.y > -50 && fits({ ...at, y: at.y + root }, i, at.toward))
    taken.push(...places.filter((_, i) => kept[i]))
    return places.slice(0, count).map((at, i) => (kept[i] ? at : at.y > -50 ? stand(at, i) : undefined))
  }
  if (!bare) return palmsUnmoved(s) ? asBefore() : place()
  // Only those whose foot the rock of a slope covers look for another place.
  const before = findGround(s, bare, roots),
    covered = (at: Stand | undefined) => !!at && rock(at.x, at.z)
  if (!before.some(covered)) return before
  taken.push(...before.flatMap(at => (at && !covered(at) ? { x: at.x, y: at.y + root, z: at.z } : [])))
  const wish = wishes(s, bare, view, roots),
    plain = plainPlaces(roots)
  return before.map((at, i) => (covered(at) ? stand(palmsUnmoved(s) ? plain[i]! : wish(i), i) : at))
}
type Stands = ReturnType<typeof findGround>

/** The palms of each place as its looks shape them. Judged by these instead of
 * by the sliders, no palm comes or goes while one of them moves. */
function usualShapes(s: Settings) {
  const { palmKind, palmOther, palmShare } = fallsSight(s),
    usual = { palmKind, palmOther, palmShare, palmHeight: 1, palmCurve: 1, palmSkirt: 0 }
  switch (s.palmPlace) {
    case 'Over the water':
      return [
        { ...usual, palmLean: 0.5, palmCurve: 1.4 },
        { ...usual, palmLean: 0.4, palmHeight: 1.2 },
      ]
    case 'In groves':
      return [{ ...usual, palmLean: 0.3, palmSkirt: 0.5 }]
    case 'Framing the falls':
      return [
        { ...usual, palmLean: 0.3 },
        { ...usual, palmLean: 0.5 },
      ]
    default:
      return [
        { ...usual, palmLean: 0.3 },
        { ...usual, palmLean: 0, palmHeight: 1.25 },
      ]
  }
}
/** Leave out every palm that would stand amid the falls as the scene opens, or
 * hide more than a fifth of them together with the ones before it. One that found
 * no place clear of them may hide only a sliver. Palms on the ground they always
 * had stay. */
export function clearFalls(s: Settings, stands: Stands): Stands {
  if (palmsUnmoved(s)) return stands
  const shapes = usualShapes(s),
    falls = Object.assign(draftFrame(defaults), fallsWidth(s), fallsSight(s), { wind: 0 })
  let hidden = fallsInView(s, falls).flatMap(view =>
    shapes.map(shape => ({ view, shape, points: new Set<number>() })),
  )
  return stands.map((stand, i) => {
    if (!stand) return undefined
    const own = hidden.map(({ view, shape }) => view.hides(growPalm(shape, i, stand), shape))
    if (own.every(({ points }) => !points.length)) return stand
    const next = hidden.map((before, k) => ({
      ...before,
      points: new Set([...before.points, ...own[k]!.points]),
    }))
    if (
      own.every(({ amid }) => amid) ||
      next.some(({ view, points }) => points.size > 0.2 * view.points) ||
      (stand.tight && own.some(({ points }, k) => points.length > 0.05 * hidden[k]!.view.points))
    )
      return undefined
    hidden = next
    return stand
  })
}
/** The palms of a grove: on firm ground, and clear of the falls. */
export const standPalms = (s: Settings, terrain: Terrain, roots: Float32Array) =>
  clearFalls(s, findGround(s, terrain, roots))
/** A grove on ground that was found for it. */
export const growPalms = (s: Settings, stands: Stands) =>
  stands.flatMap((stand, i) => (stand ? growPalm(s, i, stand) : []))
type PalmShape = Pick<
  Settings,
  'palmKind' | 'palmOther' | 'palmShare' | 'palmHeight' | 'palmLean' | 'palmCurve'
>
/** Palm number `i` of a grove, on its own ground. */
export function growPalm(s: PalmShape, i: number, { x, y, z, toward }: Stand): Palm {
  const phase = phaseOf(i)
  // Spread the second kind evenly instead of leaving it to luck.
  const kind = 100 * ((0.31 + 0.618034 * i) % 1) < s.palmShare ? s.palmOther : s.palmKind
  const form = palmForms[kind],
    own = hash(phase * 1.7),
    plain = kind === 'Coconut'
  const height = tallness(i) * s.palmHeight * form.height
  // Straight kinds stand straight. A jungle palm reaches for the light.
  const bow = plain ? 1 : 0.45 + 0.8 * Math.abs(form.bend) * (0.35 + own)
  const lean = s.palmLean * bow,
    stray = plain ? 0 : 0.3 * bow * s.palmLean * (2 * hash(phase * 2.9) - 1)
  const pull = Math.hypot(...toward) || 1
  return {
    kind,
    x,
    y,
    z,
    height,
    phase,
    lean: [lean * toward[0] + (stray * toward[1]) / pull, lean * toward[1] - (stray * toward[0]) / pull],
    bend: form.bend * s.palmCurve * (plain ? 1 : 0.6 + 0.7 * own),
  }
}

export const shrubLimit = 90
/** Big leaves around the feet of the palms. Raising the setting only adds plants.
 * A palm that is left out of the `ground` takes its own along, and no others. */
export function underPalms(
  s: Settings,
  terrain: Terrain,
  ground: readonly (Ground | undefined)[],
  kept = ground,
): Shrub[] {
  const count = Math.round((shrubLimit * s.palmUnder) / 100),
    shrubs: Shrub[] = [],
    homes = ground.filter(home => home !== undefined)
  if (!count || !homes.length) return shrubs
  const taken: Ground[] = homes.map(({ x, y, z }) => ({ x, y, z }))
  const plan = bankPlan(s)
  const random = dice(90217),
    top = lakeLand(s) ? cliffGround(s) : gorgeLand(s) ? gorgeGround(s) : undefined
  for (let i = 0; i < 2 * shrubLimit && taken.length < homes.length + count; i++) {
    const home = homes[Math.floor(random() * homes.length)]!
    const angle = 2 * Math.PI * random(),
      far = 0.45 + 1.5 * random() ** 1.4
    const shrub = growShrub(home, random)
    // On a lake cliff the ground goes on behind a palm, and may end in front of it.
    const site = top
      ? top(home.x + 0.7 * far * Math.cos(angle), home.z - far * Math.abs(Math.sin(angle)))
      : plantSite(
          terrain,
          home.x + far * Math.cos(angle),
          home.z + far * Math.sin(angle),
          'shrub',
          s,
          9,
          taken,
          plan,
        )
    if (!site) continue
    taken.push(site)
    if (kept.includes(home)) shrubs.push({ ...shrub, x: site.x, y: site.y - 0.03, z: site.z })
  }
  return shrubs
}
/** One plant with big leaves. It always takes five numbers from the chain. */
export function growShrub(foot: Ground, random: () => number): Shrub {
  const pick = random(),
    size = random(),
    turn = 2 * Math.PI * random(),
    own = random(),
    many = random()
  const form = pick < 0.5 ? 0 : pick < 0.72 ? 1 : 2
  return {
    ...foot,
    size: 0.62 + 0.6 * size,
    form,
    turn,
    dice: own,
    leaves: [6, 6, 13][form]! + Math.floor(4 * many),
  }
}
