import { color } from '@waterfallsim/studio/ui/pour-light'
import { pourProfile, type Pigment, type PourModel } from '@waterfallsim/studio/ui/pour-model'

type Pen = CanvasRenderingContext2D
const tau = Math.PI * 2
const floor = 239
const scale = (ml: number) => floor - .33 * ml

function sheen(c: Pen, x: number, width: number, stops: readonly (readonly [number, string])[]) {
  const gradient = c.createLinearGradient(x, 0, x + width, 0)
  for (const [offset, tint] of stops) gradient.addColorStop(offset, tint)
  return gradient
}

function oval(c: Pen, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  c.fillStyle = fill
  c.fill()
}

function rule(c: Pen, path: string, paint: string, width = 1) {
  c.lineWidth = width
  c.strokeStyle = paint
  c.stroke(new Path2D(path))
}

// The scale and the middle of the meniscus share one projected depth.
// Feed widths illustrate relative inlet areas, not discharge per second.
function inlet(c: Pen, i: number, ink: Pigment, share: number, level: number,
  profile: ReturnType<typeof pourProfile>, phase: number) {
  const x = 69 + i * 53
  const strength = Math.sqrt(share)
  const { power, spread, round, body, travel } = profile
  const width = 14.8 * strength
  c.save()
  c.translate(x, 0)
  if (share) {
    const flow = sheen(c, -width, 2 * width, [
      [0, '#bafbf9'], [.06, color(ink, .7)], [.14, color(ink, 1.72)], [.24, '#efffffbd'],
      [.29, color(ink, 1.5)], [.74, color(ink, .58)], [.91, color(ink, 1.02)], [1, '#fffc'],
    ])
    const r = Math.max(.65, width * (.4 + .43 * body + .28 * power - .32 * travel))
    const wave = Math.sin(phase * tau + i) * (1.5 - body)
    c.beginPath()
    c.moveTo(-width, 31)
    c.bezierCurveTo(-width, 47, -r + wave, 48, -r, level)
    c.lineTo(r, level)
    c.bezierCurveTo(r + wave, 55, width, 45, width, 31)
    c.closePath()
    c.fillStyle = flow
    c.fill()
    c.strokeStyle = '#ddfffdaf'
    c.lineWidth = .8
    c.stroke()
    c.save()
    c.clip()
    for (let k = 0; k < 6; k++) {
      const p = phase + k * .173 + i * .31
      const t = p - Math.floor(p)
      oval(c, r * .63 * Math.cos(5 * k), 32 + (level - 32) * t * t, .46, 2 + t * 5, '#eeffffcf')
    }
    c.restore()
    const radius = r * (1.13 + 1.21 * spread + .8 * travel)
    oval(c, 0, level, radius, 1 + 2 * round, color(ink, 1.45))
    c.strokeStyle = '#deffffb5'
    c.stroke()
  }
  c.fillStyle = sheen(c, -16, 32, [[0, '#496674'], [.15, '#cff7fa'], [.29, '#7e9da8'], [.66, '#273e51'], [.92, '#98c2c6'], [1, '#435868']])
  c.fillRect(-16, 0, 32, 32)
  c.fillStyle = '#0b1c2b'
  c.fillRect(-13, 0, 26, 23)
  c.fillStyle = color(ink, 1.6)
  c.fillRect(-13, 22, 26, 4)
  c.fillStyle = '#00101c'
  c.fillRect(-16, 28, 32, 1.2)
  c.fillStyle = share ? '#edffff' : '#99adbc'
  c.font = c.canvas.width / devicePixelRatio < 235 ? 'bold 16px system-ui' : 'bold 14px system-ui'
  c.textAlign = 'center'
  c.fillText('ABCD'.charAt(i), 0, 16)
  c.restore()
}

// Lazily allocate the outlines only in a renderer that draws this device.
let shell: Path2D | undefined
let glass: Path2D | undefined

