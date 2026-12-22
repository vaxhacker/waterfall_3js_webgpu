import type { Diagram, Subject } from '../../../encyclopedia/entry'
import { dice, dot, fade, line, shape, texture, type Ink, type Point } from '../../reference/brush'
import { rock } from '../rocks'
import { fallingStrip, mist } from '../water'
import * as bow from './bow'
import * as channel from './channel'
import * as columns from './columns'
import * as falling from './falling'
import { beds, broadFall, columnWall, dapple, melt, ragged } from './montage'
import * as pool from './pool'
import * as power from './power'
import * as retreat from './retreat'
import * as year from './year'

export type PaintKey = (ink: Ink, width: number, height: number) => void

/** A diagram as a small still picture, cropped to fill its frame. */
const plate = ({ width, height }: { width: number; height: number }, paint: (c: Ink) => void, close = 1, [x, y]: Point = [0.5, 0.5]): PaintKey => (c, w, h) => {
  const scale = Math.max(w / width, h / height) * close
  c.translate((w - width * scale) * x, (h - height * scale) * y)
  c.scale(scale, scale)
  paint(c)
}
export const diagramPictures: Record<Diagram, PaintKey> = {
  retreat: plate(retreat.size, (c) => retreat.paintRetreat(c, { cut: 10715, cap: 30, strength: 1, account: 'beam' }, 4), 1.1, [0.7, 0.7]),
  falling: plate(falling.size, (c) => falling.paintFalling(c, { height: 51, drop: 3, time: 2.4 }, 4), 1.05, [0.4, 0.6]),
  channel: plate(channel.size, (c) => channel.paintChannel(c, { width: 14, depth: 1.6, speed: 2.2 }, 4)),
  pool: plate(pool.size, (c) => pool.paintPool(c, { height: 51, perMeter: 3.7, depth: 14, stone: 1.4 }, 4)),
  bow: plate(bow.size, (c) => bow.paintBowView(c, 24, 0.9, 4), 1.1, [0.4, 0.4]),
  columns: plate(columns.size, (c) => columns.paintColumns(c, { across: 1, down: 5.7, up: 2.9, thick: 14 }, 4), 1.1),
  power: plate(power.size, (c) => power.paintPower(c, { share: 0.5, head: 80, turbine: 'Francis', spin: 1 }, 4), 1.05, [0.6, 0.6]),
  year: plate(year.size, (c) => year.paintYear(c, { share: 2.2, month: 4 }, 4), 1.1),
}

/** Swifts over the spray of a dark, dripping cliff. */
const life: PaintKey = (c, w, h) => {
  c.fillStyle = fade(c, [0, 0], [w, 0], [[0, '#20332e'], [1, '#9db7bd']])
  c.fillRect(0, 0, w, h)
  const wall = shape([[0, 0], ...ragged([[w * 0.62, 0], [w * 0.5, h * 0.5], [w * 0.56, h]], h * 0.05, 7, 2), [0, h]])
  texture(c, wall, rock('crag'), h / 420)
  c.fillStyle = fade(c, [0, 0], [w * 0.6, 0], [[0, '#0b2a16b8'], [1, '#4f7a3a66']])
  c.fill(wall)
  for (let i = 0; i < 34; i++) fallingStrip(c, { x: w * (0.72 + 0.006 * i), width: w * 0.007, top: 0, bottom: h, meters: 30, time: 4, column: i / 34 })
  mist(c, { x: w * 0.78, y: h, spread: w * 0.3, rise: h * 0.8, size: h * 0.3, time: 4, amount: 0.7, count: 40 })
  c.lineCap = 'round'
  for (const [x, y, size, turn] of [[0.3, 0.3, 0.15, -0.3], [0.52, 0.2, 0.1, 0.25], [0.44, 0.6, 0.12, -0.1], [0.68, 0.46, 0.08, 0.35]] as const) {
    c.save()
    c.translate(w * x, h * y)
    c.rotate(turn)
    const s = h * size
    c.fillStyle = '#0a0f12'
    // Long bowed wings on a short body.
    c.beginPath()
    c.moveTo(-2 * s, 0.55 * s)
    c.quadraticCurveTo(-0.9 * s, -0.75 * s, 0, -0.1 * s)
    c.quadraticCurveTo(0.9 * s, -0.75 * s, 2 * s, 0.55 * s)
    c.quadraticCurveTo(0.9 * s, -0.2 * s, 0.2 * s, 0.22 * s)
    c.lineTo(0.12 * s, 0.85 * s)
    c.lineTo(-0.12 * s, 0.85 * s)
    c.lineTo(-0.2 * s, 0.22 * s)
    c.quadraticCurveTo(-0.9 * s, -0.2 * s, -2 * s, 0.55 * s)
    c.fill()
    c.restore()
  }
}
/** Water as the simulator keeps it: a cloud of points falling past a grid. */
const set: PaintKey = (c, w, h) => {
  c.fillStyle = fade(c, [0, 0], [0, h], [[0, '#22384c'], [1, '#101d2a']])
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#6d8ea84d'
  c.lineWidth = 0.6
  for (let i = 0; i <= 10; i++) {
    c.stroke(line([[w * (0.5 + (i - 5) * 0.06), h * 0.72], [w * (0.5 + (i - 5) * 0.16), h]]))
    c.stroke(line([[0, h * (0.72 + 0.28 * (i / 10) ** 1.7)], [w, h * (0.72 + 0.28 * (i / 10) ** 1.7)]]))
  }
  c.strokeStyle = '#9db9cd'
  c.lineWidth = 1
  c.stroke(line([[0, h * 0.2], [w * 0.34, h * 0.2], [w * 0.34, h * 0.78]]))
  c.stroke(line([[w * 0.34, h * 0.2], [w * 0.46, h * 0.1], [w, h * 0.1]]))
  const random = dice(4711)
  for (let i = 0; i < 900; i++) {
    const t = random()
    const side = random()
    const x = w * (0.35 + side * 0.36 + 0.09 * t + (random() - 0.5) * 0.03 * t)
    const y = h * (0.19 - side * 0.07 + 0.62 * t * t + (random() - 0.5) * 0.02)
    c.fillStyle = `rgb(${120 + 110 * t} ${190 + 50 * t} 240 / ${0.45 + 0.5 * random()})`
    dot(c, x, y, 0.5 + random() * 0.7)
  }
}
export const subjectPictures: Record<Subject, PaintKey> = {
  falls: (c, w, h) => {
    c.translate(0, -h * 0.12)
    broadFall(c, w, h * 1.3)
  },
  water: diagramPictures.bow,
  rock: (c, w, h) => {
    beds(c, w, h)
    melt(c, { x: w * 0.34, y: 0, width: w * 0.66, height: h, left: 0.4 }, (ink, sw, sh) => columnWall(ink, sw, sh * 1.2, 7))
    dapple(c, w, h, 3, 0.2)
  },
  life,
  people: diagramPictures.power,
  set,
}
