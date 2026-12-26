import { pinColumns, pinX, pinY } from '../../../simulation/instruments/rainmaker/rainmaker-bed'

type Ink = CanvasRenderingContext2D
function circle(c: Ink, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fill()
}

function wash(c: Ink, top: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom)
  for (const [i, color] of colors.entries()) g.addColorStop(i / (colors.length - 1), color)
  return g
}

// Printed in layers behind the chamber. Nothing in this plate animates.
function valley(c: Ink, w: number, h: number) {
  c.fillStyle = wash(c, 0, h, '#051b22', '#1b4949', '#deae69', '#54837b', '#091c20')
  c.fillRect(0, 0, w, h)
  const sun = Math.min(h * 0.088, w * 0.045)
  const x = w / 2, y = h * 0.188
  const halo = c.createRadialGradient(x, y, sun * 0.65, x, y, sun * 6)
  halo.addColorStop(0, '#ffe9a95e')
  halo.addColorStop(1, '#f7b65c00')
  c.fillStyle = halo
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffdf9b'
  circle(c, x, y, sun)
  c.strokeStyle = '#ffe0a477'
  c.lineWidth = 0.7
  for (const r of [1.25, 1.42, 2.8]) {
    c.beginPath()
    c.arc(x, y, r * sun, 0, Math.PI * 2)
    c.stroke()
  }
  c.fillStyle = '#ffefcd99'
  for (let i = 1; i < 90; i++)
    circle(c, w * Math.abs(Math.sin(i * 0.31476)), h * ((i * 0.34) % 0.29), (i % 4 + 1) * 0.22)

  c.save()
  c.scale(w / 860, h / 260)
  function ridge(color: string, edge: string) {
    c.fillStyle = color
    c.fill(new Path2D(`M0 260V${edge} V260 Z`))
  }
  ridge('#47706b', '72L220 21L265 44L291 40L340 72L365 59L405 92L457 67L472 71L526 41L575 61L622 17L757 69L860 50')
  ridge('#29534f', '46L144 16L200 62L252 48L301 78L355 82L450 146L627 49L667 56L710 31L783 54L860 11')
  ridge('#153c3a', '4L80 22L93 18L137 59L171 58L220 78L250 200H609L640 96L666 81L698 76L757 28L798 38L860 10')
  // Steep fluted walls and overlapping sheets catch the rising sun.
  const curtain = (x: number, y: number, wide: number) => {
    c.save()
    c.translate(x, y)
    c.scale(wide / 48, (210 - y) / 150)
    c.fillStyle = '#143b39'
    c.fill(new Path2D('M-32 150V23L-15 7L-6 0H50L58 22L84 116V150Z'))
    c.fillStyle = wash(c, 0, 150, '#a1bda4', '#537f76', '#5ba09c', '#fdedba')
    c.fill(new Path2D('M0 0H49Q45 44 51 75T66 149H-15Q5 88 0 0'))
    c.strokeStyle = '#e1fff1aa'
    c.lineWidth = 1.3
    c.stroke(new Path2D('M-6 0H54M2 3Q6 75 0 112M10 43Q12 105 6 138M19 3Q20 32 18 53M30 3L34 135M44 13Q42 81 53 129'))
    c.fillStyle = '#19443c88'
    c.fill(new Path2D('M5 2H12L7 55M23 2H28L26 103M45 38Q49 106 55 135L45 102Z'))
    c.fillStyle = '#e1efc4c0'
    c.fill(new Path2D('M-34 150Q-25 141 -14 144Q-12 133 2 141Q16 130 22 139Q37 124 47 140Q67 132 71 144Q82 136 96 150Z'))
    c.restore()
  }
  curtain(144, 59, 57)
  curtain(211, 78, 18)
  curtain(636, 94, 23)
  curtain(676, 81, 33)
  curtain(752, 40, 18)
  c.fillStyle = wash(c, 158, 245, '#afcdb800', '#e4d2a58a', '#183739')
  c.fillRect(0, 158, 860, 95)
  c.fillStyle = wash(c, 210, 260, '#498782', '#0b3838', '#051b20')
  c.fillRect(0, 210, 860, 50)
  for (let i = 0; i < 85; i++) {
    c.fillStyle = i % 3 ? '#f7d79599' : '#ffefcdaa'
    c.fillRect(427 + 68 * Math.sin(i * 19.4) * Math.sin(i * 4.9), 210.4 + i * 0.52, 3 + i % 17, 0.8)
  }
  ridge('#0b2627', '32L40 67L59 64L99 118L124 202L212 214L339 223L287 229L373 260H539L473 234L667 211L723 196L790 58L860 32')
  ridge('#061c1e', '87L45 160L68 183L189 231L288 236L331 260H535L579 237L675 237L774 196L797 138L860 77')
  c.restore()
  // Two calibrated arcs meet the end stops at ±12 degrees.
  c.save()
  c.translate(x, h / 2)
  for (const side of [-1, 1]) {
    for (let a = -12; a <= 12; a += w < 480 ? 2 : 1) {
      c.save()
      c.rotate(a * Math.PI / 180)
      c.fillStyle = a % 6 ? '#fff0c37a' : '#ffdda2'
      c.fillRect(w * 0.457 * side, -0.7, w * (a % 6 ? 0.009 : 0.019) * side, 1.4)
      c.restore()
    }
  }
  c.restore()
}

