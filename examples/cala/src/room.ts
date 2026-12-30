import { brush, clamp, type Brush } from '@waterfallsim/studio/ui/plate-brush'
import { frame, type Frame } from '@calastudio/sdk/frame'
import { type Design, columns, rows } from '@calastudio/sdk/document'
import { Fountain } from '@calastudio/sdk/water'
import type { FrameTime } from '@calastudio/sdk/clock'
import { SheetImage } from '@calastudio/sdk/paint'
import { arbor, agave, bougainvillea, lemonTree } from '@calastudio/sdk/garden'
import {
  coping,
  lights,
  paper,
  plaster,
  poolLight,
  reflectPool,
  rect,
  seascape,
  type Light,
} from '@calastudio/sdk/coast'
export { lights, type Light } from '@calastudio/sdk/coast'

export interface RoomOptions {
  light?: Light
  dry?: boolean
  time?: FrameTime
}
function arch(p: Brush, f: Frame, light: Light) {
  const { c, lin, shape, segment } = p
  const { w, h, x, tall, y } = f
  const left = tall ? -36 : -68
  const right = tall ? w + 36 : x - 87
  const base = tall ? y - 74 : h * 0.661
  const top = tall ? -w * 0.21 : 67
  const radius = (right - left) / 2
  const centre = left + radius
  const shoulder = Math.min(top + radius, base - 45)
  const opening = (margin: number) => {
    c.beginPath()
    c.moveTo(left - margin, base)
    c.lineTo(left - margin, shoulder)
    c.ellipse(centre, shoulder, radius + margin, shoulder - top + margin, 0, Math.PI, Math.PI * 2)
    c.lineTo(right + margin, base)
    c.closePath()
  }
  opening(39)
  c.fillStyle = '#b9764d'
  c.fill()
  c.strokeStyle = '#ffe1a7'
  c.lineWidth = 6
  c.stroke()
  opening(33)
  c.fillStyle = lin(0, top, 0, base, '#ffedb6', '#d3a16f', '#ffdeb2')
  c.fill()
  opening(20)
  c.fillStyle = '#be7e54'
  c.fill()
  opening(15)
  c.fillStyle = '#784330'
  c.fill()
  for (let i = 0; i < 11; i++) {
    const angle = (i * Math.PI) / 10
    const point = (z: number) =>
      [centre + Math.cos(angle) * (radius + z), shoulder - Math.sin(angle) * (shoulder - top + z)] as const
    segment(...point(15), ...point(38), '#935738a8', 1.6)
  }
  c.save()
  opening(0)
  c.clip()
  const shoreTop = tall ? Math.max(-20, h * 0.05 - 100) : Math.min(top, 0)
  seascape(c, left, shoreTop, right - left, base - shoreTop, light)
  rect(c, right - 22, 0, 22, base, '#bf734a')
  rect(c, right - 16, 0, 16, base, '#ffdb9a')
  c.restore()
  if (!tall) {
    rect(
      c,
      right + 7,
      shoulder,
      25,
      base - shoulder,
      lin(right + 7, 0, right + 32, 0, '#b97147', '#ffdb9c', '#df965f'),
    )
    for (let i = 0; i < 5; i++)
      rect(c, right + 9, shoulder + 2 + ((base - shoulder) * i) / 5, 25, 2, '#93522265')
    coping(p, right - 5, shoulder - 12, 50, 21)
    shape(
      [
        [right + 39, shoulder - 1],
        [right + 55, shoulder + 6],
        [right + 55, base],
        [right + 39, base],
      ],
      '#65312443',
    )
  }
  coping(p, 0, base - 9, tall ? w : right + 57, 37)
  rect(c, 0, base + 27, tall ? w : right + 57, 15, '#57252247')
  if (tall) {
    rect(c, 0, base + 43, w, 8, '#9c5039')
    rect(c, 0, base + 52, w, 3, '#ffeaba')
  }
}
function panel(p: Brush, f: Frame, source: HTMLCanvasElement) {
  const { c, lin, segment } = p
  const { x, y, panelW: w, panelH: h } = f
  const band = (n: number, ink: string) => rect(c, x - n, y - n, w + 2 * n, h + 2 * n, ink)
  rect(c, x - 16, y - 15, w + 62, h + 64, '#61342339')
  band(33, '#9c593d')
  band(31, '#fff2bc')
  band(27, '#db9764')
  band(24, '#efc997')
  band(17, '#be7d5b')
  band(15, '#ffe3ae')
  band(12, '#534e46')
  band(10, '#e7b36b')
  band(8, '#16435b')
  for (let i = 0; i <= columns; i++) {
    const u = x + (i * w) / columns,
      t = i === 0 ? -31 : i === columns ? 31 : 0
    segment(u, y - 13, u + t, y - 31, '#71462e85', 1.2)
    segment(u, y + h + 13, u + t, y + h + 31, '#71462e85', 1.2)
  }
  for (let i = 1; i < rows; i++) {
    segment(x - 14, y + (i * h) / rows, x - 31, y + (i * h) / rows, '#71462e87', 1.2)
    segment(x + w + 14, y + (i * h) / rows, x + w + 31, y + (i * h) / rows, '#71462e87', 1.2)
  }
  c.drawImage(source, x, y, w, h)
  rect(c, x, y, w, h, lin(x, y, x + 17, y, '#190d2077', '#170e2200'))
  rect(c, x, y, w, h, lin(x, y, x, y + 17, '#1006259c', '#170e2200'))
  rect(c, x, y, w, h, lin(x, y, x + w, y + h, '#ffddad42', '#ffeca900', '#54213116'))
}

