import { patchBits, readPatches, type Patch } from '@waterfallsim/studio/scene/placed-patches'
import { floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import { poolAxis, poolHead } from '@waterfallsim/studio/scene/resort'
import { bankPlan, type BankPlan } from '@waterfallsim/studio/graphics/bank-plan'
import { bankPosition, covers } from '@waterfallsim/studio/graphics/bank-space'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { gorgeLand } from '@waterfallsim/studio/scene/basalt-gorge'
import { gorgeGround, gorgeSites } from '@waterfallsim/studio/scene/gorge-places'
import { cliffGround, cliffSites, lakeLand } from '@waterfallsim/studio/graphics/lake-cliff'
export { riverGround } from '@waterfallsim/studio/scene/river-line'

type Species = 'grass' | 'hemp' | 'fern' | 'shrub' | 'palm' | 'fungus' | 'bamboo' | 'poppy'
const radius: Record<Species, number> = {
  grass: 0.08,
  hemp: 0.146,
  fern: 0.136,
  shrub: 0.24,
  palm: 0.33,
  fungus: 0.11,
  bamboo: 0.18,
  poppy: 0.09,
}
const siteLimit: Record<Species, number> = {
  grass: 3.1,
  hemp: 2.1,
  fern: 6.48,
  shrub: 4.6,
  palm: 2.8,
  fungus: 2.7,
  bamboo: 3.3,
  poppy: 3.4,
}
const slope: Record<Species, number> = {
  grass: 1.36,
  hemp: 0.88,
  fern: 1.62,
  shrub: 1.22,
  palm: 0.78,
  fungus: 1.4,
  bamboo: 0.93,
  poppy: 1.2,
}
/** The lowest ground a plant takes root in, just out of the water. */
const shore = 0.054
type Site = { x: number; y: number; z: number; dx: number; dz: number }
const directions = [0, 1, 2, 3, 4, 5, 6, 7].map(
  i => [Math.cos(i * 0.25 * Math.PI), Math.sin(i * 0.25 * Math.PI)] as const,
)

/** The places for plants on land that has no bank: a lake cliff or the gorge. */
export const ownSites = (s: Settings) =>
  lakeLand(s) ? cliffSites(s) : gorgeLand(s) ? gorgeSites(s) : undefined

// Place a root on a patch of supporting ground. A tall, narrow discontinuity
// in the height raster generally means this is the edge of a rock or wall.
// Nearby samples also distinguish a damp ledge from an isolated pinnacle.
export function plantSite(
  terrain: Terrain,
  x: number,
  z: number,
  species: Species,
  s?: Settings,
  attempts = 1,
  avoid?: Pick<Site, 'x' | 'z'>[],
  plan = s && bankPlan(s),
  highest = siteLimit[species],
) {
  const bounds = plan?.site
  const piers = plan?.court?.piers
  const footprint = Math.max(terrain.spacing, radius[species])
  const minimum = species === 'fungus' && s ? mushroomLine(s) : shore
  const wet = species === 'fern' || species === 'fungus' || species === 'grass'
  const clearance =
    species === 'palm'
      ? 0.73
      : species === 'bamboo'
        ? 0.16
        : species === 'hemp'
          ? 0.08
          : species === 'poppy'
            ? 0.055
            : 0.31
  let best: Site | undefined
  let score = -Infinity
  for (let i = 0; i < attempts; i++) {
    const u = directions[(i * 3) % 8]!
    const step = i === 0 ? 0 : Math.max(0.16, footprint) * (0.84 + Math.floor((i - 1) / 8) * 1.69)
    const px = x + u[0] * step,
      pz = z + u[1] * step
    const y = terrain.at(px, pz)
    if (y < minimum || y > highest) continue
    if (species === 'fungus' && terrain.solid?.[terrain.cell(px, pz)]) continue
    const foot = terrain.samplePosition(px, pz)
    // A plinth is flat enough to pass the slope test. Leave its top
    // and exposed sides bare. Palms have their own 3D building test.
    if (piers && species !== 'palm' && piers.some(p => covers(p, foot.x, foot.z, footprint))) continue
    if (bounds && covers(bounds, foot.x, foot.z, footprint)) {
      // Landscape palms can stand along the outdoor terrace's outer
      // strip. Never seed a trunk through a chair, rail or gallery floor.
      const p = bounds.pool
      if (
        species !== 'palm' ||
        !p ||
        p.indoor ||
        p.deck < 2.8 ||
        s?.resortRail ||
        foot.z < poolHead + p.service + 0.5 ||
        foot.z > p.end - 0.5 ||
        Math.abs(foot.x - poolAxis) < p.half + p.deck * 0.7
      )
        continue
      const seats = foot.x > poolAxis ? Math.floor(p.seats / 2) : Math.ceil(p.seats / 2)
      if (seats) {
        const spacing = (p.length - p.service) / seats
        if (Math.abs((((foot.z - poolHead - p.service) / spacing) % 1) - 0.5) * spacing < 1.56) continue
      }
    }
    if (s?.fire && Math.hypot(foot.x - PIT.x, foot.z - PIT.z) < (species === 'palm' ? 2.9 : 1.84)) continue
    if (s?.altar && Math.abs(foot.x + 0.52) < 2.19 && Math.abs(foot.z - 3.14) < 1.66) continue
    if (avoid?.some(p => (p.x - foot.x) ** 2 + (p.z - foot.z) ** 2 < clearance ** 2)) continue
    let support = 0,
      variation = 0,
      dx = 0,
      dz = 0
    for (const [ox, oz] of directions) {
      const other = terrain.at(px + ox * footprint, pz + oz * footprint)
      const delta = (other - y) / footprint
      if (other < -0.05 || Math.abs(delta) > slope[species] + 0.51) continue
      support++
      dx += delta * ox
      dz += delta * oz
      variation += Math.abs(delta)
    }
    if (support < (wet ? 5 : 6)) continue
    dx *= 2 / support
    dz *= 2 / support
    const incline = Math.hypot(dx, dz)
    if (incline > slope[species]) continue
    const moisture = Math.exp(-y * (s?.plantLayout === 'Waterside' ? 2.3 : 1.23))
    const preference =
      wet || s?.plantLayout === 'Waterside' ? moisture : 0.68 - 0.74 * Math.abs(0.4 - moisture)
    const quality = 0.22 * support + 0.48 * preference - 0.4 * incline - 0.073 * variation - 0.86 * step
    if (quality > score) {
      score = quality
      best = { x: foot.x, y, z: foot.z, dx, dz }
      if (i === 0 && support === 8 && incline < 0.43) break
    }
  }
  return best
}

/** The spot for a stalk of hemp or bamboo, chosen on `places` and with the
 * height of `terrain`, the land that is drawn. Both are one on a computer. */
export function stalkSite(
  terrain: Terrain,
  places: Terrain,
  x: number,
  z: number,
  species: 'hemp' | 'bamboo',
  s: Settings | undefined,
  taken: Pick<Site, 'x' | 'z'>[],
  plan: BankPlan | undefined,
) {
  function find(ground: Terrain, x: number, z: number) {
    const site = plantSite(ground, x, z, species, s, 25, taken, plan)
    const falls = plan?.falls
    if (!site || species !== 'bamboo' || !s || !falls || !covers(falls, site.x, site.z)) return site
    // Look along the same bank, outwards first. Work in bank coordinates
    // so widening the mouth does not send the search into open water.
    const side = Math.sign(site.x - falls.axis) || 1
    for (let step = 0; step < 9; step++) {
      const along = step < 3 ? site.z + 0.55 * step : falls.end + 0.28 + (step - 3) * 0.64
      const edge = step < 3 ? falls.width + 0.2 : 3.86
      const across = bankPosition(s, falls.axis + side * edge, along)
      const move = plantSite(ground, across, along, species, s, 25, taken, plan)
      if (move && !covers(falls, move.x, move.z)) return move
    }
  }
  const site = find(places, x, z)
  if (!site || places === terrain) return site
  const y = terrain.at(site.x, site.z)
  if (y >= shore && Math.abs(y - site.y) < 0.2) return { ...site, y }
  // The stone is smaller here and leaves the stalk in water or on another
  // level. It looks for its footing around that place instead.
  return find(terrain, site.x, site.z)
}

/** The ground on which the stalks of a light land choose their places: its own,
 * with the stones around them as a computer has them. It becomes the twin of
 * `terrain`, which comes empty and takes in the whole land on the way. */
export function stalkGround(
  terrain: Terrain,
  vertices: Float32Array,
  solidCount: number,
  stones: { light: { start: number; end: number }[]; addFull: (places: Terrain) => void },
) {
  const add = (start: number, end: number) => terrain.add(vertices.subarray(start, end), (end - start) / 8)
  const places = terrain.copy()
  for (const { start, end } of stones.light) add(start, end)
  stones.addFull(places)
  // All the rest is the same for both, also the scanned stones that follow.
  terrain.twin = places
  let from = 0
  for (const { start, end } of stones.light) {
    add(from, start)
    from = end
  }
  add(from, 8 * solidCount)
  return places
}

// Sample placement once for the whole tuft, never independently on leaf tips.
export function patchDensity(chance: number, x: number, z: number, layout: Settings['plantLayout']) {
  if (layout === 'Cultivated') return chance * 0.9
  const patch =
    0.57 * Math.sin(x * 1.21 + z * 0.83) +
    0.28 * Math.cos(z * 2.3 - x * 0.51) +
    0.15 * Math.sin(z * 4.41 + x * 3.8)
  const gain = layout === 'Grove' ? 0.74 : 0.35
  return Math.max(0.003, Math.min(0.992, chance + gain * patch * (1 - Math.abs(2 * chance - 1))))
}

/** Clear the high-water mark for a whole flood and tide, even at low water. */
export const mushroomLine = (s: Settings) =>
  0.054 + floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)

