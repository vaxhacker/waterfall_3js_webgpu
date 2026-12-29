import type { Turbine } from '@waterfallsim/studio/encyclopedia/models/power'
import { arrow } from '@waterfallsim/studio/ui/reference/arrow'
import { bevel, dot, fade, line, shadow, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { deep, fallingStrip, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { ragged } from '@waterfallsim/studio/ui/encascada/pictures/montage'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const size = { width: 680, height: 400, margin: 34 } as const
export interface PowerView {
  /** Part of the river sent through the plant, 0–1. */
  share: number
  /** The whole river, m³/s. */
  flow: number
  head: number
  turbine: Turbine
  /** Turns a second on the plate. */
  spin: number
}
const lip = 118
const pool = 330
/** Fixed points of the plant, shared with the labels. */
export const spots = {
  gate: [364, 126], pipe: [420, 232], turbine: [486, 318], generator: [486, 232], tail: [560, 352], fall: [132, 210], river: [250, 108],
} as const satisfies Record<string, Point>

const metal = (c: Ink, x0: number, x1: number, dim = 0): CanvasGradient =>
  fade(c, [x0, 0], [x1, 0], [[0, '#5d6a74'], [0.22, '#f4f8fa'], [0.48, '#a9b6be'], [0.8, '#56636d'], [1, dim ? '#2b343c' : '#39444d']])

export function paintPower(c: Ink, view: PowerView, time: number) {
  const { width, height } = size
  const { share, flow: river, turbine, spin } = view
  // Rivers differ a thousandfold, so the drawing follows the logarithm.
  // 300 m³/s, where the diagram opens, is 1.
  const fullness = 0.35 + Math.log(Math.max(1, river)) / Math.log(6000)
  c.fillStyle = fade(c, [0, 0], [0, 130], [[0, '#1c4f8f'], [0.6, '#7fb5d8'], [1, '#e8f1e6']])
  c.fillRect(0, 0, width, height)
  wood(c, 0, width, lip - 4, 36, 10, 5, '#a9cbd89c')
  wood(c, 0, width, lip + 2, 22, 70, 11, '#86a9a044')

  // Gorge on the left with the fall standing back in it.
  const back = shape([...ragged([[0, lip - 6], [70, lip], [196, lip], [330, lip - 2]], 2, 3), [330, height], [0, height]])
  texture(c, back, rock('crag'), 0.42, 0, 0)
  c.fillStyle = fade(c, [0, lip], [0, height], [[0, '#0b1a2430'], [1, '#04121ab0']])
  c.fill(back)
  const surface = lip - 1 - 6 * fullness
  stream(c, [[60, surface], [420, surface], [420, lip + 1], [72, lip + 1]], time, 30, 0.5, 0)
  const left = Math.min(1, (1 - share) * fullness)
  const strands = 58
  for (let i = 0; i < strands; i++) {
    // Less water makes a thinner sheet first, then a narrower one.
    const u = i / strands
    const kept = Math.abs(u - 0.5) * 2 < 0.25 + 0.75 * Math.min(1, left * 1.6)
    if (!kept) continue
    c.globalAlpha = Math.min(1, 0.25 + left * 1.1)
    fallingStrip(c, { x: 78 + u * 114, width: 2.7, top: lip, bottom: pool + 4, lean: (u - 0.5) * 16, meters: 50, time, column: u * 1.4 })
  }
  c.globalAlpha = 1
  const basin = stream(c, [[0, pool], [330, pool], [330, pool + 12], [0, pool + 12]], time, 18, 0.6, 0)
  c.fillStyle = '#cfeef02e'
  c.fill(basin)
  c.fillStyle = deep(c, pool + 6, height + 20)
  c.fill(shape([[0, pool + 10], [330, pool + 10], [330, height], [0, height]]))
  mist(c, { x: 136, y: pool + 4, spread: 74, rise: 30 + 90 * left, size: 14 + 26 * left, time, amount: 0.3 + 0.8 * left, count: 40 })

  // Rock cut open along the pipe.
  const face: Point[] = [[300, lip + 4], [width, lip + 4], [width, height + 2], [276, height + 2], ...ragged([[276, height + 2], [288, 280], [276, 190], [300, lip + 4]], 5, 7)]
  const cut = shape(face)
  shadow(c, cut, '#000b', 16, -7, 3)
  texture(c, cut, rock('lime'), 0.5, 0, lip)
  c.fillStyle = fade(c, [280, lip], [width, height], [[0, '#fff2cc33'], [0.45, '#0000'], [1, '#00081299']])
  c.fill(cut)
  bevel(c, cut, '#fff1c8a0', '#0009', 1.5)
  const lawn = shape([[396, lip + 2], [width, lip + 2], [width, lip + 10], [400, lip + 10]])
  texture(c, lawn, rock('turf'), 0.28)

  // Canal, gate, sloping pipe, casing and outlet, one connected bore.
  const bore = (path: Path2D, wide: number) => {
    c.lineJoin = 'round'
    c.lineCap = 'butt'
    c.strokeStyle = '#1a2228'
    c.lineWidth = wide + 9
    c.stroke(path)
    c.strokeStyle = '#9aa6ad'
    c.lineWidth = wide + 6
    c.stroke(path)
    c.strokeStyle = '#0b3946'
    c.lineWidth = wide
    c.stroke(path)
  }
  const canal = shape([[284, lip - 7], [398, lip - 7], [398, lip + 27], [372, lip + 31], [300, lip + 9]])
  c.fillStyle = deep(c, lip - 6, lip + 70)
  c.fill(canal)
  const route: Point[] = [[378, 134], [398, 172], [434, 262], [452, 304], [474, 318]]
  const pipe = line(route)
  bore(pipe, 23)
  const tail = line([[486, 330], [486, 352], [520, 366], [600, 360], [width + 10, 352]])
  bore(tail, 25)
  // Water in the bore: pale slugs that move at a rate set by the flow.
  const flow = (path: Path2D, wide: number, pace: number) => {
    c.save()
    c.lineJoin = 'round'
    c.strokeStyle = '#2a92a6'
    c.lineWidth = wide - 1
    c.globalAlpha = share > 0.01 ? 1 : 0.25
    c.stroke(path)
    if (share > 0.01) {
      c.setLineDash([12, 17, 5, 11])
      for (const [offset, inset, tone] of [[0, 0.24, '#d5f6f880'], [19, 0.56, '#8fdbe480'], [33, 0.1, '#ffffff9e']] as const) {
        c.lineDashOffset = -time * pace - offset
        c.strokeStyle = tone
        c.lineWidth = wide * inset * fullness
        c.stroke(path)
      }
    }
    c.restore()
  }
  flow(pipe, 22, (40 + 170 * share) * fullness)
  flow(tail, 24, (26 + 100 * share) * fullness)
  // Trash rack and gate.
  c.fillStyle = '#39444d'
  for (let x = 352; x < 372; x += 4) c.fillRect(x, lip - 3, 1.8, 31)
  c.fillStyle = metal(c, 374, 386)
  const lift = 26 * share
  c.fillRect(375, lip - 20 - lift, 9, 40)
  c.fillRect(371, lip - 26, 17, 5)
  bevel(c, shape([[375, lip - 20 - lift], [384, lip - 20 - lift], [384, lip + 20 - lift], [375, lip + 20 - lift]]), '#fff', '#0008', 0.8)

  hall(c)
  machine(c, turbine, spin, time, share)
  pylons(c, time, share)
  arrow(c, [[330, 84], [300, 86], [262, 88], [226, 94]], 9, '#ffffff', '#46a9c4', 0.35 + 0.6 * left)
}

/** The powerhouse, cut open inside the rock. */
function hall(c: Ink) {
  const room = shape([[436, 172], [446, 160], [580, 160], [590, 172], [590, 286], [436, 286]])
  shadow(c, room, '#000c', 10, 0, 0)
  c.fillStyle = fade(c, [0, 160], [0, 286], [[0, '#f2ead2'], [0.6, '#cfc3a0'], [1, '#8d8263']])
  c.fill(room)
  c.fillStyle = '#0000001f'
  for (let x = 450; x < 586; x += 22) c.fillRect(x, 162, 2, 120)
  bevel(c, room, '#0008', '#fff6', 1.5)
  c.fillStyle = '#6f6650'
  c.fillRect(436, 282, 154, 6)
  // Overhead crane, there to lift the machine out for repair.
  c.fillStyle = '#d9a514'
  c.fillRect(440, 176, 146, 6)
  c.fillStyle = '#3a2c00'
  for (let x = 442; x < 582; x += 12) c.fill(shape([[x, 176], [x + 5, 176], [x + 1, 182], [x - 4, 182]]))
  c.fillStyle = metal(c, 552, 566)
  c.fillRect(552, 182, 14, 9)
  c.fillStyle = '#333'
  c.fillRect(558.4, 191, 1.4, 14)
}

function machine(c: Ink, turbine: Turbine, spin: number, time: number, share: number) {
  const x = 486
  const angle = time * spin * 2 * Math.PI
  // Shaft.
  c.fillStyle = metal(c, x - 5, x + 5)
  c.fillRect(x - 5, 244, 10, 62)
  // Generator: windings around a rotor with bright poles passing.
  const drum = shape([[x - 38, 212], [x + 38, 212], [x + 38, 256], [x - 38, 256]])
  shadow(c, drum, '#0009', 8, 3, 4)
  c.fillStyle = metal(c, x - 38, x + 38)
  c.fill(drum)
  c.fillStyle = '#1d262c'
  c.fillRect(x - 31, 222, 62, 25)
  for (let k = 0; k < 10; k++) {
    const turn = (angle + (k * 2 * Math.PI) / 10) % (2 * Math.PI)
    if (Math.cos(turn) < 0) continue
    const at = x + Math.sin(turn) * 29
    const w = Math.max(1, 8 * Math.cos(turn))
    c.fillStyle = k % 2 ? '#d98a3a' : '#b0451f'
    c.fillRect(at - w / 2, 223, w, 23)
    c.fillStyle = '#ffe6bd66'
    c.fillRect(at - w / 2, 223, Math.max(0.8, w * 0.25), 23)
  }
  c.fillStyle = metal(c, x - 20, x + 20)
  c.fill(shape([[x - 20, 212], [x - 13, 202], [x + 13, 202], [x + 20, 212]]))
  bevel(c, drum, '#ffffffb0', '#0009', 1.2)
  if (share > 0.02) {
    c.save()
    c.globalCompositeOperation = 'screen'
    const glow = c.createRadialGradient(x, 234, 4, x, 234, 62)
    glow.addColorStop(0, `rgb(255 214 120 / ${0.42 * share})`)
    glow.addColorStop(1, '#ffd67800')
    c.fillStyle = glow
    c.fillRect(x - 62, 172, 124, 124)
    c.restore()
  }
  runner(c, turbine, x, 318, angle)
}

/** The wheel, drawn for its kind and turned by the clock. */
function runner(c: Ink, turbine: Turbine, x: number, y: number, angle: number) {
  const casing = new Path2D()
  casing.ellipse(x, y, 40, 24, 0, 0, 2 * Math.PI)
  shadow(c, casing, '#000a', 8, 2, 4)
  c.fillStyle = metal(c, x - 40, x + 40)
  c.fill(casing)
  const inside = new Path2D()
  inside.ellipse(x, y, 32, 18, 0, 0, 2 * Math.PI)
  c.fillStyle = '#0a2c38'
  c.fill(inside)
  c.save()
  c.clip(inside)
  const blades = { Kaplan: 5, Francis: 13, Pelton: 18 }[turbine]
  for (let k = 0; k < blades; k++) {
    const a = angle + (k * 2 * Math.PI) / blades
    const at = (r: number, turn = 0): Point => [x + Math.cos(a + turn) * r, y + Math.sin(a + turn) * r * 0.56]
    const lit = 0.5 + 0.5 * Math.cos(a - 2.4)
    c.fillStyle = `rgb(${120 + 120 * lit} ${134 + 112 * lit} ${142 + 106 * lit})`
    if (turbine === 'Kaplan') c.fill(shape([at(6, -0.24), at(28, -0.34), at(30, 0.2), at(6, 0.3)]))
    else if (turbine === 'Francis') {
      c.beginPath()
      c.moveTo(...at(9))
      c.quadraticCurveTo(...at(19, 0.42), ...at(29, 0.3))
      c.lineTo(...at(29, 0.42))
      c.quadraticCurveTo(...at(18, 0.62), ...at(9, 0.26))
      c.fill()
    } else {
      const [bx, by] = at(25)
      dot(c, bx - 1.4, by, 3)
      dot(c, bx + 1.6, by + 0.6, 3)
    }
  }
  if (turbine === 'Pelton') {
    c.strokeStyle = '#a9b6be'
    c.lineWidth = 3
    c.beginPath()
    c.ellipse(x, y, 20, 11, 0, 0, 2 * Math.PI)
    c.stroke()
    c.strokeStyle = '#dffaff'
    c.lineWidth = 3.4
    c.stroke(line([[x - 40, y + 9], [x - 14, y + 10]]))
  }
  c.restore()
  c.fillStyle = metal(c, x - 8, x + 8)
  c.beginPath()
  c.ellipse(x, y, 8, 5, 0, 0, 2 * Math.PI)
  c.fill()
  bevel(c, casing, '#ffffffc0', '#0009', 1.2)
}

function pylons(c: Ink, time: number, share: number) {
  const tops: Point[] = []
  for (const [x, foot, tall] of [[600, lip + 3, 74], [656, lip + 1, 54]] as const) {
    c.strokeStyle = '#2c353b'
    c.lineWidth = tall / 40
    const w = tall * 0.13
    c.stroke(line([[x - w, foot], [x - w * 0.24, foot - tall], [x + w * 0.24, foot - tall], [x + w, foot]]))
    for (let k = 0; k < 5; k++) {
      const a = k / 5
      const b = (k + 1) / 5
      c.stroke(line([[x - w * (1 - a * 0.76), foot - tall * a], [x + w * (1 - b * 0.76), foot - tall * b]]))
      c.stroke(line([[x + w * (1 - a * 0.76), foot - tall * a], [x - w * (1 - b * 0.76), foot - tall * b]]))
    }
    for (const arm of [0.82, 0.98]) c.stroke(line([[x - tall * 0.2, foot - tall * arm], [x + tall * 0.2, foot - tall * arm]]))
    tops.push([x, foot - tall * 0.98])
  }
  c.strokeStyle = '#20282d'
  c.lineWidth = 0.9
  const wires: [Point, Point, Point][] = [
    [[540, 160], [560, 130], [588, tops[0]![1]]],
    [[614, tops[0]![1]], [634, 62], [646, tops[1]![1]]],
    [[666, tops[1]![1]], [676, 76], [690, 78]],
  ]
  wires.forEach(([from, bend, to], i) => {
    const wire = new Path2D()
    wire.moveTo(...from)
    wire.quadraticCurveTo(...bend, ...to)
    c.stroke(wire)
    if (share < 0.02) return
    const t = (time * 0.9 + i * 0.3) % 1
    const at = (n: 0 | 1) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * bend[n] + t * t * to[n]
    const glow = c.createRadialGradient(at(0), at(1), 0, at(0), at(1), 7)
    glow.addColorStop(0, '#fffbe0')
    glow.addColorStop(1, '#ffe14a00')
    c.fillStyle = glow
    c.fillRect(at(0) - 7, at(1) - 7, 14, 14)
  })
}
