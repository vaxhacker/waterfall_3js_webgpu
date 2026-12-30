import { css, html, LitElement, type PropertyValues, type TemplateResult } from 'lit'
import { legend, texture } from '@4xsimulator/sdk/pigments'
import { drawSurface, pickRegion, type View } from '@4xsimulator/sdk/projection'
import type { Layer, SurfaceMap } from '@4xsimulator/sdk/surface'

const layers: Layer[] = ['Surface', 'Relief', 'Temperature', 'Rainfall', 'Fertility']
const home = (): View => ({ lat: 12, lon: 0, zoom: 1, flat: false })
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const wrap = (x: number, span: number) => ((x % span) + span) % span
const degrees = (x: number, positive: string, negative: string) =>
  Math.abs(x).toFixed(1) + '°' + (x < 0 ? negative : positive)

class SurfaceView extends LitElement {
  static override properties = { map: { attribute: false } }
  static override styles = css`
    :host{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;container-type:inline-size;--ink:var(--mark,#83f3df);font-variant-numeric:tabular-nums}
    .tools,.layers,.key,.place{display:flex;align-items:center;gap:5px}
    button,select{font:550 13px system-ui;color:inherit;cursor:pointer;min-height:38px;background:#bbddff0c;border:1px solid #c7e6ff32;border-radius:7px;padding:6px 10px}
    button:enabled:hover{background:#a3d6fc25}
    button[aria-pressed=true]{color:var(--ink);border-color:var(--ink);background:color-mix(in srgb,var(--ink) 10%,transparent)}
    button:disabled{opacity:.48;cursor:default}
    :focus-visible{outline:2px solid var(--ink);outline-offset:1px}
    .zoom{margin-left:auto;display:flex;gap:3px}
    .zoom button{min-width:38px;padding:4px;font-size:18px}
    .zoom button:nth-child(2){width:48px;font-size:12px}
    .layers button{flex:auto;padding-inline:5px}
    select{display:none;background:#071627;min-width:0}
    canvas{display:block;width:100%;aspect-ratio:2;touch-action:none;cursor:grab;border-radius:9px;background:#030b17;box-shadow:0 0 0 1px #98deff40}
    canvas:active{cursor:grabbing}
    canvas[data-flat]{cursor:crosshair;touch-action:pan-y}
    canvas:focus-visible{outline-offset:-3px}
    small,.key,.place span{color:var(--ui-muted,#b0c6d7);font-size:12px}
    .key{flex-wrap:wrap;gap:3px 12px;justify-content:center}
    .key span{display:flex;align-items:center;gap:5px}
    i{width:11px;height:11px;border-radius:3px;box-shadow:inset 0 0 0 1px #ffffff42}
    .hint{text-align:center}
    .keys{display:none}
    canvas:focus-visible~.keys{display:block}
    .sample{display:grid;gap:6px;background:#030d1a75;padding:9px 11px;border-radius:9px;border:1px solid #9fc9f216}
    .sample-wrap:empty{display:none}
    .place{justify-content:space-between;flex-wrap:wrap;color:var(--ink)}
    .readings{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
    .readings span{display:grid;gap:1px;font-size:13px}
    @container(max-width:402px){.layers{display:none}select{display:block}.readings{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @container(max-width:290px){.tools{gap:3px}.tools>button{padding-inline:6px}.zoom button{min-width:32px}}
    @media(pointer:coarse){button,select{min-height:44px}select{font-size:16px}}
  `
  declare map: SurfaceMap
  private view = home()
  private layer: Layer = 'Surface'
  private selected = -1
  private readonly touches = new Map<number, { x: number; y: number }>()
  private dragged = false
  private frame = 0
  private visible = false
  private image?: { cells: SurfaceMap['cells']; layer: Layer; bytes: Uint8ClampedArray }
  private readonly resize = new ResizeObserver(() => this.schedule())
  private readonly visibility = new IntersectionObserver(([entry]) => {
    this.visible = !!entry?.isIntersecting
    if (this.visible) this.schedule()
  })

  override connectedCallback() {
    super.connectedCallback()
    // Watch the canvas itself so reading a forecast lower in the window costs no frames.
    void this.updateComplete.then(() => {
      const canvas = this.renderRoot.querySelector('canvas')
      if (!this.isConnected || !canvas) return
      this.resize.observe(canvas)
      this.visibility.observe(canvas)
    })
  }

  override disconnectedCallback() {
    this.visibility.disconnect()
    this.resize.disconnect()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.visible = false
    this.touches.clear()
    super.disconnectedCallback()
  }

