import { travel } from '@calastudio/sdk/flow'

export interface FrameTime {
  /** Cumulative number of quarter-circle lengths travelled. */
  readonly distance: number
  readonly seconds: number
  readonly paused: boolean
}
export type Render = (time: FrameTime) => void

/** One clock for every view. Speed changes are integrated rather than multiplied by
 * a timestamp, so a fader cannot teleport a running stream. */
export class WaterClock {
  private frame: number | undefined
  private last: number | undefined
  private readonly viewers = new Set<Render>()
  private distance = 0
  private seconds = 0
  private stopped: boolean
  private speed = 1
  private enabled = true
  private disposed = false

  constructor(speed: number, paused = false) {
    this.setRate(speed)
    this.stopped = paused
  }
  get time(): FrameTime {
    return { seconds: this.seconds, distance: this.distance, paused: this.stopped }
  }
  setRate(value: number) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError('Speed must be finite and nonnegative')
    this.speed = value
  }
  /** An invisible scene should consume no animation frames. This gate preserves
   * the user's separate transport setting while a dry design is displayed. */
  setEnabled(value: boolean) {
    if (value === this.enabled) return
    this.enabled = value
    this.schedule()
  }
  pause(value: boolean) {
    this.stopped = value
    this.schedule()
    this.paint()
  }
  advance(seconds: number) {
    if (this.disposed) return
    this.distance = travel(this.distance, this.speed, seconds)
    this.seconds += seconds
    this.paint()
  }
  subscribe(view: Render) {
    if (this.disposed) throw Error('Clock has been disposed')
    this.viewers.add(view)
    if (this.viewers.size === 1) globalThis.document?.addEventListener('visibilitychange', this.schedule)
    this.schedule()
    view(this.time)
    return () => {
      this.viewers.delete(view)
      if (!this.viewers.size) globalThis.document?.removeEventListener('visibilitychange', this.schedule)
      this.schedule()
    }
  }
  private paint() {
    const now = this.time
    for (const view of this.viewers) view(now)
  }
  private tick = (stamp: number) => {
    this.frame = undefined
    const elapsed = stamp - (this.last ?? stamp)
    if (this.last === undefined) this.last = stamp
    if (elapsed >= 1000 / 30 - 0.8) {
      this.last = stamp
      this.advance(Math.min(0.15, elapsed / 1000))
    }
    this.schedule()
  }
  private schedule = () => {
    if (this.stopped || !this.enabled || this.disposed || !this.viewers.size || globalThis.document?.hidden) {
      if (this.frame !== undefined) cancelAnimationFrame(this.frame)
      this.frame = undefined
      this.last = undefined
    } else if (this.frame === undefined && typeof requestAnimationFrame === 'function') {
      this.frame = requestAnimationFrame(this.tick)
    }
  }
  dispose() {
    this.disposed = true
    globalThis.document?.removeEventListener('visibilitychange', this.schedule)
    this.viewers.clear()
    this.schedule()
  }
}
