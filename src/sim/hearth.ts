import { Vector3 } from 'three'
import type { Settings } from './settings'

export const PIT = new Vector3(-2.52, 0.68, 4.32)
export type StickState = 'Ready' | 'Airborne' | 'Heating' | 'Held' | 'Floating'
export class Hearth {
  readonly tip = new Vector3(-0.42, 1.32, 5.7)
  readonly velocity = new Vector3()
  readonly steamAt = new Vector3()
  state: StickState = 'Ready'
  heat = 0
  steam = 0
  steamAge = 0
  wet = 0
  destination: 'Fire' | 'Pool' = 'Pool'
  remaining = 0

  reset() {
    this.heat = this.wet = this.steam = this.steamAge = this.remaining = 0
    this.tip.set(-0.42, 1.32, 5.7)
    this.state = 'Ready'
    this.destination = 'Pool'
    this.steamAt.setScalar(0)
    this.velocity.setScalar(0)
  }
  lift() {
    this.state = 'Held'
    this.remaining = 0
    this.tip.y = 1.36
    this.velocity.setScalar(0)
  }
  drag(point: Vector3) {
    this.state = 'Held'
    this.tip.copy(point)
    this.tip.y = 1.16
  }
  release(s: Settings, point: Vector3) {
    const nearFire = s.fire && Math.hypot(point.x - PIT.x, point.z - PIT.z) < 1.1
    this.toss(s, nearFire ? 'Fire' : 'Pool', point)
  }
  toss(s: Settings, into: 'Fire' | 'Pool', point?: Vector3) {
    if (into === 'Fire' && !s.fire) return
    const target = into === 'Fire' ? PIT : (point ?? new Vector3(-0.45, 0, 3.48))
    const t = Math.min(1.4, Math.sqrt(3.6 / s.gravity))
    this.destination = into
    this.remaining = t
    this.velocity.subVectors(target, this.tip).divideScalar(t)
    this.velocity.y += (s.gravity * t) / 2
    this.state = 'Airborne'
  }
  get atFire() {
    return (
      this.state === 'Heating' || (this.state === 'Held' && this.tip.distanceToSquared(PIT) < 0.75 ** 2)
    )
  }
  quench(dose: number, retain = true) {
    const released = Math.min(dose, this.heat)
    if (released > 0) {
      if (released > this.steam || this.steamAt.distanceToSquared(this.tip) > 0.4) this.steamAge = 0
      this.steam = Math.min(1, this.steam + released)
      this.steamAt.copy(this.tip)
      this.heat -= released
    }
    if (retain) this.wet = Math.min(1, this.wet + dose)
  }
  tick(dt: number, s: Settings, time: number, burn = 1) {
    if (this.steam > 0) {
      this.steam *= 2 ** (-dt / s.steamFade)
      this.steamAge += dt
      if (this.steam < 0.0001) this.steam = this.steamAge = 0
    }
    if (this.state !== 'Floating') this.wet *= 2 ** (-dt / s.fireDrying)
    if (
      !s.fire &&
      (this.state === 'Heating' || (this.state === 'Airborne' && this.destination === 'Fire'))
    ) {
      this.lift()
    }
    if (this.state === 'Airborne') {
      const step = Math.min(this.remaining, dt)
      this.tip.addScaledVector(this.velocity, step)
      this.tip.y -= (s.gravity * step * step) / 2
      this.velocity.y -= s.gravity * step
      this.remaining -= step
      if (this.remaining <= 0) {
        this.velocity.setScalar(0)
        if (this.destination === 'Fire') {
          this.tip.copy(PIT)
          this.state = 'Heating'
        } else {
          this.tip.y = 0
          this.state = 'Floating'
          this.quench(1)
          return true
        }
      }
    }
    if (this.state === 'Floating') this.tip.y = 0.045 * Math.sin(time * 4.4)
    const burning = s.fire && burn > 0 && this.atFire && !this.wet
    this.heat = burning
      ? 1 - (1 - this.heat) * Math.exp((-dt * burn * s.flame * s.warmth) / 1600)
      : this.heat * Math.exp(-dt * 0.14)
    return false
  }
}
