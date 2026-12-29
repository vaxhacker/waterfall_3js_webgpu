import type { PropertyValues } from 'lit'
import { type Settings, controls } from '@waterfallsim/studio/scene/settings'
import { skipTurn, stoneProfiles, stoneTints } from '@waterfallsim/studio/scene/stone'
import { dropSwatch } from '@waterfallsim/studio/ui/drop-swatch'
import { MotionPad } from '@waterfallsim/studio/ui/motion-pad'
import { adjustFlight, axes, descent, type Flight, sameFlight, skipProfile, spraySample } from '@waterfallsim/studio/ui/tool-flight'

type Pen = CanvasRenderingContext2D
const tau = 2 * Math.PI
const palettes = {
  pour: ['#153e62', '#071d35', '#74f1ff', '#fff7cd'],
  splash: ['#5f2227', '#200c1d', '#ff8651', '#ffe57a'],
  skip: ['#164e49', '#061f24', '#8dffc9', '#f9d363'],
  objects: ['#38295e', '#12152c', '#bba3ff', '#75f8ff'],
} as const

function oval(c: Pen, x: number, y: number, rx: number, ry: number, fill: string, tilt = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, tau)
  c.fillStyle = fill
  c.fill()
}

function surface(c: Pen, w: number, y: number, ink: string) {
  const wash = c.createLinearGradient(0, y, 0, y + 13)
  wash.addColorStop(0, ink + '50')
  wash.addColorStop(1, ink + '00')
  c.fillStyle = wash
  c.fillRect(0, y, w, 13)
  c.strokeStyle = ink
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(0, y)
  c.lineTo(w, y)
  c.stroke()
}

function graticule(c: Pen, w: number, h: number, kind: Flight) {
  const [top, bottom, ink] = palettes[kind]
  const gradient = c.createLinearGradient(0, 0, w * 0.66, h)
  gradient.addColorStop(0, top)
  gradient.addColorStop(1, bottom)
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  c.beginPath()
  c.strokeStyle = ink + '25'
  for (let i = -10; i <= 10; i++) {
    const x = w * (0.5 + 0.05 * i)
    c.moveTo(x, h)
    c.lineTo(x, i % 2 ? h - 14 : 0)
  }
  for (let y = 10; y < h; y += 15) {
    c.moveTo(0, y)
    c.lineTo(w, y)
  }
  c.stroke()
  c.strokeStyle = ink + '89'
  c.beginPath()
  for (let i = 0; i <= 40; i++) {
    const x = Math.round((w * i) / 40) + 0.5
    c.moveTo(x, 0)
    c.lineTo(x, i % 5 === 0 ? 6 : 2)
  }
  c.stroke()
  c.font = 'bold 10px ui-monospace,monospace'
  c.fillStyle = ink
}

