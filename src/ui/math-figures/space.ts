import { orbitAt } from '@waterfallsim/studio/scene/orrery'
import { escapeCount, orbitStep, type OrbitShape } from '@waterfallsim/studio/scene/math-figures'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { plotInk, type PlotPen, type Point } from '@waterfallsim/studio/ui/plot-pen'
import { sky } from '@waterfallsim/studio/ui/math-figures/light'
import { show, steps, type MathFigure } from '@waterfallsim/studio/ui/math-figures/frame'

const ramp = [[7, 22, 28], [20, 72, 110], [51, 140, 237], [190, 225, 250], [255, 214, 120], [231, 102, 36], [60, 20, 40]] as const
const shades = steps(256).map((i) => {
  const at = (i / 255) * (ramp.length - 1), low = Math.min(ramp.length - 2, Math.floor(at)), u = at - low
  return [0, 1, 2].map((k) => ramp[low]![k]! + (ramp[low + 1]![k]! - ramp[low]![k]!) * u)
})
type Start = (x: number, y: number) => readonly [number, number, number, number]
interface Picture { key: string, width: number, canvas: HTMLCanvasElement }
/** How many pixels a picture may take while its shape is moving. */
const draft = 110
const range = 3.2

/** Paints escape counts once and keeps them until the shape changes. A shape
 * on the move gets a small picture, and a sharp one when it comes to rest. */
class EscapePicture {
  private kept?: Picture
  private changed = 0
  draw(pen: PlotPen, key: string, shape: OrbitShape, budget: number, start: Start) {
    key += `|${shape.orbitFold}|${shape.orbitCubic}|${shape.orbitConjugate}|${pen.width}|${pen.height}`
    const now = performance.now(), full = Math.round(pen.width)
    if (this.kept?.key !== key) {
      this.changed = now
      this.paint(pen, key, draft, shape, budget, start)
      pen.later(220)
    } else if (this.kept.width < full) {
      if (now - this.changed >= 200) this.paint(pen, key, full, shape, budget, start)
      else pen.later(220)
    }
    pen.c.imageSmoothingEnabled = true
    pen.c.drawImage(this.kept!.canvas, 0, 0, pen.width, pen.height)
  }
  private paint(pen: PlotPen, key: string, width: number, shape: OrbitShape, budget: number, start: Start) {
    const canvas = this.kept?.canvas ?? document.createElement('canvas'), height = Math.round((width * pen.height) / pen.width)
    canvas.width = width
    canvas.height = height
    const c = canvas.getContext('2d')!, image = c.createImageData(width, height)
    for (let j = 0, at = 0; j < height; j++) for (let i = 0; i < width; i++, at += 4) {
      const p = plane.from(pen, { x: ((i + 0.5) * pen.width) / width, y: ((j + 0.5) * pen.height) / height })
      const count = escapeCount(shape, ...start(p.x, p.y), budget)
      const [r, g, b] = count < 0 ? [2, 8, 12] : shades[Math.min(255, Math.round(255 * Math.sqrt(count / budget)))]!
      image.data[at] = r!
      image.data[at + 1] = g!
      image.data[at + 2] = b!
      image.data[at + 3] = 255
    }
    c.putImageData(image, 0, 0)
    this.kept = { key, width, canvas }
  }
}
/** The complex plane, with the same scale both ways. */
const plane = {
  scale: (size: { width: number, height: number }) => Math.min(size.width / 4, size.height / (range * 0.84)),
  from(size: { width: number, height: number }, p: Point): Point {
    const k = plane.scale(size)
    return { x: (p.x - size.width / 2) / k, y: (p.y - size.height / 2) / k }
  },
  to(size: { width: number, height: number }, p: Point): Point {
    const k = plane.scale(size)
    return { x: size.width / 2 + p.x * k, y: size.height / 2 + p.y * k }
  },
}
const julias = new EscapePicture(), maps = new EscapePicture()
const constant = (s: Settings) => `c = ${show(s.juliaX, 3)} ${s.juliaY < 0 ? '−' : '+'} ${show(Math.abs(s.juliaY), 3)}i`

