import { activeHeat, boiling, quenchEnergy } from '@waterfallsim/studio/scene/thermal'
import { fireDynamics } from '@waterfallsim/studio/scene/environment'
import { coalKelvin, sparkAt } from '@waterfallsim/studio/scene/fire'
import { planck, wienPeak, wispAt } from '@waterfallsim/studio/scene/math-figures'
import { plotInk } from '@waterfallsim/studio/ui/plot-pen'
import { glow, mod, show, steps, type MathFigure } from '@waterfallsim/studio/ui/math-figures/frame'

const steam: MathFigure = {
  id: 'steam', name: 'A wisp of steam', lead: true, height: 190,
  note: ({ s }) => `Half gone after ${show(s.steamFade, 1)} s, out after ${show(s.steamLife, 1)} s`,
  draw(pen, { s, t }) {
    const { rise } = quenchEnergy(s), last = wispAt(s, rise, s.steamLife)
    const wide = Math.max(1, Math.abs(last.x)) * 1.15, high = Math.max(0.5, last.y) * 1.15
    const chart = pen.chart({ from: Math.min(-0.5, Math.sign(last.x) * wide), to: Math.max(0.5, Math.sign(last.x) * wide) }, { from: 0, to: high }, { x: 'm downwind', y: 'm up' })
    const count = 22
    chart.inside(() => {
      for (const i of steps(count)) {
        const age = mod(t + (i * s.steamLife) / count, s.steamLife), wisp = wispAt(s, rise, age), at = chart.at(wisp.x, wisp.y)
        const size = 6 + 20 * (age / s.steamLife), puff = pen.c.createRadialGradient(at.x, at.y, 0, at.x, at.y, size)
        // Thin out at the end of its life as well, so none blinks away.
        const left = wisp.left * Math.min(1, 4 * (1 - age / s.steamLife))
        puff.addColorStop(0, `rgb(225 238 240 / ${(0.6 * left).toFixed(3)})`)
        puff.addColorStop(1, 'rgb(225 238 240 / 0)')
        pen.disc(at, size, puff)
      }
    })
    pen.line(steps(61).map((i) => { const w = wispAt(s, rise, (i / 60) * s.steamLife); return chart.at(w.x, w.y) }), plotInk.quiet, 1, [3, 4])
  },
}
const boil: MathFigure = {
  id: 'boil', name: 'When it starts to boil',
  note: ({ s }) => {
    const excess = s.temperature - s.boilingPoint
    return excess > 0 ? `${show(excess, 0)} °C over the boiling point` : `${show(-excess, 0)} °C below the boiling point`
  },
  draw(pen, { s }) {
    const excess = s.temperature - s.boilingPoint
    const heat = (x: number) => 100 * activeHeat(x, s.freeze)
    const from = Math.min(-20, Math.floor((excess - 5) / 20) * 20), to = Math.max(40, Math.ceil((excess + 5) / 20) * 20)
    const chart = pen.chart({ from, to }, { from: 0, to: 105 }, { x: '°C over boiling', y: '% heat', ticksY: [0, 50, 100] })
    chart.curve(heat, plotInk.series[1], { fill: true })
    chart.mark(0)
    chart.spot(excess, 100 * boiling(s).heat, plotInk.text, 'now')
    chart.read([[plotInk.series[1], heat, (v) => show(v, 0, '%')]], (x) => show(x, 0, '°C'))
  },
}
const degrees: MathFigure = {
  id: 'degrees', name: 'Temperatures side by side',
  note: ({ s }) => `The liquid is at ${show(s.temperature, 0)} °C`,
  draw(pen, { s }) {
    const rows = [
      ['Air', s.airTemp, plotInk.series[2]],
      ['Liquid', s.temperature, plotInk.series[0]],
      ['Boils at', s.boilingPoint, plotInk.series[1]],
    ] as const
    const low = Math.min(0, ...rows.map(([, v]) => v)), high = Math.max(100, ...rows.map(([, v]) => v))
    const chart = pen.chart({ from: low - 5, to: high + 5 }, { from: 0, to: 1 }, { x: '°C', ticksY: [] })
    const start = chart.at(Math.max(low, Math.min(0, high)), 0).x
    pen.line([{ x: start, y: 8 }, { x: start, y: chart.bottom }], plotInk.axis, 1)
    rows.forEach(([name, value, color], i) => {
      const y = 22 + ((chart.bottom - 22) * i) / rows.length + 8, x = chart.at(value, 0).x
      pen.line([{ x: start, y }, { x, y }], color, 4)
      pen.dot({ x, y }, color, 6)
      pen.text(`${name} ${show(value, 0)} °C`, { x: chart.left, y: y - 13 }, plotInk.text)
    })
  },
}
export const heat = [steam, boil, degrees]

