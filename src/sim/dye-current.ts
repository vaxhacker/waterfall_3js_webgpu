import { contactsFor } from './water-contacts'
import { sideSprings } from './side-springs'
import { shareOf } from './liquid-mix'
import type { Terrain } from './terrain'
import { poolStage } from './ripples'
import { steer, waterSpace, type WaterBodies } from './water-boundary'
import { landedShare } from './boil-away'
import { transportWeight } from './transit-tube'
import { sheetWind } from './decompression'
import { envelope, type CascadeTransit } from './cascade'
import { designerUniforms } from './designer'
import { riverFlow } from './discharge'
import { fallTime } from './nappe'
import type { Settings } from './settings'
import { syrupDrag, syrupFoot, syrupSwing } from './syrup'
import { whirlField } from './whirlpool'
import { landingShape } from './whitewater'

const tau = 2 * Math.PI
const signed = (x: number) => Math.max(-1, Math.min(1, x))

/** Both ends of the landing, then pitch, wave, sway, coil and radius of the swing. */
export type DyeLanding = Float32Array<ArrayBuffer>

/** Invert landing() at the center of pressure and apply the designer's
 * folds from sculptFall(). Use the wave solver's delayed discharge,
 * curved lip, helical axis, pleats and width. */
export function dyeCurrent(s: Settings, transit: CascadeTransit, time: number, { foamDrift, foamFilm }: Pick<Settings, 'foamDrift' | 'foamFilm'> = s,
  terrain?: Terrain, bodies?: WaterBodies) {
  const banks = terrain?.heights && waterSpace(s) ? terrain : undefined
  const level = banks ? poolStage(s, time) : 0
  const contacts = banks && contactsFor(s, banks, transit, level)?.snapshot()
  const jets = contacts ? sideSprings(s) * shareOf(s, 'Water') : 0
  const shape = designerUniforms(s)
  const [half, arc, broad, step, ax, az, depth, reach] = landingShape(s, shape)
  const q = riverFlow(s)
  const flow = (q + ((transit.profile[15] ?? q) - q) * transportWeight(s)) * envelope(transit.seconds - fallTime(s) * transit.stretch, s) / 10.5
  const speed = Math.sqrt(flow)
  const thaw = 1 - s.freeze / 100
  const x = -.53 + .38 * sheetWind(s)
  const z = -3.14 + (1 - step) * reach * (1.48 + .75 * speed) + 3.02 * step
  const span = Math.max(.19, half * (1 + .87 * (speed - 1) * thaw) + .48 * broad + .41 * arc + .11)
  const bend = (u: number) => .62 * arc * (1 - Math.cos(1.365 * signed(u))) + .13 * broad * Math.sin(6 * u)
  const whirl = whirlField(s)
  // The original discharge sets the throw. Only the surviving liquid
  // drives the roller, independently of any current or whirlpool.
  const roll = Math.sqrt(flow * landedShare(s) * thaw * Math.min(1.5, Math.abs(s.fallDirection)))
  const scale = foamDrift * thaw / syrupDrag(s)
  const { foamCurl, current, whirlX, whirlZ, whirlRadius } = s
  // The same two shoulder rolls as foam-state.wgsl. Compute their
  // centers and radii once per step for all the landed pigment.
  const shoulder = (side: number) => {
    const surge = Math.sin(1.73 * time + side * 1.94)
    const radius = Math.max(.14, Math.min(.39 * span, .72 * depth)) * (1 + .13 * surge)
    return { a: side * (.84 + .08 * surge), b: 1.02 + .26 * Math.sin(1.17 * time + side), radius, side }
  }
  const shoulders = roll && foamCurl ? [shoulder(-1), shoulder(1)] : []
  const swing = syrupSwing(s, transit.cycles, transit.coilLead(s))
  swing.sway *= s.dyeFoot / 100
  swing.radius *= s.dyeFoot / 100
  return {
    scale,
    /** Where new dye at u meets the pool, following the cord that carries it. */
    touch(u: number) {
      const outlet = contacts?.outlet(u)
      if (outlet) return outlet
      const at = this.land(u), away = syrupFoot(swing, u)
      return { x: at.x + away.x, z: at.z + away.z }
    },
    /** The line of the landing and the swing of its cords at this moment. */
    landing(): DyeLanding {
      const a = this.land(-.5), b = this.land(.5)
      return Float32Array.of(a.x, a.z, b.x, b.z, swing.pitch, swing.wave, swing.sway, swing.coil, swing.radius)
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
      let along = strength * .87 * signed(a)
      let forward = strength * 1.51 * Math.max(-.48, Math.min(1, 4 * b + .54)) + current
      if (Math.abs(a) < 3 && Math.abs(b) < 5) {
        for (const core of shoulders) {
          const rx = (a - core.a) * span / core.radius, rz = (b - core.b) * depth / core.radius
          const spin = roll * foamCurl * 1.16 * core.side * Math.exp(.5 * (1 - rx * rx - rz * rz))
          along += spin * rz
          forward -= spin * rx
        }
      }
      let vx = ax * along - az * forward
      let vz = az * along + ax * forward
      if (whirl.speed) {
        const rx = (px - whirlX) / whirlRadius, rz = (pz - whirlZ) / whirlRadius
        const force = foamFilm * Math.exp(.5 * (1 - rx * rx - rz * rz))
        vx -= force * (whirl.speed * rz + whirl.draw * rx)
        vz += force * (whirl.speed * rx - whirl.draw * rz)
      }
      if (contacts) {
        const branch = contacts.current(px, pz, roll, jets)
        vx += branch.vx
        vz += branch.vz
      }
      return banks ? steer(banks, px, pz, level, scale * vx, scale * vz, bodies) : { vx: scale * vx, vz: scale * vz }
    },
  }
}
export type DyeCurrent = ReturnType<typeof dyeCurrent>

/** Metres travelled from a stored landing. Close in, follow the swing of the
 * cord, or dye that lands ahead of the line would seem to have come far. */
export function dyeTravel(landing: DyeLanding) {
  const [ax, az, bx, bz, pitch, wave, sway, coil, radius] =
    landing as unknown as [number, number, number, number, number, number, number, number, number]
  const swing = { pitch, wave, sway, coil, radius }
  const lx = bx - ax, lz = bz - az
  const line = Math.max(1e-6, lx * lx + lz * lz)
  const along = (x: number, z: number) => Math.max(0, Math.min(1, ((x - ax) * lx + (z - az) * lz) / line))
  const from = (x: number, z: number) => {
    const t = along(x, z)
    return Math.hypot(x - ax - t * lx, z - az - t * lz)
  }
  return {
    width: Math.hypot(lx, lz),
    pitch,
    swingWidth: 2.2 * radius + .23 * sway,
    /** Interpolate the recorded landing, including the swing of a
     * viscous cord. Only use this chord near a known contact. */
    contact(u: number, cord = u) {
      const offset = syrupFoot(swing, cord)
      return { x: ax + (u + .5) * lx + offset.x, z: az + (u + .5) * lz + offset.z }
    },
    /** Straight out from the landing. */
    ahead: { x: -lz / Math.sqrt(line), z: lx / Math.sqrt(line) },
    distance({ x, z }: { x: number; z: number }) {
      const far = from(x, z)
      if (!(sway || radius) || far > 0.6) return far
      let foot = syrupFoot(swing, along(x, z) - 0.5)
      for (let n = 0; n < 3; n++) foot = syrupFoot(swing, along(x - foot.x, z - foot.z) - 0.5)
      const near = from(x - foot.x, z - foot.z)
      return near + (far - near) * (far / 0.6) ** 2
    },
  }
}