const julia: MathFigure = {
  id: 'julia', name: 'The Julia set in the lens', height: 210,
  note: ({ s }) => constant(s) + (s.julia > 0 ? '' : '. Hidden while Julia mix is 0.'),
  draw(pen, { s }) {
    julias.draw(pen, `${s.juliaX}|${s.juliaY}`, s, 70, (x, y) => [x, y, s.juliaX, s.juliaY])
    // Follow one point through the formula.
    const from = pen.pointer ? plane.from(pen, pen.pointer) : { x: 0, y: 0 }
    let at: [number, number] = [from.x, from.y]
    const trail = [plane.to(pen, from)]
    for (let i = 0; i < 40 && Math.hypot(...at) < 4; i++) {
      at = orbitStep(s, ...at, s.juliaX, s.juliaY)
      trail.push(plane.to(pen, { x: at[0], y: at[1] }))
    }
    pen.line(trail, '#ffffff70', 1)
    for (const p of trail) pen.disc(p, 2, '#fff')
    pen.dot(trail[0]!, plotInk.series[1], 4)
    pen.text(pen.pointer ? 'path of this point' : 'path of zero. Point to try another.', { x: 8, y: pen.height - 10 }, plotInk.text)
  },
}
const map: MathFigure = {
  id: 'map', name: 'Map of every Julia set', height: 210, free: true,
  note: () => 'Each point is one value of c. Drag to choose.',
  draw(pen, { s }) {
    maps.draw(pen, '', s, 60, (x, y) => [0, 0, x, y])
    const at = plane.to(pen, { x: s.juliaX, y: s.juliaY })
    pen.line([{ x: at.x, y: 0 }, { x: at.x, y: pen.height }], '#ffffff55', 1)
    pen.line([{ x: 0, y: at.y }, { x: pen.width, y: at.y }], '#ffffff55', 1)
    pen.ring(at, 8, '#fff', 2)
    pen.dot(at, plotInk.series[1], 4)
    pen.text(constant(s), { x: at.x + 13, y: at.y - 13 }, plotInk.text)
  },
  drag(at, size) {
    const p = plane.from({ width: size.x, height: size.y }, at)
    const hold = (value: number, most: number) => Number(Math.min(most, Math.max(-most, value)).toFixed(3))
    return { juliaX: hold(p.x, 1.6), juliaY: hold(p.y, 1.2) }
  },
  undo: ({ base }) => ({ juliaX: base.juliaX, juliaY: base.juliaY }),
}
const kepler: MathFigure = {
  id: 'kepler', name: 'The moon’s orbit', height: 180,
  note: ({ s }) => `Eccentricity ${show(s.orreryMoonEcc, 3)}. Equal areas in equal times.`,
  when: ({ s }) => s.orreryEnabled,
  draw(pen, { s, t }) {
    const e = s.orreryMoonEcc, day = s.orreryDay + t * s.orreryRate, scale = (pen.height / 2 - 14) / 1
    const center = { x: pen.width / 2, y: pen.height / 2 }
    // The observer stands at one focus.
    const at = (p: { x: number, y: number }): Point => ({ x: center.x + (p.x + e) * scale, y: center.y - p.y * scale })
    const path = (from: number, to: number, count: number) =>
      steps(count + 1).map((i) => at(orbitAt(s, 'Moon', from + ((to - from) * i) / count)))
    const month = s.orreryMoonPeriod, focus = at({ x: 0, y: 0 })
    for (const i of steps(6)) {
      const from = day - ((i + 1) * month) / 12
      if (i % 2 === 0) pen.fill([focus, ...path(from, from + month / 12, 10)], pen.accent + '33')
    }
    pen.line(path(day, day + month, 96), plotInk.quiet, 1.5)
    pen.dot(focus, plotInk.series[0], 6)
    pen.dot(at(orbitAt(s, 'Moon', day)), '#dfe6ee', 6)
  },
}
export const space = [julia, map, sky, kepler]
