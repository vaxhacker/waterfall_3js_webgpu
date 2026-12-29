import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Hold, SettingHold } from '@waterfallsim/studio/scene/drivers'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { snap } from '@waterfallsim/studio/ui/press-drag'

export interface Glide {
  readonly to: number
  readonly seconds: number
}
export type Glides = ReadonlyMap<Parameter, Glide>
export const masterFade = (moves: Glides) => moves.size === 1 && moves.has('audioLevel')
/** One edit can set some values immediately and move the rest over time. */
export interface GlideEdit {
  readonly glides: Glides
  readonly now?: Partial<Settings>
}
interface Move extends Glide {
  readonly from: number
  start: number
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
  /** The next change is one of theirs, and perhaps the first. */
  goOn(first: boolean, keys: Iterable<Parameter>): void
  /** The picture stands still for Photo, and the moves with it. */
  held(): boolean
}

/** Moves settings to new values over time, all together once per picture. A
 * setting that anyone else changes meanwhile is theirs, and its move ends. */
export class SettingGlides implements ReactiveController {
  private readonly moves = new Map<Parameter, Move>()
  private owners: readonly unknown[] = []
  private frame: number | undefined
  /** They have changed something since they started. */
  private under = false
  private heldAt: number | undefined

  constructor(host: ReactiveControllerHost, private readonly place: Place) {
    host.addController(this)
  }
  hostDisconnected() {
    this.stop()
  }
  /** These begin a new edit, which moves that are under way go on in. Something
   * that was changed for them already can be part of it. */
  start(glides: Glides, begun = false) {
    if (this.moved()) this.stop()
    this.under = begun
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
  /** Where the moves lead. */
  get targets(): Glides {
    return this.moves
  }
  /** Leave these where they are now, or everything. */
  stop(keys: Iterable<string> = [...this.moves.keys()]) {
    const names = new Set(keys)
    for (const key of this.moves.keys()) if (names.has(key)) this.moves.delete(key)
    if (this.moves.size || this.frame === undefined) return
    cancelAnimationFrame(this.frame)
    this.frame = this.heldAt = undefined
  }
  /** End the previous scene's moves now, even if Undo returns to that
   * scene before the next frame. A master fade follows the listener. */
  leaveScene() {
    if (this.moves.size && !masterFade(this.moves)) this.stop()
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
    const pending = () => this.moves.get(key) === move
    const away = () => this.moved()
    return {
      moved: true,
      get pending() { return pending() },
      get value() { return pending() && !away() ? move.left : undefined },
    }
  }
  private moved() {
    // A master fade belongs to the listener across deck, scene and tour
    // changes. The normal value check still yields to a hand or a new mix.
    if (masterFade(this.moves)) return false
    const now = this.place.owners()
    return now.some((owner, i) => owner !== this.owners[i])
  }
  private readonly step = (now: number) => {
    this.frame = undefined
    if (this.moved()) return this.stop()
    if (this.place.held()) {
      this.heldAt ??= now
      this.frame = requestAnimationFrame(this.step)
      return
    }
    if (this.heldAt !== undefined) {
      const rest = now - this.heldAt
      this.heldAt = undefined
      for (const move of this.moves.values()) move.start += rest
    }
    const before = this.place.settings()
    const patch: Partial<Record<Parameter, number>> = {}
    const done: Parameter[] = []
    let lost = false
    for (const [key, { from, to, start, seconds, left }] of this.moves) {
      if (before[key] !== left) {
        this.moves.delete(key)
        lost = true
        continue
      }
      const t = Math.min(1, Math.max(0, (now - start) / (seconds * 1000)))
      const [, low, high, step] = controls[key]
      const value = t === 1 ? to : snap(from + (to - from) * t * t * (3 - 2 * t), low, high, step)
      if (value !== left) patch[key] = value
      if (t === 1) done.push(key)
    }
    if (lost) this.place.goOn(false, this.moves.keys())
    if (Object.keys(patch).length) {
      this.place.goOn(!this.under, this.moves.keys())
      this.under = true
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
