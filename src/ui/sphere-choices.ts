import { channelHorizon, channelSites } from '@waterfallsim/studio/placement/channel'
import { occupied } from '@waterfallsim/studio/placement/scene'
import { cm as round, floorAt as terrainFloor } from '@waterfallsim/studio/placement/world'
import { bendSpace } from '@waterfallsim/studio/scene/bent-space'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { stationWidth } from '@waterfallsim/studio/scene/channel'
import { spikeReach } from '@waterfallsim/studio/scene/liquid-forms'
import { floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { openFalls } from '@waterfallsim/studio/scene/rock-seat'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { headerLength, sphereStride, SuspendedField, suspension } from '@waterfallsim/studio/scene/suspended'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { inPicture, type Shot } from '@waterfallsim/studio/ui/herd-view'

export const locations = ['Left bank', 'Pool', 'Right bank', 'Skim', 'Spray', 'High mist', 'Lip', 'Bend', 'Source'] as const
export type Location = typeof locations[number]
export const positions = new Set(['orbX', 'orbY', 'orbZ', 'orbAnchor', 'orbAlong', 'orbAcross', 'orbClear'])
export const upstream = (name: Location) => name === 'Bend' || name === 'Source'
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v))

/** A full turn about the chosen point, including a single off-centre lens.
 * Evaluate the envelope once per press, never on the simulation clock. */
export function room(s: Settings) {
  // Frozen arrangements can be very asymmetric. Their satellites stay put,
  // so measure them once instead of reserving a full orbit for each one.
  if (s.orbCount >= 1.5 && !s.orbOrbit && !s.orbRate && !s.orbPulse && !s.orbElastic && !s.orbDrift && !s.orbMorphHz) {
    const field = new SuspendedField()
    field.update(Object.assign(draftFrame(s), { orbAnchor: 0, orbX: 0, orbY: 32, orbZ: 0 }), 0, true)
    let wide = 0, high = 0, deep = 0
    for (let i = 0; i < field.count; i++) {
      const k = headerLength + i * sphereStride, d = field.data
      wide = Math.max(wide, Math.abs(d[k]!) + d[k + 3]!)
      high = Math.max(high, Math.abs(d[k + 1]! - 32) + d[k + 4]!)
      deep = Math.max(deep, Math.abs(d[k + 2]!) + d[k + 3]!)
    }
    return { wide, high: high + .08, deep }
  }
  const extent = s.orbCount >= 1.5 ? 1 : 1 - s.orbLead
  const roll = s.orbRoll * Math.PI / 180, yaw = s.orbYaw * Math.PI / 180
  const span = (angle: number) => Math.hypot(s.orbWidth * Math.cos(angle), s.orbHeight * Math.sin(angle)) * extent
  const radius = s.orbRadius * (1 + s.orbPulse)
  const elastic = Math.exp(.42 * s.orbElastic / Math.sqrt(.74 + .26 * s.orbTension))
  const bead = s.orbSatellites >= .5 ? radius * (1 + s.orbGap + s.orbBead) : 0
  const tips = spikeReach(s)
  const axis = (v: number) => Math.max(v * tips, bead ? bead + v * s.orbBead : 0)
  const r = axis(radius * Math.sqrt(elastic / s.orbStretch)), h = axis(radius * s.orbStretch * elastic)
  const across = (angle: number) => Math.abs(Math.cos(angle)) * span(roll) + Math.abs(Math.sin(angle)) * s.orbDepth * extent + r
  return {
    wide: across(yaw) + s.orbDrift,
    deep: across(yaw + Math.PI / 2) + .54 * s.orbDrift,
    high: span(roll + Math.PI / 2) + h + s.orbDrift + .08,
  }
}

type View = Pick<CameraRig, 'vp' | 'camera'>
export interface Placement { name: Location | 'Auto' | 'Here'; patch: Partial<Settings>; cropped: boolean; outside: boolean }