export function pourBeaker(c: Pen, width: number, height: number, m: PourModel, phase: number, cloth?: OffscreenCanvas) {
  shell ??= new Path2D('M26 55L31 233Q31 249 49 250Q151 261 262 250Q280 249 280 233L284 66Q292 55 304 49Q287 50 275 48Q166 34 40 47Q27 48 26 55Z')
  glass ??= new Path2D('M32 56L37 232Q37 241 51 244Q155 254 259 244Q275 241 275 232L279 56Z')
  const level = scale(m.volume)
  const { ink, shares } = m
  const profile = pourProfile(m)
  c.save()
  c.setTransform(width / 310, 0, 0, height / 265, 0, 0)
  c.clearRect(0, 0, 310, 265)
  oval(c, 155, 252, 138, 12, '#000714a8')
  c.fillStyle = '#70cbdb12'
  c.fill(shell)
  c.strokeStyle = '#92ccda'
  c.lineWidth = 1.5
  c.stroke(shell)
  rule(c, 'M27 54C31 42 237 37 283 51L303 49', '#a1c2d39e', 2)
  // Smooth, darkening optical path below the surface. The local crop
  // carries the exact pigments and film controls into the bench sample.
  c.save()
  c.clip(glass)
  c.fillStyle = color(ink, 1.05)
  c.fillRect(28, level, 258, 260 - level)
  if (cloth) c.drawImage(cloth, 29, level, 258, 260 - level)
  const shade = c.createLinearGradient(0, level, 0, 250)
  shade.addColorStop(0, '#e0ffff5c')
  shade.addColorStop(.12 + .24 * profile.round, '#03294908')
  shade.addColorStop(.85, `rgb(0 7 26 / ${.13 + .6 * (1 - profile.transmission)})`)
  shade.addColorStop(1, '#8effff70')
  c.fillStyle = shade
  c.fillRect(28, level, 258, 260 - level)
  // Long streaks mark the circulating material, with denser filaments
  // for viscous samples and a wider fan at high momentum.
  c.save()
  c.globalAlpha = .48
  for (let i = 0; i < 7; i++) {
    const t = i / 7
    const wave = Math.sin(phase * tau + i * .86)
    const h = (floor - level) * (.25 + .45 * t)
    const x = 112 + 24 * wave + 72 * t
    c.beginPath()
    c.moveTo(35, level + h * (.39 + t * .43))
    c.bezierCurveTo(x, level + h * (1.12 + .3 * wave), 231, level + h * .2, 276, level + h)
    c.lineWidth = (.5 + 2 * profile.body) * (i % 3 ? 1 : 2.7)
    c.strokeStyle = i % 3 ? '#e5ffff5a' : '#07365a64'
    c.stroke()
  }
  c.restore()
  c.restore()
  const surface = sheen(c, 35, 240, [[0, '#cbffff'], [.09, color(ink, 1.82)], [.6, color(ink, 1.13)], [1, '#d5ffff']])
  oval(c, 155, level, 119, 6.4 + 4 * profile.round, surface)
  if (cloth) {
    c.save()
    c.clip()
    c.globalAlpha = .66
    c.drawImage(cloth, 35, level - 10, 240, 20)
    c.restore()
  }
  c.strokeStyle = '#e5ffffc7'
  c.lineWidth = 1
  c.stroke()
  for (const [i, pigment] of [m.a, m.b, m.c, m.d].entries()) {
    inlet(c, i, pigment, shares[i] ?? 0, level, profile, phase)
  }

  c.fillStyle = sheen(c, 28, 256, [
    [0, '#eaffffbc'], [.016, '#1d3b4f69'], [.058, '#ccf5ff69'], [.088, '#b5f8ff08'],
    [.19, '#09213830'], [.53, '#9bffff0b'], [.66 + .15 * profile.bend, '#d7fbff33'],
    [.76 + .15 * profile.bend, '#b3f7ff06'], [.905, '#08203652'], [.94, '#cbffff5e'],
    [.98, '#cdeaff0d'], [1, '#efffff9c'],
  ])
  c.fill(shell)
  c.strokeStyle = '#ccffff57'
  c.lineWidth = 1
  c.stroke(glass)
  rule(c, 'M37 68L40 197M40 203L41 219M271 70L269 144', '#f5ffff9c', 2.4)
  rule(c, 'M43 69L45 146M270 155L268 211M50 249Q147 261 262 249', '#fff9', 1.2)
  rule(c, 'M26 54Q22 62 148 64Q258 65 288 58L303 49', '#15304a9c', 4.5)
  rule(c, 'M26 53Q22 61 148 63Q258 64 288 57L303 48', '#dfffffe8', 2)
  rule(c, 'M47 59Q98 63 125 62', '#fff', 3)
  const narrow = width / devicePixelRatio < 235
  c.font = narrow ? 'bold 14px ui-monospace, monospace' : 'bold 12px ui-monospace, monospace'
  c.textAlign = 'right'
  c.lineJoin = 'round'
  // Etched 20 mL divisions, with a high-contrast underprint for pale liquids.
  for (let i = 0; i <= 25; i++) {
    const y = scale(i * 20)
    const major = i % 5 === 0
    c.fillStyle = '#062039ce'
    c.fillRect(79, y - 1.5, major ? 27 : 11, 3)
    c.fillStyle = '#efffff'
    c.fillRect(80, y - .65, major ? 25 : 9, 1.3)
    if (major) {
      c.lineWidth = 3
      c.strokeStyle = '#061927d9'
      c.strokeText(String(i * 20), 74, y + 4)
      c.fillText(String(i * 20), 74, y + 4)
    }
  }
  c.textAlign = 'left'
  c.strokeText('mL', 110, scale(500) + 4)
  c.fillText('mL', 110, scale(500) + 4)
  c.restore()
}