function spray(c: Pen, w: number, h: number, s: Settings, kind: 'pour' | 'splash') {
  const pour = kind === 'pour'
  const [, , ink, light] = palettes[kind]
  const rays = spraySample(s, pour)
  const y = h - 14
  const peak = Math.max(pour ? 4.6 : 3, 1.12 * Math.max(0, ...rays.map((ray) => ray.apex)))
  const scale = (y - 13) / peak
  const xScale = Math.min(
    w / (pour ? 4 : 24),
    (w * 0.46) /
      Math.max(
        0.01,
        ...rays.map(
          ({ position, v, time }) =>
            Math.abs(position.x + time * v.x) + 0.36 * Math.abs(position.z + time * v.z),
        ),
      ),
  )
  surface(c, w, y, ink)
  c.fillStyle = light
  c.fillText(pour ? s.nozzle.toUpperCase() : s.burstArc + '°', 9, 16)
  c.textAlign = 'right'
  c.fillText(pour ? s.pourSpeed.toFixed(1) + ' m/s' : s.burstPower.toFixed(2) + '×', w - 9, 16)
  const size = pour ? s.pourSize : s.splashSize
  c.lineCap = 'round'
  for (const [i, ray] of rays.entries()) {
    const { position: p, v, time } = ray
    const point = (t: number) => {
      const z = p.z + v.z * t
      return [
        w / 2 + xScale * (p.x + v.x * t + 0.36 * z),
        y - scale * Math.max(0, p.y + t * (v.y - 0.5 * s.gravity * t)) + Math.tanh(z * 0.45) * 5,
      ] as const
    }
    c.beginPath()
    for (let j = 0; j <= 18; j++) c.lineTo(...point((time * j) / 18))
    c.strokeStyle = i % 5 === 0 ? light + '70' : ink + (pour ? '50' : '34')
    c.lineWidth = 0.45 + size * 0.43
    c.stroke()
    const phase = (i * 0.61803398875) % 1
    const [x, b] = point(time * phase)
    const radius = 0.52 + Math.min(2.6, 6.4 * Math.sqrt(ray.radius))
    oval(c, x, b, radius, radius, i % 4 ? ink : light)
    const [ex, ey] = point(time)
    oval(c, ex, ey, 2.5, 0.62, ink + 'aa')
  }
  if (pour) {
    const tip = y - s.pourHeight * scale
    const r = 4 + Math.min(37, s.pourWidth * xScale)
    const steel = c.createLinearGradient(w / 2 - r, 0, w / 2 + r, 0)
    steel.addColorStop(0, '#162c4d')
    steel.addColorStop(0.3, '#c5f0ff')
    steel.addColorStop(0.48, '#6892b8')
    steel.addColorStop(0.8, '#174873')
    steel.addColorStop(1, '#73b1d8')
    c.fillStyle = steel
    c.fillRect(w / 2 - r, 0, 2 * r, tip)
    const collar = Math.max(r + 2, 12)
    c.fillStyle = '#203352'
    c.fillRect(w / 2 - collar, tip - 11, 2 * collar, 7)
    c.fillStyle = '#9dc9e2'
    for (let dx = -collar; dx < collar; dx += 2) c.fillRect(w / 2 + dx, tip - 10, 1, 5)
    c.fillStyle = light
    c.fillRect(w / 2 - collar, tip - 13, 2 * collar, 2)
    const left = 19
    c.strokeStyle = ink + 'bb'
    c.beginPath()
    c.moveTo(left + 6, tip)
    c.lineTo(left, tip)
    c.lineTo(left, y)
    c.lineTo(left + 6, y)
    c.stroke()
    c.textAlign = 'left'
    c.fillText(s.pourHeight.toFixed(2) + ' m', left + 5, Math.max(28, (y + tip) / 2 + 4))
    c.fillStyle = ink
    c.fillRect(w / 2 - r - 2, tip - 4, r * 2 + 4, 4)
    c.fillStyle = '#fff'
    c.fillRect(w / 2 - r, tip - 3, 2 * r, 1)
  } else {
    c.strokeStyle = light
    c.beginPath()
    c.ellipse(w / 2, y, 9 + s.burstRadius * 7, 2.8, 0, 0, tau)
    c.stroke()
    // Bearing inset, looking down. A fan stays readable edge-on.
    const a = (s.burstYaw * Math.PI) / 180
    const fan = (s.burstArc * Math.PI) / 360
    c.translate(29, (y + 14) / 2)
    c.strokeStyle = ink + 'b0'
    c.beginPath()
    c.arc(0, 0, 16, 0, tau)
    c.stroke()
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, 15, a - fan, a + fan)
    c.closePath()
    c.fillStyle = ink + '55'
    c.fill()
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(17 * Math.cos(a), 17 * Math.sin(a))
    c.strokeStyle = light
    c.stroke()
    for (let i = 0; i < s.burstJets; i++) {
      const t = a - fan + (2 * fan * (i + 0.5)) / s.burstJets
      oval(c, 14 * Math.cos(t), 14 * Math.sin(t), 1.2, 1.2, light)
    }
  }
}

function skip(c: Pen, w: number, h: number, s: Settings) {
  const [, , ink, light] = palettes.skip
  const arcs = skipProfile(s)
  const range = Math.max(6, ...arcs.map((a) => a.x + a.dx))
  const zx = Math.max(4, ...arcs.map((a) => Math.abs(a.z + a.dz)))
  const x = (value: number) => 15 + ((w - 30) * value) / range
  const y = (value: number) => h * 0.58 + (0.29 * h * value) / zx
  const tint = stoneTints[s.skipColor]
  c.fillStyle = ink
  c.fillText(s.skipShape.toUpperCase(), 9, 16)
  c.textAlign = 'right'
  c.fillStyle = light
  c.fillText(skipTurn(s, s.skipRadius, s.force).toFixed(1) + '° / HIT', w - 9, 16)
  c.beginPath()
  c.moveTo(0, y(0))
  c.lineTo(w, y(0))
  c.setLineDash([4, 4])
  c.strokeStyle = ink + '5c'
  c.stroke()
  c.setLineDash([])
  for (const a of arcs) {
    const ex = x(a.x + a.dx)
    const ey = y(a.z + a.dz)
    c.strokeStyle = ink + '94'
    c.lineWidth = 1
    for (let ring = 1; ring < 4; ring++) {
      c.beginPath()
      c.ellipse(ex, ey, 4 * ring, ring * 1.45, 0, 0, tau)
      c.stroke()
    }
    c.lineWidth = 1.8
    c.strokeStyle = a.skip ? light : ink
    c.beginPath()
    for (let j = 0; j <= 22; j++) {
      const phase = j / 22
      const t = phase * a.time
      const lift = a.start + t * (a.rise - 0.5 * s.gravity * t)
      c.lineTo(x(a.x + a.dx * phase), y(a.z + a.dz * phase) - lift * h * 0.58)
    }
    c.stroke()
  }
  const half = stoneProfiles[s.skipShape].half
  const r = 4 + s.skipRadius * 24
  const top = y(0) - (arcs[0]?.start ?? 0) * 0.58 * h
  oval(c, x(0), top, r + 1, half * r + 1, ink)
  oval(c, x(0), top, r, half * r, tint ? '#' + tint.toString(16).padStart(6, '0') : '#625d52')
}

