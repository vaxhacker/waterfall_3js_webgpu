import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { PlotPen, type Point } from '@waterfallsim/studio/ui/plot-pen'
import { PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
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
  /** What a drag that the browser takes away puts back. */
  readonly undo?: (start: Frame) => object
  /** The drag uses both directions, so a finger on it does not scroll. A press
   * alone chooses the point under it. */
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
  private grip = new PressDrag()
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
    this.drop()
  }
  private drop() {
    this.pointer = undefined
    this.grip = new PressDrag()
  }
  private get canvas() {
    return this.renderRoot?.querySelector('canvas') ?? null
  }
  protected override firstUpdated() {
    this.resized.observe(this.canvas!)
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('figure')) this.drop()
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
    const { figure, frame: start } = this, { drag, undo } = figure
    if (!drag) return
    const from = this.at(event), size = { x: this.canvas!.clientWidth, y: this.canvas!.clientHeight }
    const set = (at: Point) => { emit(this, 'figure-drag', drag(at, size, from, start)) }
    // A finger that only touches still shows the values under it.
    this.pointer = from
    this.paint()
    this.grip.start(event, {
      axis: figure.free ? undefined : 'x',
      press: figure.free ? () => set(from) : undefined,
      // A free figure takes the point under the hand, the others the way it went.
      move: (across, down) => set(figure.free ? this.pointer! : { x: from.x + across, y: from.y + down }),
      undo: undo && (() => { emit(this, 'figure-drag', undo(start)) }),
    })
  }
  private move = (event: PointerEvent) => {
    this.pointer = this.at(event)
    this.grip.move(event)
    this.paint()
  }
  private release = (event: PointerEvent) => {
    this.grip.end(event)
  }
  private cancel = (event: PointerEvent) => {
    this.grip.cancel(event)
  }
  private leave = () => {
    if (this.grip.dragging) return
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
        @pointerup=${this.release} @pointercancel=${this.cancel} @lostpointercapture=${this.cancel}></canvas>
    </figure>`
  }
}
customElements.define('live-plot', LivePlot)
