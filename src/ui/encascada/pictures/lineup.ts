import { hasHeight, high, low, middle, sayFigure, type FallWithHeight } from '@waterfallsim/studio/encyclopedia/entry'
import { entryOf } from '@waterfallsim/studio/encyclopedia'
import { fade, shape, texture, type Ink } from '@waterfallsim/studio/ui/reference/brush'
import type { PaintBar, PaintGround } from '@waterfallsim/studio/ui/reference/scale-bars'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { deep, fallingStrip, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { ragged } from '@waterfallsim/studio/ui/encascada/pictures/montage'

/** Sky and the pool that every fall lands in. */
export const paintGorge: PaintGround = (c, width, height, foot, seconds) => {
  c.fillStyle = fade(c, [0, 0], [0, foot], [[0, '#3f6d95'], [0.7, '#a9c6d6'], [1, '#d5e2e2']])
  c.fillRect(0, 0, width, foot)
  c.fillStyle = deep(c, foot - 12, height)
  c.fillRect(0, foot - 12, width, 12)
  stream(c, [[0, foot - 12], [width, foot - 12], [width, foot - 4], [0, foot - 4]], seconds, 5, 0.4, 0)
}

/** One fall at the scale of the chart: a slab of cliff as high as the drop,
 * with water that takes as long to come down as it would without air. The
 * paler rock on top is the part that sources disagree about. */
export const paintCliff: PaintBar = (c, { bar, x, width, low, high, foot }, seconds) => {
  const base = foot - 7
  const seed = (bar.name.charCodeAt(0) * 7 + bar.name.length * 13) % 60
  const top = Math.min(high, base - 1)
  const face = shape([[x, base], ...ragged([[x, base], [x, top], [x + width, top], [x + width, base]], base - top > 8 ? 1.4 : 0, seed, 5), [x + width, base]])
  texture(c, face, rock('crag'), 0.22, seed * 4, base)
  c.fillStyle = fade(c, [x, 0], [x + width, 0], [[0, '#fff3d03d'], [0.55, '#0b1a2414'], [1, '#0b1a248c']])
  c.fill(face)
  if (low - high > 1) {
    c.save()
    c.clip(face)
    c.fillStyle = '#e8eef29c'
    c.fillRect(x, high, width, Math.min(low, base) - high)
    c.restore()
  }
  const strand = 2.4
  for (let i = 0; i < 6; i++) fallingStrip(c, { x: x + width / 2 - 3 * strand + i * strand, width: strand + 0.5, top: high, bottom: base + 1, meters: bar.high, time: seconds, column: (seed + i * 2.6) / 97 })
  if (base - top > 10) mist(c, { x: x + width / 2, y: base, spread: 12, rise: Math.min(16, (base - top) * 0.3), size: 9, time: seconds, amount: 0.8, count: 9 })
}
/** Flow and width stand as plain shaded bars. */
export const paintBlock: PaintBar = (c, { x, width, low, high, foot }) => {
  const [a, b] = [Math.min(low, foot - 1), Math.min(high, foot - 1)]
  c.fillStyle = fade(c, [x, 0], [x + width, 0], [[0, '#c9dbe6'], [1, '#8fb2c8']])
  c.fillRect(x, b, width, foot - b)
  c.fillStyle = fade(c, [x, 0], [x + width, 0], [[0, '#5b90b3'], [1, '#24557a']])
  c.fillRect(x, a, width, foot - a)
  c.strokeStyle = '#0f2a3f'
  c.lineWidth = 1
  c.strokeRect(x + 0.5, b + 0.5, width - 1, foot - b)
}

const known = ['rhine', 'gullfoss', 'niagara', 'victoria', 'jog', 'kaieteur', 'yosemite', 'angel'] as const
/** Four well-known falls nearest in height to this one, for scale. */
export function neighbors(fall: FallWithHeight): FallWithHeight[] {
  const ratio = (other: FallWithHeight) => Math.abs(Math.log(middle(other.height) / middle(fall.height)))
  return known.map(entryOf).filter(hasHeight).filter(other => other.id !== fall.id)
    .sort((a, b) => ratio(a) - ratio(b)).slice(0, 4).sort((a, b) => middle(a.height) - middle(b.height))
}
/** A few falls side by side on one small picture, with this one picked out. */
export function paintBeside(c: Ink, { width, height }: { width: number; height: number }, falls: readonly FallWithHeight[], chosen: string) {
  const foot = height - 30
  const top = Math.max(...falls.map((fall) => high(fall.height))) * 1.16
  const y = (value: number) => foot - 7 - (value / top) * (foot - 22)
  const row = [...falls].sort((a, b) => middle(a.height) - middle(b.height))
  paintGorge(c, width, height, foot, 4)
  c.fillStyle = '#fff'
  c.fillRect(0, foot, width, height - foot)
  const pitch = width / row.length
  c.textAlign = 'center'
  row.forEach(({ id, title, height: figure }, i) => {
    const wide = Math.min(40, pitch * 0.62)
    const x = i * pitch + (pitch - wide) / 2
    const text = sayFigure(figure, 'm')
    paintCliff(c, { bar: { id, name: title, low: low(figure), high: high(figure), text }, x, width: wide, low: y(low(figure)), high: y(high(figure)), foot }, 4)
    const mid = x + wide / 2
    c.font = `${id === chosen ? '700 ' : ''}10px Arial, Helvetica, sans-serif`
    c.fillStyle = '#ffffe1e6'
    const say = c.measureText(text).width + 6
    c.fillRect(mid - say / 2, y(high(figure)) - 15, say, 12)
    c.fillStyle = '#000'
    c.fillText(text, mid, y(high(figure)) - 5)
    const words = title.replace(' Falls', '').replace('–', '– ').split(' ')
    const half = words.length > 1 && c.measureText(words.join(' ')).width > pitch - 4 ? Math.ceil(words.length / 2) : words.length
    c.fillText(words.slice(0, half).join(' '), mid, foot + 12)
    c.fillText(words.slice(half).join(' '), mid, foot + 23)
  })
}
