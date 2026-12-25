import type { Settings } from '../../../simulation/settings/settings'

type Pen = CanvasRenderingContext2D
type Material = Settings['ball']

const fills = {
  Cork: '#c58e5c',
  Rubber: '#e56965',
  Steel: '#e9f6ff',
  'Beach ball': '#ffd961',
  Wood: '#ac6345',
  'Tennis ball': '#d6ed52',
  Basketball: '#f08742',
  Ball: '#ae9dfd',
} as const

function disc(c: Pen, x: number, y: number, r: number, fill: string) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.fill()
}

/** Catalog swatches are drawn in a unit square so size follows the radius
 * control on desktop, touch screens and the high-DPI canvas. */
export function dropSwatch(c: Pen, x: number, y: number, radius: number, material: Material) {
  c.save()
  c.translate(x, y)
  c.scale(radius, radius)
  c.rotate(-0.16)
  if (material in fills) sphere(c, material as keyof typeof fills)
  else if (material === 'Rubber duck') {
    c.fillStyle = '#ff962d'
    c.fill(new Path2D('M-.56-.65L-1.35-.63Q-1.22-.34-.8-.31Z'))
    c.fillStyle = '#ffcd43'
    c.fill(new Path2D('M-.8-.02C-1.3.13-1.22.95-.42.97C.48 1.1 1 .74 1.21-.26C.46.25.21-.19-.8-.02'))
    disc(c, -0.48, -0.48, 0.57, '#ffdf56')
    disc(c, -0.7, -0.6, 0.104, '#372838')
    disc(c, -0.735, -0.63, 0.035, '#fff')
    c.fillStyle = '#ffec94'
    c.fill(new Path2D('M.84.29C.17 1.21-.69.32-.07.22Q.46.41.84.29Z'))
  } else if (material === 'Oil drum') {
    c.fillStyle = '#265c7e'
    c.fillRect(-0.84, -0.9, 1.68, 1.8)
    c.fillStyle = '#ec8f44'
    c.fillRect(-0.84, -0.4, 1.68, 0.8)
    for (const y of [-1, -0.5, 0.36, 0.84]) {
      c.fillStyle = '#9cd6ec'
      c.fillRect(-0.9, y, 1.8, 0.06)
      c.fillStyle = '#193753'
      c.fillRect(-0.9, y + 0.06, 1.8, 0.08)
    }
    c.fillStyle = '#fff'
    c.fill(new Path2D('M0-.32Q.55.3 0 .27Q-.55.3 0-.32Z'))
  } else {
    const door = material === 'Door'
    const r = door ? 0.56 : 0.93
    c.fillStyle = '#764224'
    c.strokeStyle = '#ffc987'
    c.lineWidth = 0.1
    c.fillRect(-r, -1, 2 * r, 2)
    c.strokeRect(-r, -1, 2 * r, 2)
    if (door) {
      c.lineWidth = 0.06
      c.strokeRect(-0.39, -0.82, 0.78, 0.8)
      c.strokeRect(-0.39, 0.15, 0.78, 0.68)
      disc(c, 0.32, 0, 0.115, '#ffdd80')
    } else {
      c.beginPath()
      for (const i of [-1, 1]) {
        c.moveTo(-r, -i)
        c.lineTo(r, i)
      }
      c.stroke()
    }
  }
  c.restore()
}

function sphere(c: Pen, material: keyof typeof fills) {
  disc(c, 0, 0, 1, fills[material])
  c.clip()
  c.lineWidth = 0.085
  if (material === 'Cork') {
    for (let i = 0; i < 142; ++i) {
      disc(
        c,
        Math.sin(i * 5.93),
        Math.cos(i * 12.35),
        0.014 + (i % 7) * 0.009,
        i % 2 ? '#583120aa' : '#ffcf9677',
      )
    }
  } else if (material === 'Wood') {
    c.strokeStyle = '#6b371ce3'
    for (let i = -1; i < 1.2; i += 0.19) {
      c.beginPath()
      c.moveTo(-1, i)
      c.bezierCurveTo(-0.2, i - 0.45, -0.4, i + 0.4, 1, i)
      c.stroke()
    }
  } else if (material === 'Steel') {
    const mirror = c.createLinearGradient(0, -1, 0, 1)
    for (const [offset, color] of [
      [0, '#efffff'],
      [0.3, '#9cbae6'],
      [0.43, '#fff'],
      [0.48, '#082142'],
      [0.9, '#a4c2d6'],
      [1, '#ebfaff'],
    ] as const)
      mirror.addColorStop(offset, color)
    c.fillStyle = mirror
    c.fillRect(-1, -1, 2, 2)
  } else if (material === 'Beach ball') {
    for (const [i, color] of ['#e34253', '#fff', '#4fb3ff', '#fff', '#ffdb32', '#fff'].entries()) {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(-0.1, -0.2)
      c.arc(-0.1, -0.2, 2, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3)
      c.fill()
    }
    disc(c, -0.1, -0.2, 0.16, '#fff')
  } else if (material === 'Basketball' || material === 'Tennis ball') {
    c.strokeStyle = material === 'Basketball' ? '#52211e' : '#fff'
    c.stroke(new Path2D('M-.7-1Q.02 0-.7 1M.7-1Q-.02 0 .7 1'))
    if (material === 'Basketball') c.stroke(new Path2D('M-1 0H1M0-1V1'))
  }
  const shade = c.createRadialGradient(-0.4, -0.42, 0.02, 0, 0, 1)
  shade.addColorStop(0, '#fff9')
  shade.addColorStop(0.36, '#fff0')
  shade.addColorStop(0.65, '#13102917')
  shade.addColorStop(0.94, '#100e2bb0')
  shade.addColorStop(1, '#ffffffe0')
  c.fillStyle = shade
  c.fillRect(-1, -1, 2, 2)
}
