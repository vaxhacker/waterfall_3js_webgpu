import type { LitElement, ReactiveController } from 'lit'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'

type Draw = (pen: CanvasRenderingContext2D, width: number, height: number, seconds: number) => void

/** Keeps the one canvas in an element drawn, in CSS pixels and sharp on any
 * screen. It moves while it can be seen, not behind another window, and is a
 * still picture when less motion is wanted. */
export class MovingPicture implements ReactiveController {
  private readonly less = matchMedia('(prefers-reduced-motion: reduce)')
  private frame = 0
  private drawn = 0
  private seen = false
  private release: (() => void) | undefined
  private readonly resized = new ResizeObserver(() => this.draw(performance.now()))

  constructor(private readonly host: LitElement, private readonly picture: Draw) {
    host.addController(this)
  }
  get still() {
    return this.less.matches
  }
  hostConnected() {
    this.resized.observe(this.host)
    this.release = watchMeter(this.host, seen => {
      this.seen = seen
      this.run()
    })
    this.less.addEventListener('change', this.run)
  }
  hostDisconnected() {
    this.resized.disconnect()
    this.release?.()
    this.less.removeEventListener('change', this.run)
    cancelAnimationFrame(this.frame)
  }
  hostUpdated() {
    this.draw(performance.now())
  }
  private readonly run = () => {
    cancelAnimationFrame(this.frame)
    if (!this.seen) return
    if (this.still) this.draw(performance.now())
    else this.frame = requestAnimationFrame(this.step)
  }
  private readonly step = (now: number) => {
    // Thirty pictures a second is plenty beside a full-screen waterfall.
    if (now - this.drawn > 30) this.draw(now)
    this.frame = requestAnimationFrame(this.step)
  }
  private draw(now: number) {
    const canvas = this.host.renderRoot?.querySelector('canvas')
    const pen = canvas?.getContext('2d')
    const { clientWidth, clientHeight } = this.host
    if (!canvas || !pen || !clientWidth || !clientHeight) return
    this.drawn = now
    const scale = Math.min(3, devicePixelRatio || 1)
    const width = Math.round(clientWidth * scale), height = Math.round(clientHeight * scale)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    pen.setTransform(scale, 0, 0, scale, 0, 0)
    pen.clearRect(0, 0, clientWidth, clientHeight)
    this.picture(pen, clientWidth, clientHeight, now / 1000)
  }
}
