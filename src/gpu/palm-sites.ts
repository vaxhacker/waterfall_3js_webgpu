import { CameraRig } from '../sim/camera'
import type { PalmKind } from '../sim/palms'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { palmForms } from './palm-kinds'
import { plantSite } from './planting'
import { hash } from './tree-roots'

/** One palm where it stands. A clump is one palm with several trunks. */
export interface Palm {
  kind: PalmKind
  x: number; y: number; z: number
  height: number
  /** How far the crown stands from the foot, in trunk heights. */
  lean: readonly [x: number, z: number]
  bend: number
  phase: number
}
/** A plant with big leaves under the palms. */
export interface Shrub { x: number; y: number; z: number; size: number; form: 0 | 1 | 2; turn: number; dice: number; leaves: number }

type Spot = readonly [x: number, z: number]
type Ground = { x: number; y: number; z: number }
type Stand = Ground & { toward: Spot }

/** A chain of numbers that is the same every time, whatever the settings. */
function dice(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
const middle = -.5
/** Where the bank leaves the water, looking out from the middle of the pool. */
function shoreline(terrain: Terrain, side: number, z: number) {
  for (let out = .4; out < 9; out += .05) if (terrain.at(middle + side * out, z) > .06) return middle + side * out
  return middle + 3 * side
}
const unit = (x: number, z: number): Spot => {
  const length = Math.hypot(x, z) || 1
  return [x / length, z / length]
}

/** Ground for a trunk near one spot, or the nearest place that will do. */
function footing(s: Settings, terrain: Terrain, x: number, z: number, taken: Ground[], out: number) {
  for (let i = 0; i < 9; i++) {
    const site = plantSite(terrain, x + out * .22 * i, z + .17 * i * Math.sin(2.74 * i), 'palm', s, 17, taken)
    if (site) {
      taken.push(site)
      return { x: site.x, y: site.y - .18, z: site.z }
    }
  }
}

/** Tight groups, tallest in the middle and leaning away from each other. */
function groves(s: Settings, terrain: Terrain, count: number): Stand[] {
  const taken: Ground[] = [], centers = [[1, 1.6, .9], [-1, 2.4, .8], [1, 5.6, 1], [-1, -.9, .7]] as const
  const homes = centers.map(([side, z, out]): Spot => [shoreline(terrain, side, z) + side * out, z])
  return Array.from({ length: count }, (_, i) => {
    const grove = [0, 0, 1, 0, 1, 2, 0, 1, 2, 0, 1, 3, 2, 0, 1, 3][i % 16]!
    const home = homes[grove]!, side = centers[grove]![0], angle = 2.39996 * i, far = .5 + .12 * i
    const site = footing(s, terrain, home[0] + far * Math.cos(angle), home[1] + far * Math.sin(angle), taken, side)
    const [ax, az] = site ? unit(site.x - home[0], site.z - home[1]) : [0, 0]
    return site && { ...site, toward: [.75 * ax - .6 * side, .75 * az] as const }
  }).filter((stand) => stand !== undefined)
}

/** Along the waterline on both sides, leaning out. */
function waterside(s: Settings, terrain: Terrain, count: number): Stand[] {
  const taken: Ground[] = []
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1, z = -.6 + 7.6 * ((.35 + .618034 * i) % 1)
    const site = footing(s, terrain, shoreline(terrain, side, z) + .3 * side, z, taken, side)
    return site && { ...site, toward: [-1.5 * side, .5 * Math.sin(5 * i)] as const }
  }).filter((stand) => stand !== undefined)
}

