import type { AirMotion } from '../sim/air-motion'
import type { Settings } from '../sim/settings'
import { precipitationCount, precipitationDrift, precipitationSpeed } from '../sim/weather-input'

type Pen = CanvasRenderingContext2D
const height = 200
const shore = 154
const unit = (x: number) => x - Math.floor(x)
const random = (i: number) => unit(Math.sin(i * 391.27 + .377) * 15462.58)
function wash(pen: Pen, top: number, bottom: number, ...stops: string[]) {
  const paint = pen.createLinearGradient(0, top, 0, bottom)
  for (const [i, color] of stops.entries()) paint.addColorStop(i / (stops.length - 1), color)
  return paint
}
function line(pen: Pen, color: string, size: number, x: number, y: number, u: number, v: number) {
  pen.strokeStyle = color
  pen.lineWidth = size
  pen.beginPath()
  pen.moveTo(x, y)
  pen.lineTo(u, v)
  pen.stroke()
}
function ball(pen: Pen, x: number, y: number, radius: number) {
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.fill()
}

// Build a single reusable illustrated backdrop. The sun position, atmospheric
// scattering and reflections follow the scene, independently of precipitation.
function skyline(c: Pen, w: number, s: Settings) {
  const x = w * (.44 + .24 * Math.sin(s.sun * Math.PI / 180)), y = 143 - s.elevation * 1.13
  c.fillStyle = wash(c, 0, shore, '#101865', '#52268e', '#d2439e', '#ff675a', '#ffcc66')
  c.fillRect(0, 0, w, height)
  for (let i = 0; i < 110; i++) {
    const size = .35 + 1.4 * random(40 + i) ** 5
    c.fillStyle = i % 4 ? '#cfedff' : '#fca3f1'
    c.fillRect(w * random(i), 81 * random(i + 23), size, size)
  }
  const glow = c.createRadialGradient(x, y, 45, x, y, 166)
  glow.addColorStop(0, '#ffae5eae')
  glow.addColorStop(.39, '#ff659181')
  glow.addColorStop(1, '#ff249200')
  c.fillStyle = glow
  c.fillRect(0, 0, w, shore)
  c.save()
  c.beginPath()
  c.arc(x, y, 51, 0, Math.PI * 2)
  c.clip()
  c.fillStyle = wash(c, y - 50, y + 50, '#fffad0', '#ffed69', '#ffaa63', '#ff4468', '#fb359c')
  c.fillRect(x - 52, y - 52, 104, 45)
  for (let i = 0; i < 7; i++) c.fillRect(x - 52, y - 6 + i * 8.3, 104, 7 - i * .55)
  c.restore()
  for (let k = 0; k < 2; k++) {
    c.fillStyle = k ? '#60267e' : '#a53684'
    c.beginPath()
    c.moveTo(0, shore)
    for (let i = 0; i <= w + 4; i += 4) {
      const ridge = 16 * Math.sin(.031 * i + k * 3) + 5 * Math.sin(i * .086) + random(i + k) * 4
      c.lineTo(i, 118 + k * 18 + ridge)
    }
    c.lineTo(w, shore)
    c.fill()
  }
  for (let i = 0; i < w; i += 7) {
    c.fillStyle = '#422367'
    c.fillRect(i, shore, 8, -8 - random(i) * 35)
  }
  c.fillStyle = wash(c, 78, shore, '#ffd18300', `rgba(255,184,151,${.39 * s.haze})`)
  c.fillRect(0, 78, w, shore - 78)
  // Silhouettes and alternating illuminated facades along the far bank.
  for (let i = 0; i < w;) {
    const px = random(i), bw = Math.ceil(7 + px * 15)
    const rise = Math.exp(-(((i / w - .77) * 6) ** 2))
    const bh = Math.ceil((.17 + .83 * random(23 + i)) * (26 + 90 * rise)) + 6
    const top = shore - bh
    c.fillStyle = px > .6 ? '#131551' : '#24134f'
    c.fillRect(i, top, bw, bh)
    c.fillRect(i + 2, top - 3, bw * .5, 4)
    c.fillStyle = '#191040'
    c.fillRect(i + bw * .55, top, bw * .45, bh)
    const neon = px > .7 ? '#fa75c6' : '#4ac6f8'
    if (bh > 47) {
      line(c, '#22134e', 2, i + 4, top, i + 4, top - 13)
      c.fillStyle = '#ffb874'
      ball(c, i + 4, top - 13, 1.3)
      c.fillStyle = neon
      c.fillRect(i, top - 1, bw, 1.4)
      c.fillRect(i + 1, top, 1, bh * .7)
    }
    for (let row = top + 3; row < shore - 2; row += 4) {
      c.fillStyle = random(row + 5 * i) > .45 ? '#ffb275' : neon
      for (let col = i + 2; col < i + bw - 1; col += 3)
        if (random(col * 79 + row) < .38) c.fillRect(col, row, 1.7, 1)
    }
    i += bw + 1
  }
  // Suspension span in front of the skyline, with a lit cable and roadway.
  const start = w * .27, end = w * .59
  const wire = (u: number) => 101 + 34 * (1 - (2 * unit(u) - 1) ** 2)
  for (let n = -28; n <= 45; n++) {
    const a = start + n / 32 * (end - start), h = wire(n / 32)
    line(c, '#221244', 1.8, a, h, a + (end - start) / 32, wire((n + 1) / 32))
    line(c, '#ffdc9c', .8, a, h - 1, a + (end - start) / 32, wire((n + 1) / 32) - 1)
    line(c, '#2a1949', .8, a, h, a, 142)
  }
  for (const a of [start, end]) {
    c.fillStyle = '#180e3f'
    c.fillRect(a - 3, 96, 6, shore - 96)
    c.fillStyle = '#fb6385'
    c.fillRect(a - 2, 93, 4, 2)
  }
  c.fillStyle = '#160e42'
  c.fillRect(0, 140, w, 4)
  c.fillStyle = '#ffd284'
  for (let i = 0; i < w; i += 5) c.fillRect(i, 139, 2, 1)
  c.fillStyle = wash(c, shore, height, '#633785', '#18246d', '#0c0c3c')
  c.fillRect(0, shore, w, height - shore)
  c.save()
  c.globalAlpha = .12 + .006 * s.wetness
  c.translate(0, shore)
  c.scale(1, -.58)
  c.drawImage(c.canvas, 0, -shore, w, height)
  c.restore()
  for (let i = 0; i < 520; i++) {
    const a = w * random(i + 7)
    c.fillStyle = i % 3 ? '#14134485' : Math.abs(a - x) < 48 ? '#ffd58ebb' : '#51c6fb77'
    c.fillRect(a, shore + 46 * random(i + 285), 2 + 16 * random(i + 125), .6)
  }
}

