import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import { orbitDials } from '@waterfallsim/studio/scene/post-programs'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { type OrbitPixels, OrbitRaster } from '@waterfallsim/studio/ui/orbit-raster'
import { budget, dragScreen, orbitGrid, orbitPlan, reshape, ScreenStudy } from '@waterfallsim/studio/ui/post-study'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import styles from './styles/orbit-display.css'

const inputs = ['detailLayers', 'detailDrift', ...orbitDials] as const
const raster = (width: number, height: number) => ({
  study: new ScreenStudy(width, height, orbitGrid(width, height)), image: new ImageData(width, height),
})
type Raster = ReturnType<typeof raster>

export class OrbitDisplay extends PadControl {
  static override properties = {
    source: { attribute: false }, base: { attribute: false }, running: { type: Boolean },
    readTime: { attribute: false }, pan: { state: true },
  }
  static override styles = [styles, ...super.styles]
  declare source: Settings
  declare base: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare private pan?: boolean
  private unwatch?: () => void
  private visible = false
  private pending = 0
  private tick = 0
  private time = 0
  private rough?: Raster
  private readonly painter = new OrbitRaster()
  private dragShape = false

  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, show => {
      this.visible = show
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    document.removeEventListener('visibilitychange', this.sync)
    this.visible = false
    this.sync()
    super.disconnectedCallback()
  }
  protected override updated(changed: PropertyValues<this>) {
    const old = changed.get('source')
    if (changed.has('running') || changed.has('readTime') ||
      changed.has('source') && (!old || inputs.some(k => old[k] !== this.source[k]))) this.sync()
  }

  private readonly sync = () => {
    if (this.pending) cancelAnimationFrame(this.pending)
    if (this.tick) clearTimeout(this.tick)
    this.pending = this.tick = 0
    if (!this.isConnected || !this.visible || document.hidden) {
      this.painter.close()
      this.stop()
      return
    }
    this.pending = requestAnimationFrame(() => this.paint(true))
  }
  private readonly drift = () => {
    this.tick = 0
    const time = this.readTime?.() ?? 0
    if (time === this.time) this.tick = window.setTimeout(this.drift, 80)
    else this.pending = requestAnimationFrame(() => this.paint(false))
  }

  // Input always preempts the previous refinement. Complete a low-res
  // pass immediately. A worker draws the detail, beside the waterfall.
  // Follow transport time only while the visible plane actually rotates.
  private paint(input: boolean) {
    const pen = this.renderRoot.querySelector('canvas')?.getContext('2d')
    if (!pen) return
    const show = (image: ImageData) => {
      if (pen.canvas.width !== image.width) {
        pen.canvas.width = image.width
        pen.canvas.height = image.height
      }
      pen.putImageData(image, 0, 0)
    }
    const s = draftFrame(this.source)
    if (!s.julia) s.julia = 1
    this.time = this.readTime?.() ?? 0
    if (input) {
      this.rough ??= raster(160, 90)
      const { study, image } = this.rough
      study.orbit(image.data, s, this.time)
      show(image)
    }
    // Use a smaller pass during clock-driven rotation. A stopped clock
    // and each completed edit get the full resolution.
    const width = input ? 480 : budget(s) > 60 ? 224 : 288
    const job = { plan: orbitPlan(s, this.time), width, height: width * 9 / 16 }
    let frames = 0, drawn: OrbitPixels | undefined
    const refine = () => {
      if (frames || this.painter.draw(job, result => { drawn = result })) frames++
      // An edit shows as soon as it is drawn. While the plane turns, take a
      // frame for every 3 ms of drawing, so that its pace is even on any
      // display and the worker rests between pictures.
      if (!drawn || !input && drawn.spent > 3 * frames) {
        this.pending = requestAnimationFrame(refine)
        return
      }
      show(new ImageData(drawn.pixels, width))
      this.pending = 0
      if (this.running && this.readTime && s.detailDrift) this.tick = window.setTimeout(this.drift, 8)
    }
    this.pending = requestAnimationFrame(refine)
  }

  private get shape() {
    return this.dragging ? this.dragShape : !this.pan && this.source.orbitPlane !== 1
  }
  protected get padSettings() { return this.base }
  protected override get padMode() { return this.pan }
  protected project(e: PointerEvent) {
    const s = this.base, time = this.readTime?.() ?? 0
    const height = (e.currentTarget as HTMLElement).getBoundingClientRect().height
    this.dragShape = this.shape
    let lastX = e.clientX, lastY = e.clientY, x = 0, y = 0
    return (next: PointerEvent) => {
      if (!height) return
      const k = (next.shiftKey ? .1 : 1) / height
      x += (next.clientX - lastX) * k
      y += (next.clientY - lastY) * k
      lastX = next.clientX
      lastY = next.clientY
      return this.dragShape ? reshape(s, x, y) : dragScreen(s, true, time, x, y)
    }
  }
  protected nudge(dx: number, dy: number) {
    return this.shape ? reshape(this.base, dx * .01, -dy * .01)
      : dragScreen(this.base, true, this.readTime?.() ?? 0, dx * .025, -dy * .025)
  }
  protected override render() {
    const s = this.source, shape = this.shape
    const locked = s.orbitPlane === 1 && !shape
    const hint = (shape ? 'Change the real and imaginary parts of the Julia seed.' : 'Move the complex plane.') +
      ' Drag or use arrow keys. Hold Shift for precision. Escape cancels a drag.'
    const x = shape ? s.juliaX : s.orbitX, y = shape ? s.juliaY : s.orbitY
    return html`<figure>
      <div class="strip" role="group" aria-label="Drag mode">
        <span>Drag</span>
        <label data-tip=${locked ? 'Lower Mandelbrot below one to edit the Julia seed.' : 'Change the Julia seed.'}>
          <input type="radio" name="tool" .checked=${shape} ?disabled=${locked}
            @change=${() => { this.pan = false }}>Shape</label>
        <label data-tip="Move the centre of the complex plane.">
          <input type="radio" name="tool" .checked=${!shape}
            @change=${() => { this.pan = true }}>Pan</label>
        <output aria-live="off">${shape ? 'C' : 'XY'} ${x.toFixed(4)} ${y < 0 ? '−' : '+'} ${Math.abs(y).toFixed(4)}i</output>
      </div>
      <div class="glass" role="group" tabindex="0" aria-label=${shape ? 'Julia seed' : 'Orbit centre'}
        aria-description=${hint} data-tip=${hint} ?data-shape=${shape}
        @pointerdown=${this.start} @pointermove=${this.move} @keydown=${inputDispatcher.focused(this.key)}
        @pointerup=${this.stop} @pointercancel=${this.stop} @lostpointercapture=${this.stop}>
        <canvas role="img" aria-label="Isolated orbit field and refraction grid"></canvas>
      </div>
      <figcaption data-tip="Orbit contours and refraction on a test grid. Scene mix and material routing apply on the main view.">
        <strong>${locked ? 'Mandelbrot' : !s.orbitPlane ? 'Julia' : 'Hybrid'}</strong>
        <slot></slot>
      </figcaption>
    </figure>`
  }
}
customElements.define('orbit-display', OrbitDisplay)