/** A first sphere can be sized for a close-up. Keep every authored size
 * and motion, including custom dials in a scene with the count set to zero. */
export function placeSpheres(s: Settings, requested: Placement['name'], terrain?: Terrain, rig?: View): Placement | undefined {
  const full = plan(s, requested, terrain, rig)
  if ((full && !full.cropped) || !rig || requested !== 'Auto' || s.orbCount >= .5 ||
      s.orbRadius !== suspension.defaults.orbRadius || s.orbLead < 1 || s.orbSatellites >= .5) return full
  let fallback = full
  for (const share of [.7, .44, .26, .14, .07]) {
    const size: Partial<Settings> = { orbRadius: round(s.orbRadius * share) }
    if (s.orbDrift === suspension.defaults.orbDrift) size.orbDrift = round(s.orbDrift * share)
    const found = plan(Object.assign(draftFrame(s), size), 'Auto', terrain, rig)
    if (!found) continue
    Object.assign(found.patch, size)
    if (!found.cropped) return found
    fallback ??= found
  }
  return fallback
}

/** The explicit Fit command can scale an existing group. Search at full
 * size first. Shrink all distances together, keeping the path's shape, its
 * speed, the material and the water settings. Never apply a partial fit. */
export function fitSpheres(s: Settings, terrain?: Terrain, rig?: View, target: Placement['name'] = 'Auto'): Placement | undefined {
  if (s.orbCount < .5) return
  for (const scale of [1, .82, .64, .48, .34, .23, .15, .09, .05, .025, .02]) {
    const size: Partial<Settings> = {}
    if (scale < 1) {
      for (const key of ['orbRadius', 'orbWidth', 'orbHeight', 'orbDepth', 'orbDrift'] as const) {
        // A macro shot may need the last centimetre of travel. Keep
        // moving paths alive, without adding motion to a stationary axis.
        const min = key === 'orbRadius' ? .04 : Math.min(.01, s[key])
        size[key] = Math.max(min, round(s[key] * scale))
      }
    }
    const found = plan(Object.assign(draftFrame(s), size), target, terrain, rig)
    if (found && !found.cropped) {
      Object.assign(found.patch, size)
      return found
    }
  }
  return
}

/** Keep the requested part of the scene. Within it, prefer an unobstructed
 * shot of the group over the nearest mark. Never change the camera or seed. */
