import { html, LitElement, css } from 'lit'
import type { Family } from '@waterfallsim/studio/scene/mote-air'
import { inPicture, type PictureCamera } from '@waterfallsim/studio/scene/scene-crop'
import type { ChamberAir, Readings } from '@waterfallsim/studio/ui/dryft-air'
import { desk } from '@waterfallsim/studio/ui/dryft-desk'
import { vatFlow } from '@waterfallsim/studio/ui/dryft-vat'
import { enlarged, grains, mote, sat } from '@waterfallsim/studio/ui/particle-motion'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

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

/** Airborne particles caught in a vessel. It draws the amounts, sizes and
 * movement the settings ask for, on the clock of the scene.
 *
 * @fires chamber-frame before each picture, for anything laid over it */
export class ParticleChamber extends LitElement {
  static override properties = { air: { attribute: false }, readings: { attribute: false }, camera: { attribute: false }, noted: {} }
  static override styles = css`:host, canvas { display: block; width: 100%; height: 100%; }`
  declare air: ChamberAir
  declare readings: Readings
  declare camera: PictureCamera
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
    this.dispatchEvent(new CustomEvent('chamber-frame'))
    const scale = Math.min(1.5, devicePixelRatio), c = canvas.getContext('2d')!
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, width, height)
    const unit = Math.abs((inPicture(camera, 1, 1, 0)?.x ?? 0) - (inPicture(camera, 0, 1, 0)?.x ?? 0)) * width
    const flow = vatFlow(width, height, s, t, air.apart.wind)
    const total = this.readings.reduce((sum, item) => sum + item.live, 0)
    if (!total) return
    flow.currents(c, Math.min(1, total / 100))
    const { falls } = air.sources
    for (const { id, amount, hue } of desk) {
      // A layer whose source is off has nothing here. Doused embers cool first.
      if (!this.readings.find(item => item.id === id)?.live) continue
      if (id === 'mist' ? !falls : (id === 'embers' || id === 'fireAsh') && !s.fire) continue
      const shown = grains(s[amount]), soft = id === 'fog' || id === 'mist', dim = this.noted && this.noted !== id ? .3 : 1
      c.fillStyle = c.strokeStyle = hue
      c.globalCompositeOperation = soft || id === 'ash' || id === 'fireAsh' ? 'source-over' : 'lighter'
      for (let i = 0; i < shown; i++) {
        const m = mote(id, i, s, t, air)
        if (m.glow < .01) continue
        const at = inPicture(camera, m.x, m.y, m.z), near = inPicture(camera, m.x + 1, m.y, m.z)
        if (!at || !near) continue
        // Only open-air grains ride the current. The bank, the landing,
        // the campfire and placed glitter stay at their scene coordinates.
        const loose = id === 'pollen' || id === 'ash' || id === 'flies'
        const px = Math.min(3 * unit, Math.abs(near.x - at.x) * width)
        const alpha = m.glow * dim * (soft ? .34 : id === 'glitter' ? .7 : 1)
        const size = Math.min(56, px)
        const w = Math.max(1.1, enlarged * m.wide * size), h = Math.max(.9, enlarged * m.tall * size)
        const halo = Math.min(19, w * (id === 'flies' ? 2.6 : id === 'glitter' ? 1.9 : 3.4) * (m.bloom ?? 1))
        const { x, y } = loose ? flow.grain(id, i, m) : { x: at.x * width, y: at.y * height }
        c.globalAlpha = sat(alpha)
        if (soft) {
          const w = Math.max(12, 2 * m.wide * px), h = Math.max(10, 2 * m.tall * px)
          c.save()
          c.translate(x, y)
          c.rotate(m.spin)
          const brush = puff(hue, m.soft)
          c.globalAlpha = sat(alpha * .8)
          c.drawImage(brush, -w, -h, 2 * w, 2 * h)
          c.globalAlpha = sat(alpha * 1.4)
          c.drawImage(brush, -w / 2, -h / 2, w, h)
          c.restore()
          continue
        }
        if (id === 'ash' || id === 'fireAsh') {
          c.beginPath()
          c.ellipse(x, y, w, h, m.spin, 0, turn)
          c.fill()
          continue
        }
        c.drawImage(puff(m.tint ?? hue), x - halo, y - halo, 2 * halo, 2 * halo)
        c.fillStyle = m.tint ?? hue
        c.beginPath()
        c.arc(x, y, Math.min(2, .4 * w), 0, turn)
        c.fill()
        const from = m.tail && inPicture(camera, m.tail.x, m.tail.y, m.tail.z)
        if (from) {
          c.lineWidth = Math.max(.8, w * .7)
          c.beginPath()
          c.moveTo(from.x * width, from.y * height)
          c.lineTo(x, y)
          c.stroke()
        }
        if (m.star && m.glow > .6) {
          c.fillStyle = m.tint ?? hue
          const arm = w * (1 + 1.6 * m.star) * .68
          c.fillRect(x - arm, y - .4, 2 * arm, .8)
          c.fillRect(x - .4, y - arm, .8, 2 * arm)
        }
      }
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
  }
  protected override render() {
    return html`<canvas role="img" aria-label="Live particles and their sources in the ether vat"></canvas>`
  }
}
customElements.define('particle-chamber', ParticleChamber)
