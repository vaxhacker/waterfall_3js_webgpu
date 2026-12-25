import { html, LitElement, css } from 'lit'
import type { Family } from '../sim/mote-air'
import { inPicture, type PictureCamera } from '../sim/scene-crop'
import type { ChamberAir, Readings } from './dryft-air'
import { desk } from './dryft-desk'
import { vatFlow } from './dryft-vat'
import { enlarged, grains, mote, sat } from './particle-motion'
import { VisibleMeter } from './visible-meter'

const turn = 2 * Math.PI
const shades = new Map<string, HTMLCanvasElement>()
/** A round puff of one color, drawn once. A low softness gives it an edge. */
function puff(hue: string, softness = 1) {
  const soft = Math.round(softness * 8) / 8, name = `${hue} ${soft}`, known = shades.get(name)
  if (known) return known
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
  canvas.width = canvas.height = 64
  const light = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  light.addColorStop(0, hue)
  light.addColorStop(Math.max(.14, .38 + .5 * (1 - soft)), `color-mix(in srgb, ${hue} ${46 + 50 * Math.max(-.6, 1 - soft)}%, transparent)`)
  light.addColorStop(1, `color-mix(in srgb, ${hue} 0%, transparent)`)
  c.fillStyle = light
  c.fillRect(0, 0, 64, 64)
  // A hue being dragged passes through many colors.
  if (shades.size > 160) shades.clear()
  shades.set(name, canvas)
  return canvas
}

/** Nothing leaves the vessel. What would cross a wall turns back from it.
 * Falling ash and pollen pass out of sight there, by their own radius, and come
 * in at the opposite wall. Turned back, they would rise. */
export function within(id: Family, value: number, length: number, radius: number) {
  const falling = id === 'ash' || id === 'pollen', low = falling ? -radius : 14, span = length - 2 * low
  const lap = falling ? span : 2 * span, at = ((value - low) % lap + lap) % lap
  return low + (at > span ? 2 * span - at : at)
}

/** Airborne particles caught in a vessel. It draws the amounts, sizes and
 * movement the settings ask for, on the clock of the scene.
 *
 * @fires chamber-frame before each picture, for anything laid over it */
export class ParticleChamber extends LitElement {
  static override properties = { air: { attribute: false }, readings: { attribute: false }, camera: { attribute: false }, noted: {}, placement: { type: Boolean } }
  static override styles = css`:host, canvas { display: block; width: 100%; height: 100%; }`
  declare air: ChamberAir
  declare readings: Readings
  declare camera: PictureCamera
  declare placement: boolean
  /** The layer to bring forward. */
  declare noted: Family | undefined
  private drawn = ''

