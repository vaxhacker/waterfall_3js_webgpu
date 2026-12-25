import { svg, type TemplateResult } from 'lit'
import { surgeShape } from '../../../simulation/water/surges/surge-kinds'

type ShapeKey = keyof typeof surgeShape.defaults
/** How large the surges are and how fast they follow, and what bends them. */
export const surgeKeys = ['surgeSize', 'surgeRate', ...Object.keys(surgeShape.defaults) as ShapeKey[]] as const
export type SurgeKey = (typeof surgeKeys)[number]
export type DrawnKey = SurgeKey | 'realPace' | 'surgeRound'
/** A slider drawn as what it means. */
export interface SurgeDrawing {
  label: string
  /** Every doubling takes the same room. */
  log?: boolean
  /** The lowest value on offer, if that is not the lowest there is. */
  from?: number
  /** Shown is the number beside it, which can differ from the setting. For a
   * time it is the seconds. */
  draw(value: number, position: number, shown: number): TemplateResult | TemplateResult[]
  /** The number as it is read. Two digits unless given. */
  text?: (shown: number) => string
  /** What a place on the drawing means along the scale, both from 0 to 1. */
  at?: (across: number) => number
}

export const wide = 160, tall = 20
const line = (y: number) => svg`<path class="line" d="M0 ${y}h${wide}"/>`
const block = (x: number, width: number, height = tall, look = '') =>
  svg`<rect class=${look} x=${x.toFixed(2)} width=${Math.max(0, width).toFixed(2)} height=${height}/>`
const many = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i))

/** The shortest fall time on offer. In faster water the falls flicker even
 * without surges, so that no pace is calm. */
export const leastFallTime = .6

/** The smallest surge takes this much of the line. */
const least = .3
/** How deep the points of a torn edge hang, and where they rise again. */
const points = [1, .55, .85, .4, 1, .65, .9, .5, .75, 1]

export const surgeDrawings: Record<DrawnKey, SurgeDrawing> = {
  /** One surge, as wide as they come. Either end follows the hand. */
  surgeSize: {
    label: 'Size', log: true,
    draw: (_, position) => {
      const width = wide * (least + (1 - least) * position)
      return [line(tall / 2), block((wide - width) / 2, width)]
    },
    at: across => (2 * Math.abs(across - .5) - least) / (1 - least),
  },
  /** One stroke for every surge. They crowd together as the pace goes up, and
   * those that the falls hold back stay faint. */
  surgeRate: {
    label: 'Pace', log: true,
    draw: (rate, _, kept) => {
      const step = 14.36 / rate, width = Math.min(6, .45 * step), share = Math.min(1, kept / rate) + 1e-3
      const comes = (i: number) => Math.floor((i + 1) * share) > Math.floor(i * share)
      return many(Math.floor((wide - width) / step + 1.001), i => block(i * step, width, tall, comes(i) ? '' : 'faint'))
    },
  },
  /** From many thin spears to one curtain. */
  surgeWidth: {
    label: 'Width', log: true,
    draw: (_, position) => {
      const count = Math.max(1, Math.round(13 * (1 - position) ** 1.25)), step = wide / count
      const width = step * (.34 + .66 * position), tip = Math.min(13, .55 * width) * Math.sqrt(1 - position)
      return [line(1), ...many(count, i => svg`<path d="M${(i * step + (step - width) / 2).toFixed(1)} 0h${width.toFixed(1)}v${(tall - tip).toFixed(1)}l${(-width / 2).toFixed(1)} ${tip.toFixed(1)}l${(-width / 2).toFixed(1)} ${(-tip).toFixed(1)}z"/>`)]
    },
  },
  /** The lower side goes from smooth to torn. */
  surgeEdge: {
    label: 'Edge',
    draw: (_, position) => {
      const high = tall - 13 * position, step = wide / points.length
      return svg`<path d="M0 0V${high}${points.map((deep, i) => `L${(i + .5) * step} ${(high + 13 * position * deep).toFixed(1)}L${(i + 1) * step} ${high.toFixed(1)}`).join('')}V0z"/>`
    },
  },
  /** One surge on its side, with what it trails behind it. */
  surgeTail: {
    label: 'Tail', log: true,
    draw: (_, position) => {
      const end = Math.max(26, wide * position).toFixed(1)
      return [line(tall / 2), svg`<path d="M0 10L16 0Q24 6 ${end} 9V11Q24 14 16 20z"/>`]
    },
  },
  /** Surges, and the water that stays between them. */
  surgeBetween: {
    label: 'Water between',
    draw: (_, position) => [...many(4, i => block(45.33 * i, 24)), ...many(3, i => block(45.33 * i + 24, 21.33, tall * position, 'faint'))],
  },
  /** The solid part turns to drops. */
  surgeBreak: {
    label: 'Break-up',
    draw: (_, position) => {
      const end = wide * position
      const drops = many(160, i => ({ x: 4.2 * (i >> 2) + 2.1 * (i & 1), y: 2.6 + 4.95 * (i & 3) })).filter(({ x }) => x < end - 1)
      return [block(end, wide - end), ...drops.map(({ x, y }) => svg`<circle cx=${x.toFixed(1)} cy=${y} r=${(.5 + 1.9 * (x / end) ** 1.3).toFixed(2)}/>`)]
    },
  },
  /** The whole stream, on its side. */
  surgeSway: {
    label: 'Sway',
    draw: (_, position) => {
      const bend = (14.4 * position).toFixed(1)
      return svg`<path class="stream" d="M0 10${`q10 -${bend} 20 0q10 ${bend} 20 0`.repeat(4)}"/>`
    },
  },
  /** Where one drop is at every beat of its fall, and where it lands. */
  realPace: {
    label: 'Fall time',
    from: leastFallTime,
    draw: (_, __, seconds) => {
      const beats = Math.max(4, Math.min(24, 2 + 2.8 * seconds))
      return [line(tall - 1), ...many(Math.ceil(beats), i => block((i / beats) ** 2 * (wide - 5), 5)), block(wide - 5, 5)]
    },
    text: seconds => `${seconds.toFixed(1)} s`,
  },
  /** A tick for every second until the pushes come again. */
  surgeRound: {
    label: 'Round',
    draw: round => [svg`<rect y="8.5" width=${(round / 12 * (wide - 5)).toFixed(1)} height="3"/>`, ...many(Math.floor(round) + 1, i => block(i / 12 * (wide - 5), 5))],
    at: across => (12 * across - 3) / 9,
    text: round => `${Number(round.toFixed(1))} s`,
  },
}
