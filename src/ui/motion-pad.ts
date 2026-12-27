import { html, LitElement, type PropertyDeclarations } from 'lit'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { requiredElements } from './required-element'
import { VisibleMeter } from './visible-meter'
import focus from './styles/focus.css'
import styles from './styles/motion-pad.css'

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const tenth = (n: number) => Math.round(n * 10) / 10

type Gesture = (x: number, y: number) => Partial<Settings> | undefined

/** One focusable XY surface with two corresponding precision controls.
 * Always use local CSS pixels, including in a scaled app-menu preview. */
export abstract class MotionPad extends LitElement {
  static override properties: PropertyDeclarations = {
    settings: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [focus, styles]
  declare settings: Settings
  declare live?: Settings
  protected abstract label: string
  protected abstract help: string
  protected abstract watch(): boolean
  protected abstract draw(ctx: CanvasRenderingContext2D, w: number, h: number, dirty: boolean): void
  protected abstract drag(x: number, y: number, w: number, h: number): Gesture
  protected abstract nudge(dx: number, dy: number): Partial<Settings>
  private dirty = true
  private canvas!: HTMLCanvasElement
  private feedback!: HTMLElement
  private gesture: { id: number; move: Gesture } | undefined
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
    this.stop()
    this.resize.disconnect()
    super.disconnectedCallback()
  }
  protected override willUpdate() { this.dirty = true }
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
    return [(event.clientX - bounds.left) * this.canvas.clientWidth / bounds.width,
      (event.clientY - bounds.top) * this.canvas.clientHeight / bounds.height] as const
  }
  protected start(event: PointerEvent) {
    if (event.button || !event.isPrimary || this.gesture) return
    event.preventDefault()
    this.canvas.focus({ preventScroll: true })
    this.canvas.setPointerCapture(event.pointerId)
    const [x, y] = this.pointer(event)
    this.gesture = { id: event.pointerId, move: this.drag(x, y, this.canvas.clientWidth, this.canvas.clientHeight) }
    this.move(event)
  }
  protected move(event: PointerEvent) {
    const drag = this.gesture
    if (drag?.id !== event.pointerId || !this.canvas.clientWidth || !this.canvas.clientHeight) return
    const patch = drag.move(...this.pointer(event))
    if (patch) emit(this, 'tune', patch)
  }
  protected stop(event?: PointerEvent) {
    const drag = this.gesture
    if (!drag || (event && event.pointerId !== drag.id)) return
    this.gesture = undefined
    if (this.canvas.hasPointerCapture(drag.id)) this.canvas.releasePointerCapture(drag.id)
  }
  protected key(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
    if (!dx && !dy) return
    event.stopPropagation()
    event.preventDefault()
    const step = event.shiftKey ? .1 : 1
    emit(this, 'tune', this.nudge(dx * step, dy * step))
  }
  protected override render() {
    return html`<canvas tabindex="0" role="group" aria-roledescription="XY control" aria-label=${this.label}
      aria-description=${this.help} data-tip=${this.help} aria-describedby="feedback"
      @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
      @pointercancel=${this.stop} @lostpointercapture=${this.stop} @keydown=${this.key}></canvas>
      <span id="feedback"></span>`
  }
}