/** Up to five mushrooms share one foot. Their stems start 68 mm below
 * the surface. Bound the spread in floraVS by the nearest edge of a cell
 * where a stem would hang in the air, sink too deep or stand in water. */
function mushroomRoom(terrain: Terrain, site: Pick<Site, 'x' | 'y' | 'z'>, minimum: number) {
  const step = terrain.spacing
  let reach = 0.256
  const cells = Math.ceil(reach / step)
  for (let i = -cells; i <= cells; i++)
    for (let j = -cells; j <= cells; j++) {
      if (!i && !j) continue
      const x = site.x + i * step,
        z = site.z + j * step
      const y = terrain.at(x, z)
      if (y >= minimum && y >= site.y - 0.06 && y <= site.y + 0.1 && !terrain.solid?.[terrain.cell(x, z)])
        continue
      const dx = Math.max(0, Math.abs(i) - 0.5),
        dz = Math.max(0, Math.abs(j) - 0.5)
      reach = Math.min(reach, Math.hypot(dx, dz) * step - 0.001)
    }
  return Math.max(0, reach)
}

// The lake cliff overhangs the raster. Follow the carved bank on top and
// test the same four rings as floraVS, stopping short of the outer edge.
function cliffRoom(ground: ReturnType<typeof cliffGround>, site: Pick<Site, 'x' | 'y' | 'z'>, depth: number) {
  let reach = 0
  for (let ring = 1; ring <= 4; ring++) {
    const r = 0.064 * ring
    if (r > depth * 0.8) break
    for (const [dx, dz] of directions) {
      const foot = ground(site.x + dx * r, site.z + dz * r)
      if (!foot || Math.abs(foot.y - site.y) > 0.05) return reach
    }
    reach = r
  }
  return reach
}

