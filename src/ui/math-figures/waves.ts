import { oceanAmplitude } from '@waterfallsim/studio/scene/lake-cliff'
import { bubbleNumbers } from '@waterfallsim/studio/scene/thermal'
import { jetSection, slopeSpeed } from '@waterfallsim/studio/scene/nappe'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { crestSpeed, swellField, swellLength, swellRates, swellSum, swellTerms } from '@waterfallsim/studio/scene/math-figures'
import { riverVelocity } from '@waterfallsim/studio/scene/environment'
import { plotInk, type PlotPen, type Point } from '@waterfallsim/studio/ui/plot-pen'
import { show, steps, type MathFigure, type MathFrame } from '@waterfallsim/studio/ui/math-figures/frame'

const names = ['Main', 'Cross', 'Harmonic', 'Fine'] as const
const cm = (metres: number) => show(metres * 100, 1, 'cm')
/** Room for the largest swell these settings can make, so the scale rests. */
const bound = ({ s }: MathFrame) => Math.max(0.01, swellTerms(s, 0).reduce((sum, term) => sum + term.size, 0))

const pool: MathFigure = {
  id: 'pool', name: 'The pool, 12 by 8 m', lead: true, height: 176,
  note: ({ s }) => oceanAmplitude(s) ? 'Pool swells and incoming surf. Drag to shift the pool swells.' :
    'Four swells added up. Drag sideways to shift them.',
  draw(pen, frame) {
    const rows = 26, columns = 72, top = bound(frame)
    const rise = pen.height * 0.13, field = swellField(frame.s, frame.t, frame.swell)
    for (const row of steps(rows)) {
      const near = row / (rows - 1)
      const half = pen.width * (0.3 + 0.24 * near)
      const y = pen.height * (0.2 + 0.68 * near ** 1.25)
      const line = steps(columns + 1).map((i): Point => {
        const u = i / columns
        const height = field(12 * u - 6, 8 * near - 4)
        return { x: pen.width / 2 + (2 * u - 1) * half, y: y - (height / top) * rise * (0.55 + 0.45 * near) }
      })
      // Each ridge hides the ones behind it.
      pen.fill([...line, { x: line.at(-1)!.x, y: y + rise * 1.3 }, { x: line[0]!.x, y: y + rise * 1.3 }], plotInk.screen)
      pen.c.globalAlpha = 0.25 + 0.75 * near
      pen.line(line, pen.accent, 0.8 + 0.8 * near)
      pen.c.globalAlpha = 1
    }
    pen.text(`up to ±${cm(top)}, drawn taller`, { x: pen.width - 8, y: 10 }, plotInk.quiet, 'right', 10)
  },
  drag: (at, size, from, { base }) => {
    const turn = ((at.x - from.x) / size.x) * 2 * Math.PI
    const phase = base.phase - turn
    return { phase: Number((phase - 2 * Math.PI * Math.round(phase / (2 * Math.PI))).toFixed(2)) }
  },
  undo: ({ base }) => ({ phase: base.phase }),
}

const section: MathFigure = {
  id: 'section', name: 'Surface swell', height: 150,
  note: ({ s }) => oceanAmplitude(s) ? 'White includes the surf. Cyan traces the incoming waves.' :
    'A line across the pool at z = 0. White is the sum.',
  draw(pen, frame) {
    const top = bound(frame) * 100
    const chart = pen.chart({ from: 0, to: 12 }, { from: -top * 1.05, to: top * 1.05 }, { x: 'm', y: 'cm' })
    const one = (i: number) => (x: number) => {
      const term = swellTerms(frame.s, frame.t, x, 0, frame.swell)[i]!
      return 100 * term.size * Math.sin(term.angle)
    }
    const field = swellField(frame.s, frame.t, frame.swell), sum = (x: number) => 100 * field(x, 0)
    names.forEach((_, i) => { chart.curve(one(i), plotInk.series[i]!, { width: 1 }) })
    if (oceanAmplitude(frame.s))
      chart.curve(x => 100 * swellSum(swellTerms(frame.s, frame.t, x, 0, frame.swell).slice(names.length)), '#61e5ef')
    chart.curve(sum, plotInk.text, { width: 2.2, count: 160 })
    pen.legend(names.map((name, i) => [name, plotInk.series[i]!] as const))
    chart.read([[plotInk.text, sum, (v) => show(v, 2, 'cm')]], (x) => show(x, 1, 'm'))
  },
}

