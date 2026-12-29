import { envelope, LIP } from '@waterfallsim/studio/scene/dynamics'
import { riverFlow } from '@waterfallsim/studio/scene/environment'
import { airTime, fallTime, jetSection, slopeSection } from '@waterfallsim/studio/scene/nappe'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import { dropShare } from '@waterfallsim/studio/scene/math-figures'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { plotInk } from '@waterfallsim/studio/ui/plot-pen'
import { forces } from '@waterfallsim/studio/ui/math-figures/waves'
import { mod, show, steps, type MathFigure, type MathFrame } from '@waterfallsim/studio/ui/math-figures/frame'

const returnSpeed = (s: Settings) => Math.min(
  Math.sqrt(6.8 * s.gravity),
  ((0.39 * 2 * LIP) / fallTime(s)) * s.toeLift * Math.sqrt(Math.sqrt(riverFlow(s) / 10.5)),
)
/** How many times a second a drop goes up from the pool and comes down again. */
export const splashPace = (s: Settings) => {
  const up = returnSpeed(s)
  return { splash: up > 0.05 ? s.gravity / (2 * up) : 0 }
}
/** The falls count their flights, so they go on from where they are when a setting moves.
 * Water that suggests a greater height takes longer over the same curve. */
const flights = ({ s, t, flights }: MathFrame) => flights ?? (t * s.fallDirection) / airTime(s)
/** The middle of the water where it runs down rock. */
function onRock(s: Settings) {
  if (!slides(s)) return
  const section = slopeSection(s)
  return (u: number) => section(0, u)
}
const fall: MathFigure = {
  id: 'fall', name: 'The falls from the side', lead: true, height: 210,
  note: ({ s }) => {
    const rock = onRock(s), down = `${show(LIP, 1)} m down`, time = `in ${show(airTime(s), 2)} s`
    return rock ? `${down} the rock ${time}, ending ${show(rock(1).out, 2)} m out`
      : `${down} ${time}, throwing water ${show(jetSection(s, 0).distance, 2)} m out`
  },
  draw(pen, frame) {
    const { s, t } = frame, throwOut = jetSection(s, 0).distance
    const up = returnSpeed(s), apex = (up * up) / (2 * s.gravity)
    // One scale for both directions, so the curve has its real shape.
    const rock = onRock(s), end = rock ? rock(1).out : throwOut, sprays = !rock && up > 0.05
    const high = Math.max(LIP * 1.12, sprays ? apex * 1.1 : 0), room = pen.height - 30
    const scale = Math.min(room / high, (pen.width - 60) / (end * 1.1 + 4))
    const ground = pen.height - 20, brink = Math.max(46, pen.width / 2 - scale * (end / 2 + 1))
    const at = (x: number, y: number) => ({ x: brink + x * scale, y: ground - y * scale })
    const path = (u: number) => {
      const water = rock?.(u)
      return water ? at(water.out, water.y) : at(throwOut * u, LIP * (1 - u * u))
    }
    const parts = rock ? 160 : 40
    const cliff = rock ? steps(parts + 1).map((i) => rock(i / parts)).map(({ out, z, stone, y }) => at(out - z + stone, y)) : [at(-0.05, LIP - 0.08), at(-0.25, 0)]
    pen.fill([{ x: 0, y: at(0, LIP).y + 2 }, ...cliff, { x: 0, y: ground }], '#1b3138')
    pen.fill([{ x: 0, y: ground }, { x: pen.width, y: ground }, { x: pen.width, y: pen.height }, { x: 0, y: pen.height }], '#12384a')
    const flow = envelope(t, s) * (1 - s.freeze / 100)
    const curve = steps(parts + 1).map((i) => path(i / parts))
    pen.c.globalAlpha = 0.25 + 0.3 * flow
    pen.line([{ x: 0, y: at(0, LIP).y }, ...curve], pen.accent, 7)
    pen.c.globalAlpha = 1
    const count = 26
    for (const i of steps(count)) {
      const u = mod(flights(frame) + i / count, 1)
      pen.disc(path(u), 1.6 + (i % 3) * 0.5, plotInk.text)
    }
    // Drops thrown back up from the pool by a free fall.
    if (sprays) for (const i of steps(10)) {
      const age = mod(t / ((2 * up) / s.gravity) + (frame.splash ?? 0) + i / 10, 1) * ((2 * up) / s.gravity)
      const p = at(throwOut + (0.12 + 0.05 * i) * age * up * 0.5, up * age - (s.gravity * age * age) / 2)
      pen.disc(p, 1.5, pen.accent)
    }
    for (const u of [0.35, 0.65, 0.95]) {
      const on = path(u), from = { x: on.x + 11, y: on.y - 3 }, speed = (rock?.(u) ?? jetSection(s, u)).speed, size = Math.min(46, 6 * Math.sqrt(speed) * 1.4)
      const next = path(u + 0.02), angle = rock ? Math.atan2(next.y - on.y, next.x - on.x) : Math.atan2(2 * LIP * u, throwOut)
      pen.arrow(from, { x: from.x + Math.cos(angle) * size, y: from.y + Math.sin(angle) * size }, plotInk.series[1])
      pen.text(show(speed, 1, 'm/s'), { x: from.x + 12, y: from.y - 6 }, plotInk.text)
    }
    const left = at(0, 0).x - 26
    pen.line([{ x: left, y: ground }, { x: left, y: at(0, LIP).y }], plotInk.quiet, 1)
    pen.text(show(LIP, 1, 'm'), { x: left - 4, y: ground - (LIP * scale) / 2 }, plotInk.text, 'right')
    if (sprays) pen.line([at(throwOut, apex), { x: pen.width - 8, y: at(0, apex).y }], plotInk.axis, 1, [2, 4])
    if (sprays) pen.text(`spray to ${show(apex, 1)} m`, { x: pen.width - 8, y: Math.max(12, at(0, apex).y - 9) }, plotInk.quiet, 'right')
  },
}
const speeds: MathFigure = {
  id: 'speeds', name: 'Faster on the way down', when: ({ s }) => !slides(s),
  note: ({ s }) => `${show(jetSection(s, 1).speed, 1)} m/s as it hits the pool`,
  draw(pen, frame) {
    const { s } = frame
    const speed = (y: number) => jetSection(s, Math.sqrt(Math.max(0, y / LIP))).speed
    const chart = pen.chart({ from: 0, to: LIP }, { from: 0, to: speed(LIP) * 1.1 }, { x: 'm below the lip', y: 'm/s' })
    chart.curve(speed, pen.accent, { fill: true })
    const y = LIP * mod(flights(frame), 1) ** 2
    chart.spot(y, speed(y), plotInk.text)
    chart.read([[pen.accent, speed, (v) => show(v, 2, 'm/s')]], (x) => show(x, 2, 'm down'))
  },
}
const depth: MathFigure = {
  id: 'depth', name: 'Thinner on the way down', when: ({ s }) => !slides(s),
  note: ({ s }) => `The solid core is ${show(1000 * jetSection(s, 1).depth, 0)} mm thick at the pool`,
  draw(pen, { s }) {
    const thick = (y: number) => 1000 * jetSection(s, Math.sqrt(Math.max(0, y / LIP))).depth
    const chart = pen.chart({ from: 0, to: LIP }, { from: 0, to: thick(0) * 1.1 || 1 }, { x: 'm below the lip', y: 'mm' })
    chart.curve(thick, pen.accent, { fill: true })
    chart.read([[pen.accent, thick, (v) => show(v, 1, 'mm')]], (x) => show(x, 2, 'm down'))
  },
}
const pulse: MathFigure = {
  id: 'pulse', name: 'Flow over time',
  note: ({ s, t }) => `${show(100 * envelope(t, s), 0)}% of full flow now`,
  draw(pen, { s, t }) {
    const period = s.attack + s.hold + s.decay, flow = (x: number) => 100 * envelope(t + x, s)
    const chart = pen.chart({ from: -period, to: period }, { from: 0, to: 105 }, { x: 's', y: '%', ticksY: [0, 50, 100] })
    chart.curve(flow, pen.accent, { fill: true, count: 200 })
    chart.mark(0, 'now', plotInk.quiet)
    chart.spot(0, flow(0), plotInk.text)
    chart.read([[pen.accent, flow, (v) => show(v, 0, '%')]], (x) => show(x, 1, 's'))
  },
}
const drops: MathFigure = {
  id: 'drops', name: 'Sizes of the drops', when: ({ s }) => s.dropMax > s.dropMin,
  note: ({ s }) => `Half are smaller than ${show(s.dropMin + (s.dropMax - s.dropMin) * 0.5 ** s.dropBias, 1)} mm`,
  draw(pen, { s }) {
    const count = 14, width = (s.dropMax - s.dropMin) / count
    const shares = steps(count).map((i) =>
      100 * (dropShare(s, s.dropMin + (i + 1) * width) - (i ? dropShare(s, s.dropMin + i * width) : 0)))
    const top = Math.max(...shares)
    const chart = pen.chart({ from: s.dropMin, to: s.dropMax }, { from: 0, to: top * 1.1 }, { x: 'mm radius', y: '% of drops' })
    const over = pen.pointer ? Math.floor((chart.valueAt(pen.pointer.x) - s.dropMin) / width) : -1
    shares.forEach((share, i) => {
      const a = chart.at(s.dropMin + i * width, share), b = chart.at(s.dropMin + (i + 1) * width, 0)
      const { c } = pen
      c.beginPath()
      c.roundRect(a.x + 1, a.y, b.x - a.x - 2, b.y - a.y, [Math.min(4, b.y - a.y), Math.min(4, b.y - a.y), 0, 0])
      c.fillStyle = i === over ? plotInk.text : pen.accent
      c.fill()
    })
    if (over >= 0 && over < count) {
      const from = s.dropMin + over * width
      pen.text(`${show(from, 1)}–${show(from + width, 1)} mm: ${show(shares[over]!, 1)}%`, { x: chart.right, y: 10 }, plotInk.text, 'right')
    }
  },
}
export { fall }
export const water = [fall, speeds, depth, pulse, drops, forces]
