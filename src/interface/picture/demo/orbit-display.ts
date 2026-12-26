import { html, LitElement, type PropertyValues } from 'lit'
import { orbitDials } from '../../../simulation/picture/demo/post-programs'
import { draftFrame } from '../../../simulation/core/frames'
import type { Settings } from '../../../simulation/settings/settings'
import { emit } from '../../controls/events'
import { type OrbitPixels, OrbitRaster } from './orbit-raster'
import { budget, dragScreen, orbitGrid, orbitPlan, reshape, ScreenStudy } from './post-study'
import { watchMeter } from '../../windows/window-stack'
import styles from './orbit-display.css'

const inputs = ['detailLayers', 'detailDrift', ...orbitDials] as const
const raster = (width: number, height: number) => ({
  study: new ScreenStudy(width, height, orbitGrid(width, height)), image: new ImageData(width, height),
})
type Raster = ReturnType<typeof raster>
type Grip = {
  id: number, target: HTMLElement, shape: boolean, settings: Settings, time: number,
  height: number, lastX: number, lastY: number, x: number, y: number,
}

export class OrbitDisplay extends LitElement {
  static override properties = {
    source: { attribute: false }, base: { attribute: false }, running: { type: Boolean },
    readTime: { attribute: false }, pan: { state: true },
  }
  static override styles = [styles]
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
  private grip: Grip | undefined

  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, show => {
      this.visible = show
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
    window.addEventListener('blur', this.stop)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    document.removeEventListener('visibilitychange', this.sync)
    window.removeEventListener('blur', this.stop)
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
    return this.grip?.shape ?? (!this.pan && this.source.orbitPlane !== 1)
  }
  private begin(e: PointerEvent) {
    if (!e.isPrimary || e.button || this.grip) return
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    target.setPointerCapture(e.pointerId)
    this.grip = {
      id: e.pointerId, target, shape: this.shape, settings: this.base, time: this.readTime?.() ?? 0,
      height: target.getBoundingClientRect().height, lastX: e.clientX, lastY: e.clientY, x: 0, y: 0,
    }
  }
  private change(shape: boolean, s: Settings, time: number, x: number, y: number) {
    const patch: Partial<Settings> = shape ? reshape(s, x, y) : dragScreen(s, true, time, x, y)
    if (Object.keys(patch).some(key => patch[key as keyof Settings] !== this.base[key as keyof Settings])) emit(this, 'tune', patch)
  }
  private move(e: PointerEvent) {
    const a = this.grip
    if (!a || e.pointerId !== a.id || !a.height) return
    const k = (e.shiftKey ? .1 : 1) / a.height
    a.x += (e.clientX - a.lastX) * k
    a.y += (e.clientY - a.lastY) * k
    a.lastX = e.clientX
    a.lastY = e.clientY
    this.change(a.shape, a.settings, a.time, a.x, a.y)
  }
  private readonly stop = () => {
    const a = this.grip
    if (!a) return
    this.grip = undefined
    if (a.target.hasPointerCapture(a.id)) a.target.releasePointerCapture(a.id)
    this.requestUpdate()
  }
  private end(e: PointerEvent) {
    if (this.grip?.id === e.pointerId) this.stop()
  }
  private key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const x = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft')
    const y = +(e.key === 'ArrowDown') - +(e.key === 'ArrowUp')
    const a = this.grip
    if (a && e.key === 'Escape') {
      this.change(a.shape, a.settings, a.time, 0, 0)
      this.stop()
    } else if (!a && (x || y)) {
      const k = (this.shape ? .01 : .025) * (e.shiftKey ? .1 : 1)
      this.change(this.shape, this.base, this.readTime?.() ?? 0, x * k, y * k)
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  protected override render() {
    const s = this.source, shape = this.shape
    const locked = s.orbitPlane === 1 && !this.grip?.shape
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
        @pointerdown=${this.begin} @pointermove=${this.move} @keydown=${this.key}
        @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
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
