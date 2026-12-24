import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import { PlotPen, type Point } from './plot-pen'
import { watchMeter } from './window-stack'
import styles from './styles/live-plot.css'

/** A picture of some values. `draw` gets the same frame the caller passes to
 * the element, so one figure serves every scene and holds nothing itself. */
export interface Figure<Frame> {
  readonly id: string
  readonly name: string
  /** One line under the name. Keep its length steady while values move. */
  readonly note: (frame: Frame) => string
  readonly draw: (pen: PlotPen, frame: Frame) => void
  readonly height?: number
  /** Takes the whole row in a wide layout. */
  readonly lead?: boolean
  /** Left out where it has nothing to say. */
  readonly when?: (frame: Frame) => boolean
  /** Settings for a drag from one point to another. The start frame is the
   * one the drag began on, so a value cannot run away from the hand. */
  readonly drag?: (at: Point, size: Point, from: Point, start: Frame) => object
  /** The drag uses both directions, so a finger on it does not scroll. */
  readonly free?: boolean
}

const fallback = '#62eed8'
/** The scene's accent, if it can be read on the dark screen. */
function readable(c: CanvasRenderingContext2D, color: string) {
  c.fillStyle = fallback
  c.fillStyle = color
  const hex = c.fillStyle
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return fallback
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return 0.3 * r! + 0.59 * g! + 0.11 * b! < 105 ? fallback : hex
}

/** Draws one figure while it is in sight. A figure with `drag` reports
 * `figure-drag` with a patch and leaves the edit to its owner. */
export class LivePlot<Frame = unknown> extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    figure: { attribute: false },
    frame: { attribute: false },
  }
  declare figure: Figure<Frame>
  declare frame: Frame
  private pointer: Point | undefined
  private grip: { from: Point, start: Frame } | undefined
  private visible = false
  private unwatch?: () => void
  private timer = 0
  private accent = ''
  private accentAt = -Infinity
  private readonly resized = new ResizeObserver(() => this.paint())

  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, (visible) => {
      this.visible = visible
      this.paint()
    })
    if (this.canvas) this.resized.observe(this.canvas)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.unwatch?.()
    this.visible = false
    this.resized.disconnect()
    clearTimeout(this.timer)
    this.pointer = this.grip = undefined
  }
  private get canvas() {
    return this.renderRoot?.querySelector('canvas') ?? null
  }
  protected override firstUpdated() {
    this.resized.observe(this.canvas!)
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('figure')) this.pointer = this.grip = undefined
    this.paint()
  }

  private paint() {
    const canvas = this.canvas
    if (!canvas || !this.visible || !this.figure || !this.frame) return
    const { clientWidth: width, clientHeight: height } = canvas
    const c = canvas.getContext('2d')
    if (!c || !width || !height) return
    const scale = Math.min(3, devicePixelRatio || 1)
    const w = Math.round(width * scale), h = Math.round(height * scale)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    // Reading a style forces layout work, so look for a new accent now and then.
    const now = performance.now()
    if (now - this.accentAt > 500) {
      this.accentAt = now
      this.accent = readable(c, getComputedStyle(this).getPropertyValue('--aqua').trim() || fallback)
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, width, height)
    this.figure.draw(new PlotPen(c, width, height, this.accent, this.pointer, (delay) => {
      clearTimeout(this.timer)
      this.timer = window.setTimeout(() => this.paint(), delay)
    }), this.frame)
  }

  private at(event: PointerEvent): Point {
    const box = this.canvas!.getBoundingClientRect()
    return { x: event.clientX - box.x, y: event.clientY - box.y }
  }
  private press = (event: PointerEvent) => {
    if (!this.figure.drag || event.button || this.grip) return
    this.canvas!.setPointerCapture(event.pointerId)
    this.grip = { from: this.at(event), start: this.frame }
    this.move(event)
  }
  private move = (event: PointerEvent) => {
    this.pointer = this.at(event)
    if (this.grip) {
      const size = { x: this.canvas!.clientWidth, y: this.canvas!.clientHeight }
      emit(this, 'figure-drag', this.figure.drag!(this.pointer, size, this.grip.from, this.grip.start))
    }
    this.paint()
  }
  private release = () => {
    this.grip = undefined
  }
  private leave = () => {
    if (this.grip) return
    this.pointer = undefined
    this.paint()
  }

  protected override render() {
    const { figure, frame } = this
    if (!figure || !frame) return nothing
    const note = figure.note(frame)
    return html`<figure>
      <figcaption><strong>${figure.name}</strong><span title=${note}>${note}</span></figcaption>
      <canvas role="img" aria-label=${figure.name} style=${`height:${figure.height ?? 132}px`}
        ?data-drag=${!!figure.drag} ?data-free=${!!figure.free}
        @pointerdown=${this.press} @pointermove=${this.move} @pointerleave=${this.leave}
        @lostpointercapture=${this.release}></canvas>
    </figure>`
  }
}
customElements.define('live-plot', LivePlot)