/** Sunlight's colors by wavelength, for the band the eye can see. */
const spectrum = [[380, '#5b2a9d'], [440, '#3a46e0'], [490, '#19b5d8'], [530, '#22b84a'], [580, '#f0dc35'], [620, '#f08a24'], [700, '#c22a22']] as const
const planckFigure: MathFigure = {
  id: 'planck', name: 'Glow by temperature', lead: true, height: 196,
  note: ({ s }) => `Flame ${show(s.warmth, 0)} K. Drag sideways to move its peak.`,
  draw(pen, { s }) {
    const core = s.warmth * (1 + s.coreBoost / 100)
    const lines = [['Coals', coalKelvin(s)], ['Flame', s.warmth], ['Core', core]] as const
    const most = planck(wienPeak(core), core)
    const chart = pen.chart({ from: 300, to: 3500 }, { from: 0, to: 108 }, { x: 'nm', y: '% of the core’s peak', ticksY: [0, 50, 100], ticksX: [500, 1000, 1500, 2000, 2500] })
    const a = chart.at(380, 0).x, b = chart.at(700, 0).x, band = pen.c.createLinearGradient(a, 0, b, 0)
    for (const [length, color] of spectrum) band.addColorStop((length - 380) / 320, color)
    pen.c.globalAlpha = 0.45
    pen.c.fillStyle = band
    pen.c.fillRect(a, chart.top, b - a, chart.bottom - chart.top)
    pen.c.globalAlpha = 1
    pen.text('visible light', { x: (a + b) / 2, y: chart.bottom - 9 }, plotInk.text, 'center', 10)
    const rows = lines.map(([name, kelvin]) =>
      [name, kelvin, glow(kelvin), (x: number) => (100 * planck(x, kelvin)) / most] as const)
    rows.forEach(([name, kelvin, color, f], i) => {
      chart.curve(f, color, { width: 2.2 })
      if (wienPeak(kelvin) < 3500) chart.spot(wienPeak(kelvin), f(wienPeak(kelvin)), color)
      pen.key(`${name} ${show(kelvin, 0)} K`, { x: pen.width - 116, y: chart.top + 8 + 16 * i }, color)
    })
    chart.read(rows.map(([, , color, f]) => [color, f, (v: number) => show(v, 1, '%')] as const), (x) => show(x, 0, 'nm'))
  },
  drag(at, size, from, { base }) {
    const moved = ((at.x - from.x) / (size.x - 50)) * 3200
    const kelvin = wienPeak(Math.max(800, wienPeak(base.warmth) + moved))
    return { warmth: Math.min(3200, Math.max(1100, Math.round(kelvin / 50) * 50)) }
  },
  undo: ({ base }) => ({ warmth: base.warmth }),
}
const spark: MathFigure = {
  id: 'spark', name: 'The life of a spark', height: 180,
  note: ({ s }) => `Up to ${show(fireDynamics(s).peak, 1)} m, cooling as it goes`,
  draw(pen, { s, t }) {
    const { launch, apex, peak } = fireDynamics(s), life = 1.64 * apex
    const path = (age: number) => sparkAt(s, launch, age), end = path(life).drift
    const wide = Math.max(0.08, Math.abs(end)) * 1.15
    const chart = pen.chart({ from: end < 0 ? -wide : -0.15 * wide, to: end < 0 ? 0.15 * wide : wide }, { from: 0, to: peak * 1.12 }, { x: 'm downwind', y: 'm up' })
    const points = steps(61).map((i) => path((life * i) / 60))
    points.slice(1).forEach((p, i) => {
      const q = points[i]!
      pen.line([chart.at(q.drift, Math.max(0, q.height)), chart.at(p.drift, Math.max(0, p.height))], glow(p.kelvin, Math.min(1, 0.25 + p.kelvin / 1600)), 2)
    })
    for (const i of steps(5)) {
      const p = path(mod(t + (i * life) / 5, life))
      if (p.height < 0) continue
      pen.dot(chart.at(p.drift, p.height), glow(p.kelvin, Math.min(1, 0.25 + p.kelvin / 1600)), i ? 3 : 5)
      if (!i) chart.spot(p.drift, p.height, glow(p.kelvin), show(p.kelvin, 0, 'K'))
    }
  },
}
const cooling: MathFigure = {
  id: 'cooling', name: 'A spark cools',
  note: ({ s }) => `The heat above the air halves every ${show(s.sparkCooling, 2)} s`,
  draw(pen, { s, t }) {
    const { launch, apex } = fireDynamics(s), life = 1.64 * apex, kelvin = (age: number) => sparkAt(s, launch, age).kelvin
    const chart = pen.chart({ from: 0, to: life }, { from: 0, to: kelvin(0) * 1.1 }, { x: 's', y: 'K' })
    chart.curve(kelvin, plotInk.series[1], { fill: true })
    chart.spot(mod(t, life), kelvin(mod(t, life)), plotInk.text)
    chart.read([[plotInk.series[1], kelvin, (v) => show(v, 0, 'K')]], (x) => show(x, 2, 's'))
  },
}
export const combustion = [planckFigure, spark, cooling]