function planted(data: Float32Array, i: number) {
  const x = data[4 * i],
    y = data[4 * i + 1],
    z = data[4 * i + 2]
  if (x !== undefined && y !== undefined && y > -50 && z !== undefined) return { x, z }
}

export function automaticRoots(s: Settings, terrain: Terrain, data: Float32Array, keepTrees = false) {
  const minimum = mushroomLine(s)
  const used: Pick<Site, 'x' | 'z'>[] = []
  const plan = bankPlan(s)
  // Trees stand on top of land without a bank, and mushrooms at its edge.
  const top = ownSites(s)
  const ground = lakeLand(s) ? cliffGround(s) : gorgeLand(s) ? gorgeGround(s) : undefined
  for (let i = 0; i < 32; i++) {
    const sign = i % 2 ? 1 : -1
    const palm = i < 16
    if (keepTrees && palm) {
      const tree = planted(data, i)
      if (tree) used.push(tree)
      continue
    }
    if (top) {
      const along = palm
        ? 4.4 + 1.7 * Math.floor(i / 2) + 0.7 * Math.sin(4 * i)
        : 2.7 + 0.8 * Math.floor(i / 2 - 8) + 0.3 * Math.sin(4 * i)
      const depth = palm ? 1.5 + 2.6 * ((0.618 * i) % 1) : 0.1 + 0.4 * ((0.618 * i) % 1)
      let site = top(sign * along, depth)
      let room = 1
      if (!palm && ground) {
        room = cliffRoom(ground, site, depth)
        // Move clear of a sudden cut in the river bank instead of piling
        // the outer mushrooms on the center stem.
        for (let step = 1; !room && step <= 6; step++) {
          site = top(sign * (along + 0.35 * step), depth)
          room = cliffRoom(ground, site, depth)
        }
      }
      data.set([site.x, site.y - (palm ? 0.18 : 0.068), site.z, sign * room], 4 * i)
      continue
    }
    const z = i < 6 ? [2.8, 1.1, -1.35, -1.6, 5.55, 5.1][i]! : -1.45 + ((i * 3.31) % 8.65)
    const line = s.plantLayout === 'Cultivated'
    const dz = line && palm ? -1.9 + Math.floor(i / 2) * 1.25 : z
    const distance = palm ? 4.03 + (line ? 0 : Math.sin(i * 4) * 0.53) : 2.32 + ((i * 0.791) % 1.37)
    const x = bankPosition(s, sign * distance - 0.52, dz)
    let site: Site | undefined
    for (let j = 0; j < 7 && !site; j++) {
      const side = sign * (j % 2 === 0 ? 0.21 : -0.21)
      site = plantSite(
        terrain,
        x + j * side,
        dz + Math.sin(j * 2.74) * 0.17 * j,
        palm ? 'palm' : 'fungus',
        s,
        25,
        used,
        plan,
      )
    }
    // If the shore is flooded or built over, try beside a patch or tree
    // already standing on this bank. Keep the normal separation between roots.
    if (!site && !palm) {
      for (let j = i - 2; j >= 0 && !site; j -= 2) {
        const near = planted(data, j)
        if (near) site = plantSite(terrain, near.x, near.z, 'fungus', s, 33, used, plan)
      }
    }
    if (site) used.push(site)
    const room = site && !palm ? mushroomRoom(terrain, site, minimum) : 1
    data.set(
      site ? [site.x, site.y - (palm ? 0.18 : 0.068), site.z, sign * room] : [x, -100, dz, sign],
      4 * i,
    )
  }
  return minimum
}

