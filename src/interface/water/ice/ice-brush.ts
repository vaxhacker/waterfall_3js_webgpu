export type Ink = string | CanvasGradient
export type Stops = readonly (string | readonly [at: number, color: string])[]
export type Surface = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

export const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

const roll = (seed: number) => (Math.imul(1664525, seed) + 1013904223) >>> 0
/** A tile of fixed noise. The ice and the water read the same one. */
export const speckle = new Float32Array(65536)
for (let i = 0, seed = 203; i < speckle.length; i++) {
  seed = roll(seed)
  speckle[i] = seed / 2147483648 - 1
}
/** Smooth noise from -1 to 1. */
export function ripple(x: number, y: number) {
  const X = Math.floor(x), Y = Math.floor(y), a = X & 255, b = (X + 1) & 255, j = (Y & 255) * 256, k = ((Y + 1) & 255) * 256
  const u = (x - X) ** 2 * (3 - 2 * (x - X)), v = (y - Y) ** 2 * (3 - 2 * (y - Y))
  const top = mix(speckle[j + a] as number, speckle[j + b] as number, u)
  return mix(top, mix(speckle[k + a] as number, speckle[k + b] as number, u), v)
}

/** Shapes on a canvas with a repeatable hand: the same seed cuts the same
 * facets. Outlines are flat lists of x and y. */
export class IceBrush {
  seed = 1
  constructor(public ctx: Surface) {}

  random() {
    this.seed = roll(this.seed)
    return this.seed / 4294967296
  }
  range(a: number, b: number) { return a + (b - a) * this.random() }
  pick<T>(list: readonly T[]) { return list[Math.floor(this.random() * list.length)] as T }

