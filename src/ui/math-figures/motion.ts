import { solidDensity } from '@waterfallsim/studio/scene/dynamics'
import { flash } from '@waterfallsim/studio/scene/thermal'
import { gustAtOrigin, precipitationSpeed } from '@waterfallsim/studio/scene/weather-input'
import { fanField, fanSpeed } from '@waterfallsim/studio/scene/airjet'
import { growthAt } from '@waterfallsim/studio/scene/growth'
import { skipLift } from '@waterfallsim/studio/scene/stone'
import { dropPath } from '@waterfallsim/studio/scene/math-figures'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { plotInk, type Point } from '@waterfallsim/studio/ui/plot-pen'
import { mod, show, steps, type MathFigure } from '@waterfallsim/studio/ui/math-figures/frame'

const dropSeconds = 6
let kept: { key: string, path: readonly number[] } | undefined
/** The path only changes with these settings, not with time. */
function path(s: Settings) {
  const key = [s.ball, s.dropHeight, s.gravity, s.buoyancy, s.density, s.viscosity, s.fluidity, s.radius].join()
  if (kept?.key !== key) kept = { key, path: dropPath(s, dropSeconds) }
  return kept.path
}
const bob: MathFigure = {
  id: 'bob', name: 'Drop it in', lead: true, height: 190,
  note: ({ s }) => `${s.ball} from ${show(s.dropHeight, 1)} m. A sketch from the readings below.`,
  draw(pen, { s, t }) {
    const heights = path(s), low = Math.max(-3, Math.min(...heights)), at = mod(t, dropSeconds)
    const chart = pen.chart({ from: 0, to: dropSeconds }, { from: Math.min(-0.8, low * 1.2), to: s.dropHeight * 1.12 }, { x: 's', y: 'm' })
    const water = chart.at(0, 0).y
    pen.c.fillStyle = '#12506a88'
    pen.c.fillRect(chart.left, water, chart.right - chart.left, chart.bottom - water)
    const line = heights.map((y, i) => chart.at(i / 60, y))
    chart.inside(() => {
      pen.line(line, plotInk.quiet, 1, [3, 4])
      pen.line(line.slice(0, Math.floor(at * 60) + 1), pen.accent)
    })
    chart.spot(at, heights[Math.floor(at * 60)]!, plotInk.series[1])
  },
}
const floats: MathFigure = {
  id: 'floats', name: 'Float or sink', height: 168,
  note: ({ s }) => `Lighter than ${show(s.buoyancy * s.density, 0)} kg/m³ floats`,
  draw(pen, { s }) {
    const names = ['Beach ball', 'Cork', 'Wood', 'Rubber', 'stone', 'Steel'] as const
    const chosen = s.ball === 'Stick' ? 'Wood' : s.ball
    const list = (names as readonly string[]).includes(chosen) ? names : [...names.slice(0, 5), chosen]
    const rows = list.map((name) => [name, solidDensity[name]] as const).sort((a, b) => a[1] - b[1])
    const limit = s.buoyancy * s.density
    const chart = pen.chart({ from: 40, to: 20000, log: true }, { from: 0, to: 1 }, { x: 'kg/m³', ticksY: [], ticksX: [100, 1000, 10000], formatX: String })
    const line = chart.at(Math.min(20000, Math.max(40, limit)), 0).x
    pen.c.fillStyle = '#12506a88'
    pen.c.fillRect(0, 4, line, chart.bottom - 4)
    pen.line([{ x: line, y: 4 }, { x: line, y: chart.bottom }], pen.accent, 1.5)
    rows.forEach(([name, density], i) => {
      const y = 15 + ((chart.bottom - 18) * i) / rows.length, x = chart.at(density, 0).x, now = name === chosen
      const right = x > pen.width * 0.6
      pen.dot({ x, y }, now ? plotInk.series[1] : density < limit ? pen.accent : plotInk.quiet, now ? 6 : 4)
      pen.text(name === 'stone' ? 'Stone' : name, { x: x + (right ? -11 : 11), y }, now ? plotInk.text : plotInk.quiet, right ? 'right' : 'left')
    })
  },
}
const skips: MathFigure = {
  id: 'skips', name: 'Throw harder, skip longer',
  note: ({ s }) => `${show(skipLift(s, s.force, s.density), 1)} m/s of lift at ${show(s.force, 1)} m/s`,
  draw(pen, { s }) {
    const lift = (v: number) => skipLift(s, v, s.density), far = Math.max(20, s.force * 1.25)
    const chart = pen.chart({ from: 0, to: far }, { from: 0, to: lift(far) * 1.05 || 1 }, { x: 'm/s thrown', y: 'm/s lift' })
    chart.curve(lift, pen.accent, { fill: true })
    chart.spot(s.force, lift(s.force), plotInk.text, 'your throw')
    chart.read([[pen.accent, lift, (v) => show(v, 2, 'm/s')]], (x) => show(x, 1, 'm/s'))
  },
}
export const objects = [bob, floats, skips]