function windsock(c: Pen, x: number, t: number, wind: number) {
  const top = 58
  c.fillStyle = '#0d0c32'
  c.fillRect(x - 2, top, 4, height)
  c.fillRect(x - 20, 185, 40, 16)
  line(c, '#ffb6b5', 1, x + 1, top, x + 1, 184)
  c.fillStyle = '#ffec91'
  ball(c, x, top - 3, 3.1)
  const direction = Math.sign(wind) || 1
  const strength = 1 - Math.exp(-Math.abs(wind) * 1.5)
  const dx = direction * strength
  const dy = Math.sqrt(1 - strength ** 2)
  const mast = x + direction * 2.7
  c.save()
  c.translate(mast, top + 3)
  c.scale(direction, 1)
  c.rotate(Math.atan2(dy, Math.abs(dx)))
  line(c, '#fff2d6', 1.5, 0, 0, 13, 10)
  line(c, '#fff2d6', 1.5, 0, 0, 13, -10)
  const wave = (n: number) => strength * n * Math.sin(n + t * 6) * .53
  for (let n = 0; n < 7; n++) {
    const px = 13 + 7.7 * n
    const y = wave(n), y1 = wave(n + 1)
    const r = 9 - n * .7
    c.fillStyle = n % 2 ? '#fff6df' : '#fb493c'
    c.beginPath()
    c.moveTo(px, y - r)
    c.lineTo(px + 7.9, y1 - r + .7)
    c.lineTo(px + 7.9, y1 + r - .7)
    c.lineTo(px, y + r)
    c.closePath()
    c.fill()
    line(c, '#160f474f', 2, px, y + r - 1, px + 8, y1 + r - 1.7)
  }
  c.restore()
}

function precipitation(c: Pen, w: number, s: Settings, t: number, motion?: ArrayLike<number>) {
  const snow = s.weather === 'Snow' || s.weather === 'Blizzard'
  const hail = s.weather === 'Hail'
  const speed = precipitationSpeed(s)
  const drift = precipitationDrift(s)
  const travel = motion?.[1] === undefined ? t * speed : motion[1] * (snow ? 1.28 : 8.7)
  const across = motion?.[0] ?? t * drift
  const count = Math.ceil(precipitationCount(s) * w / 19000)
  const scale = height / 13
  c.save()
  c.lineCap = 'round'
  c.fillStyle = hail ? '#d6eeff' : '#ffffff'
  c.strokeStyle = '#c9eeff'
  for (let i = 0; i < count; i++) {
    const seed = random(i + 7)
    const factor = .74 + .59 * seed
    const phase = unit(random(i + 5) + travel * factor / 13)
    const swirl = snow ? .68 * Math.sin(t * 1.2 + 6 * phase + seed * 10) : 0
    const x = w * unit(random(i + 98) + (across + swirl) * scale / w)
    const y = hail && phase > .83 ? 186 - 9 * Math.sin((phase - .83) * 18.48) : phase * height
    const size = (.55 + seed) * s.flakes
    c.globalAlpha = (s.weather === 'Drizzle' ? .25 : .36) + .48 * seed
    if (snow || hail) {
      if (snow && s.fluff) {
        c.globalAlpha *= .28
        ball(c, x, y, size * (1.1 + s.fluff * .015))
        c.globalAlpha *= 2.2
      }
      ball(c, x, y, size * (hail ? 1.85 : 1.24 - s.fluff * .006))
    } else {
      c.lineWidth = Math.max(.55, size * .76)
      c.beginPath()
      c.moveTo(x, y)
      const shutter = .52 + .52 * Math.min(1.4, size)
      c.lineTo(x + drift * shutter, y + factor * speed * shutter)
      c.stroke()
    }
  }
  c.restore()
}

