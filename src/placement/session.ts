import { switchDistance } from './feel'
import { distance, type Point } from './world'

export interface Candidate<T> extends Point { value: T }
export interface Profile<T> {
  resolve(p: Point): Candidate<T> | undefined
  sites: readonly Point[]
  /** Capture distance in CSS pixels. A larger release radius prevents chatter. */
  snap: number
  /** Opt into slot handoff and edge sliding, measured in CSS pixels. */
  glide?: number
}
export class Magnet<T extends Point = Point> {
  private latched: T | undefined
  pick(p: Point, sites: readonly T[], radius: number, mode: 'hold' | 'markers' | 'slots' = 'hold') {
    if (radius <= 0) {
      this.latched = undefined
      return
    }
    const away = this.latched ? distance(this.latched, p) : Infinity
    let near = radius
    if (away <= radius * (mode === 'slots' ? 1.3 : 1.65)) {
      if (mode === 'hold') return this.latched
      // On a small bank map a free print can lie inside the release
      // radius of an occupied one. Require a clear lead before switching.
      near = Math.min(radius, switchDistance(away, .75))
    } else this.latched = undefined
    for (const site of sites) {
      const d = distance(p, site)
      if (d < near) { near = d; this.latched = site }
    }
    return this.latched
  }
}

/** A local correction for a hand grazing an edge. Start with the two
 * tangents through the last landing, then search a bounded fan towards it.
 * No clamping to a distant bank. A direct legal hit always wins next frame. */
function skim<T>(p: Point, last: Point, reach: number, resolve: Profile<T>['resolve']) {
  const gap = distance(p, last)
  if (gap > reach * 2 || !gap) return
  let best: Candidate<T> | undefined
  let near = reach
  function tryPoint(q: Point) {
    if (distance(q, p) > near) return
    const hit = resolve(q)
    if (hit && distance(hit, p) <= near) {
      near = distance(hit, p)
      best = hit
    }
  }
  tryPoint({ x: last.x, z: p.z })
  tryPoint({ x: p.x, z: last.z })
  const angle = Math.atan2(last.z - p.z, last.x - p.x)
  for (const turn of [0, .785, -.785, 1.57, -1.57]) {
    const dx = Math.cos(angle + turn), dz = Math.sin(angle + turn)
    for (let i = 1; i <= 4; i++) {
      const step = reach * i / 4
      if (step >= near) break
      tryPoint({ x: p.x + dx * step, z: p.z + dz * step })
    }
  }
  return best
}

/** One immutable profile per press. Every suggestion, correction and
 * free placement goes through the app's own full precision resolver. */
export class Session<T> {
  private readonly magnet = new Magnet<Point>()
  private readonly slots: readonly Point[]
  private last: Point | undefined
  private leaving: Point | undefined
  constructor(readonly profile: Profile<T>, readonly unit: number, readonly start: T, origin?: Point) {
    this.last = this.leaving = origin
    this.slots = profile.glide ? profile.sites.filter(site => profile.resolve(site)) : profile.sites
  }
  move(p: Point, precise = false) {
    const { snap, resolve, glide } = this.profile
    const radius = snap / this.unit
    // An object on a slot must lift straight out without first pulling
    // through the slot's entire release band.
    if (this.leaving && distance(this.leaving, p) > radius) this.leaving = undefined
    const origin = this.leaving
    const sites = origin ? this.slots.filter(site => distance(site, origin) > radius) : this.slots
    const target = this.magnet.pick(p, sites, precise ? 0 : radius, glide ? 'slots' : 'hold')
    const snapped = target && resolve(target)
    const direct = snapped ?? resolve(p)
    const result = direct ?? (glide && this.last && !precise ? skim(p, this.last, glide / this.unit, resolve) : undefined)
    // Once the hand is lost, re-enter at the next real hit. Never drag an
    // old contact across a gap or carry it back in from off the map.
    this.last = result
    return { result, snapped: !!snapped, sliding: !!result && !direct, point: result ?? p }
  }
  leave() {
    this.last = this.leaving = undefined
    this.magnet.pick({ x: 0, z: 0 }, [], 0)
  }
}