/** Arrows joined tip to tail. The height of the last tip is the swell. */
const arrows: MathFigure = {
  id: 'arrows', name: 'Arrows make the wave',
  note: ({ s, t, swell }) => `At the pool’s center: ${show(100 * swellSum(swellTerms(s, t, 0, 0, swell)), 2)} cm`,
  height: 150,
  draw(pen, { s, t, swell }) {
    const total = Math.max(1e-6, swellTerms(s, t).reduce((sum, { size }) => sum + size, 0))
    const middle = pen.height / 2 + 5, scale = (pen.height / 2 - 20) / total
    let tip: Point = { x: pen.height / 2 + 4, y: middle }
    const start = pen.height + 14
    pen.line([{ x: 8, y: middle }, { x: pen.width - 8, y: middle }], plotInk.axis, 1)
    const chain = swellTerms(s, t, 0, 0, swell).map((term, i) => {
      const from = tip, size = term.size * scale
      tip = { x: from.x + size * Math.cos(term.angle), y: from.y - size * Math.sin(term.angle) }
      pen.ring(from, size, plotInk.axis)
      return [from, tip, plotInk.series[i] ?? '#61e5ef'] as const
    })
    for (const [from, to, color] of chain) pen.arrow(from, to, color)
    const seconds = 6
    const past = steps(121).map((i): Point => ({
      x: start + ((pen.width - 26 - start) * i) / 120,
      y: middle - scale * swellSum(swellTerms(s, t - (seconds * i) / 120, 0, 0, swell)),
    }))
    pen.line([tip, past[0]!], plotInk.quiet, 1, [2, 3])
    pen.line(past, plotInk.text)
    pen.dot(past[0]!, plotInk.text)
    pen.text('now', { x: start, y: pen.height - 9 }, plotInk.quiet, 'center', 10)
    pen.text(`${seconds} s ago`, { x: pen.width - 26, y: pen.height - 9 }, plotInk.quiet, 'center', 10)
    pen.legend(names.map((name, i) => [name, plotInk.series[i]!] as const), 6)
  },
}

const speed: MathFigure = {
  id: 'speed', name: 'Long waves run faster',
  when: ({ s }) => s.pi > 0,
  note: ({ s }) => `The main swell is ${show(swellLength(s, s.waveK), 2)} m long`,
  draw(pen, { s }) {
    const chart = pen.chart({ from: 0.2, to: 20, log: true }, { from: 0, to: crestSpeed(s, swellLength(s, 20), 1.04) || 1 },
      { x: 'm long', y: 'm/s', ticksX: [0.2, 0.5, 1, 2, 5, 10], formatX: String })
    const at = (rate: number) => (length: number) => crestSpeed(s, swellLength(s, length), rate)
    chart.curve(at(swellRates[0]), plotInk.quiet, { width: 1.5 })
    const lengths = swellTerms(s, 0).slice(0, names.length).map(({ k }) => swellLength(s, k))
    lengths.forEach((length, i) => { chart.spot(length, at(swellRates[i]!)(length), plotInk.series[i]!) })
    pen.legend(names.map((name, i) => [name, plotInk.series[i]!] as const))
    chart.read([[plotInk.quiet, at(swellRates[0]), (v) => show(v, 2, 'm/s')]], (x) => show(x, 2, 'm'))
  },
}

/** Dimensionless numbers on one ruler. Left of 1 the second force wins. */
export function ruler(pen: PlotPen, rows: readonly (readonly [string, number, string, string])[]) {
  const chart = pen.chart({ from: 1e-5, to: 1e8, log: true }, { from: 0, to: 1 }, {
    ticksY: [], ticksX: [1e-4, 1e-2, 1, 1e2, 1e4, 1e6], formatX: (v) => (v === 1 ? '1' : '10' + power(Math.log10(v))),
  })
  const one = chart.at(1, 0).x
  pen.line([{ x: one, y: 8 }, { x: one, y: chart.bottom }], plotInk.quiet, 1)
  rows.forEach(([name, value, less, more], i) => {
    const y = 8 + ((chart.bottom - 8) * (i + 0.5)) / rows.length
    const x = Math.min(chart.right, Math.max(chart.left, chart.at(Math.max(1e-5, value), 0).x))
    const color = plotInk.series[i % 4]!
    pen.line([{ x: one, y }, { x, y }], color, 3)
    pen.dot({ x, y }, color, 5)
    pen.text(name, { x: 8, y: y - 8 }, plotInk.text)
    pen.text(value >= 1 ? more : less, { x: 8, y: y + 6 }, plotInk.quiet, 'left', 10)
  })
}
const power = (n: number) => [...String(Math.round(n))].map((d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)).join('')

const foam: MathFigure = {
  id: 'foam', name: 'What shapes a bubble', height: 142,
  note: () => 'Right of 1, the first force wins. Left of 1, the second.',
  draw(pen, { s }) {
    const film = bubbleNumbers(s, ((0.089 + 0.389 * 0.64 ** 2) * s.foamCell) / 1000, Math.abs(s.current))
    ruler(pen, [
      ['Bo', film.bond, 'tension beats gravity', 'gravity beats tension'],
      ['We', film.weber, 'tension beats current', 'current beats tension'],
      ['Oh', film.ohnesorge, 'rings when poked', 'too thick to ring'],
    ])
  },
}
export const forces: MathFigure = {
  id: 'forces', name: 'Which force wins', height: 142,
  note: () => 'Right of 1, the first force wins. Left of 1, the second.',
  draw(pen, { s }) {
    // Down a rock slope the water arrives slower than through the air.
    const foot = jetSection(s, 1), slower = slides(s) ? slopeSpeed(s) / foot.speed : 1
    ruler(pen, [
      ['Re', foot.reynolds, 'thickness beats momentum', 'momentum beats thickness'],
      ['We', slower * foot.weber, 'tension holds the sheet', 'momentum tears the sheet'],
      ['Fr', Math.abs(riverVelocity(s)) / Math.sqrt(s.gravity * s.riverDepth), 'waves run upstream', 'waves are swept away'],
    ])
  },
}
export const waves = [pool, section, arrows, speed, foam]
