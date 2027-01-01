import { syrupDraw } from '@waterfallsim/studio/scene/syrup'
import { color, Marbling, sampleAt } from '@waterfallsim/studio/ui/pour-light'
import { pourBeaker } from '@waterfallsim/studio/ui/pour-beaker'
import type { Pigment, PourModel } from '@waterfallsim/studio/ui/pour-model'

const tau = Math.PI * 2
const fract = (n: number) => n - Math.floor(n)
const ease = (t: number) => t * t * (3 - 2 * t)
const steps = 48
type Pen = CanvasRenderingContext2D

/** Keep both devices on one material and optical sample. */
export class PourPainter {
  private cloth?: Marbling
  private readonly x = new Float32Array(steps + 1)
  private readonly y = new Float32Array(steps + 1)
  private readonly r = new Float32Array(steps + 1)
  private profile?: PourModel
  private readonly contraction = new Float32Array(steps + 1)
  private readonly pen: Pen
  constructor(private readonly canvas: HTMLCanvasElement) {
    const pen = canvas.getContext('2d')
    if (!pen) throw new Error('Cannot draw the pour')
    this.pen = pen
  }

  draw(m: PourModel, walker: boolean, time: number, phase: number) {
    const c = this.pen
    const { s, sticky, ink, drag, section } = m
    // A dry or frozen scene still has a stationary material sample.
    let texture: OffscreenCanvas | undefined
    const film = !walker && m.oil > 0
    if (m.separated || film) {
      this.cloth ??= new Marbling()
      texture = this.cloth.paint(m, time, film)
    }
    if (!walker) {
      pourBeaker(c, this.canvas.width, this.canvas.height, m, phase, texture)
      return
    }
    // A rope's draw is independent of its lateral displacement. Share
    // the same sampled profile across all threads and animation ticks.
    if (this.profile !== m) {
      this.profile = m
      for (let j = 0; j <= steps; j++) this.contraction[j] = syrupDraw(s, section.distance, j / steps)
    }
    c.setTransform(this.canvas.width / 360, 0, 0, this.canvas.height / 188, 0, 0)
    c.clearRect(0, 0, 360, 188)
    const height = 143 - 74 * s.syrupRise * sticky * (1 - 1 / drag)
    const power = Math.min(1, Math.sqrt(section.unitFlow / 2.5))
    this.pool(ink, phase, height, m)
    const count = Math.ceil(s.syrupWidth)
    const pitch = Math.min(78, 203 / s.syrupWidth)
    const curl = Math.min(36, pitch * .49, s.syrupFold * (20 + 31 * (1 - 1 / drag))) * sticky
    const opacity = Math.exp(-s.absorption * s.fallThickness)
    for (let i = 0; i < count; i++) {
      const seed = i * 7.91 - 1.5
      const partial = Math.min(1, s.syrupWidth - i)
      const middle = 180 + (i - (s.syrupWidth - 1) / 2) * pitch
      for (let j = 0; j <= steps; j++) {
        const t = j / steps, cycle = (t - phase) * 8.21 + seed
        const coil = tau * s.syrupCoils * phase + seed + 31 * (1 - t)
        const turn = ease(Math.max(0, (t - .89) / .11)) * curl
        const swing = 17 * s.syrupCreep * Math.sin(cycle) * t
        const travel = t - phase
        const bead = 1 + s.syrupBead * (.215 * Math.sin(13.7 * travel - 2.4 * i) +
          .118 * Math.sin(23.4 * travel + 1.67 * i))
        this.x[j] = middle + sticky * swing + turn * Math.cos(coil)
        this.y[j] = -3 + (height + 3) * t * t + turn * .3 * Math.sin(coil)
        this.r[j] = pitch * (.3 + power * .11) * partial * bead * sampleAt(this.contraction, j)
      }
      this.thread(m, ink, phase, seed, texture)
      if (curl) this.landing(m, ink, curl, phase * s.syrupCoils * tau + seed, opacity)
    }
    this.spout(180, 220, 8)
  }