  constructor() {
    super()
    new VisibleMeter(this, 33, () => !!this.air && !!this.camera, () => this.draw())
  }
  protected override updated() {
    this.drawn = ''
    this.draw()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas'), { air, camera } = this
    if (!canvas || !air || !camera) return
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    const s = air.sync().live, t = air.seconds, state = [air.revision, t, width, height, this.noted].join()
    if (state === this.drawn) return
    this.drawn = state
    if (this.placement) this.dispatchEvent(new CustomEvent('chamber-frame'))
    const scale = Math.min(1.5, devicePixelRatio), c = canvas.getContext('2d')!
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, width, height)
    const unit = Math.abs((inPicture(camera, 1, 1, 0)?.x ?? 0) - (inPicture(camera, 0, 1, 0)?.x ?? 0)) * width
    const flow = this.placement ? undefined : vatFlow(width, height, s, t, air.apart.wind)
    if (flow) {
      const total = this.readings.reduce((sum, item) => sum + item.live, 0)
      if (!total) return
      flow.currents(c, Math.min(1, total / 100))
    }
    const { falls } = air.sources
    for (const [layer, { id, amount, hue }] of desk.entries()) {
      // A layer whose source is off has nothing here. Doused embers cool first.
      if (flow && !this.readings.find(item => item.id === id)?.live) continue
      if (id === 'mist' ? !falls : (id === 'embers' || id === 'fireAsh') && !s.fire) continue
      const shown = grains(s[amount]), soft = id === 'fog' || id === 'mist', dim = this.noted && this.noted !== id ? .3 : 1
      c.fillStyle = c.strokeStyle = hue
      c.globalCompositeOperation = soft || id === 'ash' || id === 'fireAsh' ? 'source-over' : 'lighter'
      for (let i = 0; i < shown; i++) {
        const m = mote(id, i, s, t, air)
        if (m.glow < .01) continue
        const vat = flow?.grain(layer, i, m)
        const at = vat ? undefined : inPicture(camera, m.x, m.y, m.z)
        const near = at && inPicture(camera, m.x + 1, m.y, m.z)
        const px = vat?.px ?? (at && near ? Math.min(3 * unit, Math.abs(near.x - at.x) * width) : 0)
        if (!px) continue
        const alpha = m.glow * dim * (soft ? .34 : id === 'glitter' ? .7 : 1)
        const w = Math.max(1.1, enlarged * m.wide * px), h = Math.max(.9, enlarged * m.tall * px)
        const halo = Math.min(vat ? 17 : 34, w * (id === 'flies' ? 2.6 : id === 'glitter' ? 1.9 : 3.4) * (m.bloom ?? 1)), radius = id === 'ash' ? w : halo
        const point = vat ?? (at && { x: within(id, at.x * width, width, radius), y: within(id, at.y * height, height, radius) })
        if (!point) continue
        const { x, y } = point
        c.globalAlpha = sat(alpha)
        if (soft) {
          const w = Math.max(12, 2 * m.wide * px), h = Math.max(10, 2 * m.tall * px)
          if (vat) {
            // Stretch the gas along the current. A soft outer haze and a thin
            // wisp share the same opacity and move as one.
            c.save()
            c.translate(x, y)
            c.rotate(vat.angle + .1 * m.spin)
            const brush = puff(hue, m.soft)
            c.globalAlpha = sat(alpha * 1.5)
            c.drawImage(brush, -w, -h, 2 * w, 2 * h)
            c.globalAlpha = sat(alpha * 2)
            c.drawImage(brush, -w, -.28 * h, 2 * w, .56 * h)
            c.restore()
          } else c.drawImage(puff(hue, m.soft), x - w / 2, y - h / 2, w, h)
          continue
        }
        if (id === 'ash' || id === 'fireAsh') {
          c.beginPath()
          c.ellipse(x, y, w, h, m.spin, 0, turn)
          c.fill()
          continue
        }
        c.drawImage(puff(m.tint ?? hue), x - halo, y - halo, 2 * halo, 2 * halo)
        if (vat) {
          c.fillStyle = m.tint ?? hue
          c.beginPath()
          c.arc(x, y, Math.min(2, .4 * w), 0, turn)
          c.fill()
        }
        if (m.tail) {
          const from = at && inPicture(camera, m.tail.x, m.tail.y, m.tail.z)
          const length = Math.hypot(m.x - m.tail.x, m.y - m.tail.y, m.z - m.tail.z) * px
          const dx = vat ? Math.cos(vat.angle) * length : at && from ? (from.x - at.x) * width : 0
          const dy = vat ? Math.sin(vat.angle) * length : at && from ? (from.y - at.y) * height : 0
          c.lineWidth = Math.max(.8, w * .7)
          c.beginPath()
          c.moveTo(x + dx, y + dy)
          c.lineTo(x, y)
          c.stroke()
        }
        if (m.star && m.glow > .6) {
          c.fillStyle = m.tint ?? hue
          const arm = w * (1 + 1.6 * m.star) * (vat ? .68 : 1)
          c.fillRect(x - arm, y - .4, 2 * arm, .8)
          c.fillRect(x - .4, y - arm, .8, 2 * arm)
        }
      }
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
  }
  protected override render() {
    return html`<canvas role="img" aria-label=${this.placement ? 'Particle placement in the scene' : 'Live particles mixing in the ether vat'}></canvas>`
  }
}
customElements.define('particle-chamber', ParticleChamber)
