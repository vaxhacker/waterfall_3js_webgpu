import type { Diagram, Subject } from '@waterfallsim/studio/encyclopedia/entry'
import type { Ink, Point } from '@waterfallsim/studio/ui/reference/brush'
import * as bow from '@waterfallsim/studio/ui/encascada/pictures/bow'
import * as channel from '@waterfallsim/studio/ui/encascada/pictures/channel'
import * as columns from '@waterfallsim/studio/ui/encascada/pictures/columns'
import * as falling from '@waterfallsim/studio/ui/encascada/pictures/falling'
import * as miniature from '@waterfallsim/studio/ui/encascada/pictures/miniature'
import { beds, broadFall, columnWall, dapple, melt } from '@waterfallsim/studio/ui/encascada/pictures/montage'
import * as pool from '@waterfallsim/studio/ui/encascada/pictures/pool'
import * as power from '@waterfallsim/studio/ui/encascada/pictures/power'
import * as retreat from '@waterfallsim/studio/ui/encascada/pictures/retreat'
import * as sunlight from '@waterfallsim/studio/ui/encascada/pictures/sunlight'
import * as year from '@waterfallsim/studio/ui/encascada/pictures/year'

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
  miniature: plate(miniature.size, (c) => miniature.paintMiniature(c, miniature.example, 4)),
  pool: plate(pool.size, (c) => pool.paintPool(c, { height: 51, perMeter: 3.8, depth: 14, stone: 1.4 }, 4)),
  bow: plate(bow.size, (c) => bow.paintBowView(c, 24, 0.9, 4), 1.1, [0.4, 0.4]),
  columns: plate(columns.size, (c) => columns.paintColumns(c, { across: 1, down: 5.7, up: 2.9, thick: 14 }, 4), 1.1),
  power: plate(power.size, (c) => power.paintPower(c, { share: 0.5, flow: 300, head: 80, turbine: 'Francis', spin: 1 }, 4), 1.05, [0.6, 0.6]),
  reflection: plate(sunlight.size, (c) => sunlight.paintMirror(c, 1.55, 2)),
  haze: plate(sunlight.size, (c) => sunlight.paintHaze(c, 0.1, 0.55, 25, 2)),
  year: plate(year.size, (c) => year.paintYear(c, { share: 2.2, month: 4 }, 4), 1.1),
}

export const subjectPictures = {
  falls: (c, w, h) => {
    c.translate(0, -h * 0.12)
    broadFall(c, w, h * 1.3)
  },
  water: diagramPictures.bow,
  rivers: diagramPictures.channel,
  rock: (c, w, h) => {
    beds(c, w, h)
    melt(c, { x: w * 0.34, y: 0, width: w * 0.66, height: h, left: 0.4 }, (ink, sw, sh) => columnWall(ink, sw, sh * 1.2, 7))
    dapple(c, w, h, 3, 0.2)
  },
} satisfies Partial<Record<Subject, PaintKey>>