  // Trace deposited syrup back from the exact contact point. Older coils
  // widen and settle first, leaving the new turn on top of the mound.
  private landing(m: PourModel, ink: Pigment, curl: number, angle: number, transmission: number) {
    const c = this.pen, { s, drag } = m
    const x = sampleAt(this.x, steps) - curl * Math.cos(angle)
    const y = sampleAt(this.y, steps) - curl * .3 * Math.sin(angle)
    const thickness = Math.min(17, sampleAt(this.r, steps) * 1.18, curl * .94)
    if (thickness < .4) return
    const turns = s.syrupCoils * (1.3 + .82 * (1 - 1 / drag))
    const lift = Math.min(13, thickness * turns * .53)
    const layers = Math.ceil(turns)
    const dark = color(ink, .215)
    const body = color(ink, .25 + .17 * transmission)
    const light = color(ink, .42 + .41 * s.syrupLight * transmission)
    const shine = `rgb(255 247 185 / ${Math.min(.87, .19 + .4 * s.syrupGloss)})`
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (let i = layers - 1; i >= 0; i--) {
      const span = Math.min(1, turns - i)
      const width = thickness * (1 - .22 * i / layers)
      c.globalAlpha = Math.min(1, 2 * span) * (1 - .39 * i / turns)
      c.beginPath()
      for (let k = 24; k >= 0; k--) {
        const age = i + span * k / 24
        const theta = angle - tau * age
        const radius = curl * (1 + .34 * age / turns)
        c.lineTo(x + radius * Math.cos(theta), y + lift * age / turns + radius * .3 * Math.sin(theta))
      }
      c.save()
      for (const [stroke, weight, offset] of [[dark, 1, 0], [body, .96, -.046], [light, .47, -.12],
        [shine, .081, -.12]] as const) {
        c.translate(0, offset * width)
        c.lineWidth = Math.max(.48, weight * width)
        c.strokeStyle = stroke
        c.stroke()
      }
      c.restore()
    }
    c.globalAlpha = 1
  }

  private spout(mid: number, width: number, depth: number) {
    const c = this.pen, x = mid - width / 2
    const band = c.createLinearGradient(x, 0, x + width, 0)
    for (const [t, color] of [[0, '#53261a'], [.09, '#ffde97'], [.15, '#b77b46'],
      [.35, '#4b2b23'], [.72, '#ffce7d'], [.88, '#fff4cb'], [1, '#6b351c']] as const)
      band.addColorStop(t, color)
    c.fillStyle = band
    c.fillRect(x, 0, width, depth)
    c.fillStyle = '#3c1510'
    c.fillRect(x, depth - 3, width, 1.5)
  }

  private rail(from: number, to: number, center: number, amount: number, paint: string | CanvasGradient, offset = 0) {
    const c = this.pen
    const trace = (i: number, side: number) => {
      const t = (i - from) / (to - from)
      const feather = side * amount * (offset ? Math.sin(Math.PI * t) : 1)
      c.lineTo(sampleAt(this.x, i) + sampleAt(this.r, i) * (center + feather + offset * (t - .5)), sampleAt(this.y, i))
    }
    c.beginPath()
    for (let i = from; i <= to; i++) trace(i, 1)
    for (let i = to; i >= from; i--) trace(i, -1)
    c.closePath()
    c.fillStyle = paint
    c.fill()
  }

