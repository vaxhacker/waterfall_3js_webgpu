/**
 * Water on the campfire: how wet the logs are, whether the fire is out, and
 * the steam that rises from it. The stick beside it is in hearth.ts.
 */
import type { Ray, Vector3 } from 'three'
import { capped } from '../scenes/sharing/checks'
import type { Settings } from '../settings/settings'
import type { Simulation } from '../core/dynamics'
import { PIT, type Hearth } from './hearth'
import type { SavedPart } from '../core/state-part'
import { quenchEnergy } from './thermal'
import { fireBend } from './fire'

export const steamDefaults = {
  fireCooling: 1,
  fireDrying: 4,
  steamFade: 0.6,
  steamLift: 1,
  steamLife: 2.8,
  steamSpread: 0.42,
  steamCurl: 1.38,
  steamSize: 0.76,
  steamDrift: 0.8,
  steamSoftness: 1,
  steamScatter: 1,
}

export const steamControls = {
  fireCooling: ['Water cooling', 0.1, 4, 0.05, '×'],
  fireDrying: ['Wood drying half-life', 0.25, 30, 0.05, 's'],
  steamFade: ['Steam half-life', 0.1, 4, 0.05, 's'],
  steamLift: ['Steam lift', 0, 3, 0.05, '×'],
  steamLife: ['Wisp lifetime', 0.3, 8, 0.05, 's'],
  steamSpread: ['Steam spread', 0, 2, 0.01, 'm/s'],
  steamCurl: ['Steam curl', 0, 3, 0.05, '×'],
  steamSize: ['Billow size', 0.15, 2.5, 0.05, '×'],
  steamDrift: ['Wind coupling', 0, 2, 0.05, '×'],
  steamSoftness: ['Edge softness', 0.1, 2, 0.05, '×'],
  steamScatter: ['Light scattering', 0, 3, 0.05, '×'],
} as const

export const steamKeys = Object.keys(steamControls) as (keyof typeof steamControls)[]
export const steamAdvice: Record<keyof typeof steamDefaults, string> = {
  fireCooling: 'Increase how much heat each drop removes from the coals.',
  fireDrying: 'Set the time for half the moisture to leave the logs. A fully quenched fire stays out.',
  steamFade: 'Set the time for vapor density to fall by half after water hits hot wood.',
  steamLift:
    'Scale the rise speed set by gravity and the difference between boiling point and air temperature.',
  steamLife: 'Let each wisp travel longer before mixing into the surrounding air.',
  steamSpread: 'Change the speed at which the cloud opens out from the point of contact.',
  steamCurl: 'Roll the cloud into eddies as it rises.',
  steamSize: 'Change the size of individual expanding billows.',
  steamDrift: 'Set how strongly the steam follows the crosswind. Zero keeps it above the source.',
  steamSoftness: 'Feather the edges of the condensing droplets.',
  steamScatter: 'Change the skylight and warm firelight caught by the steam.',
}

// Intersect the visible flame column before falling back to the water plane.
// A ray through the tip of a tall flame can miss the bed by several metres.
export function pickHearth(ray: Ray, s: Settings, sim: Simulation, pickStick = true) {
  const h = sim.hearth
  if (pickStick && h.state === 'Held' && h.heat > 0 && ray.distanceSqToPoint(h.tip) < 0.2 ** 2)
    return h.tip.clone()
  if (!s.fire) return null
  const height = s.flame * sim.quench.burn
  const top = PIT.clone()
  top.y += height
  top.x += fireBend(s, height)
  return ray.distanceSqToSegment(PIT, top) <= Math.max(0.65, s.flameRadius) ** 2 ? PIT.clone() : null
}

const initial = { wet: 0, out: false, steam: 0, age: 0 }

