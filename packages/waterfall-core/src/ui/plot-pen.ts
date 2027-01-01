/** The colors of every live figure. Figures sit on their own dark screen in
 * all themes, so one checked set is enough. Series keep this order. */
export const plotInk = {
  text: '#dcebec', quiet: '#94aeb3', grid: '#ffffff17', axis: '#ffffff45', screen: '#07161c',
  series: ['#338ced', '#e76624', '#00a888', '#d28e05'],
  red: '#eb6263', green: '#0aac23', blue: '#338ced',
} as const

export interface Point { readonly x: number, readonly y: number }
export interface Range { readonly from: number, readonly to: number, readonly log?: boolean }
interface AxisText {
  /** Written in the corner, with the unit. */
  readonly x?: string
  readonly y?: string
  readonly ticksX?: readonly number[]
  readonly ticksY?: readonly number[]
  readonly formatX?: (value: number) => string
  readonly formatY?: (value: number) => string
}
type Curve = (x: number) => number

const plain = (value: number) => {
  const size = Math.abs(value)
  if (size >= 1e5 || (size && size < 0.001)) return value.toExponential(0).replace('e+', 'e')
  return String(Number(value.toPrecision(3)))
}
/** About `count` round numbers inside a range. */
export function roundTicks({ from, to, log }: Range, count = 4) {
  if (log) {
    const low = Math.ceil(Math.log10(from) - 1e-9), high = Math.floor(Math.log10(to) + 1e-9)
    const step = Math.max(1, Math.ceil((high - low) / count))
    return Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, i) => 10 ** (low + i * step))
  }
  const rough = (to - from) / count, size = 10 ** Math.floor(Math.log10(rough))
  const step = size * [1, 2, 5, 10].find((n) => n * size >= rough * 0.999)!
  const first = Math.ceil(from / step - 1e-9)
  return Array.from({ length: Math.floor(to / step + 1e-9) - first + 1 }, (_, i) => (first + i) * step)
}

/** Canvas strokes in CSS pixels, with the pointer if it is over the figure. */
export class PlotPen {
  constructor(
    readonly c: CanvasRenderingContext2D,
    readonly width: number,
    readonly height: number,
    readonly accent: string,
    readonly pointer?: Point,
    /** Draw once more after a pause, for a figure that sharpens at rest. */
    readonly later: (delay: number) => void = () => {},
  ) {}