/** Close on both sides of the picture a scene opens with, leaning into it. */
function framed(s: Settings, terrain: Terrain, count: number): Stand[] {
  const rig = new CameraRig(), taken: Ground[] = []
  rig.frame(s)
  const { target, radius, yaw, pitch } = rig
  const eye = [target.x + radius * Math.cos(pitch) * Math.sin(yaw), target.z + radius * Math.cos(pitch) * Math.cos(yaw)] as const
  const [ax, az] = unit(target.x - eye[0], target.z - eye[1])
  const wide = Math.tan((s.fov * Math.PI) / 360) * 16 / 9
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1
    // Try nearer and farther ground until there is some to stand on.
    for (let j = 0; j < 14; j++) {
      const depth = radius * (.4 + .045 * ((i >> 1) + j)), off = side * depth * wide * (.8 + .07 * (i >> 1) + .05 * (j % 3))
      const x = eye[0] + ax * depth - az * off, z = eye[1] + az * depth + ax * off
      const site = plantSite(terrain, x, z, 'palm', s, 17, taken)
      if (!site) continue
      taken.push(site)
      return { x: site.x, y: site.y - .18, z: site.z, toward: [az * side * 1.2, -ax * side * 1.2] as const }
    }
    return undefined
  }).filter((stand) => stand !== undefined)
}

/** Where every palm stands. `roots` are the places palms always had on the banks. */
export function standPalms(s: Settings, terrain: Terrain, roots: Float32Array): Palm[] {
  const count = Math.min(16, Math.floor(s.palms))
  const banks = () => Array.from({ length: count }, (_, i): Stand => {
    const [x = 0, y = 0, z = 0, side = 1] = roots.subarray(4 * i, 4 * i + 4)
    return { x, y, z, toward: [-side, 0] }
  }).filter(({ y }) => y > -50)
  const stands = { Banks: banks, Groves: () => groves(s, terrain, count), 'Over the water': () => waterside(s, terrain, count),
    Frame: () => framed(s, terrain, count) }[s.palmPlace]()
  return stands.map(({ x, y, z, toward }, i) => {
    const phase = 13.71 * i + .7
    // Spread the second kind evenly instead of leaving it to luck.
    const kind = 100 * ((.31 + .618034 * i) % 1) < s.palmShare ? s.palmOther : s.palmKind
    const form = palmForms[kind], own = hash(phase * 1.7), plain = kind === 'Coconut'
    const height = (2.8 + 1.7 * hash(phase)) * s.palmHeight * form.height
    // Straight kinds stand straight. A jungle palm reaches for the light.
    const bow = plain ? 1 : .35 + 1.1 * Math.abs(form.bend) * (.45 + 1.1 * own)
    const lean = s.palmLean * bow, stray = plain ? 0 : .3 * bow * s.palmLean * (2 * hash(phase * 2.9) - 1)
    const pull = Math.hypot(...toward)
    return {
      kind, x, y, z, height, phase,
      lean: [lean * toward[0] + stray * toward[1] / pull, lean * toward[1] - stray * toward[0] / pull],
      bend: form.bend * s.palmCurve * (plain ? 1 : .6 + .7 * own),
    }
  })
}

const shrubLimit = 90
/** Big leaves around the feet of the palms. Raising the setting only adds plants. */
export function underPalms(s: Settings, terrain: Terrain, palms: readonly Palm[]): Shrub[] {
  const count = Math.round(shrubLimit * s.palmUnder / 100), shrubs: Shrub[] = []
  if (!count || !palms.length) return shrubs
  const taken: Ground[] = palms.map(({ x, y, z }) => ({ x, y, z }))
  const random = dice(90217)
  for (let i = 0; i < 2 * shrubLimit && shrubs.length < count; i++) {
    const home = palms[Math.floor(random() * palms.length)]!
    const angle = 2 * Math.PI * random(), far = .45 + 1.5 * random() ** 1.4
    const pick = random(), size = random(), turn = 2 * Math.PI * random(), own = random(), many = random()
    const site = plantSite(terrain, home.x + far * Math.cos(angle), home.z + far * Math.sin(angle), 'shrub', s, 9, taken)
    if (!site) continue
    taken.push(site)
    const form = pick < .5 ? 0 : pick < .72 ? 1 : 2
    shrubs.push({ x: site.x, y: site.y - .03, z: site.z, size: .62 + .6 * size, form, turn, dice: own,
      leaves: [6, 6, 13][form]! + Math.floor(4 * many) })
  }
  return shrubs
}
