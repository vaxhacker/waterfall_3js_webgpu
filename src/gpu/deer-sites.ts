import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import type { Animal } from './deer-rig'

/** One animal and the place it keeps to. */
export interface Deer {
  animal: Animal
  /** 0 to 1, its own for size, color, antlers and habits. */
  seed: number
  size: number
  x: number; y: number; z: number; heading: number
  /** Height of the ground, between the samples of the terrain. */
  ground: (x: number, z: number) => number
}

export function groundUnder(terrain: Terrain) {
  const d = terrain.spacing
  return (x: number, z: number) => {
    const { x: px, z: pz } = terrain.samplePosition(x - d / 2, z - d / 2), u = Math.min(1, Math.max(0, (x - px) / d)), v = Math.min(1, Math.max(0, (z - pz) / d))
    const at = (i: number, j: number) => terrain.at(px + i * d, pz + j * d)
    return (1 - v) * ((1 - u) * at(0, 0) + u * at(1, 0)) + v * ((1 - u) * at(0, 1) + u * at(1, 1))
  }
}

/** Who stands where. Only the ground, the place and the herd decide it, so
 * raising Deer never moves one. */
export function herdOf(s: Settings, terrain: Terrain): Deer[] {
  const ground = groundUnder(terrain), herd: Deer[] = []
  let state = 7919 * (s.deerHerd + 3)
  const random = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 9; i++) {
    const [role, seed, turn, own] = [random(), random(), random(), random()]
    let best: { x: number; y: number; z: number; score: number } | undefined
    for (let j = 0; j < 80; j++) {
      const side = i % 2 ? -1 : 1, x = -.5 + side * (1.5 + 7 * random()), z = .5 + 6 * random(), y = ground(x, z)
      const near = [[.5, 0], [-.5, 0], [0, .5], [0, -.5], [.3, .3], [-.3, -.3]].map(([dx, dz]) => ground(x + dx!, z + dz!))
      const [low, high] = [Math.min(...near), Math.max(...near)]
      const wish = s.deerPlace === 'At the water' ? Math.abs(y - .05) : Math.abs(y - .6)
      if (low < -.25 || herd.some((o) => Math.hypot(o.x - x, o.z - z) < 1.3)) continue
      const score = -2 * (high - low) - 3 * wish
      if (!best || score > best.score) best = { x, y, z, score }
    }
    if (!best || best.score < -2.4) continue
    const { x, y, z } = best, animal: Animal = {
      kind: s.deerKind, role: 100 * role < s.deerFawns ? 'fawn' : 100 * own < s.deerBucks ? 'male' : 'female',
    }
    herd.push({ animal, seed, size: s.deerSize * (.95 + .1 * seed), x, y, z, heading: Math.atan2(-.5 - x, 2 - z) + 1.6 * (turn - .5), ground })
  }
  return herd.slice(0, s.deer)
}
