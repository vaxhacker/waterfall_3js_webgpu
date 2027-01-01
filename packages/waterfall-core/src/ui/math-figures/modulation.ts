import { channels, frequency, lfoEnvelope, oscillator } from '@waterfallsim/studio/scene/modulation'
import { plotInk, type Point } from '@waterfallsim/studio/ui/plot-pen'
import { show, steps, type MathFigure, type MathFrame } from '@waterfallsim/studio/ui/math-figures/frame'

const offset = ({ s }: MathFrame, id: (typeof channels)[number], t: number) => oscillator(s, id, t) * s[`depth${id}`]

const scope: MathFigure = {
  id: 'scope', name: 'The four LFOs', lead: true, height: 224,
  note: () => 'Three seconds back, three ahead. Each fills its lane.',
  draw(pen, frame) {
    const { s, signal } = frame, left = 34, right = pen.width - 62, high = (pen.height - 18) / channels.length
    const span = 6, now = (left + right) / 2
    channels.forEach((id, i) => {
      const color = plotInk.series[i]!, middle = 6 + high * (i + 0.5), scale = (high / 2 - 5) / Math.max(1, Math.abs(s[`depth${id}`]))
      const y = (x: number) => middle - offset(frame, id, signal + ((x - now) / (right - left)) * span) * scale
      pen.line([{ x: left, y: middle }, { x: right, y: middle }], plotInk.grid, 1)
      const count = 220, points = steps(count + 1).map((j): Point => { const x = left + ((right - left) * j) / count; return { x, y: y(x) } })
      pen.line(points.slice(0, count / 2 + 1), color)
      pen.c.globalAlpha = 0.45
      pen.line(points.slice(count / 2), color)
      pen.c.globalAlpha = 1
      pen.dot({ x: now, y: y(now) }, color)
      pen.key(id, { x: 8, y: middle }, color)
      pen.text(show(offset(frame, id, signal), 0, '%'), { x: pen.width - 8, y: middle - 7 }, plotInk.text, 'right')
      pen.text(show(frequency(s, id), 2, 'Hz'), { x: pen.width - 8, y: middle + 7 }, plotInk.quiet, 'right', 10)
    })
    pen.line([{ x: now, y: 4 }, { x: now, y: pen.height - 16 }], plotInk.axis, 1)
    pen.text('now', { x: now, y: pen.height - 8 }, plotInk.quiet, 'center', 10)
  },
}
const dials: MathFigure = {
  id: 'dials', name: 'Where each one is in its cycle', height: 104,
  note: () => 'Each ring fills with the strength of its envelope',
  draw(pen, { s, signal }) {
    const clock = s.lfoClock, radius = Math.min(32, pen.width / 8 - 8)
    channels.forEach((id, i) => {
      const center = { x: (pen.width * (i + 0.5)) / 4, y: pen.height / 2 - 6 }, color = plotInk.series[i]!
      const turn = 2 * Math.PI * (clock.cycles[i]! + (signal - clock.time) * frequency(s, id) + s[`phase${id}`] / 360) - Math.PI / 2
      pen.ring(center, radius, plotInk.axis, 3)
      pen.ring(center, radius, color, 3, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * lfoEnvelope(s, id, signal))
      pen.arrow(center, { x: center.x + (radius - 6) * Math.cos(turn), y: center.y + (radius - 6) * Math.sin(turn) }, color)
      pen.text(id, { x: center.x, y: pen.height - 9 }, plotInk.text, 'center')
    })
  },
}
const figure: MathFigure = {
  id: 'figure', name: 'A against B', height: 190,
  note: () => 'A moves it sideways, B up and down. The last eight seconds.',
  draw(pen, frame) {
    const size = pen.height / 2 - 16, center = { x: pen.width / 2, y: pen.height / 2 }, seconds = 8, count = 480
    const { s } = frame
    const at = (t: number): Point => ({ x: center.x + oscillator(s, 'A', t) * size, y: center.y - oscillator(s, 'B', t) * size })
    pen.line([{ x: center.x - size, y: center.y }, { x: center.x + size, y: center.y }], plotInk.grid, 1)
    pen.line([{ x: center.x, y: center.y - size }, { x: center.x, y: center.y + size }], plotInk.grid, 1)
    const path = steps(count + 1).map((i) => at(frame.signal - (seconds * (count - i)) / count)), parts = 12
    for (const part of steps(parts)) {
      pen.c.globalAlpha = 0.08 + (0.92 * (part + 1)) / parts
      pen.line(path.slice((part * count) / parts, ((part + 1) * count) / parts + 1), pen.accent)
    }
    pen.c.globalAlpha = 1
    pen.dot(path.at(-1)!, plotInk.text, 5)
    pen.text('A', { x: center.x + size + 10, y: center.y }, plotInk.text)
    pen.text('B', { x: center.x, y: center.y - size - 8 }, plotInk.text, 'center')
  },
}
export const modulation = [scope, dials, figure]
