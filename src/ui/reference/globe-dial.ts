import { html, LitElement, type PropertyValues } from 'lit'
import { coasts } from '../../encyclopedia/land'
import focus from '../styles/focus.css'
import styles from '../styles/globe-dial.css'
import { fade, type Ink } from './brush'

const rad = Math.PI / 180
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** A small globe that turns to face a place and pins it. */
export class GlobeDial extends LitElement {
  static override styles = [focus, styles]
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = {
    lon: { type: Number },
    lat: { type: Number },
    pinned: { type: Boolean },
    label: {},
    hint: {},
  }
  declare lon: number
  declare lat: number
  declare pinned: boolean
  declare label: string
  declare hint: string
  private facing?: { lon: number; lat: number }
  private frame = 0

  constructor() {
    super()
    this.lon = -40
    this.lat = 16
    this.pinned = false
    this.label = this.hint = ''
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('lon') || changed.has('lat') || changed.has('pinned')) this.turn()
  }
  /** Ease round to the new place, by the short way. */
  private turn() {
    cancelAnimationFrame(this.frame)
    const goal = { lon: this.lon, lat: this.lat * 0.72 }
    const from = this.facing ?? goal
    const swing = ((((goal.lon - from.lon) % 360) + 540) % 360) - 180
    const begin = performance.now()
    const step = (now: number) => {
      const t = still.matches || !this.facing ? 1 : Math.min(1, (now - begin) / 900)
      const ease = 1 - (1 - t) ** 3
      const facing = { lon: from.lon + swing * ease, lat: from.lat + (goal.lat - from.lat) * ease }
      this.draw(facing)
      if (t < 1) this.frame = requestAnimationFrame(step)
      else this.facing = goal
    }
    step(begin)
  }
  private draw({ lon, lat }: { lon: number; lat: number }) {
    const canvas = this.renderRoot.querySelector('canvas')!
    const size = 96
    const density = Math.min(2, Math.max(1, devicePixelRatio))
    canvas.width = canvas.height = size * density
    const c = canvas.getContext('2d')
    if (!c) return
    c.scale(density, density)
    paintGlobe(c, size / 2, size / 2, size / 2 - 1, lon, lat, this.pinned ? { lon: this.lon, lat: this.lat } : undefined)
  }
  protected override render() {
    return html`<button type="button" aria-label=${this.label} aria-describedby="hint" data-hint=${this.hint}><canvas></canvas></button>
      <span id="hint" hidden>${this.hint}</span>`
  }
}
customElements.define('globe-dial', GlobeDial)

/** An orthographic globe with a lit limb. */
export function paintGlobe(c: Ink, cx: number, cy: number, r: number, lon: number, lat: number, pin?: { lon: number; lat: number }) {
  const sinLat = Math.sin(lat * rad)
  const cosLat = Math.cos(lat * rad)
  const spot = (l: number, p: number) => {
    const d = (l - lon) * rad
    const cp = Math.cos(p * rad)
    const sp = Math.sin(p * rad)
    return {
      x: cx + r * cp * Math.sin(d),
      y: cy - r * (cosLat * sp - sinLat * cp * Math.cos(d)),
      front: sinLat * sp + cosLat * cp * Math.cos(d),
    }
  }
  const disc = new Path2D()
  disc.arc(cx, cy, r, 0, 2 * Math.PI)
  const sea = c.createRadialGradient(cx - r * 0.36, cy - r * 0.42, r * 0.05, cx, cy, r)
  sea.addColorStop(0, '#8fe0ea')
  sea.addColorStop(0.42, '#2b8fae')
  sea.addColorStop(1, '#06304a')
  c.fillStyle = sea
  c.fill(disc)
  c.save()
  c.clip(disc)
  const land = new Path2D()
  for (const ring of coasts()) {
    // Points beyond the limb slide onto it, so a coast that passes behind
    // the globe still closes along the edge.
    let open = false
    let seen = false
    const path = new Path2D()
    for (let i = 0; i < ring.length; i += 2) {
      const p = spot(ring[i]!, ring[i + 1]!)
      let { x, y } = p
      if (p.front < 0) {
        const k = r / Math.max(0.001, Math.hypot(x - cx, y - cy))
        x = cx + (x - cx) * k
        y = cy + (y - cy) * k
      } else seen = true
      if (open) path.lineTo(x, y)
      else path.moveTo(x, y)
      open = true
    }
    path.closePath()
    if (seen) land.addPath(path)
  }
  c.save()
  c.translate(0.8, 1.2)
  c.fillStyle = '#04202e8c'
  c.fill(land)
  c.restore()
  c.fillStyle = fade(c, [cx - r, cy - r], [cx + r, cy + r], [[0, '#f0e2a2'], [0.45, '#b9a552'], [1, '#4c5a2a']])
  c.fill(land)
  c.strokeStyle = '#ffffff30'
  c.lineWidth = 0.6
  for (let l = 0; l < 360; l += 30) trace(c, Array.from({ length: 37 }, (_, i) => spot(l, -90 + i * 5)))
  for (let p = -60; p <= 60; p += 30) trace(c, Array.from({ length: 73 }, (_, i) => spot(i * 5, p)))
  const shade = c.createRadialGradient(cx - r * 0.34, cy - r * 0.4, r * 0.2, cx, cy, r)
  shade.addColorStop(0, '#fff0')
  shade.addColorStop(0.72, '#00142030')
  shade.addColorStop(1, '#000c18c8')
  c.fillStyle = shade
  c.fill(disc)
  const flash = c.createRadialGradient(cx - r * 0.42, cy - r * 0.5, 0, cx - r * 0.42, cy - r * 0.5, r * 0.6)
  flash.addColorStop(0, '#ffffffb0')
  flash.addColorStop(1, '#fff0')
  c.fillStyle = flash
  c.fill(disc)
  c.restore()
  if (!pin) return
  const p = spot(pin.lon, pin.lat)
  if (p.front < 0) return
  c.fillStyle = '#2a0d00'
  c.beginPath()
  c.arc(p.x, p.y, 4.6, 0, 7)
  c.fill()
  c.fillStyle = '#ffb52e'
  c.beginPath()
  c.arc(p.x, p.y, 3.2, 0, 7)
  c.fill()
  c.fillStyle = '#fff6d6'
  c.beginPath()
  c.arc(p.x - 1, p.y - 1.1, 1.1, 0, 7)
  c.fill()
}
function trace(c: Ink, points: readonly { x: number; y: number; front: number }[]) {
  c.beginPath()
  let on = false
  for (const { x, y, front } of points) {
    if (front > 0 && on) c.lineTo(x, y)
    else if (front > 0) c.moveTo(x, y)
    on = front > 0
  }
  c.stroke()
}