function plan(s: Settings, requested: Placement['name'], terrain?: Terrain, rig?: View): Placement | undefined {
  const bounds = room(s), { wide, deep, high } = bounds
  const shot: Shot | undefined = rig && { vp: rig.vp, camera: rig.camera, bend: p => bendSpace(s, p) }
  const foot = openFalls(s)(0)
  const left = Math.min(...foot.map(p => p.x)), right = Math.max(...foot.map(p => p.x))
  const centre = clamp((left + right) / 2, -4, 4), bank = clamp((right - left) / 2 + .75, 2, 5)
  const front = clamp(Math.max(...foot.map(p => p.z)), -2.1, 4)
  const water = floodLimit(s) + (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0)
  let best: Placement | undefined, least = Infinity
  const objects = terrain ? occupied(s, terrain) : []
  function floorAt(x: number, z: number, level: number) {
    return Math.max(level, terrainFloor(terrain, x, z, bounds, false, objects))
  }
  function weigh(name: Placement['name'], patch: Partial<Settings>, x: number, y: number, z: number, cost: number, box = bounds, horizon = -Infinity) {
    if (cost >= least) return
    let cropped = false, outside = false
    if (shot) {
      const { wide, deep } = box
      for (const [dx, dy, dz] of [[0, 0, 0], [-wide, 0, 0], [wide, 0, 0], [0, high, 0], [0, -high, 0], [0, 0, -deep], [0, 0, deep]] as const) {
        const p = inPicture(shot, [x + dx, y + dy, z + dz])
        if (!p.ahead || !Number.isFinite(p.x + p.y)) {
          if (requested === 'Auto') return
          cropped = true
          if (!dx && !dy && !dz) outside = true
          cost += 50
          continue
        }
        const edge = Math.max(Math.abs(p.x), Math.abs(p.y))
        cropped ||= edge >= .98
        cost += 10 * Math.max(0, edge - .86)
        if (!dx && !dy && !dz) {
          outside = edge >= .98
          if (requested === 'Auto' && outside) return
          cost += 1.6 * Math.hypot(p.x, p.y) + (edge >= .98 ? 50 : 0)
        }
        if (cost >= least) return
      }
      // A visible centre can still leave most of a sphere behind the
      // crest. Prefer enough lift to reveal the group in the same shot.
      if (horizon > y - high) {
        if (requested === 'Auto' && horizon >= y) return
        cropped = true
        outside ||= horizon >= y
        cost += 12 * (horizon + high - y) / high
      }
      // A group seen obliquely can fit on all three axes while a corner
      // of the orbit still leaves the shot. Check before offering a fit.
      if (!cropped) {
        corners: for (const dx of [-wide, wide]) for (const dy of [-high, high]) for (const dz of [-deep, deep]) {
          const p = inPicture(shot, [x + dx, y + dy, z + dz])
          if (!p.ahead || !(Math.max(Math.abs(p.x), Math.abs(p.y)) < .98)) {
            cropped = true
            break corners
          }
        }
      }
      if (cropped && cost + 18 >= least) return
      if (terrain) {
        const eye = shot.camera.position
        for (let t = .04; t < 1; t += .025) {
          const px = x + (eye.x - x) * t, pz = z + (eye.z - z) * t
          if (terrain.at(px, pz) > y + (eye.y - y) * t) {
            if (requested === 'Auto') return
            cost += 40; outside = cropped = true; break
          }
        }
      }
    }
    if (cropped) cost += 18
    if (cost < least) {
      least = cost
      if (s.orbCount < .5) patch.orbCount = 1
      best = { name, patch, cropped, outside }
    }
  }
  const river = (requested === 'Bend' || requested === 'Source') && !s.riverEnabled ? Object.assign(draftFrame(s), { riverEnabled: true }) : s
  const site = channelSites(river, terrain, bounds, river.orbBend, objects)
  // Adding a sphere or changing its motion can need more clearance.
  // Keep the horizontal position and raise the group only as needed.
  if (requested === 'Here') {
    if (s.orbAnchor >= 1) {
      const along = s.orbAnchor === 2 && s.riverEnabled ? Math.min(s.riverLength, s.orbAlong) : 0
      const { point, box, minimum } = site(along, s.orbAcross / 200)
      const orbClear = Math.max(s.orbClear, minimum)
      if (orbClear <= 12) weigh(requested, { orbAnchor: s.orbAnchor, orbAlong: s.orbAlong, orbAcross: s.orbAcross, orbClear },
        point.x, point.y + orbClear, point.z, 0, box, along && shot ? channelHorizon(s, point, shot.camera.position) : -Infinity)
    } else {
      const { orbX, orbZ } = s
      const orbY = Math.max(s.orbY, Math.ceil((floorAt(orbX, orbZ, -Infinity) + high) * 100) / 100)
      if (orbY <= 12) weigh(requested, { orbAnchor: 0, orbX, orbY, orbZ }, orbX, orbY, orbZ, 0)
    }
    return best
  }
  for (const name of locations) {
    if (requested !== 'Auto' && requested !== name) continue
    const bias = requested === 'Auto' && name !== 'Pool' ? 1.1 : 0
    if (name === 'Lip' || upstream(name)) {
      // Stay on the shaped channel, even in a short, sharply bent river.
      if (requested === 'Auto' && upstream(name) && !s.riverEnabled) continue
      const distance = Math.min(20, s.riverLength)
      const at = name === 'Lip' ? 0 : name === 'Bend' ? .36 : .86
      for (const delta of at ? [0, -.095, .095] : [0]) {
        const along = round(distance * (at + delta)), width = stationWidth(river, along)
        const limit = Math.round(100 * clamp(1 - 2 * wide / width, 0, .58))
        // A small shift can clear a stone without moving all the way to
        // the opposite bank. Leave less air if that saves a cropped shot.
        for (const across of limit > 10 ? [0, -10, 10, -limit, limit] : limit ? [0, -limit, limit] : [0]) {
          const { point: p, box, minimum } = site(along, across / 200)
          const base = Math.max(high, minimum)
          const horizon = shot && along ? channelHorizon(river, p, shot.camera.position) : -Infinity
          const heights = [base + .2]
          if (shot) {
            heights.push(base + .05)
            if (horizon + high > p.y + base) heights.push(horizon - p.y + high + .05, horizon - p.y + .8 * high)
          }
          for (const height of heights) {
            const clear = round(Math.max(1.05, base + .05, height))
            if (clear > 12) continue
            const patch: Partial<Settings> = { orbAnchor: at ? 2 : 1, orbAlong: along, orbAcross: across, orbClear: clear, orbRide: 0 }
            if (river !== s) patch.riverEnabled = true
            weigh(name, patch, p.x, p.y + clear, p.z, bias + Math.abs(delta) * 4 + Math.abs(across) / 160 + Math.abs(height - base - .2), box, horizon)
          }
        }
      }
      continue
    }
    const sign = name === 'Left bank' ? -1 : name === 'Right bank' ? 1 : 0
    const near = name === 'Spray' || name === 'High mist'
    const lift = name === 'Skim' ? .05 : name === 'High mist' ? 3.1 : name === 'Spray' ? 1.45 : .7
    const depth = near ? .24 : name === 'Skim' ? 3.4 : sign ? 1.6 : 2.1
    for (const dx of [0, -.65, .65, -1.25, 1.25]) for (const dz of [0, -.55, .75, 1.5]) {
      const x = round(centre + sign * bank + dx), z = round(front + Math.max(.08, depth + dz) + deep)
      if (Math.abs(x) > 12 || z > 34) continue
      const floor = floorAt(x, z, water)
      const y = round(Math.max(floor + .08, water + lift) + high)
      if (y > 12) continue
      weigh(name, { orbX: x, orbY: y, orbZ: z, orbAnchor: 0, orbRide: 0 }, x, y, z,
        bias + Math.hypot(dx, dz) + 2.5 * (floor - water))
    }
  }
  // A close-up or a camera looking away from the falls can miss every
  // landmark. Search inside the current shot without touching the camera.
  if (shot && requested === 'Auto' && (!best || best.cropped)) {
    const { camera } = shot, eye = camera.position
    for (const [u, v] of [[0, 0], [-.28, 0], [.28, 0], [0, .28], [0, -.28]] as const) {
      const ray = eye.clone().set(u, v, .5).unproject(camera).sub(eye).normalize()
      for (let t = .6; t <= 42; t += t < 4 ? .2 : .55) {
        const target = eye.clone().addScaledVector(ray, t)
        let { x, y, z } = target
        // Aim in the same bent space as the projection. Reject any misses
        // below using the actual camera, even if this estimate diverged.
        for (let i = 0; i < 10; i++) {
          const [a, b, c] = shot.bend([x, y, z])
          const dx = target.x - a, dy = target.y - b, dz = target.z - c
          if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < .002) break
          x += dx; y += dy; z += dz
        }
        x = round(x); z = round(z)
        if (Math.abs(x) > 12 || z < -27 || z > 34) continue
        const floor = floorAt(x, z, water)
        y = round(Math.max(floor + high + .08, y))
        if (y > 12 || y < 0) continue
        weigh('Auto', { orbAnchor: 0, orbRide: 0, orbX: x, orbY: y, orbZ: z }, x, y, z,
          .5 + .1 * Math.abs(t - 9) + .08 * Math.abs(z - front))
      }
    }
  }
  return best
}

