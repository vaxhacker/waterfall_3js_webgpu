import { rippleHeight, type TensionSample, wallCurve } from '@waterfallsim/studio/ui/tension-model'

type Pen = CanvasRenderingContext2D

/** The tip and the divisions share the magnification of the liquid. */
export function paintTube(pen: Pen, x: number, lip: number, radius: number, scale: number, w: number, line: number) {
  const steel = (r: number, y: number, height: number) => {
    const band = pen.createLinearGradient(x - r, 0, x + r, 0)
    for (const [at, color] of [
      [0, '#102530'], [.05, '#93c8d3'], [.08, '#3b5961'], [.15, '#82969a'], [.24, '#fffbe9'],
      [.3, '#b5cecc'], [.45, '#63838e'], [.58, '#142b36'], [.77, '#081a26'], [.86, '#58b4b6'],
      [.88, '#d0fff8'], [.94, '#1e5259'], [1, '#8dbec4'],
    ] as const) band.addColorStop(at, color)
    pen.fillStyle = band
    pen.fillRect(x - r, y, 2 * r, height)
    pen.fillStyle = '#122733b0'
    pen.fillRect(x - r, y, 2 * r, Math.min(5, height / 3))
    pen.fillStyle = '#defbffb3'
    pen.fillRect(x - r, y + height - 1, 2 * r, 1)
  }
  steel(radius, 0, lip)
  steel(radius * 1.22, -.08 * lip, .55 * lip)
  steel(radius * 1.33, .33 * lip, .1 * lip)
  steel(radius * 1.07, .89 * lip, .11 * lip)
  pen.fillStyle = '#0a1b28'
  pen.beginPath()
  pen.ellipse(x, lip, radius, Math.max(.5, .048 * radius), 0, 0, 2 * Math.PI)
  pen.fill()

  const mm = scale / 1000, step = mm < 6 ? 10 : mm < 18 ? 5 : 1
  const dx = .067 * w
  pen.font = '11px ui-monospace, monospace'
  pen.fillStyle = '#c8e9ec'
  pen.fillText('mm', dx, lip - 12)
  for (let j = 0; j * mm * step / 5 < line - lip - 18; j++) {
    const y = lip + j * mm * step / 5
    pen.fillStyle = j % 5 ? '#bef9ff6b' : '#d6f6f6'
    pen.fillRect(dx, y, j % 5 ? 5 : 13, 1)
    if (j % 5 === 0) pen.fillText(String(j / 5 * step), dx + 19, y + 4)
  }
}

/** A side view. Both walls have the same signed rise, which falls off over
 * one capillary length. Only the centre receives the drop's impulse. */
export function paintBath(pen: Pen, s: TensionSample, w: number, h: number, line: number, scale: number,
  time: number, reflection: HTMLCanvasElement) {
  const wall = wallCurve(s)
  // Fit a very tall meniscus without changing its angle at contact.
  const zoom = s.rise ? Math.min(scale, (s.rise > 0 ? .25 : .12) * h / Math.abs(s.rise)) : scale
  const rise = s.rise * zoom
  const wave = time < 0 ? 0 : Math.max(0, Math.min(1, time * 240, (.14 - time) * 24))
  const pulse = time < 0 ? 0 : Math.min(1, time * 150) * Math.exp(-time * 48)
  const surface = new Path2D()
  const cx = w * .5
  const side = Math.ceil(cx + wall.extra * zoom)
  for (let i = -side; i <= side; i++) {
    const { distance, fraction } = wall.at((side - Math.abs(i)) / zoom)
    const fromCentre = Math.max(0, cx - distance * zoom)
    const d = fromCentre / scale
    // Join the tails with a horizontal tangent under the tube. The taper
    // leaves both the tangent and curvature unchanged at the glass.
    const t = fromCentre / cx
    const edge = fraction * t * t * (6 - 8 * t + 3 * t * t)
    const swell = wave * rippleHeight(s, d, time)
    const hit = pulse * s.radius * Math.cos(165 * time) * Math.exp(-((d / s.radius) ** 2))
    const y = line - rise * edge - (1 - edge) * Math.min(.12 * h, Math.max(-.12 * h, (swell - hit) * scale))
    surface.lineTo(cx + Math.sign(i) * fromCentre, y)
  }
  const bath = new Path2D(surface)
  bath.lineTo(w, h)
  bath.lineTo(0, h)
  bath.closePath()
  pen.save()
  pen.clip(bath)
  const depth = pen.createLinearGradient(0, line - .07 * h, 0, h)
  depth.addColorStop(0, '#7ae3db')
  depth.addColorStop(.23, '#1a858f')
  depth.addColorStop(.37, '#09505d')
  depth.addColorStop(.66, '#053040')
  depth.addColorStop(1, '#031722')
  pen.fillStyle = depth
  pen.fillRect(0, 0, w, h)

  // Break the inverted reflection into sliding horizontal strips.
  pen.save()
  pen.translate(0, line)
  pen.scale(1, -1)
  pen.globalAlpha = .3
  for (let y = 0; y < .18 * h; y += 2) {
    const bend = Math.sin(y * .92 + wave * time * 35) + 1.6 * Math.sin(y * .37 + wave * time * 51)
    pen.drawImage(reflection, 0, reflection.height * (.61 - y / h * 2.6), reflection.width, 2.6 * reflection.height / h,
      bend * (1 + y * .11), -y - 2, w, 2)
  }
  pen.restore()
  const glint = pen.createRadialGradient(.7 * w, line, 0, .7 * w, line, .33 * w)
  glint.addColorStop(0, '#71f7f24a')
  glint.addColorStop(1, '#12607000')
  pen.fillStyle = glint
  pen.fillRect(0, 0, w, h)
  // A few trapped bubbles catch the strip light under the surface.
  for (let i = 1; i < 54; i++) {
    const x = (i * 1.618034 % 1) * w
    const y = line + (.02 + .27 * (i * .173 % 1) ** 2) * h
    const r = .5 + 2.8 * (i * .327 % 1) ** 7
    pen.beginPath()
    pen.arc(x, y, r, 0, 2 * Math.PI)
    pen.fillStyle = '#041b2633'
    pen.fill()
    pen.lineWidth = .7
    pen.strokeStyle = '#c0fbfa5c'
    pen.stroke()
    pen.fillStyle = '#bcfffcb0'
    pen.fillRect(x - .45 * r, y - .6 * r, 1, 1)
  }
  pen.restore()
  pen.save()
  pen.lineCap = 'round'
  for (const [y, width, color] of [[2, 8, '#1a424a72'], [2.5, 2.7, '#207078'], [1.2, 1, '#83ebea'],
    [.1, 1.4, '#f2fff8'], [5, .8, '#bcfff9a0']] as const) {
    pen.translate(0, y)
    pen.strokeStyle = color
    pen.lineWidth = width
    pen.stroke(surface)
    pen.translate(0, -y)
  }
  pen.restore()
}