function sunlight(p: Brush, f: Frame, light: Light, shade: number) {
  const { c, shape, lin } = p
  const { w, h, water } = f
  c.save()
  c.beginPath()
  c.rect(f.tall ? 0 : f.x - 48, f.tall ? f.y - 33 : 0, w, water)
  c.clip()
  const depth = shade / 100
  c.globalAlpha = Math.min(1, depth * 3)
  const start = w * (0.96 - 0.6 * depth)
  shape(
    [
      [start, 0],
      [w, 0],
      [w, water],
      [w * 0.998, water],
    ],
    '#32243a38',
  )
  shape(
    [
      [0, 0],
      [w, 0],
      [w, 82],
      [w * 0.41, 36],
      [w * 0.36, 43],
      [w * 0.33, 46],
      [w * 0.29, 70],
      [0, 73],
    ],
    '#2c284a28',
  )
  c.scale(1, 0.3 + 2 * depth)
  arbor(c, w, h, w * (0.94 - 0.77 * depth))
  c.restore()
  if (light === 'Apricot') rect(c, 0, 0, w, water, lin(0, water, w, 0, '#ffaf5057', '#ffc4743b', '#940f462b'))
  if (light === 'Twilight')
    rect(c, 0, 0, w, water, lin(w * 0.22, 0, w, 0, '#22245d73', '#70276450', '#16205c9d'))
}

function architecture(p: Brush, f: Frame, light: Light) {
  const { w, h, water, tall } = f
  const { c, lin, segment } = p
  rect(c, 0, 0, w, h, lin(0, 0, w * 0.38, water, '#eb965e', '#f7c183', '#ffdea2', '#eca169'))
  plaster(p, 0, 0, w, water)
  arch(p, f, light)
  const floor = water - (tall ? 54 : 52)
  rect(c, 0, floor, w, water - floor, lin(0, floor, 0, water, '#9d5537', '#eca471', '#efbd81'))
  segment(0, floor, w, floor, '#964d2e', 5)
  for (let a = -20; a <= w + 50; a += 146) segment(a, floor, a + (a - w * 0.5) * 0.08, water, '#5e251f66', 2)
}
function surroundings(p: Brush, f: Frame) {
  const { w, x, y, panelW, water, tall } = f
  const { c, shape, dot, rand } = p
  if (!tall) {
    const reach = Math.min(1.08, (w - x - panelW) / 332)
    const trunk = w - 67 * reach
    shape(
      [
        [trunk - 40, water - 26],
        [w, water - 4],
        [w, water - 9],
        [trunk - 270, water - 52],
      ],
      '#2e213440',
    )
    lemonTree(c, trunk, water - 22, reach)
    agave(c, 44, water - 27, Math.min(0.94, x / 516), true)
    agave(c, Math.min(194, x * 0.54), water - 16, Math.min(0.5, x / 640))
  } else {
    agave(c, 2, water - 17, Math.min(0.58, (water - y - f.panelH - 20) / 470), true)
    agave(c, w - 38, water - 16, Math.min(0.6, (water - y - f.panelH - 20) / 470))
    agave(c, w - 132, water - 12, Math.min(0.34, (water - y - f.panelH - 20) / 470), true)
  }
  coping(p, 0, water - 18, w, 26, 124)
  for (let i = 0; i < 45; i++) {
    const u = rand(0, 1) * 0.16,
      v = rand(water - 23, water - 6)
    dot(
      (i % 4 ? u : 1 - u) * w,
      v,
      rand(4, 10),
      p.choose(['#cd3663', '#ff8d64', '#a91b50']),
      rand(1.5, 3.5),
      rand(-0.47, 0.47),
    )
  }
}
function finish(p: Brush, f: Frame, light: Light) {
  const { w, h, x, y, panelW, water, tall } = f
  const { c, lin, soft } = p
  poolLight(p, w, h, water + 8, light)
  if (tall) {
    bougainvillea(c, w, -18, 0.88, true)
    bougainvillea(c, 0, -54, 0.64, false)
  } else {
    bougainvillea(c, 0, -46, Math.max(0.93, x / 440), false)
    bougainvillea(c, w, -33, Math.max(0.91, (w - x - panelW) / 275), true)
  }
  if (light === 'Apricot') soft(w * 0.19, h * 0.33, w * 0.49, h * 0.5, '#ffc36146')
  if (light === 'Twilight') {
    rect(c, 0, 0, w, h, lin(0, 0, 0, h, '#15194847', '#0e193626'))
    soft(x + panelW * 0.52, y + panelW * 0.18, panelW * 0.78, panelW * 0.61, '#ffcc7d47')
  }

  paper(c, 1.24)
}

