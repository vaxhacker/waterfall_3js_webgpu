import { brush, type Surface, type Point } from '@waterfallsim/studio/ui/plate-brush'
import type { Design } from '@calastudio/sdk/document'
import { trace } from '@calastudio/sdk/flow'
import { drain, type Frame, type Drain } from '@calastudio/sdk/frame'
import type { FrameTime } from '@calastudio/sdk/clock'
import { CurrentPainter } from '@calastudio/sdk/current'

function lip(c: Surface, d: Drain, time: FrameTime) {
  const path = new Path2D()
  const points = d.stones
  path.moveTo(...points[0]!)
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b] = points[i]!,
      [x, y] = points[i + 1]!
    path.arcTo(a, b, x, y, Math.min(6, Math.hypot(a - x, b - y) / 2))
  }
  path.lineTo(...points[points.length - 1]!)
  const colour = (width: number, ink: string) => {
    c.strokeStyle = ink
    c.lineWidth = width
    c.stroke(path)
  }
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.translate(2, 4)
  colour(14, '#642e2387')
  c.translate(-2, -4)
  colour(14, '#743821')
  colour(12, '#ffd781')
  colour(9, '#06405a')
  colour(6, '#158fa0')
  colour(3, '#63efed')
  c.setLineDash([5, 31])
  c.lineDashOffset = -time.distance * 36
  colour(4, '#feffde')
  c.restore()
}

/** A falling jet narrows as its velocity increases. Position varies with the
 * square of elapsed time. Specks leave the pool on short ballistic arcs. */
function pour(c: Surface, d: Drain, time: FrameTime) {
  c.save()
  c.translate(d.x, d.start)
  const { dot, segment, shape, lin, soft } = brush(c)
  const h = d.landing - d.start
  dot(4, 0, 22, '#38161a7d', 14)
  dot(0, -9, 21, '#82452a', 19)
  dot(0, -10, 19, lin(0, -27, 0, 5, '#fff6ae', '#d29b4b', '#935634'), 17)
  dot(0, -9, 14, '#5f3930', 12)
  dot(-3, -2, 13, lin(-16, 0, 10, 0, '#ba7841', '#fff5bb', '#d89951', '#804020'), 10)
  dot(0, 1, 15, '#7e4223', 7)
  dot(0, 0, 14, '#ffe5a0', 6)
  dot(0, 0, 10, '#15384b', 4)
  const speed = Math.max(0.35, h / 150)
  const age = (time.seconds * 0.93) % 1
  const wobble = (t: number) => Math.sin(3.7 * t - 6.283185 * age) * (1.2 + t * 1.4)
  const flare = (u: number) => 0.7 / Math.sqrt(0.24 + 0.76 * u)
  const trail = (a: number, b: number, ink: string) => {
    const strip: Point[] = []
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      strip.push([wobble(t) + a * flare(t), t * h])
    }
    for (let i = 20; i >= 0; i--) {
      const t = i / 20
      strip.push([wobble(t) + b * flare(t), t * h])
    }
    shape(strip, ink)
  }
  trail(-7, 7, '#063650b0')
  trail(-6, 5, '#1d9aaad6')
  trail(-3, 4, '#6feedfbb')
  trail(-2, -0.7, '#fffbdc')
  const phase = (time.seconds / Math.sqrt(speed)) * 1.46
  for (let i = 0; i < 9; i++) {
    const t = (phase + i * 0.174) % 1
    const a = (t * t + t * 0.14) / 1.14
    const x = wobble(a) + 3.5 * Math.sin(i * 4.5)
    const n = i % 3 === 0 ? 1.5 : 0.76
    segment(x, h * a, x, h * a + h * 0.044 * t, i % 2 ? '#e8fff8' : '#ddfff0ba', n)
  }
  soft(0, h, 42, 14, '#93ffff9c')
  for (let i = 0; i < 3; i++) {
    const t = (time.seconds * 0.87 + i / 3) % 1
    c.save()
    c.globalAlpha *= 1 - t
    c.strokeStyle = i === 0 ? '#cdf7eb' : '#f7fecf'
    c.lineWidth = 1.8
    c.beginPath()
    c.ellipse(0, h, 8 + 45 * t, 1.5 + 8 * t, 0, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }
  dot(0, h, 13, '#b8fbe6d4', 3.7)
  for (let i = 0; i < 17; i++) {
    const t = (time.seconds * (1.75 + (i % 3) * 0.23) + i * 0.163) % 1
    const x = (i % 2 ? 1 : -1) * (3 + t * (7 + (i % 5) * 4))
    const y = h + 2 - (6 + 3 * (i % 4)) * 4 * t * (1 - t)
    dot(x, y, 1 + (i % 3) * 0.56, i % 3 ? '#f2fff3cf' : '#71f3f2cc', 1.1)
  }
  c.restore()
}

/** Transparent animation over the scene. The caller sets a transform in frame units. */
export class Fountain {
  private readonly channel = new CurrentPainter()
  private last: Design | undefined
  private prior: Frame | undefined
  private outlet: Drain | undefined
  draw(c: Surface, design: Design, f: Frame, time: FrameTime) {
    if (
      !this.outlet ||
      this.prior !== f ||
      this.last?.turns !== design.turns ||
      this.last.inlet !== design.inlet
    ) {
      this.outlet = drain(f, trace(design.turns, design.inlet).outlet)
      this.last = design
      this.prior = f
    }
    if (design.glow) {
      c.save()
      c.globalAlpha *= design.glow / 100
      lip(c, this.outlet, time)
      pour(c, this.outlet, time)
      c.restore()
      this.channel.draw(c, design, time, { x: f.x, y: f.y, width: f.panelW, height: f.panelH })
    }
    return this.outlet
  }
}