  path(points: readonly number[], close: boolean) {
    const { ctx } = this
    ctx.beginPath()
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i] as number, points[i + 1] as number)
    if (close) ctx.closePath()
  }
  shape(points: readonly number[], ink: Ink, alpha = 1) {
    this.path(points, true)
    this.ctx.fillStyle = ink
    this.ctx.globalAlpha = alpha
    this.ctx.fill()
    this.ctx.globalAlpha = 1
  }
  line(points: readonly number[], ink: Ink, width = 1, alpha = 1) {
    this.path(points, false)
    this.ctx.strokeStyle = ink
    this.ctx.globalAlpha = alpha
    this.ctx.lineWidth = width
    this.ctx.stroke()
    this.ctx.globalAlpha = 1
  }
  rect(x: number, y: number, w: number, h: number, ink: Ink, alpha = 1) {
    this.ctx.fillStyle = ink
    this.ctx.globalAlpha = alpha
    this.ctx.fillRect(x, y, w, h)
    this.ctx.globalAlpha = 1
  }
  linear(x: number, y: number, x2: number, y2: number, stops: Stops) {
    const ink = this.ctx.createLinearGradient(x, y, x2, y2)
    for (const [i, stop] of stops.entries()) {
      if (typeof stop === 'string') ink.addColorStop(i / (stops.length - 1), stop)
      else ink.addColorStop(stop[0], stop[1])
    }
    return ink
  }
  across(x: number, x2: number, stops: Stops) { return this.linear(x, 0, x2, 0, stops) }
  down(y: number, y2: number, stops: Stops) { return this.linear(0, y, 0, y2, stops) }

  /** From a bright spot at fx, fy out to the edge of a circle. */
  radial(x: number, y: number, r: number, stops: Stops, fx = x, fy = y) {
    const ink = this.ctx.createRadialGradient(fx, fy, 0, x, y, r)
    for (const [i, stop] of stops.entries()) {
      if (typeof stop === 'string') ink.addColorStop(i / (stops.length - 1), stop)
      else ink.addColorStop(stop[0], stop[1])
    }
    return ink
  }
  /** Fill, then outline, whatever path stands on the canvas. */
  ink(fill: Ink | undefined, edge?: Ink, width = 1) {
    const { ctx } = this
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (edge) {
      ctx.strokeStyle = edge
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  round(x: number, y: number, w: number, h: number, r: number, fill?: Ink, edge?: Ink, width = 1) {
    this.ctx.beginPath()
    this.ctx.roundRect(x, y, w, h, r)
    this.ink(fill, edge, width)
  }
  disc(x: number, y: number, r: number, fill?: Ink, edge?: Ink, width = 1) {
    this.ctx.beginPath()
    this.ctx.arc(x, y, r, 0, Math.PI * 2)
    this.ink(fill, edge, width)
  }
  /** Whatever is drawn casts a soft shadow. Canvas shadows ignore its scale. */
  cast(color: string, blur: number, y: number, draw: () => void) {
    const { ctx } = this, scale = ctx.getTransform().a
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = blur * scale
    ctx.shadowOffsetY = y * scale
    draw()
    ctx.restore()
  }
  clipped(draw: () => void) {
    this.ctx.save()
    this.ctx.clip()
    draw()
    this.ctx.restore()
  }
  text(text: string, x: number, y: number, font: string, ink: Ink, spacing = 0) {
    const { ctx } = this
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.letterSpacing = `${spacing}px`
    ctx.fillStyle = ink
    ctx.fillText(text, x + spacing / 2, y)
  }

  glow(x: number, y: number, w: number, h: number, rgb: string, alpha = 1) {
    const { ctx } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(w, h)
    const ink = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    ink.addColorStop(0, `rgba(${rgb},${alpha})`)
    ink.addColorStop(.5, `rgba(${rgb},${alpha * .37})`)
    ink.addColorStop(1, `rgba(${rgb},0)`)
    this.rect(-1, -1, 2, 2, ink)
    ctx.restore()
  }
  oval(x: number, y: number, w: number, h: number, ink: Ink, alpha = 1, stroke = 0) {
    const { ctx } = this
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    ctx.globalAlpha = alpha
    if (stroke) {
      ctx.lineWidth = stroke
      ctx.strokeStyle = ink
      ctx.stroke()
    } else {
      ctx.fillStyle = ink
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  shine(x: number, y: number, r: number, alpha = 1) {
    const { ctx } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(.08)
    this.glow(0, 0, 2 * r, r * 1.65, '175,225,255', alpha * .58)
    this.shape([0, -r, .72, -.9, .97, -.5, r * 1.55, 0, 1.2, .47, .6, 1, 0, r, -.6, 1, -1.25, .4, -1.55 * r, 0, -1, -.45, -.7, -.9], 'white', alpha)
    this.oval(0, 0, 1.25, 1.35, 'white', alpha)
    ctx.restore()
  }
  bead(x: number, y: number, r: number) {
    const { ctx } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r, r)
    ctx.beginPath()
    ctx.moveTo(0, -1.75)
    ctx.bezierCurveTo(.23, -.91, 1.02, -.42, 1, .31)
    ctx.bezierCurveTo(.95, 1.56, -.99, 1.55, -1, .31)
    ctx.bezierCurveTo(-1, -.38, -.42, -.73, 0, -1.75)
    ctx.closePath()
    ctx.fillStyle = this.linear(-.7, -.88, .62, 1.05, ['#c6fbff', '#5ac5ff', '#172650', '#649bea', '#eaffff'])
    ctx.fill()
    ctx.strokeStyle = '#cdf6ff'
    ctx.lineWidth = .15
    ctx.stroke()
    this.oval(-.37, -.2, .2, .38, 'white')
    this.oval(.21, .76, .35, .17, '#f6ffff')
    ctx.restore()
  }
  /** A crack that forks as it runs. */
  fracture(x: number, y: number, dx: number, dy: number, thick: number, level = 1) {
    const steps = level ? 7 : 4, sign = this.random() < .5 ? -1 : 1
    let a = x, b = y
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, dev = (i === steps ? 0 : this.range(-1, 1)) * .075
      const X = x + dx * t + dy * dev, Y = y + dy * t - dx * dev
      const w = thick * this.range(.35, 1.22) * (1 - t * .65)
      this.shape([a, b, a - .5 * sign, b + w * 2.2 * sign, X, Y], '#243671', .45)
      this.line([a, b, X, Y], this.random() < .82 ? 'white' : '#8eeaff', w, this.range(.47, 1))
      if (this.random() < .36 && level > 0)
        this.fracture(X, Y, dx * this.range(-.14, .44), dy * this.range(.1, .48) + sign * Math.abs(dx) * .23, thick * .54, level - 1)
      a = X
      b = Y
    }
  }
  /** Rime grows in feathers. */
  fern(x: number, y: number, length: number, angle: number, weight: number, depth: number) {
    const dx = Math.cos(angle), dy = Math.sin(angle), end = [x, y, x + length * dx, y + length * dy]
    this.line(end, '#9ceaff', weight * 2, .52)
    this.line(end, 'white', weight, .97)
    if (!depth) return
    for (let i = 1; i <= 5; i++) {
      const f = i * .156
      for (const side of [-1, 1])
        this.fern(x + dx * length * f, y + dy * length * f, length * (.52 - .46 * f) * this.range(.59, 1.16),
          angle + side * this.range(.54, 1.02), weight * .56, depth - 1)
    }
  }
}