function readQuench(value: unknown) {
  if (value === undefined) return { ...initial }
  if (!value || typeof value !== 'object') throw Error('Invalid quench state')
  const { wet, out, steam, age } = value as typeof initial
  if (
    typeof out !== 'boolean' ||
    !Number.isFinite(wet) ||
    wet < 0 ||
    wet > 1 ||
    !Number.isFinite(steam) ||
    steam < 0 ||
    steam > 1 ||
    !Number.isFinite(age) ||
    age < 0 ||
    age > 1e6
  )
    throw Error('Invalid quench state')
  return { wet, out, steam, age }
}

// A partial soak can dry out. Crossing the heat reserve latches combustion
// off, even when the timber later dries or a flame slider is moved.
export class Quench implements SavedPart<typeof initial> {
  wet = 0
  out = false
  steam = 0
  age = 0

  constructor(private readonly stick: Hearth) {}

  get burn() {
    return this.out ? 0 : 1 - this.wet
  }

  clear() {
    Object.assign(this, initial)
  }

  copy(from: Quench) {
    const { wet, out, steam, age } = from
    Object.assign(this, { wet, out, steam, age })
  }

  snapshot() {
    return { wet: this.wet, out: this.out, steam: this.steam, age: capped(this.age) }
  }

  read(value: unknown) {
    return readQuench(value)
  }

  restore(saved = initial) {
    Object.assign(this, saved)
  }

  relight() {
    this.wet = 0
    this.out = false
  }

  uniforms(s: Settings) {
    return [
      this.steam,
      this.age,
      this.wet,
      this.stick.steamAge,
      quenchEnergy(s).rise,
      s.steamLife,
      s.steamSpread,
      s.steamCurl,
      s.steamSize,
      s.steamDrift,
      s.steamSoftness,
      s.steamScatter,
    ]
  }

  tick(dt: number, s: Settings) {
    if (!s.fire) {
      if (this.out || this.wet || this.steam) this.clear()
      return
    }
    if (this.wet > 0) this.wet *= 2 ** (-dt / s.fireDrying)
    if (this.steam > 0) {
      this.age += dt
      this.steam *= 2 ** (-dt / s.steamFade)
      if (this.steam < 0.0001) this.steam = this.age = 0
    }
  }

  private soak(dose: number) {
    const absorbed = Math.min(this.burn, dose)
    this.wet = Math.min(1, this.wet + dose)
    if (absorbed > 0) {
      if (absorbed > this.steam) this.age = 0
      this.steam = Math.min(1, this.steam + absorbed)
      if (this.wet >= 1) this.out = true
    }
    if (this.stick.atFire) this.stick.quench(this.out ? 1 : dose, false)
  }

  douse(s: Settings) {
    if (s.fire) this.soak(1)
  }

  water(s: Settings, kg: number) {
    if (!s.fire || kg <= 0) return
    const { fuel, enthalpy } = quenchEnergy(s)
    this.soak((kg * enthalpy) / fuel)
  }

  // The stick carries water from the pool. Evaporate it on contact once,
  // before the tip can start taking heat from any surviving embers.
  transfer(s: Settings) {
    if (!s.fire || !this.stick.atFire || !this.stick.wet || this.out) return
    this.water(s, this.stick.wet * 0.85)
    this.stick.wet = 0
  }

  // Single-step contact with a finite log bed. Test before terrain clipping
  // so that drops hitting the raised rim can reach the fire in any landscape.
  drop(s: Settings, p: Vector3, oldY: number, radius: number) {
    const pit =
      s.fire &&
      p.y <= PIT.y + 0.19 + radius &&
      oldY >= PIT.y - 0.23 - radius &&
      (p.x - PIT.x) ** 2 + (p.z - PIT.z) ** 2 <= (Math.max(0.66, s.flameRadius) + radius) ** 2
    const tip =
      this.stick.state !== 'Ready' &&
      this.stick.state !== 'Floating' &&
      p.distanceToSquared(this.stick.tip) <= (0.16 + radius) ** 2
    if (!pit && !tip) return false
    // Drop radii are enlarged for visibility. Use half that radius for mass.
    const kg = (Math.PI / 6) * s.density * radius ** 3
    if (pit) this.water(s, kg)
    else if (tip) this.stick.quench(kg / 0.12)
    return true
  }
}