function surface(
  canvas: HTMLCanvasElement,
  f: Frame,
  light: Light,
  draw: (p: Brush, f: Frame, light: Light) => void,
  seed: number,
) {
  const layer = document.createElement('canvas')
  layer.width = canvas.width
  layer.height = canvas.height
  const c = layer.getContext('2d')!
  c.scale(canvas.width / f.w, canvas.height / f.h)
  draw(brush(c, seed), f, light)
  return layer
}

function makeLayers(canvas: HTMLCanvasElement, f: Frame, light: Light) {
  return {
    light,
    base: surface(canvas, f, light, architecture, 6333),
    pots: surface(canvas, f, light, surroundings, 2271),
    reflections: document.createElement('canvas'),
    highlights: surface(canvas, f, light, finish, 6961),
  }
}

/** A caller-owned, deterministic renderer for the desktop or any other host.
 * Three static layers stay in memory while the light and canvas size stay the same.
 * All designs can be repainted through the same instance. */
export class CourtyardPainter {
  private readonly sheet = new SheetImage()
  private readonly current = new Fountain()
  private layers: ReturnType<typeof makeLayers> | undefined
  draw(canvas: HTMLCanvasElement, design: Design, options: RoomOptions = {}): Frame {
    const c = canvas.getContext('2d')
    if (!c) throw Error('Cala needs a 2D canvas.')
    const { light = design.light, dry = false } = options
    if (!lights.includes(light)) throw new TypeError('Unknown light')
    const f = frame(canvas.width, canvas.height)
    const { w, h, panelW, water } = f
    if (
      !this.layers ||
      this.layers.light !== light ||
      this.layers.base.width !== canvas.width ||
      this.layers.base.height !== canvas.height
    ) {
      this.layers = makeLayers(canvas, f, light)
    }
    const { base, pots, highlights, reflections } = this.layers
    const dpi = canvas.width / w
    const unit = 2 * Math.ceil(clamp((panelW * dpi) / columns, 56, 150) / 2)
    const panelImage = this.sheet.source(design, unit)
    const p = brush(c, 6333)
    c.save()
    c.resetTransform()
    c.drawImage(base, 0, 0)
    c.save()
    c.scale(dpi, dpi)
    panel(p, f, panelImage)
    sunlight(p, f, light, design.shade)
    c.restore()
    c.drawImage(pots, 0, 0)
    c.save()
    c.scale(dpi, dpi)
    reflectPool(p, w, h, water + 8, reflections)
    c.restore()
    c.drawImage(highlights, 0, 0)
    if (!dry) {
      c.scale(dpi, dpi)
      this.current.draw(c, design, f, options.time ?? { seconds: 0, distance: 0, paused: true })
    }
    c.restore()
    return f
  }
  clear() {
    this.layers = undefined
    this.sheet.clear()
  }
}

/** Single-frame version for export. The default time is the start of the loop. */
export function drawCourtyard(canvas: HTMLCanvasElement, design: Design, options: RoomOptions = {}) {
  return new CourtyardPainter().draw(canvas, design, options)
}