/** An even but irregular spread from 0 to 1. The same number gives the same place. */
const scatter = (seed: number) => mod(Math.sin(12.9898 * seed + 78.233) * 43758.5453, 1)

const flashes: MathFigure = {
  id: 'flashes', name: 'Lightning', lead: true, height: 150,
  note: ({ s, t }) => s.lightning ? `Next strike in ${show(s.boltRate - flash(s, t).age, 1)} s` : 'Lightning is at 0. Dashed is a full strike.',
  draw(pen, { s, t }) {
    const power = (x: number) => (t + x < 0 ? 0 : 100 * flash(s, t + x).power), span = s.boltRate * 1.5
    const chart = pen.chart({ from: -span, to: span }, { from: 0, to: 105 }, { x: 's', y: '% power', ticksY: [0, 50, 100] })
    chart.curve(power, plotInk.series[3], { fill: true, count: 400 })
    if (!s.lightning) chart.curve((x) => t + x < 0 ? 0 : 100 * Math.exp((-3 * mod(t + x, s.boltRate)) / s.flashDuration), plotInk.quiet, { width: 1, dash: [3, 4], count: 400 })
    chart.mark(0, 'now', plotInk.quiet)
    chart.read([[plotInk.series[3], power, (v) => show(v, 0, '%')]], (x) => show(x, 1, 's'))
  },
}
const strikes: MathFigure = {
  id: 'strikes', name: 'Where the bolts land', height: 150,
  note: () => 'The last six strikes. The newest is the brightest.',
  when: ({ s }) => s.lightning > 0,
  draw(pen, { s, t }) {
    const far = Math.max(2, Math.abs(s.boltX) + Math.abs(s.boltSpread)) * 1.1
    const chart = pen.chart({ from: -far, to: far }, { from: 0, to: 1 }, { x: 'm', ticksY: [] })
    for (const i of steps(6).reverse()) {
      const time = t - i * s.boltRate
      if (time < 0) continue
      const { id, x, power } = flash(s, time), foot = chart.at(x, 0)
      const bolt = steps(9).map((j): Point => ({
        x: foot.x + (j < 8 ? 22 * (scatter(j + 11 * id) - 0.5) : 0) * (1 - j / 9), y: 6 + ((foot.y - 6) * j) / 8,
      }))
      pen.c.globalAlpha = i ? 0.45 / i : 0.55 + 0.45 * Math.min(1, power)
      pen.line(bolt, i ? plotInk.quiet : '#fff3c4', i ? 1.2 : 2.4)
      pen.c.globalAlpha = 1
      if (!i) pen.text(show(x, 1, 'm'), { x: foot.x + 8, y: foot.y - 10 }, plotInk.text)
    }
  },
}
const rain: MathFigure = {
  id: 'rain', name: 'Falling rain and snow', height: 150,
  note: ({ s }) => `Speed scale ${show(precipitationSpeed(s), 2)} m/s, shown over 4 m`,
  when: ({ s }) => precipitationSpeed(s) > 0,
  draw(pen, { s, t }) {
    const speed = precipitationSpeed(s), scale = pen.height / 4
    for (const i of steps(60)) {
      const x = scatter(i) * pen.width, y = mod(t * speed + 4 * scatter(i + 200), 4) * scale
      pen.line([{ x, y }, { x, y: y - Math.max(2, speed * 0.05 * scale) }], i % 3 ? plotInk.quiet : pen.accent, 1.5)
    }
  },
}
export const weather = [flashes, strikes, rain]

