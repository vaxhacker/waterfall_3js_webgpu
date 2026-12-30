import { LitElement, css, html, type PropertyValues } from 'lit'
import type { Frame } from '@calastudio/sdk/frame'
import { CourtyardPainter } from '@calastudio/sdk/room'
import { Fountain } from '@calastudio/sdk/water'
import { targetMark } from '@calastudio/sdk/current'
import { Basin } from '@calastudio/sdk/wave'
import type { StudioState } from '@calastudio/sdk/state'
import type { Design } from '@calastudio/sdk/document'
import type { FrameTime } from '@calastudio/sdk/clock'

/** A passive canvas. All pointer and keyboard work stays in the instrument windows. */
export class CalaBackdrop extends LitElement {
  static override properties = { state: { attribute: false } }
  static override styles = css`:host{position:fixed;inset:0;display:block;pointer-events:none}
    canvas{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}
    .shimmer{top:auto}`
  declare state: StudioState
  private readonly observer = new ResizeObserver(() => this.paint())
  private readonly painter = new CourtyardPainter()
  private readonly stream = new Fountain()
  private wave = new Basin()
  private previous: Design | undefined
  private layout: Frame | undefined
  private unwatch: (() => void) | undefined
  private untick: (() => void) | undefined
  private last = 0
  private readonly pad = 42
  private goal: StudioState['goal']

  protected override render() {
    return html`<canvas id="place"></canvas><canvas id="motion"></canvas><canvas class="shimmer"></canvas>`
  }
  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    this.connect()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.observer.disconnect()
    this.painter.clear()
    this.previous = undefined
    this.layout = undefined
    this.unwatch?.()
    this.untick?.()
  }
  private connect() {
    this.unwatch?.()
    this.untick?.()
    if (!this.state || !this.isConnected) return
    this.unwatch = this.state.subscribe(() => {
      if (this.previous !== this.state.design) this.paint()
      else if (this.goal !== this.state.goal) this.current(this.state.clock.time)
    })
    this.untick = this.state.clock.subscribe(this.current)
  }
  protected override updated(changes: PropertyValues) {
    if (changes.has('state')) this.connect()
    this.paint()
  }
  private current = (time: FrameTime) => {
    const f = this.layout
    if (!f || !this.isConnected) return
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('#motion')!
    const water = this.renderRoot.querySelector<HTMLCanvasElement>('.shimmer')!
    const ctx = canvas.getContext('2d')!
    const d = this.state.design
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const pad = this.pad
    ctx.save()
    ctx.scale(canvas.width / (f.panelW + 2 * pad), canvas.height / (f.water + 112 - f.y + pad))
    ctx.translate(pad - f.x, pad - f.y)
    const flow = this.stream.draw(ctx, d, f, time)
    this.goal = this.state.goal
    if (this.goal?.inlet === d.inlet) {
      targetMark(ctx, this.goal.outlet, !!this.state.challenge?.solved, {
        x: f.x,
        y: f.y,
        width: f.panelW,
        height: f.panelH,
      })
    }
    ctx.restore()
    if (!d.glow) {
      water.getContext('2d')!.clearRect(0, 0, water.width, water.height)
      this.last = time.distance
      return
    }
    const flux = Math.max(0, Math.min(1, ((time.distance - this.last) * d.glow) / 300))
    this.last = time.distance
    this.wave.animate(water.getContext('2d')!, time, flow.x / f.w, flux)
  }
  private paint() {
    const canvas = this.renderRoot?.querySelector<HTMLCanvasElement>('#place')
    if (!canvas || !this.state || !this.clientWidth || !this.clientHeight) return
    const factor = Math.min(devicePixelRatio, 2, 2200 / Math.max(this.clientWidth, this.clientHeight))
    const w = Math.max(1, Math.round(this.clientWidth * factor)),
      h = Math.max(1, Math.round(this.clientHeight * factor))
    const old = this.previous,
      d = this.state.design
    if (w === canvas.width && h === canvas.height && old && old.light === d.light && this.layout) {
      if (
        old.motif !== d.motif ||
        old.colors !== d.colors ||
        old.grout !== d.grout ||
        old.shade !== d.shade ||
        old.turns !== d.turns ||
        old.strokes !== d.strokes
      ) {
        this.painter.draw(canvas, d, { dry: true })
      }
    } else {
      canvas.width = w
      canvas.height = h
      const f = this.painter.draw(canvas, d, { dry: true })
      this.layout = f
      const water = this.renderRoot.querySelector<HTMLCanvasElement>('.shimmer')!
      const motion = this.renderRoot.querySelector<HTMLCanvasElement>('#motion')!
      const pad = this.pad
      const dpi = Math.max(0.6, Math.min(1.6, w / f.w))
      motion.width = Math.round((f.panelW + pad * 2) * dpi)
      motion.height = Math.round((f.water + 112 - f.y + pad) * dpi)
      motion.style.left = `${((f.x - pad) / f.w) * 100}%`
      motion.style.top = `${((f.y - pad) / f.h) * 100}%`
      motion.style.width = `${((f.panelW + pad * 2) / f.w) * 100}%`
      motion.style.height = `${((f.water + 112 - f.y + pad) / f.h) * 100}%`
      water.width = Math.min(1280, w)
      water.height = Math.max(1, Math.ceil(((f.h - f.water - 8) / f.h) * h))
      water.style.height = `${((f.h - f.water - 8) / f.h) * 100}%`
    }
    this.previous = d
    this.current(this.state.clock.time)
  }
}
export function installBackdrop() {
  if (!customElements.get('cala-backdrop')) customElements.define('cala-backdrop', CalaBackdrop)
}
