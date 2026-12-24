import type { LitElement, ReactiveController } from 'lit'

/** Runs the short movements of an element that rests in between. Each frame it
 * is asked to move on, in seconds of the page's clock, and says how long it
 * then rests: 0 to go on with the next frame. While it cannot be seen, or less
 * motion is wanted, it is not asked. */
export class ShortMoves implements ReactiveController {
  private readonly less = matchMedia('(prefers-reduced-motion: reduce)')
  private frame = 0
  private rest: ReturnType<typeof setTimeout> | undefined
  private drawn = 0
  private seen = false
  private readonly sight = new IntersectionObserver((entries) => {
    this.seen = !!entries.at(-1)?.isIntersecting
    this.start()
  })

  constructor(private readonly host: LitElement, private readonly move: (seconds: number) => number) {
    host.addController(this)
  }
  get still() {
    return this.less.matches
  }
  hostConnected() {
    this.sight.observe(this.host)
    this.less.addEventListener('change', this.start)
  }
  hostDisconnected() {
    this.sight.disconnect()
    this.less.removeEventListener('change', this.start)
    this.seen = false
    this.stop()
  }
  private stop() {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.rest)
    this.frame = 0
  }
  /** Something to do: do not wait until the rest is over. */
  readonly start = () => {
    if (this.frame && this.seen && !this.still) return
    this.stop()
    if (this.still) this.host.requestUpdate()
    else if (this.seen) this.frame = requestAnimationFrame(this.step)
  }
  private readonly step = (now: number) => {
    // Thirty pictures a second is plenty beside a full-screen waterfall.
    if (now - this.drawn <= 30) {
      this.frame = requestAnimationFrame(this.step)
      return
    }
    this.drawn = now
    this.frame = 0
    const rest = this.move(now / 1000)
    if (rest) this.rest = setTimeout(this.start, rest * 1000)
    else this.frame = requestAnimationFrame(this.step)
  }
}