/** Each program is an ordinary edit. Keep finish, count, position, routes
 * and the drip clock independent. Path programs also move a lone sphere. */
const quiet = {
  orbOrbit: 0, orbDrift: 0, orbRate: 0, orbPulse: 0, orbTempo: 0, orbElastic: 0, orbRide: 0,
  orbBandTurn: 0, orbBandRoll: 0,
}
const loop = {
  ...quiet, orbLead: 0, orbPhase: 0, orbRing: 1, orbYaw: 0, orbRoll: 0,
  orbWidth: 1.65, orbHeight: 1.05, orbDepth: .22, orbOrbit: .1,
}
export const motions = {
  Still: quiet,
  Float: { ...quiet, orbDrift: .21, orbRate: .095, orbElastic: .08, orbBandTurn: .014 },
  Breathe: { ...quiet, orbPulse: .23, orbTempo: .25, orbElastic: .05, orbBandRoll: .025 },
  Sway: { ...loop, orbHeight: .08, orbOrbit: .14, orbDepth: .08 },
  Bob: { ...loop, orbWidth: .09, orbHeight: .74, orbDepth: .04, orbOrbit: .21, orbElastic: .13 },
  Tumble: { ...loop, orbRoll: -38, orbYaw: 37, orbDepth: 1.2, orbOrbit: .17, orbBandRoll: .17, orbBandTurn: .23, orbElastic: .17 },
  Orbit: { ...loop, orbBandTurn: .1 },
  Reverse: { ...loop, orbOrbit: -.1, orbBandTurn: -.1 },
  Swarm: { ...loop, orbLead: .5, orbWidth: 2.2, orbDepth: 1.35, orbRing: .21, orbDrift: .56, orbRate: .22, orbPulse: .07, orbTempo: .3, orbBandTurn: -.12 },
} satisfies Record<string, Partial<Settings>>

