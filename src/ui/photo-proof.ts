import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import { cropAt, type PhotoCrop, type PhotoProof, type Picture } from '@waterfallsim/studio/scene/photo-proof'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/photo-proof.css'

/** A bounded-size view into the full print. Panning keeps at most one
 * read active and coalesces intermediate pointer positions. */
export class PhotoViewer extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    proof: { attribute: false },
    zoom: { state: true },
    message: { state: true },
  }
  declare proof: PhotoProof
  declare private zoom: number
  declare private message: string
  private x = 0
  private y = 0
  private area?: PhotoCrop
  private drag: { id: number; left: number; top: number; x: number; y: number } | undefined
  private observer = new ResizeObserver(() => this.requestFrame())
  private running = false
  private queued = false
  private read: AbortController | undefined
  private generation = 0
  private get frame() {
    return this.renderRoot.querySelector('div.frame')!
  }
  private get canvas() {
    return this.renderRoot.querySelector('canvas')!
  }

  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) {
      this.observer.observe(this.frame)
      this.requestFrame()
    }
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    this.read?.abort()
    this.generation++
    this.drag = undefined
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.observer.observe(this.frame)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('proof')) {
      this.x = this.proof.plan.width / 2
      this.y = this.proof.plan.height / 2
      this.zoom = 0
      this.message = ''
      this.drag = undefined
    }
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('proof')) this.requestFrame()
  }
  private show(picture: Picture) {
    const { width, height, pixels } = picture
    this.canvas.width = width
    this.canvas.height = height
    const context = this.canvas.getContext('2d', { alpha: false })
    if (!context) throw Error('Preview canvas unavailable')
    context.putImageData(new ImageData(pixels, width, height), 0, 0)
  }
  private requestFrame() {
    // A pan can arrive before detail() resolves. Even requests that share a single
    // queued draw must advance the generation, so the old crop cannot flash over a
    // more recent position.
    this.generation++
    if (!this.zoom) this.read?.abort()
    if (this.queued || this.running || !this.isConnected) return
    this.queued = true
    requestAnimationFrame(() => {
      this.queued = false
      if (this.isConnected) void this.paint()
    })
  }
  private async paint() {
    const w = this.frame.clientWidth,
      h = this.frame.clientHeight
    if (!w || !h) return
    const id = this.generation
    const canvas = this.canvas
    const { plan } = this.proof
    this.running = true
    try {
      if (!this.zoom) {
        this.area = { left: 0, top: 0, width: plan.width, height: plan.height }
        const ratio = Math.min(w / plan.width, h / plan.height)
        this.show(this.proof.overview)
        canvas.style.width = plan.width * ratio + 'px'
        canvas.style.height = plan.height * ratio + 'px'
        this.message = ''
      } else {
        // 100% is one display pixel per output pixel, including Retina.
        // Density is print samples per CSS pixel. At a device ratio of 1.25 a 400
        // px window shows 500 samples at 1× and 125 at 4×. Dividing by the same
        // density below gives 400 CSS pixels in either case.
        const density = Math.max(0.5, window.devicePixelRatio) / this.zoom
        const area = cropAt(
          plan,
          { width: Math.min(3840, Math.floor(w * density)), height: Math.min(2160, Math.floor(h * density)) },
          this.x,
          this.y,
        )
        // Use the center of the crop that actually fit. After hitting the left
        // edge, dragging back should move the print immediately without first
        // undoing any distance dragged beyond it.
        this.x = area.left + area.width / 2
        this.y = area.top + area.height / 2
        this.read = new AbortController()
        const detail = await this.proof.detail(area, this.read.signal)
        if (this.isConnected && id === this.generation) {
          this.area = area
          this.show(detail)
          canvas.style.width = detail.width / density + 'px'
          canvas.style.height = detail.height / density + 'px'
          this.message = `${area.left}, ${area.top} · ${area.width} × ${area.height}`
        }
      }
    } catch {
      if (!this.read?.signal.aborted && this.isConnected)
        this.message = 'Preview unavailable. You can still save the original.'
    } finally {
      this.running = false
      this.read = undefined
      if (id !== this.generation) this.requestFrame()
    }
  }
  private scale(zoom: number) {
    this.drag = undefined
    this.zoom = zoom
    this.requestFrame()
  }
  private down(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary || !this.area) return
    e.preventDefault()
    this.canvas.focus({ preventScroll: true })
    if (!this.zoom) {
      const rect = this.canvas.getBoundingClientRect()
      this.x = (this.proof.plan.width * (e.clientX - rect.left)) / rect.width
      this.y = (this.proof.plan.height * (e.clientY - rect.top)) / rect.height
      this.scale(1)
      return
    }
    this.canvas.setPointerCapture(e.pointerId)
    this.drag = { id: e.pointerId, left: e.clientX, top: e.clientY, x: this.x, y: this.y }
  }
  private move(e: PointerEvent) {
    if (this.drag?.id !== e.pointerId) return
    const drag = this.drag
    const scale = window.devicePixelRatio / this.zoom
    this.x = drag.x + (drag.left - e.clientX) * scale
    this.y = drag.y + (drag.top - e.clientY) * scale
    this.requestFrame()
  }
  private up(e: PointerEvent) {
    if (this.drag?.id === e.pointerId) this.drag = undefined
  }
  private key(e: KeyboardEvent) {
    const step = (e.shiftKey ? 128 : 28) / Math.max(1, this.zoom)
    switch (e.key) {
      case 'ArrowUp':
        this.y -= step
        break
      case 'ArrowDown':
        this.y += step
        break
      case 'ArrowLeft':
        this.x -= step
        break
      case 'ArrowRight':
        this.x += step
        break
      case '0':
      case 'Home':
        this.scale(0)
        break
      case '1':
      case '2':
      case '4':
        this.scale(Number(e.key))
        break
      case 'Enter':
      case ' ':
        this.scale(this.zoom ? 0 : 1)
        break
      default:
        return
    }
    if (e.key.startsWith('Arrow') && !this.zoom) this.zoom = 1
    e.stopPropagation()
    e.preventDefault()
    this.requestFrame()
  }
  protected override render() {
    return html`<div class="frame">
      <canvas tabindex="0" role="img" aria-label="Finished print"
        aria-description="Choose a point to see it at full size. Drag or use arrows to pan. Home fits the photo."
        ?data-zoomed=${!!this.zoom}
        @pointerdown=${this.down} @pointermove=${this.move}
        @lostpointercapture=${this.up} @pointercancel=${this.up} @pointerup=${this.up}
        @keydown=${inputDispatcher.focused(this.key)}></canvas>
    </div>
    <div class="toolbar" role="group" aria-label="Photo zoom">
      ${[0, 1, 2, 4].map((z) => html`<button aria-pressed=${this.zoom === z} @click=${() => this.scale(z)}>${z ? z * 100 + '%' : 'Fit'}</button>`)}
      <small>${this.message || (this.zoom ? 'Drag to pan' : 'Select a detail to inspect')}</small>
    </div>`
  }
}
customElements.define('photo-viewer', PhotoViewer)