  private thread(m: PourModel, ink: Pigment, phase: number, seed: number, texture?: OffscreenCanvas) {
    const { s, sticky } = m
    const c = this.pen
    const brightness = .88 + .34 * s.syrupLight * sticky
    const opacity = Math.min(.75, s.absorption * s.fallThickness)
    const shine = Math.min(.93, .23 + (s.ior - 1) * .54 + .2 * s.syrupGloss * sticky)
    const core = c.createLinearGradient(0, 0, 0, 156)
    core.addColorStop(0, color(ink, .48))
    core.addColorStop(.18, color(ink, brightness))
    core.addColorStop(.5, color(ink, .62))
    core.addColorStop(.82, color(ink, brightness * 1.36))
    core.addColorStop(1, color(ink, .56))
    this.rail(0, steps, 0, 1, core)
    if (texture) {
      c.save()
      c.clip()
      const x = sampleAt(this.x, 0), r = sampleAt(this.r, 0)
      c.drawImage(texture, x - r - 28, sampleAt(this.y, 0), r * 2 + 56, sampleAt(this.y, steps) - sampleAt(this.y, 0) + 14)
      c.restore()
    }
    this.rail(0, steps, 0, .93, 'rgb(20 6 3 / ' + (.13 + opacity * .34) + ')')
    this.rail(0, steps, -.08, .7, 'rgb(12 2 3 / ' + (.18 + opacity * .47) + ')')
    this.rail(0, steps, .62, .29, 'rgb(255 218 138 / ' + (.09 + sticky * s.syrupLight * .11) + ')')
    this.rail(0, steps, .35, .08, '#12081c3d')
    this.rail(0, steps, -.7, .04, '#00000050')
    const bend = .25
    this.rail(0, steps, -.94 + .44 * bend, .035 + .14 * bend, 'rgb(255 245 204 / ' + shine + ')')
    this.rail(0, steps, -.59, .01 + .025 * s.crestRefract, '#fffce967')
    this.rail(0, steps, .94, .02, '#fffdd9cb')
    this.rail(0, steps, -.21 + 1.6 * bend, .05, '#ffe6ae33')
    this.rail(0, steps, -.23, .045, '#ffe6ae2b', .4)
    this.rail(3, 23, -.48 + .96 * bend, .055, '#fff3d392', .17)
    this.rail(7, 21, -.32, .016, '#fff', .17)
    this.rail(16, 45, .57, .041, '#fffff2a6', -.11)
    this.rail(10, 45, .71, .02, '#ffedce66', -.086)
    this.rail(0, steps - 16, .73, .07 * s.crestClarity, '#fff9d3b3', -.29)
    for (let i = 0; i < 9; i++) {
      const position = fract(phase + i * .38197 + seed)
      const start = Math.floor(position * steps)
      if (start === steps - 1) continue
      this.rail(start, Math.min(steps, start + 7), .74 * Math.sin(i * 1.41), .022, '#ffefbd8f', -.18)
    }
    // Stable seeds keep bubbles attached to their material as drag changes.
    const amount = sticky * s.syrupAir
    const count = Math.round(23 * amount * (1 + s.syrupPearls) + 8 * m.section.voidFraction)
    for (let i = 0; i < count; i++) {
      const j = fract(i * .267 + phase + seed) * (steps - 1), k = Math.floor(j)
      const y0 = sampleAt(this.y, k)
      const width = sampleAt(this.r, k)
      const y = y0 + (sampleAt(this.y, k + 1) - y0) * (j - k)
      const x = sampleAt(this.x, k) + .71 * width * Math.cos(i * 2.12 + seed)
      const radius = Math.min(width * .18, .5 + s.syrupBubble * .53 * fract(i * .719) ** s.syrupScatter)
      if (radius < .28) continue
      c.beginPath()
      c.arc(x, y, radius, 0, tau)
      c.fillStyle = '#481e144a'
      c.fill()
      c.lineWidth = .67
      c.strokeStyle = '#fff7c891'
      c.stroke()
      c.beginPath()
      c.arc(x - radius * .21, y - radius * .28, radius * .29, 0, tau)
      c.fillStyle = 'rgb(255 253 235 / ' + Math.min(1, .85 * s.syrupLens) + ')'
      c.fill()
    }
  }

  private pool(ink: Pigment, phase: number, y: number, m: PourModel) {
    const c = this.pen, { s, sticky } = m
    const radius = 146 + 25 * Math.min(1, m.section.unitFlow)
    const sheen = c.createLinearGradient(0, y - 17, 0, y + 35)
    sheen.addColorStop(0, color(ink, .49))
    sheen.addColorStop(.4, color(ink, 1.13))
    sheen.addColorStop(.75, color(ink, .42))
    sheen.addColorStop(1, color(ink, .16))
    c.beginPath()
    c.ellipse(180, y + 7, radius, 27, 0, 0, tau)
    c.fillStyle = sheen
    c.fill()
    c.strokeStyle = '#ffd498b9'
    c.lineWidth = .9
    c.stroke()
    for (let i = 0; i < 6; i++) {
      const spread = fract(phase * .8 + i / 6)
      c.beginPath()
      c.ellipse(180, y + 4, radius * spread, 24 * spread, 0, .2 + i, i + 4)
      c.lineWidth = .6 + (i % 3)
      c.strokeStyle = 'rgb(255 241 192 / ' + (.71 * (1 - spread)) + ')'
      c.stroke()
    }
    const spray = (1 - sticky + sticky * s.syrupSpray) * Math.min(1, m.section.voidFraction * 5 + .19)
    for (let i = 0; i < 50 * spray; i++) {
      const t = fract(phase * 2 + i * .581)
      const x = 180 + (i % 2 ? 1 : -1) * (32 + t * (60 + 50 * Math.sin(i * .44) ** 2))
      const z = y - (12 + i % 25) * t * (1 - t) * 4
      c.beginPath()
      c.arc(x, z, .68 + (i % 4) * .38, 0, tau)
      c.fillStyle = i % 3 ? '#fffadcaa' : color(ink, 1.5)
      c.fill()
    }
  }
}