  private get gas() {
    return this.map.env.climate === 'Gas giant'
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('map')
    if (previous && (previous.env.seed !== this.map.env.seed || previous.width !== this.map.width)) {
      this.touches.clear()
      this.selected = -1
      this.view = { ...home(), flat: this.view.flat }
    }
    if (this.gas && this.layer !== 'Temperature') this.layer = 'Surface'
  }

  protected override updated() {
    this.schedule()
  }

  private schedule() {
    if (this.visible && this.isConnected && !this.frame) this.frame = requestAnimationFrame(this.paint)
  }

  private readonly paint = () => {
    this.frame = 0
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas?.clientWidth || !this.visible || !this.isConnected) return
    const height = Math.min(480, Math.round((canvas.clientWidth * devicePixelRatio) / 2))
    if (canvas.height !== height || canvas.width !== height * 2) {
      canvas.width = 2 * height
      canvas.height = height
    }
    const { map, layer } = this
    // Rotation, resizing, zoom and sampling all reuse the same atlas.
    if (!this.image || this.image.cells !== map.cells || this.image.layer !== layer)
      this.image = { cells: map.cells, layer, bytes: texture(map, layer) }
    drawSurface(canvas, map, this.image.bytes, this.view, layer, this.selected)
  }

  private coordinates(index: number) {
    const { width, height } = this.map
    return {
      lon: (((index % width) + 0.5) * 360) / width - 180,
      lat: 90 - ((Math.floor(index / width) + 0.5) * 180) / height,
    }
  }

  private projection(flat: boolean) {
    if (flat === this.view.flat) return
    this.touches.clear()
    this.view.flat = flat
    if (!flat && this.selected >= 0) Object.assign(this.view, this.coordinates(this.selected))
    this.requestUpdate()
  }

  private reset() {
    this.view = { ...home(), flat: this.view.flat }
    this.selected = -1
    this.requestUpdate()
  }

  private zoom(value: number) {
    const next = clamp(value, 1, 3)
    if (this.view.flat || next === this.view.zoom) return
    this.view.zoom = next
    this.requestUpdate()
  }

  private wheel(e: WheelEvent) {
    if (this.view.flat || e.ctrlKey || e.metaKey || !e.deltaY) return
    const zoom = this.view.zoom
    this.zoom(zoom - Math.sign(e.deltaY) * 0.2)
    if (zoom !== this.view.zoom) e.preventDefault()
  }

  private pointer(e: PointerEvent) {
    const canvas = e.currentTarget as HTMLCanvasElement
    const id = e.pointerId
    const point = { x: e.clientX, y: e.clientY }
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || this.touches.size >= 2) return
      this.dragged = this.touches.size > 0
      this.touches.set(id, point)
      canvas.setPointerCapture(id)
      return
    }
    const last = this.touches.get(id)
    if (!last) return
    if (e.type !== 'pointermove') {
      this.touches.delete(id)
      if (e.type !== 'pointerup' || this.dragged) return
      const rect = canvas.getBoundingClientRect()
      const u = (e.clientX - rect.left) / rect.width
      const v = (e.clientY - rect.top) / rect.height
      this.selected = pickRegion(this.map, this.view, u, v)
      this.requestUpdate()
      return
    }
    const dx = point.x - last.x,
      dy = point.y - last.y
    if (!this.dragged && Math.hypot(dx, dy) < 4) return
    this.dragged = true
    this.touches.set(id, point)
    if (this.view.flat) return
    if (this.touches.size === 2) {
      for (const [key, p] of this.touches) {
        if (key === id) continue
        const before = Math.hypot(p.x - last.x, p.y - last.y)
        if (before > 4) this.zoom((this.view.zoom * Math.hypot(p.x - point.x, p.y - point.y)) / before)
      }
      return
    }
    const scale = 150 / (Math.max(1, canvas.clientHeight) * this.view.zoom)
    this.view.lon = wrap(this.view.lon - dx * scale + 180, 360) - 180
    this.view.lat = clamp(this.view.lat + dy * scale, -90, 90)
    this.schedule()
  }

  private choose(layer: Layer) {
    if (this.layer === layer) return
    this.layer = layer
    this.requestUpdate()
  }

  private keydown(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const { width, height } = this.map
    const layer = layers[Number(e.key) - 1]
    if (layer && (!this.gas || layer === 'Surface' || layer === 'Temperature')) this.choose(layer)
    else if (e.key.toLowerCase() === 'm') this.projection(!this.view.flat)
    else if (e.key === 'Home') this.reset()
    else if (e.key === '+' || e.key === '=') this.zoom(this.view.zoom + 0.25)
    else if (e.key === '-') this.zoom(this.view.zoom - 0.25)
    else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) {
      const center = pickRegion(this.map, this.view, 0.5, 0.5)
      const i = this.selected < 0 || e.key === 'Enter' ? center : this.selected
      const step = e.shiftKey ? 10 : 1
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
      this.selected = clamp(Math.floor(i / width) + dy, 0, height - 1) * width + wrap(i + dx, width)
      if (!this.view.flat) Object.assign(this.view, this.coordinates(this.selected))
      this.requestUpdate()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  private sample() {
    const p = this.map.cells[this.selected]
    if (!p) return null
    const { lat, lon } = this.coordinates(this.selected)
    const value = (label: string, text: string) => html`<span><small>${label}</small>${text}</span>`
    return html`<div class="sample">
      <div class="place"><strong>${p.biome}</strong><span>${degrees(lat, 'N', 'S')} · ${degrees(lon, 'E', 'W')}</span></div>
      <div class="readings">
        ${value('Temperature', p.temperature.toFixed(1) + ' °C')}
        ${
          this.gas
            ? null
            : html`
          ${value(p.ocean ? 'Depth' : 'Elevation', Math.round(Math.abs(p.height)).toLocaleString() + ' m')}
          ${value('Rainfall', Math.round(p.rain) + ' mm/mo')}
          ${value('Fertility', Math.round(p.fertility) + '%')}`
        }
      </div>
    </div>`
  }

  protected override render() {
    const { flat, zoom } = this.view
    const options = this.gas ? layers.filter(l => l === 'Surface' || l === 'Temperature') : layers
    return html`
      <div class="tools">
        <button aria-pressed=${!flat} @click=${() => this.projection(false)}>Globe</button>
        <button aria-pressed=${flat} @click=${() => this.projection(true)}>Map</button>
        <div class="zoom">
          ${
            flat
              ? html`<button style="font-size:13px;padding-inline:10px" @click=${this.reset}>Reset view</button>`
              : html`
            <button aria-label="Zoom out" ?disabled=${zoom <= 1} @click=${() => this.zoom(zoom - 0.25)}>−</button>
            <button aria-label="Reset view" title="Reset view" @click=${this.reset}>${Number(zoom.toFixed(2))}×</button>
            <button aria-label="Zoom in" ?disabled=${zoom >= 3} @click=${() => this.zoom(zoom + 0.25)}>+</button>`
          }
        </div>
      </div>
      <canvas tabindex="0" role="application" ?data-flat=${flat} aria-label=${(flat ? 'Map' : 'Globe') + ' · ' + this.layer}
        aria-describedby="keys" @pointerdown=${this.pointer} @pointermove=${this.pointer}
        @pointerup=${this.pointer} @pointercancel=${this.pointer} @lostpointercapture=${this.pointer}
        @keydown=${this.keydown} @wheel=${this.wheel}></canvas>
      <div class="layers" role="group" aria-label="Map layer">
        ${options.map(
          l => html`<button aria-pressed=${l === this.layer} title=${l + ' · ' + (layers.indexOf(l) + 1)}
          @click=${() => this.choose(l)}>${l}</button>`,
        )}
      </div>
      <select aria-label="Map layer" @change=${(e: Event) => this.choose((e.target as HTMLSelectElement).value as Layer)}>
        ${options.map(l => html`<option .selected=${l === this.layer}>${l}</option>`)}
      </select>
      <div class="key">${legend(this.layer, this.map.env).map(
        item => html`
        <span><i style=${'background:' + item.color}></i>${item.label}</span>`,
      )}</div>
      <div class="sample-wrap" aria-live="polite" aria-atomic="true">${this.sample()}</div>
      <small class="hint">${flat ? 'Tap a region to inspect it. Choose Globe to center it.' : 'Drag to rotate · Tap to inspect · Pinch or scroll to zoom'}</small>
      <small class="keys" id="keys">Arrows move the sample. Hold Shift for ten cells. Enter samples the center.
        M switches views. ${this.gas ? '1 and 3' : '1–5'} select layers. + and − zoom the globe. Home resets the view.</small>
    `
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('four-x-surface'))
  customElements.define('four-x-surface', SurfaceView)

export function surfaceView(map: SurfaceMap): TemplateResult {
  return html`<four-x-surface .map=${map}></four-x-surface>`
}
