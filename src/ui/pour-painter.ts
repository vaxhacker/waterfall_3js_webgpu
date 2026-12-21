import { syrupDraw } from '../sim/syrup'
import { blend, color, Marbling, sampleAt } from './pour-light'
import { pourProfile, type Pigment, type PourModel } from './pour-model'

const tau = Math.PI * 2
const fract = (n: number) => n - Math.floor(n)
const ease = (t: number) => t * t * (3 - 2 * t)
const steps = 48
type Pen = CanvasRenderingContext2D

/** A side view of a test pour, independent of the camera. Both devices
 * use the same fluid and optical cross-section. In Liquid Love two feeds
 * meet over a single ribbon. Walker House enlarges the individual threads. */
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
    const { s, w, a, b, sticky, drag, section } = m
    // A rope's draw is independent of its lateral displacement. Share
    // the same sampled profile across all threads and animation ticks.
    if (this.profile !== m) {
      this.profile = m
      for (let j = 0; j <= steps; j++) this.contraction[j] = syrupDraw(s, section.distance, j / steps)
    }
    const ink = blend(a, b, w)
    c.setTransform(this.canvas.width / 360, 0, 0, this.canvas.height / 188, 0, 0)
    c.clearRect(0, 0, 360, 188)
    const height = 143 - 74 * s.syrupRise * sticky * (1 - 1 / drag)
    const power = Math.min(1, Math.sqrt(section.unitFlow / 2.5))
    // A dry or frozen scene still has a stationary material sample.
    let texture: OffscreenCanvas | undefined
    const film = !walker && m.oil > 0
    if (m.separated || film) {
      this.cloth ??= new Marbling()
      texture = this.cloth.paint(m, time, film)
    }
    if (walker) {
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
    } else this.mixer(m, ink, phase, texture)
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

  // Keep both inlet positions fixed. The combined stream and impact move
  // continuously between them, including at the two pure endpoints.
  private mixer(m: PourModel, ink: Pigment, phase: number, texture?: OffscreenCanvas) {
    const { s, w, a, b } = m
    const profile = pourProfile(m)
    const { round, spread, body, travel, jet, waist } = profile
    const center = 86 + 188 * w
    const pure = w === 0 || w === 1
    const height = 136 + 8 * round - 10 * spread - 14 * m.sticky * s.syrupRise * (1 - 1 / m.drag)
    const join = pure ? 0 : 39 + 17 * round + 9 * body
    const flare = .49 + .64 * spread - .35 * round
    const motion = (1 - .7 * body) * (1 - .55 * round)
    const frequency = 8 + 4 * travel
    this.basin(m, ink, phase, center, height, profile, texture)

    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const wave = Math.sin(frequency * (t - phase)) * Math.sin(Math.PI * t) * motion
      const shape = 1 + (1 - t) ** 4 * (jet / waist - 1) * (pure ? 1 : .23) + flare * t ** 7
      this.x[j] = center + 7 * wave
      this.y[j] = join + (height - join) * t
      this.r[j] = waist * shape * sampleAt(this.contraction, j) * (1 + .083 * wave)
    }
    const width = sampleAt(this.r, 0)
    this.thread(m, ink, phase, 0, texture, profile)
    for (const side of [-1, 1]) {
      const share = side < 0 ? 1 - w : w
      const feed = side < 0 ? a : b
      const spout = 180 + side * 94
      if (!pure) {
        const end = center + side * (1 - share) * width
        const length = join + 15
        for (let j = 0; j <= steps; j++) {
          const y = length * j / steps, t = Math.min(1, y / join)
          const u = ease(t), taper = ease(Math.max(0, (y - join) / 15))
          const wave = motion * Math.sin(19 * (t - phase)) * Math.sin(Math.PI * t)
          this.x[j] = spout + (end - spout) * u - side * 8 * taper
          this.y[j] = y
          this.r[j] = (1 - taper) * (1 + .075 * wave) *
            (jet * Math.sqrt(share) * (1 - u) + width * share * u)
        }
        this.thread(m, feed, phase, side, undefined, profile)
      } else if (!share) {
        // The pendant at a closed nozzle shows its selected ingredient.
        const c = this.pen
        c.beginPath()
        c.moveTo(spout - 7, 6)
        c.bezierCurveTo(spout + 1, 13, spout - 11, 23, spout, 27)
        c.bezierCurveTo(spout + 11, 23, spout - 1, 13, spout + 7, 6)
        c.fillStyle = color(feed, 1.17)
        c.fill()
        c.strokeStyle = '#ffde87'
        c.lineWidth = .85
        c.stroke()
        c.fillStyle = '#fffce3'
        c.fillRect(spout - 2.8, 17, 1.4, 5)
      }
      this.spout(spout, 149, 8)
    }
  }

  private basin(m: PourModel, ink: Pigment, phase: number, center: number, y: number,
    profile: ReturnType<typeof pourProfile>, texture?: OffscreenCanvas) {
    const c = this.pen
    const { round, spread, travel, transmission, bend, body } = profile
    const radius = 137 + 32 * spread + 7 * round
    const rise = 28 + 13 * spread
    const level = y + 11
    const sheen = c.createLinearGradient(0, level - rise, 0, level + rise)
    sheen.addColorStop(0, color(ink, .24))
    sheen.addColorStop(.43, color(ink, 1.11 + .32 * transmission))
    sheen.addColorStop(.75, color(ink, .48))
    sheen.addColorStop(1, color(ink, .11))
    c.beginPath()
    c.ellipse(180, level, radius, rise, 0, 0, tau)
    c.fillStyle = sheen
    c.fill()
    c.save()
    c.clip()
    if (texture) {
      c.globalAlpha = .94
      c.drawImage(texture, 180 - radius, level - rise, 2 * radius, 2 * rise)
    }
    const depth = c.createLinearGradient(0, level - rise, 0, level + rise)
    depth.addColorStop(0, '#240e2266')
    depth.addColorStop(.42, '#fff1ba1f')
    depth.addColorStop(.67, '#24142418')
    depth.addColorStop(1, '#0e0712bf')
    c.fillStyle = depth
    c.fillRect(0, level - rise, 360, 2 * rise)
    c.globalAlpha = 1
    const wave = (phase * .59 + 1.4 * spread + .78 * round)
    for (let i = 0; i < 8; i++) {
      const u = fract(wave + i / 8)
      const x = center + (180 - center) * u
      const sweep = 2.9 + 3 * round
      const start = i * 4.7 + bend * 9
      c.beginPath()
      c.ellipse(x, y + 2 + 9 * u, radius * u, rise * u, 0, start, start + sweep)
      c.lineWidth = .84 + body * 2 + .41 * (i % 3)
      c.strokeStyle = `rgb(255 240 191 / ${(.83 - .48 * u) * Math.min(1, u * 11) * (1 - u * u)})`
      c.stroke()
    }
    c.restore()
    c.beginPath()
    c.ellipse(180, level, radius, rise, 0, 0, tau)
    c.strokeStyle = '#ffe6aab8'
    c.lineWidth = 1.15
    c.stroke()
    const splash = (1 - .78 * body) * (1 - .77 * round) * (.31 + spread) * travel
    const count = Math.round(4 + 63 * splash + 12 * m.section.voidFraction)
    for (let i = 0; i < count; i++) {
      const t = fract(phase * 1.3 + i * .581)
      const x = center + (i % 2 ? 1 : -1) * (28 + t * (27 + 49 * spread + i % 14))
      const z = y - (13 + 62 * splash + i % 19) * t * (1 - t) * 4
      c.beginPath()
      c.arc(x, z, (.71 + (i % 4) * .5) * (.67 + round), 0, tau)
      c.fillStyle = i % 3 ? '#fff8cfce' : color(ink, 1.8)
      c.fill()
    }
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

  private thread(m: PourModel, ink: Pigment, phase: number, seed: number, texture?: OffscreenCanvas,
    profile?: ReturnType<typeof pourProfile>) {
    const { s, sticky } = m
    const c = this.pen
    const brightness = .88 + .34 * s.syrupLight * sticky
    const opacity = profile ? 1 - profile.transmission ** 2 : Math.min(.75, s.absorption * s.fallThickness)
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
    const bend = profile?.bend ?? .25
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
