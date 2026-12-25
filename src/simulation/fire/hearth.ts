/**
 * The stick of the campfire: where it is, how hot and how wet. The fire itself
 * and the water on it are in steam.ts.
 */
import { Vector3 } from 'three'
import type { Body } from '../objects/bodies'
import { capped, flag, number, record, xyz } from '../scenes/sharing/checks'
import type { Settings } from '../settings/settings'
import type { SavedPart } from '../core/state-part'

export const PIT = new Vector3(-2.52, 0.68, 4.32)
const stickStates = ['Ready', 'Heating', 'Held', 'Airborne', 'Floating', 'Resting'] as const
export type StickState = (typeof stickStates)[number]
const destinations = ['Fire', 'Pool'] as const

type SavedStick = ReturnType<Hearth['read']>

export class Hearth implements SavedPart<SavedStick> {
  readonly tip = new Vector3(-0.42, 1.32, 5.7)
  readonly velocity = new Vector3()
  // The ember is also the contact point of the log in elements.wgsl.
  readonly wood: Body = {
    kind: 'Wood',
    p: this.tip,
    v: this.velocity,
    radius: 0.058,
    angle: 0,
    age: 0,
    skips: 0,
  }
  readonly steamAt = new Vector3()
  state: StickState = 'Ready'
  heat = 0
  steam = 0
  steamAge = 0
  wet = 0
  destination: (typeof destinations)[number] = 'Pool'
  remaining = 0

  copy(other: Hearth) {
    const { tip, velocity, wood, steamAt, ...state } = other
    this.tip.copy(tip)
    this.velocity.copy(velocity)
    this.steamAt.copy(steamAt)
    Object.assign(this, state)
    delete this.wood.overBrink
    // Keep the shared contact point and velocity of this stick.
    Object.assign(this.wood, wood, { p: this.tip, v: this.velocity })
  }
  clear() {
    this.heat = this.wet = this.steam = this.steamAge = this.remaining = 0
    this.tip.set(-0.42, 1.32, 5.7)
    this.state = 'Ready'
    this.destination = 'Pool'
    this.steamAt.setScalar(0)
    this.velocity.setScalar(0)
    this.wood.age = 0
    delete this.wood.overBrink
  }
  snapshot() {
    return {
      state: this.state,
      tip: this.tip.toArray(),
      velocity: this.velocity.toArray(),
      age: capped(this.wood.age) || undefined,
      overBrink: this.wood.overBrink,
      remaining: this.remaining,
      destination: this.destination,
      steamAt: this.steamAt.toArray(),
      heat: this.heat,
      steam: this.steam,
      steamAge: capped(this.steamAge),
      wet: this.wet,
    }
  }
  read(value: unknown) {
    const stick = record(value)
    const state = stickStates.find((name) => name === stick.state)
    const destination = destinations.find((name) => name === stick.destination)
    if (!state || !destination) throw Error('Invalid stick state')
    // A file from before the stick could get wet has it wet only in the pool.
    const { steamAge = 0, wet = Number(state === 'Floating') } = stick
    return {
      state,
      tip: xyz(stick.tip).toArray(),
      velocity: xyz(stick.velocity).toArray(),
      age: number(stick.age ?? 0, 0),
      overBrink: stick.overBrink === undefined ? undefined : flag(stick.overBrink),
      remaining: number(stick.remaining, 0, 12),
      destination,
      steamAt: xyz(stick.steamAt).toArray(),
      heat: number(stick.heat, 0, 1),
      steam: number(stick.steam, 0, 1),
      steamAge: number(steamAge, 0),
      wet: number(wet, 0, 1),
    }
  }
  restore(saved?: SavedStick) {
    this.clear()
    if (!saved) return
    const { tip, velocity, steamAt, age, overBrink, ...state } = saved
    Object.assign(this, state)
    this.tip.fromArray(tip)
    this.velocity.fromArray(velocity)
    this.steamAt.fromArray(steamAt)
    this.wood.age = age
    if (overBrink !== undefined) this.wood.overBrink = overBrink
  }
  lift() {
    if (this.state === 'Held') return
    this.state = 'Held'
    this.remaining = 0
    this.tip.y = this.tip.y > 4 ? this.tip.y + 1.36 : 1.36
    this.velocity.setScalar(0)
  }
  drag(point: Vector3) {
    this.state = 'Held'
    this.tip.copy(point)
    this.tip.y = point.y > 4 ? point.y + 1.16 : 1.16
  }
  release(s: Settings, point: Vector3) {
    const nearFire = s.fire && Math.hypot(point.x - PIT.x, point.z - PIT.z) < 1.1
    this.toss(s, nearFire ? 'Fire' : 'Pool', point)
  }
  toss(s: Settings, into: 'Fire' | 'Pool', point?: Vector3) {
    if (into === 'Fire' && !s.fire) return
    // The toolbar can launch straight after immersion, when the tip is
    // still under water. Pick it up as the drag tool does before throwing.
    if (this.state === 'Floating') this.lift()
    const target = into === 'Fire' ? PIT : (point ?? new Vector3(-0.45, 0, 3.48))
    // For an upstream target, clear the local surface before descending.
    const rise = target.y - this.tip.y
    const t =
      rise > 0
        ? Math.sqrt((2 * rise + 0.9) / s.gravity) + Math.sqrt(0.9 / s.gravity)
        : Math.min(1.4, Math.sqrt(3.6 / s.gravity))
    this.destination = into
    this.remaining = t
    this.wood.age = 0
    delete this.wood.overBrink
    this.velocity.subVectors(target, this.tip).divideScalar(t)
    this.velocity.y += (s.gravity * t) / 2
    this.state = 'Airborne'
  }
  get atFire() {
    return this.state === 'Heating' || (this.state === 'Held' && this.tip.distanceToSquared(PIT) < 0.75 ** 2)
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
  get moving() {
    return this.state === 'Airborne' || this.state === 'Floating' || this.state === 'Resting'
  }
  catchFire(s: Settings, oldY: number) {
    if (!s.fire || this.destination !== 'Fire' || this.state !== 'Airborne') return false
    const y = PIT.y + this.wood.radius
    if (this.tip.y > y || oldY < y || this.velocity.y >= 0) return false
    if (Math.hypot(this.tip.x - PIT.x, this.tip.z - PIT.z) > Math.max(0.66, s.flameRadius)) return false
    this.tip.y = y
    this.velocity.setScalar(0)
    this.remaining = 0
    this.state = 'Heating'
    return true
  }
  immerse() {
    this.remaining = 0
    this.state = 'Floating'
    this.destination = 'Pool'
    this.quench(1)
  }
  tick(dt: number, s: Settings, burn = 1) {
    if (this.steam > 0) {
      this.steam *= 2 ** (-dt / s.steamFade)
      this.steamAge += dt
      if (this.steam < 0.0001) this.steam = this.steamAge = 0
    }
    if (this.state !== 'Floating') this.wet *= 2 ** (-dt / s.fireDrying)
    if (!s.fire && (this.state === 'Heating' || (this.state === 'Airborne' && this.destination === 'Fire'))) {
      this.lift()
    }
    if (this.state === 'Airborne') this.remaining = Math.max(0, this.remaining - dt)
    const burning = s.fire && burn > 0 && this.atFire && !this.wet
    this.heat = burning
      ? 1 - (1 - this.heat) * Math.exp((-dt * burn * s.flame * s.warmth) / 1600)
      : this.heat * Math.exp(-dt * 0.14)
  }
}
