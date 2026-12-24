import { transportWeight } from './transit-tube'
import { sheetWind } from './decompression'
import { envelope, type CascadeTransit } from './cascade'
import { designerUniforms } from './designer'
import { riverFlow } from './discharge'
import { fallTime } from './nappe'
import type { Settings } from './settings'
import { syrupDrag, syrupFoot, syrupShare } from './syrup'
import { whirlField } from './whirlpool'
import { landingShape } from './whitewater'

const tau = 2 * Math.PI
const still = { x: 0, z: 0 }
const signed = (x: number) => Math.max(-1, Math.min(1, x))

/** Invert landing() at the center of pressure and apply the designer's
 * folds from sculptFall(). Use the wave solver's delayed discharge,
 * curved lip, helical axis, pleats and width. */
export function dyeCurrent(s: Settings, transit: CascadeTransit, time: number) {
  const shape = designerUniforms(s)
  const [half, arc, broad, step, ax, az, depth, reach] = landingShape(s, shape)
  const q = riverFlow(s)
  const flow = (q + ((transit.profile[15] ?? q) - q) * transportWeight(s)) * envelope(transit.seconds - fallTime(s), s) / 10.5
  const speed = Math.sqrt(flow)
  const thaw = 1 - s.freeze / 100
  const x = -.53 + .38 * sheetWind(s)
  const z = -3.14 + (1 - step) * reach * (1.48 + .75 * speed) + 3.02 * step
  const span = Math.max(.19, half * (1 + .87 * (speed - 1) * thaw) + .48 * broad + .41 * arc + .11)
  const bend = (u: number) => .62 * arc * (1 - Math.cos(1.365 * signed(u))) + .13 * broad * Math.sin(6 * u)
  const film = s.foamFilm
  const whirl = whirlField(s)
  const roll = Math.sqrt(flow * thaw * Math.min(1.5, Math.abs(s.fallDirection)))
  const scale = s.foamDrift * thaw / syrupDrag(s)
  const { foamCurl, current } = s
  const swing = syrupShare(s) ? s.dyeFoot / 100 : 0
  return {
    scale,
    /** The swing of the cord at u, away from the middle of its landing. */
    swing(u: number) {
      if (!swing) return still
      const foot = syrupFoot(s, u, transit.cycles)
      return { x: swing * foot.x, z: swing * foot.z }
    },
    /** Where new dye at u meets the pool, following the cord that carries it. */
    touch(u: number) {
      const at = this.land(u), away = this.swing(u)
      return { x: at.x + away.x, z: at.z + away.z }
    },
    land(u: number) {
      const phase = tau * (u + .5) * shape[4]
      const across = (span - .11) * (2 * u + 2 * shape[0] * shape[5] * Math.sin(phase) / (tau * shape[4]))
      const offset = bend(across / span) + ax * shape[0] * shape[7] * Math.cos(phase)
      return { x: x + ax * across - az * offset, z: z + az * across + ax * offset }
    },
    // Corresponds to foamCurrent in foam-state.wgsl. Evaluate in the
    // pressure band's local basis before turning back into world metres.
    velocity(px: number, pz: number) {
      const dx = px - x, dz = pz - z
      const a = (dx * ax + dz * az) / span
      const b = (-dx * az + dz * ax - bend(a)) / depth
      const strength = roll / (1 + .43 * (a * a + b * b))
      const e = 6.3 * a + 1.15 * time + b, f = 3.24 * b - 1.1 * time
      const along = strength * (.87 * signed(a) + .84 * foamCurl * Math.sin(e) * Math.cos(f))
      const forward = strength * (1.51 * Math.max(-.48, Math.min(1, 4 * b + .54)) -
        .84 * foamCurl * Math.cos(e) * Math.sin(f)) + current
      let vx = ax * along - az * forward
      let vz = az * along + ax * forward
      if (whirl.speed) {
        const rx = (px - s.whirlX) / s.whirlRadius, rz = (pz - s.whirlZ) / s.whirlRadius
        const force = film * Math.exp(.5 * (1 - rx * rx - rz * rz))
        vx -= force * (whirl.speed * rz + whirl.draw * rx)
        vz += force * (whirl.speed * rx - whirl.draw * rz)
      }
      return { vx: scale * vx, vz: scale * vz }
    },
  }
}
export type DyeCurrent = ReturnType<typeof dyeCurrent>
