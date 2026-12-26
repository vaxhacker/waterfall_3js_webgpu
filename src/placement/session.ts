import { switchDistance } from './feel'
import { distance, type Point } from './world'

export interface Candidate<T> extends Point { value: T }
export interface Profile<T> {
  resolve(p: Point): Candidate<T> | undefined
  sites: readonly Point[]
  /** Capture distance in CSS pixels. A larger release radius prevents chatter. */
  snap: number
}
export class Magnet<T extends Point = Point> {
  private latched: T | undefined
  pick(p: Point, sites: readonly T[], radius: number, mode: 'hold' | 'markers' = 'hold') {
    if (radius <= 0) {
      this.latched = undefined
      return
    }
    const away = this.latched ? distance(this.latched, p) : Infinity
    let near = radius
    if (away <= radius * 1.65) {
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

/** One immutable profile per press. The displayed, accepted and committed
 * positions all come from the same resolver. A rejected release rolls back. */
export class Session<T> {
  private readonly magnet = new Magnet()
  constructor(readonly profile: Profile<T>, readonly unit: number, readonly start: T) {}
  move(p: Point, precise = false) {
    const { sites, snap, resolve } = this.profile
    const target = this.magnet.pick(p, sites, precise ? 0 : snap / this.unit)
    const snapped = target && resolve(target)
    const result = snapped ?? resolve(p)
    return { result, snapped: !!snapped, point: result ?? p }
  }
}