function tube(c: Ink, length: number, height: number) {
  const top = -height / 2, bottom = height / 2, end = length / 2
  const brass = wash(c, top, bottom, '#53301e', '#edbb70', '#fff1b7', '#af7539', '#643921', '#d79e59', '#311d16')
  c.save()
  c.shadowColor = '#03100ff2'
  c.shadowBlur = 9
  c.shadowOffsetY = 6
  c.fillStyle = wash(c, top, bottom, '#2d1410', '#c57439', '#6b2b17', '#461f12', '#ac6131', '#2d160d')
  c.beginPath()
  c.roundRect(-end, top, length, height, height * 0.15)
  c.fill()
  c.restore()
  c.fillStyle = brass
  const edge = length * 0.426
  const bed = height * 0.72
  c.fillRect(-edge, -bed / 2 - 1.6, edge * 2, bed + 3.2)
  c.fillStyle = wash(c, -bed / 2, bed / 2, '#040f11', '#214442', '#0a2328', '#061718', '#143734')
  c.fillRect(-edge, -bed / 2, edge * 2, bed)
  for (let col = 0; col < pinColumns; col++) {
    const x = (pinX(col) * 2 - 1) * edge
    for (let row = col % 2 ? 0 : 1; row <= 8; row += 2) {
      const y = bed * (pinY(row) - 0.5)
      const r = Math.min(length / 250, bed * 0.045)
      c.fillStyle = '#010808a8'
      circle(c, x, y + 0.7 * r, r * 1.2)
      c.fillStyle = '#cf8b45'
      circle(c, x, y, r)
      c.fillStyle = '#fff1b7'
      circle(c, x - r / 4, y - r / 3, r * 0.58)
    }
  }
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.translate(edge, 0)
    const cap = end - edge
    c.fillStyle = wash(c, top, bottom, '#031918', '#499991', '#15625d', '#092e31', '#14423f', '#031617')
    c.fillRect(0, top, cap * 0.75, height)
    c.strokeStyle = '#fff3c4dc'
    c.lineWidth = Math.max(0.8, height * 0.019)
    for (const scale of [0.36, 0.19]) {
      c.beginPath()
      c.moveTo(cap * 0.4, -scale * height)
      c.lineTo(cap * (0.4 + scale * 0.59), 0)
      c.lineTo(cap * 0.4, scale * height)
      c.lineTo(cap * (0.4 - scale * 0.59), 0)
      c.closePath()
      c.stroke()
    }
    c.fillStyle = brass
    for (const u of [0, 0.13, 0.65, 0.73, 0.86])
      c.fillRect(u * cap, top - 0.5, (u === 0 || u === 0.73 ? 0.11 : 0.039) * cap, height + 1)
    c.restore()
  }
}

/** Redraw just the floating tube on each frame. Keep the detailed casing
 * and the landscape cached at display resolution, even during a gesture. */
export class RainGlass {
  private readonly shell = document.createElement('canvas')
  private length = 0
  private height = 0
  private pixel = 1

  resize(plate: HTMLCanvasElement, glass: HTMLCanvasElement) {
    const w = glass.clientWidth, h = glass.clientHeight
    if (!w || !h) return
    const px = w < 540 ? 2 : Math.min(devicePixelRatio, 2)
    this.pixel = px
    plate.width = glass.width = Math.round(w * px)
    plate.height = glass.height = Math.round(h * px)
    const ground = plate.getContext('2d'), c = this.shell.getContext('2d')
    if (!ground || !c) return
    ground.scale(px, px)
    valley(ground, w, h)
    this.length = w * 0.886
    this.height = Math.max(40, Math.min(w * 0.11, h * 0.32))
    this.shell.width = Math.ceil((this.length + 28) * px)
    this.shell.height = Math.ceil((this.height + 36) * px)
    c.translate(this.shell.width * 0.5, this.shell.height * 0.5)
    c.scale(px, px)
    tube(c, this.length, this.height)
  }

  draw(glass: HTMLCanvasElement, angle: number, beads: ReadonlyArray<readonly [number, number]>, lights?: Uint8Array) {
    const c = glass.getContext('2d')
    if (!c || !this.length) return
    c.clearRect(0, 0, glass.width, glass.height)
    c.save()
    c.translate(glass.width / 2, glass.height / 2)
    c.rotate(angle * Math.PI / 180)
    c.drawImage(this.shell, -this.shell.width / 2, -this.shell.height / 2)
    c.scale(this.pixel, this.pixel)
    const width = this.length * 0.852, height = this.height * 0.72
    const r = Math.max(1.3, Math.min(height * 0.054, width * 0.0058))
    if (lights) {
      for (let i = 0; i < lights.length; i++) {
        const strength = lights[i] ?? 0
        if (!strength) continue
        const x = width * (pinX(Math.floor(i / 9)) - 0.5), y = height * (pinY(i % 9) - 0.5)
        c.fillStyle = '#ffc656'
        c.globalAlpha = strength / 660
        circle(c, x, y, 2.5 * r)
        c.globalAlpha = strength / 255
        c.fillStyle = '#ffefb4'
        circle(c, x, y, r)
      }
      c.globalAlpha = 1
    }
    for (const [u, v] of beads) {
      const x = width * (u - 0.5), y = height * (v - 0.5)
      c.fillStyle = '#06191bd9'
      circle(c, x, y + r * 0.4, r * 1.12)
      c.fillStyle = '#53d7c8'
      circle(c, x, y, r)
      c.fillStyle = '#ecfff1'
      circle(c, x - 0.19 * r, y - 0.19 * r, r * 0.74)
    }
    c.fillStyle = wash(c, -height / 2, height / 2, '#0008', '#e7ffed20', '#ffffff01', '#0003')
    c.fillRect(-width / 2, -height / 2, width, height)
    c.restore()
  }
}
