import { followsScene } from '@waterfallsim/studio/scene/field-mic-design'
import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { sceneFrame } from '@waterfallsim/studio/scene/scene-frame'
import { poolAxis, poolHead, resortPlan } from '@waterfallsim/studio/scene/resort'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import { echoKeys } from '@waterfallsim/studio/scene/environmental-design'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { reverbDelay, type ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { landingShape } from '@waterfallsim/studio/scene/landing-shape'

type Ground = Pick<Terrain, 'at'>
export type AreaListener = {
  position: { x: number; y: number; z: number }
  matrixWorld: { elements: readonly number[] }
}
const unit = (v: number) => Math.max(0, Math.min(1, v))
const mix = (a: number, b: number, t: number) => a + t * (b - a)
const limit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

// Sample the same heightfield as collisions. Average three slices so a
// single stone at the landing cannot masquerade as the entire left wall.
function bank(ground: Ground, side: number) {
  let count = 0,
    distance = 0,
    height = 0
  for (const slice of [-1, 0.8, 3.6]) {
    let near = 0,
      peak = 0
    for (let r = 1; r <= 12; r += 0.25) {
      const h = side ? ground.at(-0.53 + side * r, slice) : ground.at(slice * 0.5, -r)
      if (!near && h > 1.5) near = r
      peak = Math.max(peak, h)
    }
    if (near) {
      count++
      distance += near
      height += peak
    }
  }
  return { distance: distance / Math.max(1, count), height: height / 3, weight: count / 3 }
}

function survey(ground: Ground) {
  return { left: bank(ground, -1), right: bank(ground, 1), back: bank(ground, 0) }
}

// A landscape owns its raster. A camera move or a sound edit needs no
// rescan, and dropping the scene also releases the survey.
const banks = new WeakMap<Ground, ReturnType<typeof survey>>()
function geometry(s: Settings, ground?: Ground) {
  if (sceneBase(s) === 'pool') {
    const { half, end } = resortPlan(s)
    return {
      left: poolAxis - half, right: poolAxis + half, back: poolHead, front: end,
      height: 6.48, cover: 0, coverage: [0.14, 0.14, 0.84 * s.resortWeir / 6.35, 0.14],
    }
  }
  let scan = ground && banks.get(ground)
  if (ground && !scan) {
    scan = survey(ground)
    banks.set(ground, scan)
  }
  const hall = !s.hallBypass && s.hallBays > 0
  const cave = s.region === 'Cavern'
  const lake = s.region === 'Lake cliff'
  const open = s.region === 'Open highlands' || lake
  const ledge = s.shelter === 'Deep cave' ? 0.38 : s.shelter === 'Rock shelter' ? 0.19 : 0
  const cover = hall ? s.hallCeiling : cave ? 0.96 : s.region === 'Sea arch' ? 0.33 : ledge
  const height = hall ? s.hallHeight : cave ? 9.25 * s.caveHeight - 0.31 : 8.3 * s.rockHeight
  const span = 4.3 + s.opening * (open ? 2.2 : 1.2) - s.rockWidth * 0.64
  const wall = (edge?: ReturnType<typeof bank>) => {
    const r = edge ? mix(span, edge.distance, edge.weight) : span
    if (hall) return s.hallWidth + 0.5 * s.hallBeam
    if (s.cityWorks > 0) return s.cityChannel
    return cave ? Math.min(6.74, r) : r
  }
  // The raster holds the bed but excludes vaulted roofs. Read those from
  // the dimensions used to construct the cavern and interior meshes.
  const back = hall ? 3.55 : scan ? mix(4.4, scan.back.distance, scan.back.weight) : 4.4
  const sideCoverage = (edge?: ReturnType<typeof bank>) =>
    hall || cave ? 0.94 : edge ? 0.14 + 0.78 * unit(edge.height / height) : open ? 0.37 : 0.72
  return {
    left: -0.53 - wall(scan?.left),
    right: -0.53 + wall(scan?.right),
    back: -back,
    front: hall ? Math.max(4, s.hallBays * s.hallLength - 3.26) : cave ? 9.7 : lake ? 60 : s.basin - 12,
    height,
    cover,
    coverage: [
      sideCoverage(scan?.left),
      sideCoverage(scan?.right),
      hall && !s.hallBack ? 0.24 : 0.84,
      hall ? 0.48 : lake ? 0.02 : 0.17,
    ],
  }
}

// Approximate broadband energy loss per encounter. These are voicing
// choices for the rendered materials, not measured acoustic coefficients.
function materialLoss(s: Settings) {
  if (sceneBase(s) === 'pool' || (!s.hallBypass && s.hallBays) || s.cityWorks) return 0.074
  switch (s.bed) {
    case 'Sand':
    case 'Rippled sand':
    case 'Clay':
      return 0.38
    case 'Lava rock':
    case 'Mossy basalt':
    case 'Sandstone':
    case 'Travertine':
      return 0.21
    default:
      return 0.08
  }
}

export const surfaces = ['Left bank', 'Right bank', 'Spillway', 'Far bank', 'Roof', 'Pool'] as const
type Room = ReverbSettings & { audioTempo: number }
export type AreaResponse = ReturnType<typeof reflections> & {
  forReverb(room: Room): AreaResponse
  atMic(x: number, depth: number, height: number): ReturnType<typeof reflections>['taps']
}

// Look only at explicit strips. Legacy scenes never need to poll every
// possible insert to decide whether to survey the terrain.
export function needsArea(s: Settings, includeMaster = true) {
  if (s.audioArea > 0) return true
  if (s.audioFieldRigEnable >= .5 && followsScene(s.audioFieldRigSpace) &&
      s.audioFieldRigMix > 0) return true
  for (const name in s.effectChains) {
    const id = name as TrackId
    if (id === 'Master' && !includeMaster) continue
    if (s.effectChains[id]?.includes('Reverb') && s[deviceKeys(id).audioArea] > 0) return true
  }
  return false
}

// Keep a common view of the world and camera while letting each insert
// choose its own listener, wall treatment and source. No scene copies.
export function areaResponse(s: Settings, ground?: Ground, camera?: AreaListener) {
  s = sceneFrame(s)
  function forReverb(room: Room): AreaResponse {
    const area = reflections(s, room, ground, camera)
    function atMic(side: number, depth: number, height: number) {
      // Match the stand map. A listener faces upstream, independent of
      // camera movement. Keep the bank inside even a short enclosed hall.
      const [lo, hi] = area.bounds
      const x = mix(lo[0], hi[0], .08 + .84 * side)
      const z = Math.min(hi[2] - .05, area.source[2] + .8 + (1 - depth) * Math.min(8.5, Math.max(0, hi[2] - area.source[2] - .85)))
      return reflections(s, room, ground, { position: { x, y: height, z }, matrixWorld: { elements: [1, 0, 0] } }, 1).taps
    }
    return Object.assign(area, { forReverb, atMic })
  }
  return forReverb(s)
}

/** One finite image-source reflection per face plus a diffuse decay estimate.
 * Sound and the silent detector share these lengths, losses and travel times. */
function reflections(s: Settings, room: Room, ground?: Ground, camera?: AreaListener, listen = room.audioListen / 100) {
  const g = geometry(s, ground)
  const wet = room.audioImmersion / 100
  const size = room.audioSize / 100
  const surface = (1 - materialLoss(s)) * (1 - (0.82 * room.audioAbsorb) / 100)
  // Approximate sound speed in m/s relative to 343 m/s at 20 °C. The square-root law
  // uses absolute temperature, so convert both sides of the ratio to kelvin.
  const air = 343 * Math.sqrt((273.15 + s.airTemp) / 293.15)
  // Time adds along the path. With half the distance in each medium, 1/v = .5/343
  // + .5/1480 at 20 °C, giving about 557 m/s.
  const slowness = mix(1 / air, 1 / 1480, wet)
  const [, , , stepped, , , , reach] = landingShape(s)
  const landing = mix(reach * (1.48 + 0.75 * Math.sqrt(riverFlow(s) / 10.5)), 3.02, stepped)
  const x = limit(-0.53 + 0.38 * sheetWind(s) + room.audioSourceX, g.left + 0.1, g.right - 0.1)
  const z = limit(landing - 3.14 + room.audioSourceZ, g.back + 0.1, g.front - 0.1)
  const floor = -wet * s.depth
  const ceiling = mix(g.height, 0, wet)
  const margin = Math.min(0.05, (ceiling - floor) * 0.1)
  const y = limit(mix(1.46, -0.25 * s.depth, wet) + room.audioSourceY, floor + margin, ceiling - margin)
  const view = camera?.position
  const lx = mix(x, view?.x ?? 0, listen)
  const ly = mix(mix(2.65, view?.y ?? 3.2, listen), -0.92 * s.depth, wet)
  const lz = mix(z - 0.44, view?.z ?? 12.6, listen)
  const right = camera?.matrixWorld.elements
  const distance = Math.hypot(x - lx, y - ly, z - lz)
  const a = [g.left, floor, g.back] as const
  const b = [g.right, ceiling, g.front] as const
  const width = g.right - g.left,
    length = g.front - g.back,
    height = ceiling - floor
  const footprint = length * width
  const areas = [length * height, length * height, width * height, width * height, footprint, footprint]
  const total = 2 * (footprint + (length + width) * height)
  // The face dials scale amplitude. Halving all six quarters the area-weighted
  // energy retention while halving the early tap gains. Decay depends on
  // log(retention), so it need not halve.
  const returns = [
    ...g.coverage.map((fraction) => surface * mix(fraction, 0.91, wet)),
    mix(g.cover * surface, 0.86, wet),
    mix(0.86, surface, wet),
  ].map((power, i) => power * (room[echoKeys[i]!] / 100) ** 2)
  const retention = areas.reduce((sum, area, i) => sum + area * (returns[i] ?? 0), 0) / total
  // 4V/S gives the mean free path. After N bounces the diffuse energy
  // is retention^N. A loss of 60 dB corresponds to 10⁻⁶ in energy.
  const interval = ((4 * footprint * height) / total) * slowness * size
  const decay = limit((interval * Math.log(1e-6)) / Math.log(retention), 0.075, 9)
  const cutoff = mix(1150 + 11400 * surface, 390 + 1030 * surface, wet)
  const scatter = room.audioScatter / 100
  const listener = [lx, ly, lz] as const
  const source = [x, y, z] as const
  const taps = returns.map((power, i) => {
    const axis = i < 2 ? 0 : i < 4 ? 2 : 1
    const high = i === 1 || i === 3 || i === 4
    const plane = (high ? b : a)[axis]
    const from = Math.abs(plane - source[axis])
    const to = (plane - listener[axis]) * (high ? 1 : -1)
    // For a source and listener inside the room, mirror the listener through the plane.
    // The straight path to that image crosses the plane at fraction t. Clamp the other
    // coordinates to keep the bounce on the finite wall.
    const t = from / Math.max(0.001, from + Math.abs(to))
    const point = (j: 0 | 1 | 2) => (j === axis ? plane : limit(mix(source[j], listener[j], t), a[j], b[j]))
    const dx = point(0) - lx,
      dy = point(1) - ly,
      dz = point(2) - lz
    const last = Math.hypot(dx, dy, dz)
    const path = Math.hypot(point(0) - x, point(1) - y, point(2) - z) + last
    // The dot product measures the final leg along the listener’s right axis.
    // Reversing that axis negates the pan coordinate. Path length and gain
    // stay the same because neither depends on orientation.
    const facing = dx * (right?.[0] ?? 1) + dy * (right?.[1] ?? 0) + dz * (right?.[2] ?? 0)
    const pan = limit(facing / Math.max(0.25, last), -1, 1)
    // The direct sound sets time zero. Only the extra distance travelled by the
    // reflection adds delay. The field worklet accepts seconds here and converts each
    // tap to samples at the device rate.
    const delay = limit((path - distance) * slowness * size, 0.0005, 0.48)
    const gain = (0.62 * Math.sqrt(power)) / (1 + 0.073 * path + Math.max(0, -to) * 0.46)
    return { delay, gain, pan, path, point: [point(0), point(1), point(2)] as const }
  })
  const predelay = reverbDelay(room) + Math.abs(room.audioStereoOffset) / 2000
  return {
    taps,
    source,
    listener,
    bounds: [a, b] as const,
    speed: 1 / slowness,
    cutoff,
    decay,
    scatter,
    predelay,
    distance,
    width,
    height,
    length,
    retention,
    submerged: wet >= 0.5,
  }
}