// Shape controls leave the placement, finish, motion and drips alone.
export function shapes(s: Settings) {
  const ring = { orbRibbons: Math.max(1, Math.round(s.orbCount)), orbMorph: 100, orbHalfTurns: 0, orbBandDepth: 1 }
  const ball = { orbRibbons: 0, orbMorph: 100 }
  return {
    Sphere: { ...ball, orbSpikes: 0, orbMorphHz: 0 },
    Torus: { ...ring, orbSpikes: 0 },
    Möbius: { ...ring, orbHalfTurns: 1, orbBandDepth: .27, orbSpikes: 0 },
    Spikes: { ...ball, orbSpikes: 100, orbSpikeCount: 12, orbMorphHz: 0 },
    Crown: { ...ring, orbSpikes: 100, orbSpikeCount: 16 },
    Alien: { ...ball, orbSpikes: 100, orbSpikeCount: 9, orbMorphHz: .24 },
  } satisfies Record<string, Partial<Settings>>
}

export const flows = {
  Off: { orbDrip: 0 },
  Dew: { orbDrip: .65, orbDripSites: 1, orbDripRadius: .048, orbDripLength: .65, orbDripSpread: 0, orbDripVar: .18, orbDripKick: .08 },
  Drops: { orbDrip: 2, orbDripSites: 2, orbDripRadius: .085, orbDripLength: 1.4, orbDripSpread: .45, orbDripVar: .28, orbDripKick: .2 },
  Threads: { orbDrip: 4.5, orbDripSites: 2, orbDripRadius: .09, orbDripLength: 3.65, orbDripSpread: .3, orbDripVar: .16, orbDripKick: .12 },
  Rain: { orbDrip: 13, orbDripSites: 8, orbDripRadius: .046, orbDripLength: 1.1, orbDripSpread: .95, orbDripVar: .64, orbDripKick: .72 },
  Pour: { orbDrip: 18, orbDripSites: 1, orbDripRadius: .106, orbDripLength: 3.8, orbDripSpread: 0, orbDripVar: .08, orbDripKick: .6 },
} satisfies Record<string, Partial<Settings>>
