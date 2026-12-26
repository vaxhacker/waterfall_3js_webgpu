/**
 * The fires in the oil drums: how much fuel each one has left, and the steam
 * that comes off when water hits it.
 */
import { Vector3, type Ray } from 'three'
import { capped } from '../scenes/sharing/checks'
import { barrelPositions } from '../buildings/foundry/foundry'
import type { Settings } from '../settings/settings'
import type { SavedPart } from '../core/state-part'
import { quenchEnergy } from './thermal'

export const DRUMS = 6
const SOURCES = 8
type Source = { x: number; y: number; z: number; age: number; density: number }

function empty(): Source {
  return { x: 0, y: 0, z: 0, age: 0, density: 0 }
}
function bounded(v: unknown, min: number, max: number) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
    throw Error('Invalid drum fire state')
  return v
}

type SavedDrums = ReturnType<typeof readDrums>
function readDrums(raw: unknown) {
  if (raw === undefined) return
  if (!raw || typeof raw !== 'object') throw Error('Invalid drum fire state')
  const { heat, vapor } = raw as { heat?: unknown; vapor?: unknown }
  if (!Array.isArray(heat) || heat.length !== DRUMS || !Array.isArray(vapor) || vapor.length > SOURCES)
    throw Error('Invalid drum fire count')
  return {
    heat: heat.map((v) => bounded(v, 0, 1)),
    vapor: vapor.map((v: Source) => {
      if (!v || typeof v !== 'object') throw Error('Invalid drum vapor')
      return {
        x: bounded(v.x, -1e6, 1e6),
        y: bounded(v.y, -1e6, 1e6),
        z: bounded(v.z, -1e6, 1e6),
        age: bounded(v.age, 0, 1e6),
        density: bounded(v.density, 0, 1),
      }
    }),
  }
}

/** A separate fuel charge per stage. Steam detaches from the source on
 * impact so a floating drum can move away from its own cloud. */
export class DrumFires implements SavedPart<SavedDrums> {
  readonly heat = new Float32Array(DRUMS).fill(1)
  private readonly clouds = Array.from({ length: SOURCES }, empty)
  private mouths: Vector3[] = []
  private layout = ''
  private locate(s: Settings) {
    const layout = [
      s.barrelCount,
      s.barrelX,
      s.barrelDeck,
      s.barrelZ,
      s.barrelSpread,
      s.barrelSpacing,
      s.barrelScale,
    ].join('/')
    if (layout === this.layout) return
    this.layout = layout
    this.mouths = barrelPositions(s).map(({ x, y, z }) => new Vector3(x, y + 0.92 * s.barrelScale, z))
  }
  get steaming() {
    return this.clouds.some((cloud) => cloud.density > 0)
  }
  clear() {
    this.heat.fill(1)
    for (const cloud of this.clouds) Object.assign(cloud, empty())
    this.layout = ''
    this.mouths = []
  }
  copy(from: DrumFires) {
    this.restore({ heat: Array.from(from.heat), vapor: from.rising() })
  }
  snapshot() {
    return {
      heat: Array.from(this.heat),
      vapor: this.rising().map((cloud) => ({ ...cloud, age: capped(cloud.age) })),
    }
  }
  private rising() {
    return this.clouds.filter((cloud) => cloud.density > 0)
  }
  read(value: unknown) {
    return readDrums(value)
  }
  restore(saved?: SavedDrums) {
    this.clear()
    if (!saved) return
    this.heat.set(saved.heat)
    for (const [i, cloud] of saved.vapor.entries()) Object.assign(this.clouds[i]!, cloud)
  }
  uniforms() {
    return this.clouds.flatMap(({ x, y, z, age, density }) => [x, y, z, density, age, 0, 0, 0])
  }
  tick(dt: number, s: Settings) {
    if (s.barrelCount > 0) this.locate(s)
    else if (this.layout) {
      this.layout = ''
      this.mouths = []
      this.heat.fill(1)
    }
    if (!s.barrelFlame) this.heat.fill(1)
    for (const cloud of this.clouds) {
      if (!cloud.density) continue
      cloud.age += dt
      cloud.density *= 2 ** (-dt / s.steamFade)
      if (cloud.density < 0.0001) cloud.density = 0
    }
  }
  pick(ray: Ray, s: Settings) {
    if (!s.barrelCount || !s.barrelFlame) return null
    this.locate(s)
    let closest: Vector3 | null = null
    for (const [i, mouth] of this.mouths.entries()) {
      if (!this.heat[i]) continue
      const top = mouth.clone()
      top.y += 0.72 * s.barrelFlame * s.barrelScale
      if (ray.distanceSqToSegment(mouth, top) > (0.36 * s.barrelScale) ** 2) continue
      if (!closest || mouth.distanceToSquared(ray.origin) < closest.distanceToSquared(ray.origin))
        closest = mouth
    }
    return closest?.clone() ?? null
  }
  steam(p: Vector3, density: number) {
    if (density <= 0) return
    let cloud = this.clouds[0]!
    for (const c of this.clouds) {
      if (c.density > 0 && c.age < 0.18 && Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) < 0.22) {
        c.density = Math.min(1, c.density + density)
        return
      }
      if (c.density < cloud.density) cloud = c
    }
    Object.assign(cloud, { x: p.x, y: p.y, z: p.z, density: Math.min(1, density), age: 0 })
  }
  private soak(i: number, s: Settings, kg: number) {
    const heat = this.heat[i]!
    if (heat <= 0 || kg <= 0) return
    const { enthalpy } = quenchEnergy(s)
    const fuel = 950 * s.fuelLoad * s.barrelScale ** 2 * (s.barrelHeat / 1880)
    const dose = Math.min(heat, (kg * enthalpy * s.fireCooling) / fuel)
    this.heat[i] = Math.max(0, heat - dose)
    this.steam(this.mouths[i]!, dose)
  }
  splash(p: Vector3, s: Settings, kg: number) {
    if (!s.barrelCount || !s.barrelFlame) return
    this.locate(s)
    for (const [i, mouth] of this.mouths.entries()) {
      if (p.distanceToSquared(mouth) < (0.53 * s.barrelScale + 0.16) ** 2) this.soak(i, s, kg)
    }
  }
  drop(p: Vector3, s: Settings, oldY: number, radius: number) {
    for (let i = 0; i < this.mouths.length; i++) {
      const m = this.mouths[i]!
      if (p.y > m.y + radius || oldY < m.y - radius || !this.heat[i]) continue
      if ((p.x - m.x) ** 2 + (p.z - m.z) ** 2 > (0.32 * s.barrelScale + radius) ** 2) continue
      this.soak(i, s, (Math.PI / 6) * s.density * radius ** 3)
      return true
    }
    return false
  }
}
