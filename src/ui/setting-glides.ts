import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Hold, SettingHold } from '../sim/drivers'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { snap } from './press-drag'

export interface Glide {
  readonly to: number
  readonly seconds: number
}
export type Glides = ReadonlyMap<Parameter, Glide>
interface Move extends Glide {
  readonly from: number
  readonly start: number
  /** What the setting read after the last step. */
  left: number
}
/** Where the settings live. */
interface Place {
  settings(): Settings
  tune(patch: Partial<Settings>): void
  /** The scene, tour and so on that a move belongs to. Another one ends it. */
  owners(): readonly unknown[]
  /** Told of each setting that a move takes, for as long as the move lasts. */
  hold(held: SettingHold): void
}

/** Moves settings to new values over time, all together once per picture. A
 * setting that anyone else changes meanwhile is theirs, and its move ends. */
export class SettingGlides implements ReactiveController {
  private readonly moves = new Map<Parameter, Move>()
  private owners: readonly unknown[] = []
  private frame: number | undefined

  constructor(host: ReactiveControllerHost, private readonly place: Place) {
    host.addController(this)
  }
  hostDisconnected() {
    this.stop()
  }
  start(glides: Glides) {
    if (this.moved()) this.stop()
    this.owners = this.place.owners()
    const settings = this.place.settings()
    const start = performance.now()
    for (const [key, glide] of glides) {
      const move = { ...glide, from: settings[key], left: settings[key], start }
      this.moves.set(key, move)
      this.place.hold({ key, hold: this.holding(key, move) })
    }
    if (this.moves.size) this.frame ??= requestAnimationFrame(this.step)
  }
  /** Leave these where they are now, or everything. */
  stop(keys: Iterable<string> = [...this.moves.keys()]) {
    const names = new Set(keys)
    for (const key of this.moves.keys()) if (names.has(key)) this.moves.delete(key)
    if (this.moves.size || this.frame === undefined) return
    cancelAnimationFrame(this.frame)
    this.frame = undefined
  }
  /** Whether they still belong to what is on screen. */
  get lasting() {
    return this.moves.size > 0 && !this.moved()
  }
  /** Go on in what is on screen now. */
  stay() {
    this.owners = this.place.owners()
  }
  private holding(key: Parameter, move: Move): Hold {
    const lasts = () => this.moves.get(key) === move && !this.moved()
    return { moved: true, get value() { return lasts() ? move.left : undefined } }
  }
  private moved() {
    const now = this.place.owners()
    return now.some((owner, i) => owner !== this.owners[i])
  }
  private readonly step = (now: number) => {
    this.frame = undefined
    if (this.moved()) return this.stop()
    const before = this.place.settings()
    const patch: Partial<Record<Parameter, number>> = {}
    const done: Parameter[] = []
    for (const [key, { from, to, start, seconds, left }] of this.moves) {
      if (before[key] !== left) {
        this.moves.delete(key)
        continue
      }
      const t = Math.min(1, Math.max(0, (now - start) / (seconds * 1000)))
      const [, low, high, step] = controls[key]
      const value = t === 1 ? to : snap(from + (to - from) * t * t * (3 - 2 * t), low, high, step)
      if (value !== left) patch[key] = value
      if (t === 1) done.push(key)
    }
    if (Object.keys(patch).length) {
      this.place.tune(patch)
      // The edit itself can end a morph, which is no reason to stop.
      this.stay()
      const after = this.place.settings()
      for (const [key, move] of this.moves) move.left = after[key]
    }
    for (const key of done) this.moves.delete(key)
    if (this.moves.size) this.frame = requestAnimationFrame(this.step)
  }
}
