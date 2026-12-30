import { span } from '@calastudio/sdk/moving'
import { brush, type Surface } from '@waterfallsim/studio/ui/plate-brush'
import { channelPath, pointAt, mouth, rim, trace, type Channel, type Endpoint } from '@calastudio/sdk/flow'
import { columns, rows, type Design } from '@calastudio/sdk/document'
import type { FrameTime } from '@calastudio/sdk/clock'

/** Geometry stays in tile units. A renderer can scale the view freely without
 * accumulating rounding differences at the joins between adjacent tiles. */
export type Bounds = Readonly<{ x: number; y: number; width: number; height: number }>

function ring(c: Surface, end: Endpoint, start: boolean) {
  const p = brush(c)
  const [u, v] = rim(end)
  c.save()
  c.translate(u * 100, v * 100)
  c.rotate((end.edge * Math.PI) / 2)
  p.dot(0, 2, 22, '#160e1396')
  p.dot(0, 0, 21, p.lin(-16, -17, 11, 18, '#da9e32', '#fff4af', '#c08025', '#73441d', '#f6cf78'))
  p.dot(0, 0, 16, '#694026')
  p.dot(0, 0, 14.7, p.lin(0, -13, 0, 14, '#031923', '#114458', '#016780'))
  const color = start ? '#9fffff' : '#fff5ae'
  if (start)
    p.shape(
      [
        [-9, -5],
        [9, -5],
        [0, 8],
      ],
      color,
    )
  else p.dot(0, 0, 6.7, color)
  c.restore()
}

/** The current is visual only. Independent of input and playback APIs. */
export class CurrentPainter {
  private route: Channel | undefined
  private path: Path2D | undefined
  private turns: readonly number[] | undefined
  private update(design: Design) {
    if (this.turns !== design.turns || this.route?.inlet !== design.inlet) {
      this.turns = design.turns
      this.route = trace(design.turns, design.inlet)
      this.path = new Path2D(channelPath(this.route))
    }
  }
  draw(c: Surface, design: Design, time: FrameTime, box?: Bounds, ports = true) {
    if (design.glow === 0) return
    this.update(design)
    const route = this.route!,
      track = this.path!
    const { width, height } = c.canvas
    c.save()
    c.translate(box?.x ?? 0, box?.y ?? 0)
    c.scale((box?.width ?? width) / (columns * 100), (box?.height ?? height) / (rows * 100))
    const t = time.distance
    const gain = design.glow / 100
    c.globalAlpha = gain
    c.lineCap = 'round'
    c.lineJoin = 'round'
    const stripe = (width: number, ink: string) => {
      c.lineWidth = width
      c.strokeStyle = ink
      c.stroke(track)
    }
    // Two banks, a dark bed, translucent turquoise and a much narrower moving highlight.
    stripe(20, '#082f44ad')
    stripe(15, '#042a40')
    stripe(11.5, '#097b97')
    stripe(8, '#25e2df')
    stripe(4, '#95fff6')
    c.globalAlpha = Math.min(1, gain * 1.35)
    c.setLineDash([span * 0.42, span * 2.58])
    c.lineDashOffset = -t * span
    stripe(6.2, '#fffee3')
    c.setLineDash([])
    const p = brush(c)
    const bends = route.bends.length
    for (let a = (t + 0.42) % 3; a < bends; a += 3) {
      const [u, v] = pointAt(route, a)
      const x = u * 100,
        y = v * 100
      p.dot(x, y, 6.2, '#cffefa')
      p.dot(x - 1.3, y - 1.4, 3.1, '#ffffff')
      p.soft(x, y, 21, 21, '#91ffe594')
      if (a + 0.12 >= bends) continue
      const [s, r] = pointAt(route, a + 0.097)
      p.dot(s * 100, r * 100, 2, '#ffffff')
    }
    if (ports) {
      c.globalAlpha = 1
      ring(c, mouth(route.inlet), true)
      ring(c, mouth(route.outlet), false)
    }
    c.restore()
  }
}

/** Display-only route marker. A target is a session choice and never enters
 * a design file, vector edition or postcard. The pointer faces the chosen edge. */
export function targetMark(c: Surface, port: number, solved: boolean, box?: Bounds) {
  const target = mouth(port)
  const [u, v] = rim(target)
  const { width, height } = c.canvas
  const p = brush(c)
  c.save()
  c.translate(box?.x ?? 0, box?.y ?? 0)
  c.scale((box?.width ?? width) / (columns * 100), (box?.height ?? height) / (rows * 100))
  c.translate(u * 100, v * 100)
  c.rotate((target.edge * Math.PI) / 2)
  const face = solved ? '#62f9cb' : '#ff935d'
  if (!solved) {
    p.dot(0, 0, 18, '#3e1b30')
    p.dot(0, 0, 14, face)
    p.dot(0, 0, 8, '#782d32')
    p.dot(0, 0, 4, '#fff4cc')
  }
  c.beginPath()
  c.arc(0, 0, 27, 0, Math.PI * 2)
  c.lineWidth = 8
  c.strokeStyle = '#262232'
  c.stroke()
  c.lineWidth = 5
  c.strokeStyle = face
  c.stroke()
  c.setLineDash([8, (Math.PI * 54) / 10 - 8])
  c.strokeStyle = '#fffad6'
  c.stroke()
  c.setLineDash([])
  if (!solved) {
    p.shape(
      [
        [-13, 52],
        [0, 32],
        [13, 52],
      ],
      face,
      '#302134',
      4,
    )
  } else {
    p.segment(-8, -1, -2, 6, '#a4ffdc', 4.5)
    p.segment(-2, 6, 9, -7, '#a4ffdc', 4.5)
  }
  c.restore()
}