/** Validate the saved centimetres on the same terrain as the renderer.
 * A lake overhang uses its own ground function. */
export function patchResolver(s: Settings, terrain: Terrain) {
  const cliff = lakeLand(s) ? cliffGround(s) : undefined,
    plan = bankPlan(s)
  const minimum = mushroomLine(s)
  return (patch: Patch) => {
    const { x, z } = patch
    const site = cliff ? cliff(x, z) : plantSite(terrain, x, z, 'fungus', s, 1, undefined, plan)
    if (!site) return
    const room = cliff ? cliffRoom(cliff, site, 1) : mushroomRoom(terrain, site, minimum)
    return { x: site.x, y: site.y - 0.068, z: site.z, bits: patchBits(patch, room) }
  }
}

export function rootedPatches(s: Settings, terrain: Terrain, data: Float32Array, keepTrees = false) {
  const minimum = automaticRoots(s, terrain, data, keepTrees)
  placePatches(s, terrain, data)
  return minimum
}

/** Start with the automatic roots and replace only the authored slots. */
export function placePatches(s: Settings, terrain: Terrain, data: Float32Array) {
  if (!s.mushroomPatches) return
  const resolve = patchResolver(s, terrain)
  readPatches(s.mushroomPatches).forEach((patch, slot) => {
    const site = patch && resolve(patch)
    data.set(site ? [site.x, site.y, site.z, site.bits] : [0, -100, 0, 0], 4 * (16 + slot))
  })
}
