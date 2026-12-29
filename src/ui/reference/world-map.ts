import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/world-map.css'
import { fade, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { clamp } from '@waterfallsim/studio/ui/reference/relief'
import { mapHeight, mapWidth, project } from '@waterfallsim/studio/ui/reference/robinson'

export interface Pin {
  id: string
  name: string
  at: readonly [lat: number, lon: number]
}
/** Words printed across the land or the sea. */
export interface MapWord {
  text: string
  at: readonly [lat: number, lon: number]
}
export interface MapView {
  at: readonly [lat: number, lon: number]
  /** 1 shows the whole world. */
  zoom: number
}
export const wholeWorld: MapView = { at: [0, 10], zoom: 1 }
const mostZoom = 9

let coast: Path2D | undefined
/** Outlines on the map's own grid, joined once for every map on the page. */
function outline(rings: readonly Float32Array[]) {
  if (coast) return coast
  coast = new Path2D()
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i += 2) {
      const [x, y] = project(ring[i]!, ring[i + 1]!)
      if (i) coast.lineTo(x, y)
      else coast.moveTo(x, y)
    }
    coast.closePath()
  }
  return coast
}
const edge = () => {
  const path = new Path2D()
  for (let lat = -90; lat <= 90; lat += 3) path.lineTo(...project(-180, lat))
  for (let lat = 90; lat >= -90; lat -= 3) path.lineTo(...project(180, lat))
  path.closePath()
  return path
}

/** A printed map of the world with pins. Drag or use the arrow keys to move
 * it, and the wheel or plus and minus to come closer. */