function falling(c: Pen, w: number, h: number, s: Settings) {
  const [, , ink, light] = palettes.objects
  const water = h - 12,
    middle = w * 0.5,
    radius = Math.min(h * 0.206, 8 + 27 * s.radius)
  const y = water - radius - 3 - ((water - 2 * radius - 11) * s.dropHeight) / 7
  surface(c, w, water, light)
  c.fillStyle = ink
  c.fillText(s.ball.toUpperCase(), 9, 16)
  c.textAlign = 'right'
  c.fillStyle = light
  c.fillText(descent(s.dropHeight, 0, s.gravity).toFixed(2) + ' s', w - 9, 16)
  c.strokeStyle = ink
  c.beginPath()
  c.moveTo(middle - 55, y)
  c.lineTo(middle - 43, y)
  c.lineTo(middle - 43, water)
  c.lineTo(middle - 55, water)
  c.stroke()
  for (let i = 0; i < 10; i++) {
    oval(c, middle, y + (water - y) * (i / 10) ** 2, 1, 1, light)
  }
  dropSwatch(c, middle, y, radius, s.ball)
  // Plot y = gt²/2 against the same release height. One division is 0.1 s.
  const flight = descent(s.dropHeight, 0, s.gravity)
  const width = Math.min(w * 0.27, 99)
  const first = w - width - 12
  const mark = (time: number) =>
    [
      first + (width * time) / Math.max(1, flight),
      y + ((water - y) * 0.5 * s.gravity * time * time) / s.dropHeight,
    ] as const
  c.lineWidth = 1
  c.strokeStyle = ink + '99'
  c.beginPath()
  for (let i = 0; i <= 16; ++i) c.lineTo(...mark((flight * i) / 16))
  c.stroke()
  for (let t = 0; t <= flight; t += 0.1) oval(c, ...mark(t), 1.45, 1.45, light)
  c.textAlign = 'right'
  c.fillStyle = ink
  c.fillText('100 ms', w - 9, 28)
  for (let j = 0; j <= 5; j++) {
    const z = y + (j / 5) * (water - y)
    c.fillStyle = ink
    c.fillRect(middle - 49, z, 6, 1)
  }
  c.textAlign = 'right'
  c.fillStyle = light
  c.fillText(s.dropHeight.toFixed(1) + ' m', middle - 61, (water + y) / 2 + 4)
  c.lineWidth = 1
  for (let ring = 1; ring <= 3; ring++) {
    c.strokeStyle = light + '8a'
    c.beginPath()
    c.ellipse(middle, water, ring * (0.8 * radius + 2), ring * 1.3, 0, 0, tau)
    c.stroke()
  }
}

/** Reuse the same pointer capture, keyboard, DPI and visibility handling
 * as the camera and lens scopes. No animation timer for a resting tool. */
class ToolTrace extends MotionPad {
  static override properties = { kind: {} }
  declare kind: Flight
  protected override get padMode() { return this.kind }
  protected get label() {
    const [x, y] = axes[this.kind]
    return controls[x][0] + ' and ' + controls[y][0].toLowerCase()
  }
  protected get help() {
    const [x, y] = axes[this.kind]
    const reference =
      this.kind === 'skip' ? 'Flat water with no obstacles.' : 'Gravity only, before wind and contact.'
    return `Drag sideways for ${controls[x][0].toLowerCase()}, up for ${controls[y][0].toLowerCase()}. ${reference}`
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && changed.size === 1) {
      const before = changed.get('live') ?? changed.get('settings')
      if (before && sameFlight(this.kind, before, this.live ?? this.settings)) return false
    }
    return true
  }
  protected watch() {
    return false
  }
  protected drag(x: number, y: number, w: number, h: number) {
    const start = this.settings
    let moved = false
    return (u: number, v: number) => {
      if (!moved && Math.hypot(u - x, v - y) < 2) return
      moved = true
      return adjustFlight(start, this.kind, (u - x) / w, (y - v) / h)
    }
  }
  protected nudge(dx: number, dy: number) {
    return adjustFlight(this.settings, this.kind, dx, dy, true)
  }
  protected draw(c: Pen, w: number, h: number) {
    const s = this.live ?? this.settings
    const { kind } = this
    const [x, y] = axes[kind]
    const value = (key: typeof x | typeof y) => controls[key][0] + ' ' + s[key] + controls[key][4]
    this.readout('↔ ' + value(x) + '   ↕ ' + value(y))
    graticule(c, w, h, kind)
    if (kind === 'objects') falling(c, w, h - 26, s)
    else if (kind === 'skip') skip(c, w, h - 26, s)
    else spray(c, w, h - 26, s, kind)
  }
}

customElements.define('tool-trace', ToolTrace)