  line(points: readonly Point[], color: string, width = 2, dash: readonly number[] = []) {
    const { c } = this
    c.beginPath()
    for (const p of points) c.lineTo(p.x, p.y)
    c.setLineDash([...dash])
    c.strokeStyle = color
    c.lineWidth = width
    c.lineJoin = c.lineCap = 'round'
    c.stroke()
    c.setLineDash([])
  }
  fill(points: readonly Point[], color: string | CanvasGradient) {
    const { c } = this
    c.beginPath()
    for (const p of points) c.lineTo(p.x, p.y)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  /** A ring of the screen color keeps overlapping dots apart. */
  dot(at: Point, color: string, radius = 4) {
    this.disc(at, radius + 2, plotInk.screen)
    this.disc(at, radius, color)
  }
  disc(at: Point, radius: number, color: string | CanvasGradient) {
    const { c } = this
    c.beginPath()
    c.arc(at.x, at.y, Math.max(0, radius), 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  ring(at: Point, radius: number, color: string, width = 1, from = 0, to = 2 * Math.PI) {
    const { c } = this
    c.beginPath()
    c.arc(at.x, at.y, Math.max(0, radius), from, to)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  arrow(from: Point, to: Point, color: string, width = 2) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x)
    const length = Math.hypot(to.x - from.x, to.y - from.y)
    if (length < 0.5) return
    const head = Math.min(7, length * 0.6)
    const wing = (turn: number) =>
      ({ x: to.x - head * Math.cos(angle + turn), y: to.y - head * Math.sin(angle + turn) })
    this.line([from, to], color, width)
    this.fill([to, wing(0.45), wing(-0.45)], color)
  }
  text(words: string, at: Point, color: string = plotInk.quiet, align: CanvasTextAlign = 'left', size = 11) {
    const { c } = this
    c.font = `500 ${size}px system-ui, sans-serif`
    c.textAlign = align
    c.textBaseline = 'middle'
    // Keep a label on the screen whatever the value beside it does.
    const wide = c.measureText(words).width
    const start = at.x - (align === 'right' ? wide : align === 'center' ? wide / 2 : 0)
    const shift = Math.max(4, Math.min(this.width - wide - 4, start)) - start
    c.lineWidth = 3
    c.lineJoin = 'round'
    c.strokeStyle = plotInk.screen
    c.strokeText(words, at.x + shift, at.y)
    c.fillStyle = color
    c.fillText(words, at.x + shift, at.y)
  }
  /** A colored key with its name in ordinary ink. */
  key(words: string, at: Point, color: string) {
    this.disc({ x: at.x + 4, y: at.y }, 3.5, color)
    this.text(words, { x: at.x + 12, y: at.y }, plotInk.text)
  }
  /** Names side by side along the top edge. */
  legend(names: readonly (readonly [string, string])[], x = 38, y = 10) {
    for (const [name, color] of names) {
      this.key(name, { x, y }, color)
      x += 24 + this.c.measureText(name).width
    }
  }
  /** Say why a figure has nothing to show. */
  empty(words: string) {
    this.text(words, { x: this.width / 2, y: this.height / 2 }, plotInk.text, 'center', 12)
  }
  chart(x: Range, y: Range, axis: AxisText = {}) {
    return new PlotChart(this, x, y, axis)
  }
}

const place = ({ from, to, log }: Range, value: number) =>
  log ? Math.log(Math.max(1e-300, value) / from) / Math.log(to / from) : (value - from) / (to - from)

/** A plot area with axes. All positions are in the units of the data. */
export class PlotChart {
  readonly left = 38
  readonly top = 18
  readonly right: number
  readonly bottom: number
  constructor(readonly pen: PlotPen, readonly x: Range, readonly y: Range, axis: AxisText) {
    this.right = pen.width - 12
    this.bottom = pen.height - 19
    const { formatX = plain, formatY = plain } = axis
    for (const value of axis.ticksY ?? roundTicks(y, pen.height > 140 ? 5 : 4)) {
      const at = this.at(x.from, value)
      pen.line([at, { x: this.right, y: at.y }], value === 0 ? plotInk.axis : plotInk.grid, 1)
      pen.text(formatY(value), { x: this.left - 6, y: at.y }, plotInk.quiet, 'right', 10)
    }
    const unit = axis.x ? pen.c.measureText(axis.x).width + 26 : 0
    for (const value of axis.ticksX ?? roundTicks(x, Math.max(4, Math.round(pen.width / 90)))) {
      const at = this.at(value, y.from)
      if (at.x < this.right - unit) pen.text(formatX(value), { x: at.x, y: this.bottom + 10 }, plotInk.quiet, 'center', 10)
    }
    pen.line([{ x: this.left, y: this.bottom }, { x: this.right, y: this.bottom }], plotInk.axis, 1)
    if (axis.x) pen.text(axis.x, { x: this.right, y: this.bottom + 10 }, plotInk.quiet, 'right', 10)
    if (axis.y) pen.text(axis.y, { x: 6, y: 8 }, plotInk.quiet, 'left', 10)
  }
  at(x: number, y: number): Point {
    return {
      x: this.left + (this.right - this.left) * place(this.x, x),
      y: this.bottom - (this.bottom - this.top) * place(this.y, y),
    }
  }
  /** The data value under a pixel. */
  valueAt(px: number) {
    const u = Math.min(1, Math.max(0, (px - this.left) / (this.right - this.left)))
    const { from, to, log } = this.x
    return log ? from * (to / from) ** u : from + (to - from) * u
  }
  /** Marks stay inside the axes, whatever the scene asks for. */
  inside(draw: () => void) {
    const { c } = this.pen
    c.save()
    c.beginPath()
    c.rect(this.left - 1, this.top - 3, this.right - this.left + 2, this.bottom - this.top + 4)
    c.clip()
    draw()
    c.restore()
  }
  points(f: Curve, count = 120) {
    return Array.from({ length: count + 1 }, (_, i) => {
      const x = this.valueAt(this.left + ((this.right - this.left) * i) / count)
      return this.at(x, f(x))
    })
  }
  curve(f: Curve, color: string, { width = 2, fill = false, dash = [] as readonly number[], count = 120 } = {}) {
    const points = this.points(f, count)
    this.inside(() => {
      if (fill) {
        const base = Math.min(this.bottom, Math.max(this.top, this.at(this.x.from, 0).y))
        const shade = this.pen.c.createLinearGradient(0, this.top, 0, this.bottom)
        shade.addColorStop(0, color + '55')
        shade.addColorStop(1, color + '08')
        this.pen.fill([{ x: points[0]!.x, y: base }, ...points, { x: points.at(-1)!.x, y: base }], shade)
      }
      this.pen.line(points, color, width, dash)
    })
  }
  /** An upright line, for now or for a limit. */
  mark(x: number, words = '', color: string = plotInk.axis) {
    const at = this.at(x, this.y.from)
    this.pen.line([{ x: at.x, y: this.top }, at], color, 1, [3, 3])
    if (words) this.pen.text(words, { x: at.x + 5, y: this.top + 3 }, plotInk.text)
  }
  /** A dot on a curve that stays in sight at the edge of the plot. */
  spot(x: number, y: number, color: string, words = '') {
    const p = this.at(x, y)
    const at = {
      x: Math.min(this.right, Math.max(this.left, p.x)),
      y: Math.min(this.bottom, Math.max(this.top, p.y)),
    }
    this.pen.dot(at, color)
    if (!words) return
    const far = at.x > (this.left + this.right) / 2
    this.pen.text(words, { x: at.x + (far ? -9 : 9), y: at.y > this.top + 14 ? at.y - 9 : at.y + 11 }, plotInk.text, far ? 'right' : 'left')
  }
  /** Read every curve under the pointer. */
  read(curves: readonly (readonly [string, Curve, (value: number) => string])[], format: (x: number) => string) {
    const { pointer } = this.pen
    if (!pointer || pointer.x < this.left || pointer.x > this.right) return
    const x = this.valueAt(pointer.x)
    this.pen.line([{ x: pointer.x, y: this.top }, { x: pointer.x, y: this.bottom }], plotInk.quiet, 1)
    const rows = curves.map(([color, f, show]) => [color, show(f(x)), this.at(x, f(x))] as const)
    for (const [color, , at] of rows) if (at.y >= this.top - 1 && at.y <= this.bottom + 1) this.pen.dot(at, color, 3)
    this.pen.c.font = '500 11px system-ui, sans-serif'
    const head = format(x)
    const wide = Math.max(this.pen.c.measureText(head).width - 12, ...rows.map(([, v]) => this.pen.c.measureText(v).width)) + 28
    const high = 18 + 15 * rows.length
    const left = pointer.x + wide + 14 > this.pen.width ? pointer.x - wide - 10 : pointer.x + 10
    const { c } = this.pen
    c.beginPath()
    c.roundRect(left, this.top, wide, high, 5)
    c.fillStyle = '#0d2831f2'
    c.fill()
    this.pen.text(head, { x: left + 8, y: this.top + 10 })
    rows.forEach(([color, value], i) => { this.pen.key(value, { x: left + 7, y: this.top + 25 + 15 * i }, color) })
  }
}
