import type { BeamMeter } from '../sim/beam-meter'
import type { Lamp } from '../sim/light-edit'
import type { Settings } from '../sim/settings'

export function swatch(rgb: readonly number[]) {
  const gain = Math.max(.01, ...rgb)
  return `rgb(${rgb.map(v => Math.round(255 * Math.sqrt(v / gain))).join(' ')})`
}

// A wiring diagram of the light paths. Source plugs occupy fixed positions,
// the other ends move to the brightest sampled part of the water.
export function diagram(canvas: HTMLCanvasElement, frame: BeamMeter, s: Settings, id: Lamp) {
  const c = canvas.getContext('2d')
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!c || !w || !h) return
  const dpi = Math.max(1, Math.min(devicePixelRatio, 3))
  if (canvas.width !== Math.round(w * dpi)) canvas.width = Math.round(w * dpi)
  if (canvas.height !== Math.round(h * dpi)) canvas.height = Math.round(h * dpi)
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  const cx = w / 2, lip = h * .33, floor = h * .84
  const span = Math.min(cx * .34, h * .52)
  const tau = Math.PI * 2
  const line = (x: number, y: number, tx: number, ty: number, color: string) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(tx, ty)
    c.strokeStyle = color
    c.stroke()
  }
  const dot = (x: number, y: number, r: number, color: string) => {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  const glow = (x: number, y: number, r: number, color: string, gain: number) => {
    if (!gain) return
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    c.globalAlpha = Math.min(1, gain)
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
    c.globalAlpha = 1
  }
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#060b18'
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  c.lineWidth = 1
  for (let i = 1; i < 7; i++) {
    const y = floor - h * .1 + h * .26 * (i / 6) ** 2
    line(0, y, w, y, '#407ab63b')
  }
  for (let i = -10; i <= 10; i++) line(cx + i * w / 30, floor - h * .1, cx + i * w / 15, h, '#6a96dc26')
  for (let i = 0; i < 103; i++) {
    const x = (i * 57.7 + 29.1) % w, y = (i * 14.1 + 3.71 * i * i) % (floor * .9)
    dot(x, y, i % 4 ? .56 : 1, '#aed2ff43')
  }
  c.setLineDash([3, 6])
  c.beginPath()
  c.ellipse(cx, floor, w * .47, floor * .95, 0, Math.PI, tau)
  c.strokeStyle = '#87aee677'
  c.stroke()
  c.setLineDash([])
  glow(cx, lip, span * 1.25, '#334f91', .23)
  glow(cx - span * .93, lip, span * .86, '#6d63ff', .17)
  const bodies = [
    { color: '#ffbb60', altitude: frame.star.altitude, level: frame.solar, gain: s.shafts * frame.solar / 100 },
    { color: '#79baff', altitude: frame.moon.altitude, level: frame.moon.radius ? frame.bounce : 0, gain: frame.beams },
  ]
  for (const [i, body] of bodies.entries()) {
    const angle = Math.max(0, body.altitude) / 90 * .77 + .36
    const x = cx + (i ? 1 : -1) * w * .47 * Math.cos(angle)
    const y = floor * (1 - .95 * Math.sin(angle))
    const active = body.level > 0 && body.altitude > 0
    if (active) {
      const r = Math.min(1, Math.sqrt(body.gain))
      glow(x, y, h * .58, body.color, .28 + .16 * r)
      for (let j = 0; j < 15; j++) {
        const end = cx + (j - 7) * span / 4.8
        c.lineWidth = 1 + j % 3 * 3
        c.globalAlpha = r * (.034 + .06 * (j % 3 === 0 ? 1 : 0))
        line(x, y, end, floor, body.color)
      }
      c.globalAlpha = 1
      c.lineWidth = 1
      glow(x, y, 21, body.color, .9)
    }
    if (!i) for (let j = 0; j < 12; j++) {
      const u = Math.cos(tau * j / 12), v = Math.sin(tau * j / 12)
      line(x + 10 * u, y + 10 * v, x + 14 * u, y + 14 * v, active ? '#ffe5ae' : '#866f58')
    }
    dot(x, y, 7, active ? '#fff8df' : '#557090')
    if (i) {
      c.globalCompositeOperation = 'source-over'
      c.beginPath()
      c.arc(x, y, 7, Math.PI / 2, 1.5 * Math.PI)
      const phase = frame.moon.radius ? frame.moon.phase : 0
      c.ellipse(x, y, Math.abs(7 - 14 * phase), 7, 0, -Math.PI / 2, Math.PI / 2, phase > .5)
      c.fillStyle = '#0e1830'
      c.fill()
      c.globalCompositeOperation = 'lighter'
    }
  }
  const flux = frame.lights.reduce((sum, lamp) => sum + lamp.peak, 0)
  glow(cx, floor, span * 1.65, '#138dfa', .34 + Math.min(.22, flux * s.lampMist * .2))
  for (const [i, lamp] of frame.lights.entries()) {
    const color = swatch(lamp.color), selected = lamp.id === id
    const x = i === 2 ? cx : i ? w * .92 : w * .08
    const y = i === 2 ? lip * .46 : h * .61
    const tx = cx + (lamp.peak ? lamp.x * span * (.85 - lamp.t * .21) : (i === 2 ? 0 : i ? 1 : -1) * span)
    const ty = i === 2 && !lamp.peak ? lip : lip + lamp.t * (floor - lip)
    const gain = lamp.peak / (.35 + lamp.peak)
    const air = Math.min(1, Math.sqrt(s.lampMist * lamp.power / 40))
    const gradient = c.createLinearGradient(x, y, tx, ty)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, 'transparent')
    const width = 8 + 28 * Math.sin(Math.min(90, s[`${lamp.id}Cone`]) * Math.PI / 180)
    const angle = Math.atan2(ty - y, tx - x)
    const ux = Math.sin(angle) * width, uy = -Math.cos(angle) * width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(tx + ux, ty + uy)
    c.lineTo(tx - ux, ty - uy)
    c.fillStyle = gradient
    c.globalAlpha = .07 + .36 * air + gain * .32
    c.fill()
    c.globalAlpha = lamp.peak ? .82 : selected ? .65 : .36
    if (!lamp.peak) c.setLineDash([3, 3])
    line(x, y, tx, ty, color)
    c.setLineDash([])
    c.globalAlpha = 1
    glow(tx, ty, span * .72, color, gain * .64)
    glow(x, y, 28, color, lamp.power ? .66 : .08)
    glow(x, y, span * 1.6, color, air * .19)
    c.globalCompositeOperation = 'source-over'
    dot(x, y, selected ? 13 : 10, selected ? '#ffffff' : '#50637b')
    dot(x, y, selected ? 11 : 9, lamp.power ? color : '#172034')
    c.font = 'bold 12px system-ui'
    c.textAlign = 'center'
    c.fillStyle = lamp.power ? '#0a1020' : color
    c.fillText(lamp.id.charAt(0).toUpperCase(), x, y + 4)
    c.globalCompositeOperation = 'lighter'
  }
  // Cross-section of the mean curtain. Display-compress each primary
  // independently so colored beams remain distinct at high power.
  const rise = (n: number) => Math.round(215 * Math.sqrt(n / (.7 + n)))
  c.lineWidth = 1
  for (let k = 0; k < 3; k++) {
    c.beginPath()
    c.ellipse(cx, floor, span * (1.12 + k * .39), 5 + k * 3, 0, 0, tau)
    c.strokeStyle = ['#92faff9c', '#84bdff5a', '#95afff3b'][k] ?? 'transparent'
    c.stroke()
  }
  for (const [i, lane] of frame.lanes.entries()) {
    const grad = c.createLinearGradient(cx, lip, cx, floor)
    for (const [j, pixel] of lane.entries()) {
      const f = .57 + s.ambient * .23 + Math.min(1, frame.solar) * .2
      const light = (n: number) => rise(n * (1 + s.sheetBeam * .22))
      grad.addColorStop((j / 6) ** 2, `rgb(${34 * f + light(pixel[0])} ${118 * f + light(pixel[1])} ${181 * f + light(pixel[2])})`)
    }
    for (let k = 0; k < 5; k++) {
      const u = (i - 5) / 5 + (k - 1.5) * .047
      const x = cx + u * span
      const tx = cx + (.65 * u + .08 * Math.sin(i * 2.275)) * span
      c.lineWidth = k ? 1 : span * .185
      c.globalAlpha = [s.flow || s.freeze ? .36 : .07, .82, .46, .23, .13][k] ?? 0
      c.beginPath()
      c.moveTo(x, lip)
      c.bezierCurveTo(x, lip + 14, tx, floor - 32, tx + k, floor)
      c.strokeStyle = grad
      c.stroke()
    }
  }
  c.lineWidth = 1
  c.globalAlpha = 1
  line(cx - span, lip, cx + span, lip, '#ccefff')
  for (const edge of [-1, 1]) {
    const x = cx + edge * span
    line(x, lip, x + 14 * edge, lip - 5, '#8adfff7c')
    line(x + 14 * edge, lip - 5, x + 42 * edge, lip - 5, '#8adfff55')
    glow(x, lip, 10, '#96dfff', .45)
  }
  for (let i = 0; i < 80; i++) {
    const u = Math.sin(i * 17.125)
    dot(cx + u * span, floor + 4 * Math.cos(i) - i % 8, .4 + i % 3 * .4, '#bcedff82')
  }
}
