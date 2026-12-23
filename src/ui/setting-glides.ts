import type { LitElement, ReactiveController } from 'lit'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { emit } from './events'
import { snap } from './press-drag'

export interface Glide {
  readonly to: number
  readonly seconds: number
}
interface Move extends Glide {
  readonly from: number
  readonly start: number
}

/** Moves settings to new values over time. All of them change together, in one
 * `tune` from the host per picture, and stop when the host leaves the page. */
export class SettingGlides implements ReactiveController {
  private readonly moves = new Map<Parameter, Move>()
  private frame: number | undefined

  constructor(private readonly host: LitElement) {
    host.addController(this)
  }
  hostDisconnected() {
    this.stop()
  }
  start(glides: ReadonlyMap<Parameter, Glide>, settings: Settings) {
    const start = performance.now()
    for (const [key, glide] of glides) this.moves.set(key, { ...glide, from: settings[key], start })
    if (this.moves.size) this.frame ??= requestAnimationFrame(this.step)
  }
  /** Leave these where someone just put them. */
  release(patch: Partial<Settings>) {
    for (const key of this.moves.keys()) if (key in patch) this.moves.delete(key)
  }
  /** Whether anything was still moving. */
  stop() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    const moving = this.moves.size > 0
    this.moves.clear()
    return moving
  }
  private readonly step = (now: number) => {
    const patch: Partial<Record<Parameter, number>> = {}
    for (const [key, { from, to, start, seconds }] of this.moves) {
      const t = Math.min(1, Math.max(0, (now - start) / (seconds * 1000)))
      const [, low, high, step] = controls[key]
      patch[key] = t === 1 ? to : snap(from + (to - from) * t * t * (3 - 2 * t), low, high, step)
      if (t === 1) this.moves.delete(key)
    }
    this.frame = this.moves.size ? requestAnimationFrame(this.step) : undefined
    if (Object.keys(patch).length) emit(this.host, 'tune', patch)
  }
}
