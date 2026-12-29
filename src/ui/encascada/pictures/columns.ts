import { bevel, dice, fade, line, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { clamp, mix } from '@waterfallsim/studio/ui/reference/relief'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { person } from '@waterfallsim/studio/ui/encascada/pictures/channel'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const size = { width: 680, height: 400, margin: 34 } as const
export interface ColumnsView {
  /** Mean width of a column, m. */
  across: number
  /** How far the cracks have come from the top, and from the ground, m. */
  down: number
  up: number
  thick: number
}
const lean = [0.72, 0.4] as const
const left = 74
const wide = 430
const deep = 210

/** The block on the plate. The flow is `thick` meters from top to ground. */
export function place({ thick }: { thick: number }) {
  const tall = 214
  const scale = tall / thick
  const top = 142
  const at = (x: number, y: number, z = 0): Point => [left + x + z * lean[0], top + y * scale - z * lean[1]]
  return { at, scale, top, tall, wide, deep }
}

/** Uneven six-sided cells in screen pixels: a honeycomb with its centers
 * pushed about, each corner the middle of three neighbors. */
function honeycomb(pitch: number, width: number, height: number) {
  const row = pitch * 0.8660254
  const center = (i: number, j: number): Point => {
    const random = dice(((i * 73856093) ^ (j * 19349663)) & 0x3fffffff)
    random()
    return [(i + (j & 1) / 2 + (random() - 0.5) * 0.36) * pitch, (j + (random() - 0.5) * 0.36) * row]
  }
  const middle = (...points: Point[]): Point => [points.reduce((s, [x]) => s + x, 0) / 3, points.reduce((s, [, y]) => s + y, 0) / 3]
  const out: { corners: Point[]; tone: number }[] = []
  for (let j = -1; j <= height / row + 1; j++) {
    for (let i = -1; i <= width / pitch + 1; i++) {
      const o = j & 1
      const around = [center(i + 1, j), center(i + o, j + 1), center(i - 1 + o, j + 1), center(i - 1, j), center(i - 1 + o, j - 1), center(i + o, j - 1)]
      const me = center(i, j)
      const random = dice(i * 977 + j * 3571 + 40009)
      random()
      out.push({ corners: around.map((point, k) => middle(me, point, around[(k + 1) % 6]!)), tone: random() })
    }
  }
  return out
}

export function paintColumns(c: Ink, view: ColumnsView, time: number) {
  const { width, height } = size
  const { at, scale } = place(view)
  const { across, down, up, thick } = view
  c.fillStyle = fade(c, [0, 0], [0, 170], [[0, '#22426f'], [0.6, '#8fb0c6'], [1, '#e9dcc4']])
  c.fillRect(0, 0, width, height)
  wood(c, 0, width, 128, 24, 30, 5, '#a9bcc4b0')
  const plain = shape([[0, 124], [width, 124], [width, height], [0, height]])
  texture(c, plain, rock('turf'), 0.4, 0, 124)
  c.fillStyle = fade(c, [0, 124], [0, height], [[0, '#d9e0cfb8'], [0.3, '#8f9c7a30'], [1, '#0b1a10b8']])
  c.fill(plain)

  const pitch = Math.max(5, across * scale)
  const front = shape([at(0, 0), at(wide, 0), at(wide, thick), at(0, thick)])
  const side = shape([at(wide, 0), at(wide, 0, deep), at(wide, thick, deep), at(wide, thick)])
  const lid = shape([at(0, 0), at(wide, 0), at(wide, 0, deep), at(0, 0, deep)])
  const heat = (y: number) => {
    // Rock is cool behind a crack front and grows hot ahead of it.
    const from = clamp((y - down) / Math.max(0.6, thick * 0.12))
    const to = clamp((thick - up - y) / Math.max(0.6, thick * 0.12))
    return Math.min(from, to)
  }
  type Spot = (x: number, y: number) => Point
  const onFront: Spot = (x, y) => at(x, y)
  const onSide: Spot = (x, y) => at(wide, y, x)
  const glow = (spot: Spot, span: number, dim: number) => {
    const bands = 72
    for (let i = 0; i < bands; i++) {
      const y0 = (thick * i) / bands
      const y1 = (thick * (i + 1)) / bands + 0.012 * thick
      const h = heat((y0 + y1) / 2)
      if (h <= 0) continue
      const flicker = 0.95 + 0.05 * Math.sin(time * 1.4 + i * 0.7)
      c.fillStyle = `rgb(${mix(120, 255, h ** 0.6) * dim} ${mix(16, 190, h ** 1.5) * dim * flicker} ${mix(4, 74, h ** 3) * dim} / ${clamp(h * 2.2)})`
      c.fill(shape([spot(0, y0), spot(span, y0), spot(span, y1), spot(0, y1)]))
    }
  }
  const stone = (face: Path2D, shade: string) => {
    texture(c, face, rock('basalt'), 0.42, 0, 0)
    c.fillStyle = shade
    c.fill(face)
  }
  // Columns on an upright face: joints where the cracks have passed.
  const joints = (spot: Spot, span: number, each: number, seed: number) => {
    const random = dice(seed)
    let x = -random() * each
    while (x < span) {
      const next = x + each * (0.72 + random() * 0.56)
      const turn = 0.2 + random() * 0.24
      // Three faces of a prism: one toward the light, one square on, one away.
      const edges = [x, x + (next - x) * turn, x + (next - x) * (turn + 0.4), next].map((edge) => clamp(edge, 0, span))
      for (const [y0, y1] of [[0, down], [thick - up, thick]] as const) {
        if (y1 - y0 <= 0) continue
        for (let k = 0; k < 3; k++) {
          const [a, b] = [edges[k]!, edges[k + 1]!]
          if (b <= a) continue
          c.fillStyle = ['#fff0cf4a', '#8090a014', '#01060c8c'][k]!
          c.fill(shape([spot(a, y0), spot(b, y0), spot(b, y1), spot(a, y1)]))
        }
        c.strokeStyle = '#04070be6'
        c.lineWidth = 1.3
        c.stroke(line([spot(edges[3]!, y0), spot(edges[3]!, y1)]))
        // A faint band is left each time the crack jumped forward.
        if (each > 8) {
          c.strokeStyle = '#05080c70'
          c.lineWidth = 0.7
          for (let y = y0 + random() * across; y < y1; y += across * (0.45 + random() * 0.5))
            c.stroke(line([spot(edges[0]!, y + across * 0.05), spot(edges[1]!, y), spot(edges[2]!, y), spot(edges[3]!, y + across * 0.05)]))
        }
      }
      x = next
    }
  }
  stone(side, '#0208108c')
  glow(onSide, deep, 0.7)
  joints(onSide, deep, pitch * 0.9, 137)
  stone(front, '#10182026')
  glow(onFront, wide, 1)
  joints(onFront, wide, pitch * 0.94, 71)

  // The top, where the cells show whole.
  texture(c, lid, rock('basalt'), 0.42, 0, 0)
  c.save()
  c.clip(lid)
  const done = clamp(down / 0.25)
  for (const { corners, tone } of honeycomb(pitch, wide + deep, deep / 0.9)) {
    const cell = shape(corners.map(([x, z]) => at(x - deep * 0.2, 0, z)))
    c.globalAlpha = done
    c.fillStyle = tone > 0.5 ? `rgb(255 244 220 / ${(tone - 0.5) * 0.75})` : `rgb(6 12 20 / ${(0.5 - tone) * 0.95})`
    c.fill(cell)
    c.strokeStyle = '#080c10d9'
    c.lineWidth = 1.5
    c.stroke(cell)
    c.save()
    c.translate(0.8, 0.9)
    c.strokeStyle = '#ffffff40'
    c.lineWidth = 0.8
    c.stroke(cell)
    c.restore()
  }
  c.globalAlpha = 1
  c.restore()
  c.fillStyle = fade(c, at(0, 0), at(wide, 0, deep), [[0, '#fff3d826'], [1, '#dfe8ee59']])
  c.fill(lid)
  bevel(c, lid, '#ffffff8c', '#0000', 1.2)
  bevel(c, front, '#ffffff4d', '#000b', 1.3)
  bevel(c, side, '#ffffff26', '#000b', 1.2)

  // Ground the lava ran over.
  const floor = shape([[0, at(0, thick)[1]], at(0, thick), at(wide, thick), at(wide, thick, deep), [width, at(0, thick, deep)[1]], [width, height], [0, height]])
  texture(c, floor, rock('talus'), 0.34, 0, 0)
  c.fillStyle = fade(c, [0, 250], [0, height], [[0, '#2b1a0c80'], [1, '#0a0604c0']])
  c.fill(floor)
  const lamp = clamp((thick - down - up) / thick)
  if (lamp > 0) {
    c.fillStyle = fade(c, at(0, thick), [left, at(0, thick)[1] + 40], [[0, `rgb(255 140 40 / ${0.34 * lamp})`], [1, '#ff8c2800']])
    c.fill(floor)
  }
  person(c, left - 30, at(0, thick)[1] + 6, Math.max(4, 1.7 * scale))
}
