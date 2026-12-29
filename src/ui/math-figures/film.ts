import { lensExposure } from '@waterfallsim/studio/scene/lens'
import { effectiveCurve, grayResponse, highlightChroma, printKeys, type PrintShape } from '@waterfallsim/studio/scene/print-curve'
import { plotInk } from '@waterfallsim/studio/ui/plot-pen'
import { mod, show, steps, type MathFigure, type MathFrame } from '@waterfallsim/studio/ui/math-figures/frame'

const printed = ({ s }: MathFrame, mix = effectiveCurve(s)) => {
  const curve = Object.fromEntries(printKeys.map((key) => [key, s[key]])) as unknown as PrintShape
  curve.toneMix = mix
  return (stops: number) => 100 * grayResponse(curve, stops)
}
const curve: MathFigure = {
  id: 'curve', name: 'Light in, picture out', lead: true, height: 190,
  note: ({ s }) => `The scene’s own curve is mixed in at ${show(effectiveCurve(s), 0)}%`,
  draw(pen, frame) {
    const chart = pen.chart({ from: -7, to: 6 }, { from: 0, to: 104 }, { x: 'stops from middle gray', y: '% bright', ticksX: [-6, -4, -2, 0, 2, 4], ticksY: [0, 50, 100] })
    const now = printed(frame), standard = printed(frame, 0), { c } = pen
    for (const i of steps(13)) {
      const a = chart.at(-7 + i, 0), b = chart.at(-6 + i, 0), v = Math.round(255 * Math.min(1, Math.max(0, now(-6.5 + i) / 100)) ** (1 / 2.2))
      c.fillStyle = `rgb(${v} ${v} ${v})`
      c.fillRect(a.x, chart.bottom - 12, b.x - a.x + 0.5, 12)
    }
    chart.curve(standard, plotInk.quiet, { width: 1.5, dash: [4, 4] })
    chart.curve(now, pen.accent, { width: 2.4 })
    chart.spot(0, now(0), plotInk.text)
    chart.spot(3, now(3), plotInk.text)
    pen.legend([['This scene', pen.accent], ['Standard', plotInk.quiet]], 70)
    chart.read([[pen.accent, now, (v) => show(v, 1, '%')], [plotInk.quiet, standard, (v) => show(v, 1, '%')]], (x) => show(x, 1, 'stops'))
  },
}
const bleach: MathFigure = {
  id: 'bleach', name: 'Highlights lose color',
  note: ({ s }) => `${show(100 * highlightChroma(s, 5), 0)}% of the color is left 5 stops over`,
  draw(pen, { s }) {
    const left = (x: number) => 100 * highlightChroma(s, x)
    const chart = pen.chart({ from: 0, to: 10 }, { from: 0, to: 105 }, { x: 'stops over middle gray', y: '% color', ticksY: [0, 50, 100] })
    chart.curve(left, plotInk.series[3], { fill: true })
    chart.read([[plotInk.series[3], left, (v) => show(v, 0, '%')]], (x) => show(x, 1, 'stops'))
  },
}
const trail: MathFigure = {
  id: 'trail', name: 'Motion trails',
  note: ({ s }) => `Half gone after ${show(s.shutter * 1000, 0)} ms`,
  when: ({ s }) => s.shutter > 0,
  draw(pen, { s }) {
    const span = Math.max(0.1, s.shutter * 6), left = (x: number) => 100 * 2 ** (-x / s.shutter)
    const chart = pen.chart({ from: 0, to: span * 1000 }, { from: 0, to: 105 }, { x: 'ms', y: '% left', ticksY: [0, 50, 100] })
    chart.curve((x) => left(x / 1000), pen.accent, { fill: true })
    chart.read([[pen.accent, (x) => left(x / 1000), (v) => show(v, 0, '%')]], (x) => show(x, 0, 'ms'))
  },
}
const film: MathFigure = {
  id: 'film', name: 'Film frames', height: 92,
  note: ({ s, t }) => `Frame ${Math.floor(t * s.filmRate)} at ${show(s.filmRate, 0)} a second, exposed ${show(lensExposure(s), 1)} EV`,
  draw(pen, { s, t }) {
    const width = 74, at = mod(t * s.filmRate, 1), first = Math.floor(t * s.filmRate), { c } = pen
    pen.c.fillStyle = '#2b2119'
    c.fillRect(0, 6, pen.width, pen.height - 12)
    for (const i of steps(Math.ceil(pen.width / width) + 2)) {
      const x = (i - at) * width
      c.fillStyle = plotInk.screen
      for (const hole of steps(5)) for (const y of [11, pen.height - 18]) {
        c.beginPath()
        c.roundRect(x + 4 + hole * (width / 5), y, 7, 6, 1.5)
        c.fill()
      }
      c.fillStyle = '#d8b98a'
      c.beginPath()
      c.roundRect(x + 3, 22, width - 6, pen.height - 44, 3)
      c.fill()
      pen.c.font = '600 12px ui-monospace, monospace'
      c.fillStyle = '#2b2119'
      c.textAlign = 'center'
      c.fillText(String(first + i), x + width / 2, pen.height / 2 + 1)
    }
  },
}
export const lens = [curve, bleach, trail, film]
