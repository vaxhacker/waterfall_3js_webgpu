import type { CascadeTransit } from './cascade'
import { RockContact, canStrikeRock } from './rock-contact'
import { RockImpact } from './rock-impact'
import type { Settings } from './settings'
import type { Terrain } from './terrain'

/** One result per moving body of water. Several stages may share the
 * immutable landscape, but never the discharge, pressure or contact cache.
 * Consumers read it immediately. No frame or GPU readback is required. */
export class WaterContacts {
  readonly main = new RockContact()
  readonly sides = new RockImpact()
  update(s: Settings, terrain: Terrain, transit: CascadeTransit, level: number, seconds: number) {
    this.main.update(s, terrain, transit, level)
    this.sides.update(s, terrain, transit, seconds, level)
    return this
  }

  /** Wet outlets in the same eighths as landing.wgsl. When a fall is
   * disabled its previous contact table remains cached, never visible. */
  get strikes() {
    return this.main.active ? this.main.strikes : undefined
  }

  /** A sampler can outlive the frame, including two terrain surveys of
   * the same transit. Keep only the eleven outlets, never the drape. */
  snapshot() {
    if (this.strikes?.[3] || this.sides.active) return new Runoff(this.strikes?.slice(), this.sides.land.slice())
    return
  }
}

class Runoff {
  constructor(readonly strikes: Float32Array | undefined, private readonly side: Float32Array) {}

  /** The dye on a diverted strand continues from a real outlet. */
  outlet(u: number) {
    const hits = this.strikes
    if (!hits?.[3]) return
    const k = 4 * Math.max(0, Math.min(7, Math.floor(8 * (u + .5))))
    if (hits[k + 2]! <= 0) return
    const phase = (u + .5) * 33
    if (phase - Math.floor(phase) < .85 * hits[k + 2]!) return { x: hits[k]!, z: hits[k + 1]! }
    return
  }

  /** Local return current of diverted water in metres per second.
   * Keep in step with runoffCurrent in landing.wgsl. */
  current(x: number, z: number, roll: number, jets: number) {
    let vx = 0, vz = 0
    const { strikes: hits, side } = this
    const start = hits?.[3] && roll ? -32 : 0
    for (let k = start; k < side.length; k += 4) {
      const land = k < 0 ? hits! : side, i = k < 0 ? k + 32 : k
      const feed = k < 0 ? roll * land[i + 2]! : jets * Math.sqrt(land[i + 3]!)
      if (!feed) continue
      const dx = x - land[i]!, dz = z - land[i + 1]!, r2 = dx * dx + dz * dz
      if (r2 >= 1) continue
      const speed = feed * (1 - r2) ** 2 / (.14 + r2)
      vx += .34 * dx * speed
      vz += .34 * (dz + .14) * speed
    }
    return { vx, vz }
  }
}

const waters = new WeakMap<CascadeTransit, WaterContacts>()
export function contactsFor(s: Settings, terrain: Terrain, transit: CascadeTransit, level: number, seconds = transit.seconds) {
  if ((!terrain.face && !terrain.rocks?.length) || (!canStrikeRock(s) && !s.sideJets)) return
  let result = waters.get(transit)
  if (!result) {
    result = new WaterContacts()
    waters.set(transit, result)
  }
  return result.update(s, terrain, transit, level, seconds)
}
