import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import focus from './styles/focus.css'
import styles from './styles/motion-pad.css'

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const tenth = (n: number) => Math.round(n * 10) / 10

type Gesture = (x: number, y: number) => Partial<Settings> | undefined

/** One focusable XY surface with two corresponding precision controls.
 * Always use local CSS pixels, including in a scaled app-menu preview. */
export abstract class MotionPad extends PadControl {
  static override properties: PropertyDeclarations = {
    settings: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [focus, styles, ...super.styles]
  declare settings: Settings
  declare live?: Settings
  protected get padSettings() { return this.settings }
  protected abstract label: string
  protected abstract help: string
  protected abstract watch(): boolean
  protected abstract draw(ctx: CanvasRenderingContext2D, w: number, h: number, dirty: boolean): void
  protected abstract drag(x: number, y: number, w: number, h: number): Gesture
  private dirty = true
  private canvas!: HTMLCanvasElement
  private feedback!: HTMLElement
  private readonly resize = new ResizeObserver(() => {
    this.dirty = true
    if (this.meter.shown) this.refresh()
  })
  /** Milliseconds between two pictures while the sound runs. */
  protected get interval() { return 66 }
  private readonly meter = new VisibleMeter(this, this.interval, () => {
    if (this.dirty) this.refresh()
    return this.watch()
  }, () => this.refresh())

  override connectedCallback() {
    super.connectedCallback()
    this.dirty = true
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.dirty = true
  }
  protected override firstUpdated() {
    const get = requiredElements(this.renderRoot)
    this.canvas = get('canvas')
    this.feedback = get('span')
  }
  private refresh() {
    const c = this.canvas
    if (!c?.clientWidth || !c.clientHeight) return
    const w = c.clientWidth, h = c.clientHeight
    const ratio = Math.min(3, window.devicePixelRatio)
    const width = Math.round(w * ratio), height = Math.round(h * ratio)
    if (c.width !== width || c.height !== height) {
      c.width = width
      c.height = height
      this.dirty = true
    }
    const ctx = c.getContext('2d')
    if (!ctx) return
    // The backing dimensions round independently. At pixel ratio 1.25 a 401 × 239
    // pad gets 501 × 299 pixels, so its two exact scales differ. Using each ratio
    // maps the far corner to the last canvas boundary.
    ctx.setTransform(width / w, 0, 0, height / h, 0, 0)
    ctx.save()
    this.draw(ctx, w, h, this.dirty)
    ctx.restore()
    this.dirty = false
  }
  protected readout(value: string) {
    if (this.feedback.textContent !== value) this.feedback.textContent = value
  }
  private pointer(event: PointerEvent) {
    const bounds = this.canvas.getBoundingClientRect()
    // A scaled preview changes the on-screen rectangle while clientWidth stays in
    // local CSS pixels. Half a displayed width must yield half a local width at
    // any zoom. The backing pixel ratio is already in the draw transform.
    return [(event.clientX - bounds.left) * this.canvas.clientWidth / bounds.width,
      (event.clientY - bounds.top) * this.canvas.clientHeight / bounds.height] as const
  }
  protected project(event: PointerEvent) {
    if (!this.canvas.clientWidth || !this.canvas.clientHeight) return () => undefined
    const [x, y] = this.pointer(event)
    const move = this.drag(x, y, this.canvas.clientWidth, this.canvas.clientHeight)
    return (e: PointerEvent) => {
      if (this.canvas.clientWidth && this.canvas.clientHeight) return move(...this.pointer(e))
    }
  }
  protected override render() {
    return html`<canvas tabindex="0" role="group" aria-roledescription="XY control" aria-label=${this.label}
      aria-description=${this.help} data-tip=${this.help} aria-describedby="feedback"
      @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
      @pointercancel=${this.stop} @lostpointercapture=${this.stop} @keydown=${inputDispatcher.focused(this.key)}></canvas>
      <span id="feedback"></span>`
  }
}
