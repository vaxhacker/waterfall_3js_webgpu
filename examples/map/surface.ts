import { paintMap, hitTest } from '@mapsimulator/sdk/paint'
import type { Atlas } from '@mapsimulator/sdk/model'
import { html, LitElement, css } from 'lit'

export type MapDisplay = Pick<Parameters<typeof paintMap>[2], 'grid' | 'labels' | 'selected' | 'motion'>
export interface TouchMap {
  phase: 'start' | 'drag' | 'finish' | 'cancel'
  cells: number[]
}

/** A presentation surface by default. Only editing apps opt into input.
 * Capture keeps a stroke atomic when it leaves the window. */
export class MapSurface extends LitElement {
  static override styles = css`
    :host{display:block;min-width:0;overflow:hidden}
    canvas{display:block;width:100%;height:100%;pointer-events:none}
    :host([editable]) canvas{touch-action:none;pointer-events:auto;cursor:crosshair}
  `
  static override properties = { editable: { type: Boolean, reflect: true }, label: {} }
  declare editable: boolean
  declare label: string
  private atlas?: Atlas
  private display: MapDisplay = { grid: true, labels: true }
  private readonly resize = new ResizeObserver(() => this.draw())
  private pointer: number | undefined
  private last: { x: number; y: number } | undefined
  private get canvas() {
    return this.renderRoot.querySelector('canvas')
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    window.addEventListener('blur', this.cancel)
    document.addEventListener('visibilitychange', this.visibility)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    window.removeEventListener('blur', this.cancel)
    document.removeEventListener('visibilitychange', this.visibility)
    this.cancel()
    super.disconnectedCallback()
  }
  present(atlas: Atlas, display: MapDisplay) {
    this.atlas = atlas
    this.display = display
    this.draw()
  }
  private draw() {
    const canvas = this.canvas
    if (!canvas || !this.atlas) return
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(width * dpr)) canvas.width = Math.round(width * dpr)
    if (canvas.height !== Math.round(height * dpr)) canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    paintMap(ctx, this.atlas, { ...this.display, width, height })
  }
  private send(phase: TouchMap['phase'], cells: number[] = []) {
    this.dispatchEvent(new CustomEvent<TouchMap>('map-touch', { detail: { phase, cells } }))
  }
  private readonly visibility = () => {
    if (document.hidden) this.cancel()
  }
  private cancelPointer(e: PointerEvent) {
    if (e.pointerId === this.pointer) this.cancel()
  }
  private readonly cancel = () => {
    if (this.pointer === undefined) return
    const pointer = this.pointer
    this.last = this.pointer = undefined
    if (this.canvas?.hasPointerCapture(pointer)) this.canvas.releasePointerCapture(pointer)
    this.send('cancel')
  }
  private touch(e: PointerEvent) {
    const canvas = this.canvas
    const a = this.atlas
    if (!a || !this.editable || !canvas) return
    const start = e.type === 'pointerdown'
    if (start) {
      if (this.pointer !== undefined || e.button !== 0) return
      this.pointer = e.pointerId
      canvas.setPointerCapture(e.pointerId)
      canvas.focus({ preventScroll: true })
    }
    if (e.pointerId !== this.pointer) return
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const x = e.clientX - left,
      y = e.clientY - top
    const prev = this.last ?? { x, y }
    // Resample fast sweeps at a fraction of the cell pitch, even on a phone.
    const count = Math.min(
      256,
      Math.max(
        1,
        Math.ceil(3 * Math.hypot(((x - prev.x) * a.columns) / width, ((y - prev.y) * a.rows) / height)),
      ),
    )
    const cells = new Set<number>()
    for (let i = 1; i <= count; i++) {
      const at = hitTest(
        a,
        width,
        height,
        prev.x + ((x - prev.x) * i) / count,
        prev.y + ((y - prev.y) * i) / count,
      )
      if (at !== undefined) cells.add(at)
    }
    const end = e.type === 'pointerup'
    this.last = end ? undefined : { x, y }
    if (end) this.pointer = undefined
    this.send(start ? 'start' : end ? 'finish' : 'drag', [...cells])
  }
  protected override render() {
    return html`<canvas aria-label=${this.label} tabindex=${this.editable ? 0 : -1} @pointerdown=${this.touch}
      @pointermove=${this.touch} @pointerup=${this.touch} @pointercancel=${this.cancelPointer} @lostpointercapture=${this.cancelPointer} @blur=${this.cancel}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'Escape' && this.pointer !== undefined) {
          e.preventDefault()
          e.stopPropagation()
          this.cancel()
        }
      }}></canvas>`
  }
}

customElements.define('map-surface', MapSurface)