const gusts: MathFigure = {
  id: 'gusts', name: 'Gusts', lead: true, height: 150,
  note: ({ s, t, paces }) => `${show(gustAtOrigin(s, t, paces?.gusts), 2)} times the steady wind now`,
  draw(pen, { s, t, paces }) {
    const gust = (x: number) => gustAtOrigin(s, t + x, paces?.gusts), size = Math.max(0.2, s.gust)
    const chart = pen.chart({ from: -20, to: 20 }, { from: 1 - size * 1.1, to: 1 + size * 1.1 }, { x: 's', y: '× wind' })
    chart.curve(gust, pen.accent, { count: 240 })
    chart.mark(0, 'now', plotInk.quiet)
    chart.spot(0, gust(0), plotInk.text)
    chart.read([[pen.accent, gust, (v) => show(v, 2, '×')]], (x) => show(x, 1, 's'))
  },
}
const fan: MathFigure = {
  id: 'fan', name: 'Along the fan’s jet',
  note: ({ s, t }) => `${show(fanField(s, t).speed, 1)} m/s at the outlet, gone by ${show(s.fanLength, 1)} m`,
  when: ({ s }) => s.fanPower > 0,
  draw(pen, { s, t }) {
    const field = fanField(s, t)
    const speed = (d: number) => fanSpeed(s, field, s.fanX + field.x * d, s.fanY + field.y * d, s.fanZ + field.z * d)
    const chart = pen.chart({ from: 0, to: s.fanLength }, { from: 0, to: s.fanPower * 1.1 }, { x: 'm', y: 'm/s' })
    chart.curve(speed, pen.accent, { fill: true })
    chart.read([[pen.accent, speed, (v) => show(v, 2, 'm/s')]], (x) => show(x, 2, 'm'))
  },
}
const fog: MathFigure = {
  id: 'fog', name: 'How far fog drifts',
  note: () => 'In still air, slowing down as it goes',
  draw(pen, { s, t }) {
    const far = (age: number) => (-s.fogJetSpeed * Math.expm1(-0.61 * age)) / 0.61, life = Math.max(0.1, s.fogJetLife)
    const chart = pen.chart({ from: 0, to: life }, { from: 0, to: far(life) * 1.1 || 1 }, { x: 's', y: 'm' })
    chart.curve(far, pen.accent, { fill: true })
    chart.spot(mod(t, life), far(mod(t, life)), plotInk.text)
    chart.read([[pen.accent, far, (v) => show(v, 2, 'm')]], (x) => show(x, 2, 's'))
  },
}
const growth: MathFigure = {
  id: 'growth', name: 'Growth',
  note: ({ s, t }) => `${show(100 * growthAt(s, t), 0)}% grown`,
  when: ({ s }) => s.growSeconds > 0,
  draw(pen, { s, t }) {
    const grown = (x: number) => 100 * growthAt(s, x), start = Math.floor(t / s.growSeconds / 2) * 2 * s.growSeconds
    const chart = pen.chart({ from: start, to: start + 2 * s.growSeconds }, { from: 0, to: 105 }, { x: 's', y: '%', ticksY: [0, 50, 100] })
    chart.curve(grown, plotInk.series[2], { fill: true })
    chart.spot(t, grown(t), plotInk.text)
    chart.read([[plotInk.series[2], grown, (v) => show(v, 0, '%')]], (x) => show(x, 1, 's'))
  },
}
export const wind = [gusts, fan, fog, growth]

const flying: MathFigure = {
  id: 'flying', name: 'The flight loop', lead: true, height: 170,
  note: ({ s }) => s.birds ? `${show(s.birds, 0)} birds on a loop of ${show(24 + s.birds * s.spacing, 0)} m` : 'No birds in this scene',
  draw(pen, { s, t }) {
    // Match birdVS in scene.wgsl: spacing, lanes and climb.
    const span = 24 + s.birds * s.spacing, radius = { x: pen.width / 2 - 26, y: pen.height / 2 - 30 }
    const center = { x: pen.width / 2, y: pen.height / 2 }
    const on = (u: number, lift = 0): Point => ({
      x: center.x - radius.x * Math.cos(2 * Math.PI * u), y: center.y - radius.y * Math.sin(2 * Math.PI * u) - lift,
    })
    pen.line(steps(97).map((i) => on(i / 96)), plotInk.axis, 1, [3, 4])
    // The part of the loop in front of the falls.
    const seen = Math.min(1, 22 / span)
    pen.line(steps(49).map((i) => on((seen * i) / 48)), pen.accent, 2)
    pen.text('across the falls', { x: center.x, y: 9 }, plotInk.text, 'center')
    if (!s.birds) return pen.empty('Add macaws in World')
    for (const id of steps(Math.round(s.birds))) {
      const u = mod(4 * t * s.flight + 9.2 - id * 1.27 * s.spacing, span) / span
      const at = on(u, 5 * Math.sin(8 * u + 2.24 * id)), flap = Math.sin(2 * Math.PI * t * s.wingbeat * (2.61 + 0.355) + id * 6.87)
      const size = id ? 7 : 9, tip = size * 0.75 * flap, color = id ? '#e76624' : '#ffd76a'
      pen.line([{ x: at.x - size, y: at.y - tip }, { x: at.x - size * 0.45, y: at.y - tip * 0.75 - 2 }, at,
        { x: at.x + size * 0.45, y: at.y - tip * 0.75 - 2 }, { x: at.x + size, y: at.y - tip }], color, 2)
    }
    pen.key('Lead bird', { x: 8, y: pen.height - 11 }, '#ffd76a')
  },
}
const beats: MathFigure = {
  id: 'beats', name: 'Wingbeats',
  note: ({ s }) => `Between ${show(2.61 * s.wingbeat, 1)} and ${show(3.32 * s.wingbeat, 1)} beats a second`,
  when: ({ s }) => s.birds > 0,
  draw(pen, { s, t }) {
    const wing = (hertz: number) => (x: number) => 100 * Math.sin(2 * Math.PI * hertz * s.wingbeat * (t + x))
    const chart = pen.chart({ from: -1.5, to: 0 }, { from: -110, to: 110 }, { x: 's', y: '% of stroke', ticksY: [-100, 0, 100] })
    chart.curve(wing(2.61), plotInk.series[0], { count: 200 })
    chart.curve(wing(3.32), plotInk.series[1], { count: 200 })
    pen.legend([['Slowest', plotInk.series[0]], ['Fastest', plotInk.series[1]]], 90)
  },
}
export const flock = [flying, beats]
