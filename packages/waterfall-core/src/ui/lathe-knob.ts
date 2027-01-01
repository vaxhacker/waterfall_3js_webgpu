import type { PaintFace } from '@waterfallsim/studio/ui/setting-face'

type Pen = CanvasRenderingContext2D
export interface KnobColors { lit: string; scale: string; glow: string }
const mint: KnobColors = { lit: '#98ffea', scale: '#8d9aa2', glow: '#58ffcc' }
const turn = 2 * Math.PI, sweep = 1.5 * Math.PI

function ramp(pen: Pen, r: number, colors: readonly string[]) {
  const fill = pen.createLinearGradient(-r * .4, -r, r * .4, r)
  colors.forEach((color, i) => { fill.addColorStop(i / (colors.length - 1), color) })
  return fill
}
function disc(pen: Pen, r: number, fill: string | CanvasGradient) {
  pen.beginPath()
  pen.arc(0, 0, r, 0, turn)
  pen.fillStyle = fill
  pen.fill()
}
function ray(pen: Pen, angle: number, from: number, to: number, color: string, width: number) {
  pen.beginPath()
  pen.moveTo(Math.sin(angle) * from, -Math.cos(angle) * from)
  pen.lineTo(Math.sin(angle) * to, -Math.cos(angle) * to)
  pen.strokeStyle = color
  pen.lineWidth = width
  pen.stroke()
}

/** The metal of a knob is the same for every value, so each size is turned
 * once and kept. */
const turned = new Map<string, HTMLCanvasElement>()
function body(width: number, density: number) {
  const key = `${width} ${density}`
  const found = turned.get(key)
  if (found) return found
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.round(width * density)
  const pen = canvas.getContext('2d')!, r = width * .339
  pen.scale(density, density)
  pen.translate(width / 2, width / 2)
  pen.lineCap = 'round'
  disc(pen, r * 1.108, ramp(pen, r, ['#98a4ac', '#4a565f', '#1a242e', '#7e8993']))
  disc(pen, r * 1.073, '#10171e')
  pen.shadowColor = '#02060ae6'
  pen.shadowBlur = width * .098 * density
  pen.shadowOffsetX = width * .041 * density
  pen.shadowOffsetY = width * .087 * density
  disc(pen, r, '#15191c')
  pen.shadowColor = 'transparent'
  for (let i = 0; i < 108; i++) {
    const angle = i * turn / 108, light = Math.round(43 + 24 * Math.cos(angle + .68) + 7 * Math.sin(3 * angle))
    ray(pen, angle, r * .85, r * .98, `rgb(${light} ${light + 6} ${light + 10})`, r * .026)
  }
  pen.translate(-.6, -1)
  disc(pen, r * .926, ramp(pen, r, ['#dbdfe1', '#89939c', '#303944', '#060c10', '#545f66']))
  disc(pen, r * .866, '#161b21')
  disc(pen, r * .818, ramp(pen, r, ['#5d6871', '#313c46']))
  const strokes = Math.round(7 * r)
  for (let i = 0; i < strokes; i++) {
    const angle = i * turn / strokes
    const light = Math.round(59 + 14 * Math.cos(angle + .75) + 13 * Math.cos(2 * angle + .92) +
      10 * Math.cos(4 * angle + 3.4) + 6 * Math.sin(6 * angle) + 1.2 * Math.cos(34.7 * angle))
    ray(pen, angle, r * .022, r * .797, `rgb(${light} ${light + 10} ${light + 20} / .67)`, r * .034)
  }
  pen.strokeStyle = '#010a112e'
  pen.lineWidth = .4
  for (let i = 3; i < r * .82; i += 1.39) {
    pen.beginPath()
    pen.arc(0, 0, i, 0, turn)
    pen.stroke()
  }
  if (turned.size > 12) turned.clear()
  turned.set(key, canvas)
  return canvas
}

/** A knob turned on a lathe, with a lit scale and pointer. */
export function latheKnob(colors: KnobColors = mint): PaintFace {
  return (pen, { width, share }) => {
    const r = width * .339, steps = width > 72 ? 32 : 24
    pen.save()
    pen.translate(width / 2, width / 2)
    pen.lineCap = 'round'
    for (let i = 0; i <= steps; i++) {
      ray(pen, (i / steps - .5) * sweep, width * .44, width * (i % (steps / 8) ? .468 : .493),
        i / steps <= share ? colors.lit : colors.scale, width > 120 ? 1.6 : 1.1)
    }
    const track = (to: number, color: string, line: number) => {
      pen.beginPath()
      pen.arc(0, 0, width * .407, -1.25 * Math.PI, -1.25 * Math.PI + to * sweep)
      pen.strokeStyle = color
      pen.lineWidth = line
      pen.stroke()
    }
    track(1, '#142028', width * .044)
    pen.shadowBlur = 6
    pen.shadowColor = colors.glow
    if (share > 0) track(share, colors.lit, width * .022)
    pen.restore()
    pen.drawImage(body(width, pen.getTransform().a), 0, 0, width, width)
    pen.save()
    pen.translate(width / 2 - .6, width / 2 - 1.2)
    pen.lineCap = 'round'
    const angle = (share - .5) * sweep
    ray(pen, angle, r * .4, r * .89, '#0a1819', width * .062)
    pen.shadowBlur = 6
    pen.shadowColor = colors.glow
    ray(pen, angle, r * .42, r * .91, colors.lit, width * .027)
    pen.restore()
  }
}