/** All drawing units are in a 200-high illustration. The backing store
 * tracks the panel's physical pixel density, independently of scene quality. */
export class ForecastSky {
  private readonly pen: Pen | null
  private readonly land = document.createElement('canvas')
  private key = ''
  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d', { alpha: false })
  }
  draw(s: Settings, time: number, wind: number, air: AirMotion | undefined, reduced: boolean) {
    const c = this.pen, el = this.canvas
    if (!c) return
    const dpr = Math.min(2, devicePixelRatio)
    const width = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr)
    if (!width || !h) return
    const ratio = h / height, w = width / ratio
    const key = [width, h, s.sun, s.elevation, s.haze, s.wetness].join('/')
    if (key !== this.key) {
      const base = this.land.getContext('2d')
      if (!base) return
      this.key = key
      el.width = this.land.width = width
      el.height = this.land.height = h
      base.scale(ratio, ratio)
      skyline(base, w, s)
    }
    c.drawImage(this.land, 0, 0)
    const motion = reduced ? undefined : air?.uniforms(s, time, 0, 0)
    const t = reduced ? 0 : time
    c.save()
    c.scale(ratio, ratio)
    const snow = s.weather === 'Snow' || s.weather === 'Blizzard'
    const overcast = s.weather === 'Clear' ? 0 : s.rain / 100
    if (overcast) {
      c.globalAlpha = overcast
      c.fillStyle = wash(c, 0, 170, '#050d34ef', snow ? '#738fcdce' : '#273571af', '#3159b054')
      c.fillRect(0, 0, w, height)
    }
    c.globalAlpha = 1
    const drift = (motion?.[2] === undefined ? s.wind * t : motion[2] - .65 * t) * 7
    for (let i = 0; i < 32; i++) {
      const x = unit(random(i + 493) + drift * (.38 + random(i + 4)) / (w + 230)) * (w + 230) - 115
      const y = random(i + 732) * 95
      c.fillStyle = i % 4 ? '#291655' : '#ffc79f'
      c.globalAlpha = .1 + random(i + 67) * .1 + overcast * .19
      const len = 33 + 76 * random(i), r = 1 + (1 + 13 * overcast) * random(i + 816)
      c.beginPath()
      c.moveTo(x - len, y)
      c.quadraticCurveTo(x - .5 * len, y - .32 * r, x - .42 * len, y - .54 * r)
      c.quadraticCurveTo(x - .28 * len, y - .72 * r, x - .16 * len, y - .58 * r)
      c.quadraticCurveTo(x + .04 * len, y - 1.39 * r, x + .32 * len, y - .49 * r)
      c.lineTo(x + len, y)
      c.lineTo(x - .2 * len, y + 1.38)
      c.fill()
    }
    c.globalAlpha = Math.min(1, s.mist * .004 + (s.look === 'Elden Ring' ? .18 * s.veil : 0))
    c.fillStyle = wash(c, 79, 195, '#88abff00', '#cce2ffad', '#caddff00')
    c.fillRect(0, 79, w, 116)
    c.fillStyle = '#bdceff59'
    for (let i = 0; i < 17; i++) {
      c.beginPath()
      const x = (w + 220) * unit(random(i + 77) + t * s.mistDrift * (12 + random(i) * 14) / (w + 220)) - 110
      c.ellipse(x, 142 + random(i + 911) * 30, 30 + 79 * random(i + 19), 1 + random(i) * 3, 0, 0, 7)
      c.fill()
    }
    c.globalAlpha = 1
    if (s.lightning > 0) {
      // Steady symbol, never an additional flash in the device itself.
      c.globalAlpha = .4 + .006 * s.lightning
      c.strokeStyle = '#fff7da'
      c.lineWidth = 1.4 + .03 * s.lightning
      c.beginPath()
      const x = w * .59
      c.moveTo(x + 22, 0)
      c.lineTo(x - 4, 31)
      c.lineTo(x + 8, 33)
      c.lineTo(x - 30, 77)
      c.stroke()
      c.globalAlpha = 1
    }
    windsock(c, Math.max(78, w * .132), t, wind)
    if (overcast) precipitation(c, w, s, t, motion)
    c.restore()
  }
}