export class WorldMap extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {}, land: { attribute: false }, pins: { attribute: false }, words: { attribute: false }, chosen: {}, view: { attribute: false }, fixed: { type: Boolean, reflect: true },
  }
  declare label: string
  /** Coastlines, asked for when the map is first drawn. */
  declare land: () => readonly Float32Array[]
  declare pins: readonly Pin[]
  declare words: readonly MapWord[]
  declare chosen: string
  /** Where to look. Moving the map by hand leaves this alone. */
  declare view: MapView
  /** A picture of a place, not a map to move about in. */
  declare fixed: boolean
  private center: Point = [0, 0]
  private zoom = 1
  private hover = ''
  private grab: { id: number; x: number; y: number; center: Point; moved: boolean } | undefined
  private readonly resize = new ResizeObserver(() => this.draw())

  constructor() {
    super()
    this.label = this.chosen = ''
    this.land = () => []
    this.pins = []
    this.words = []
    this.view = wholeWorld
    this.fixed = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
  }
  private get scale() {
    return Math.min(this.clientWidth / mapWidth, this.clientHeight / mapHeight) * 0.985 * this.zoom
  }
  /** Keep the map over the frame, so nobody gets lost off its edge. */
  private hold([x, y]: Point): Point {
    const spareX = Math.max(0, mapWidth / 2 - this.clientWidth / 2 / this.scale)
    const spareY = Math.max(0, mapHeight / 2 - this.clientHeight / 2 / this.scale)
    return [clamp(x, -spareX, spareX), clamp(y, -spareY, spareY)]
  }
  private place({ at: [lat, lon] }: { at: readonly [number, number] }): Point {
    const [x, y] = project(lon, lat)
    return [this.clientWidth / 2 + (x - this.center[0]) * this.scale, this.clientHeight / 2 + (y - this.center[1]) * this.scale]
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('view')) return
    this.zoom = this.view.zoom
    this.center = project(this.view.at[1], this.view.at[0])
  }
  protected override updated(changed: PropertyValues<this>) {
    const pin = changed.has('chosen') && this.pins.find(({ id }) => id === this.chosen)
    if (pin) {
      const [x, y] = this.place(pin)
      const spare = 20
      if (x < spare || y < spare || x > this.clientWidth - spare || y > this.clientHeight - spare) this.center = project(pin.at[1], pin.at[0])
    }
    this.draw()
  }
  /** Come closer or step back, keeping one point of the picture where it is. */
  closer(by: number, x = this.clientWidth / 2, y = this.clientHeight / 2) {
    const before = this.scale
    const [cx, cy] = this.center
    const under: Point = [cx + (x - this.clientWidth / 2) / before, cy + (y - this.clientHeight / 2) / before]
    this.zoom = clamp(this.zoom * by, 1, mostZoom)
    this.center = this.hold([under[0] - (x - this.clientWidth / 2) / this.scale, under[1] - (y - this.clientHeight / 2) / this.scale])
    this.draw()
  }
  private shift(x: number, y: number) {
    this.center = this.hold([this.center[0] + x / this.scale, this.center[1] + y / this.scale])
    this.draw()
  }
  private near(event: PointerEvent | MouseEvent) {
    const area = this.getBoundingClientRect()
    const reach = 'pointerType' in event && event.pointerType === 'touch' ? 26 : 15
    let best = ''
    let least = reach
    for (const pin of this.pins) {
      const [x, y] = this.place(pin)
      const away = Math.hypot(event.clientX - area.left - x, event.clientY - area.top - y)
      if (away < least) [best, least] = [pin.id, away]
    }
    return best
  }
  private readonly down = (event: PointerEvent) => {
    if (this.fixed || event.button) return
    ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY, center: this.center, moved: false }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab && grab.id === event.pointerId) {
      const [x, y] = [event.clientX - grab.x, event.clientY - grab.y]
      grab.moved ||= Math.hypot(x, y) > 4
      if (!grab.moved) return
      this.center = this.hold([grab.center[0] - x / this.scale, grab.center[1] - y / this.scale])
      return this.draw()
    }
    if (this.fixed || event.pointerType === 'touch') return
    const hover = this.near(event)
    if (hover === this.hover) return
    this.hover = hover
    this.draw()
  }
  private readonly up = (event: PointerEvent) => {
    const { grab } = this
    this.grab = undefined
    if (!grab || grab.moved || event.type === 'pointercancel') return
    const id = this.near(event)
    if (id && id !== this.chosen) emit(this, 'choose', id)
  }
  private readonly leave = () => {
    if (!this.hover) return
    this.hover = ''
    this.draw()
  }
  private readonly wheel = (event: WheelEvent) => {
    if (this.fixed || event.ctrlKey) return
    event.preventDefault()
    const area = this.getBoundingClientRect()
    this.closer(Math.exp(-clamp(event.deltaY, -120, 120) / 400), event.clientX - area.left, event.clientY - area.top)
  }
  private readonly key = (event: KeyboardEvent) => {
    const by = 40
    const way = ({ ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] } as Record<string, Point>)[event.key]
    if (way) this.shift(...way)
    else if (event.key === '+' || event.key === '=') this.closer(1.3)
    else if (event.key === '-') this.closer(1 / 1.3)
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas')
    const { clientWidth: width, clientHeight: height } = this
    if (!canvas || !width || !height) return
    const density = Math.min(2, devicePixelRatio)
    const [w, h] = [Math.round(width * density), Math.round(height * density)]
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const c = canvas.getContext('2d')
    if (!c) return
    this.center = this.hold(this.center)
    c.setTransform(density, 0, 0, density, 0, 0)
    c.fillStyle = '#8fa3b1'
    c.fillRect(0, 0, width, height)
    this.world(c, width, height)
    this.marks(c)
  }
  private world(c: Ink, width: number, height: number) {
    const { scale } = this
    const rings = outline(this.land())
    c.save()
    c.translate(width / 2 - this.center[0] * scale, height / 2 - this.center[1] * scale)
    c.scale(scale, scale)
    const globe = edge()
    c.fillStyle = fade(c, [0, -mapHeight / 2], [0, mapHeight / 2], [[0, '#7fa9c4'], [0.5, '#5b8eb0'], [1, '#7fa9c4']])
    c.fill(globe)
    c.save()
    c.clip(globe)
    c.lineWidth = 0.7 / scale
    for (let lon = -150; lon <= 150; lon += 30) this.stroke(c, '#ffffff4d', Array.from({ length: 61 }, (_, i) => project(lon, i * 3 - 90)))
    for (let lat = -60; lat <= 60; lat += 30) this.stroke(c, lat ? '#ffffff4d' : '#ffffff8c', [project(-180, lat), project(180, lat)])
    c.translate(1.6 / scale, 1.8 / scale)
    c.fillStyle = '#1d3c5273'
    c.fill(rings)
    c.translate(-1.6 / scale, -1.8 / scale)
    c.fillStyle = fade(c, [0, -mapHeight / 2], [0, mapHeight / 2], [[0, '#ece7c9'], [0.5, '#ddd2a0'], [1, '#ece7c9']])
    c.fill(rings)
    c.lineWidth = 0.9 / scale
    c.strokeStyle = '#6b5f33'
    c.stroke(rings)
    c.restore()
    c.lineWidth = 1 / scale
    c.strokeStyle = '#22394a'
    c.stroke(globe)
    c.restore()
  }
  private stroke(c: Ink, color: string, points: readonly Point[]) {
    c.strokeStyle = color
    c.beginPath()
    for (const point of points) c.lineTo(...point)
    c.stroke()
  }
  private marks(c: Ink) {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 11px Arial, Helvetica, sans-serif'
    c.letterSpacing = '2px'
    c.fillStyle = '#4b4423b0'
    if (this.zoom < 3.2) for (const word of this.words) c.fillText(word.text, ...this.place(word))
    c.letterSpacing = '0px'
    const labeled: Pin[] = []
    for (const pin of this.pins) {
      const [x, y] = this.place(pin)
      const picked = pin.id === this.chosen
      if (picked || pin.id === this.hover) labeled.push(pin)
      const r = picked ? 5.5 : 4
      c.beginPath()
      c.arc(x, y, r, 0, 2 * Math.PI)
      c.fillStyle = picked ? '#000080' : '#c01818'
      c.fill()
      c.lineWidth = 1
      c.strokeStyle = '#000'
      c.stroke()
      c.fillStyle = '#ffffffc4'
      c.fillRect(x - r * 0.45, y - r * 0.55, 1.6, 1.6)
    }
    // The chosen name goes on last, over its neighbors.
    labeled.sort((a, b) => Number(a.id === this.chosen) - Number(b.id === this.chosen))
    c.font = '12px Arial, Helvetica, sans-serif'
    c.textAlign = 'left'
    for (const pin of labeled) {
      const [x, y] = this.place(pin)
      const wide = c.measureText(pin.name).width + 10
      const left = clamp(x + 9, 2, Math.max(2, this.clientWidth - wide - 2))
      const top = y < 26 ? y + 9 : y - 25
      c.fillStyle = '#ffffe1'
      c.fillRect(left, top, wide, 18)
      c.strokeStyle = '#000'
      c.strokeRect(left + 0.5, top + 0.5, wide - 1, 17)
      c.fillStyle = '#000'
      c.fillText(pin.name, left + 5, top + 10)
    }
  }
  protected override render() {
    return html`<canvas
      role=${this.fixed ? 'img' : 'group'} aria-roledescription=${this.fixed ? nothing : 'map'} aria-label=${this.label} tabindex=${this.fixed ? nothing : 0}
      aria-description=${this.fixed ? nothing : 'Arrow keys move the map. Plus and minus change its size.'}
      data-tip=${this.fixed ? '' : 'Drag to move the map. Use the wheel, or plus and minus, to come closer. Click a pin to choose it'}
      @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @pointerleave=${this.leave}
      @dblclick=${(e: MouseEvent) => !this.fixed && this.near(e) && emit(this, 'open', this.near(e))}
      @wheel=${{ handleEvent: this.wheel, passive: false }} @keydown=${inputDispatcher.focused(this.key)}
    ></canvas>`
  }
}
customElements.define('world-map', WorldMap)
