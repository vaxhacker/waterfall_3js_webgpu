import { angleOfView } from '@waterfallsim/studio/scene/lens'
import { focalLength, focusDistance } from '@waterfallsim/studio/scene/environment'
import { fresnel } from '@waterfallsim/studio/scene/dynamics'
import { fixtures } from '@waterfallsim/studio/scene/lighting'
import { orreryAt } from '@waterfallsim/studio/scene/orrery'
import { companionAt } from '@waterfallsim/studio/scene/suns'
import { conductorFresnel, sprayAngle, sprayDispersion } from '@waterfallsim/studio/scene/water-light'
import { schlick, transmission } from '@waterfallsim/studio/scene/math-figures'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { plotInk, type PlotPen } from '@waterfallsim/studio/ui/plot-pen'
import { glow, show, steps, type MathFigure } from '@waterfallsim/studio/ui/math-figures/frame'

const rad = Math.PI / 180
const rgb = [plotInk.red, plotInk.green, plotInk.blue] as const

const ray: MathFigure = {
  id: 'ray', name: 'A ray meets the water', lead: true, height: 200,
  note: ({ s }) => `The light bends because it slows down ${show(s.ior, 3)} times. Point to aim it.`,
  when: ({ s }) => shareOf(s, 'Liquid metal') < 1,
  draw(pen, { s, t }) {
    const center = { x: pen.width / 2, y: pen.height * 0.46 }
    const { pointer } = pen
    const aimed = pointer && pointer.y < center.y ? Math.atan2(Math.abs(pointer.x - center.x), center.y - pointer.y) : undefined
    const angle = Math.min(86 * rad, aimed ?? (45 + 38 * Math.sin(0.45 * t)) * rad)
    const inside = Math.asin(Math.min(1, Math.sin(angle) / s.ior))
    const back = schlick(fresnel(s.ior), Math.cos(angle))
    const side = pointer && aimed !== undefined && pointer.x > center.x ? -1 : 1
    const depth = pen.c.createLinearGradient(0, center.y, 0, pen.height)
    depth.addColorStop(0, '#14506b')
    depth.addColorStop(1, '#0a2a3a')
    pen.fill([{ x: 0, y: center.y }, { x: pen.width, y: center.y }, { x: pen.width, y: pen.height }, { x: 0, y: pen.height }], depth)
    pen.line([{ x: 0, y: center.y }, { x: pen.width, y: center.y }], plotInk.quiet, 1)
    pen.line([{ x: center.x, y: 8 }, { x: center.x, y: pen.height - 8 }], plotInk.axis, 1, [4, 4])
    const reach = (a: number, high: number) => Math.min(high / Math.cos(a), (pen.width / 2 - 10) / Math.max(0.001, Math.sin(a)))
    const up = reach(angle, center.y - 10), down = reach(inside, pen.height - center.y - 10)
    const from = { x: center.x - side * up * Math.sin(angle), y: center.y - up * Math.cos(angle) }
    pen.arrow(from, center, '#ffe9b0', 3)
    // Width and strength follow the share of the light.
    pen.c.globalAlpha = 0.25 + 0.75 * back
    pen.arrow(center, { x: center.x + side * up * Math.sin(angle), y: from.y }, '#ffe9b0', 1 + 3 * back)
    pen.c.globalAlpha = 0.25 + 0.75 * (1 - back)
    pen.arrow(center, { x: center.x + side * down * Math.sin(inside), y: center.y + down * Math.cos(inside) }, '#ffe9b0', 1 + 2 * (1 - back))
    pen.c.globalAlpha = 1
    const arc = (a: number, start: number, turn: number) =>
      pen.ring(center, 30, pen.accent, 1.5, Math.min(start, start + turn * a), Math.max(start, start + turn * a))
    arc(angle, -Math.PI / 2, -side)
    arc(inside, Math.PI / 2, -side)
    const label = (words: string, x: number, y: number, align: CanvasTextAlign) => pen.text(words, { x, y }, plotInk.text, align, 12)
    label(`in ${show(angle / rad, 1)}°`, center.x - side * 44, center.y - 14, side > 0 ? 'right' : 'left')
    label(`${show(100 * back, 1)}% bounces off`, side > 0 ? pen.width - 8 : 8, center.y - 14, side > 0 ? 'right' : 'left')
    label(`${show(inside / rad, 1)}° inside`, center.x - side * 14, center.y + 40, side > 0 ? 'right' : 'left')
    label(`${show(100 * (1 - back), 1)}% goes in`, side > 0 ? pen.width - 8 : 8, pen.height - 14, side > 0 ? 'right' : 'left')
  },
}
const mirror: MathFigure = {
  id: 'mirror', name: 'Shiny at a glance',
  note: () => 'How much light bounces off, by viewing angle',
  draw(pen, { s }) {
    const metal = shareOf(s, 'Liquid metal'), f0 = fresnel(s.ior)
    const clear = (a: number) => 100 * schlick(f0, Math.cos(a * rad))
    const silver = (a: number) => 100 * conductorFresnel(Math.cos(a * rad), s.ior, s.metalK)
    const chart = pen.chart({ from: 0, to: 90 }, { from: 0, to: 102 }, { x: '° from straight down', y: '%', ticksX: [0, 30, 60, 90], ticksY: [0, 50, 100] })
    const lines = [
      ...(metal < 1 ? [[plotInk.series[0], clear, 'Clear liquid'] as const] : []),
      ...(metal > 0 ? [[plotInk.series[1], silver, 'Liquid metal'] as const] : []),
    ]
    for (const [color, f] of lines) chart.curve(f, color, { fill: lines.length === 1 })
    if (lines.length > 1) pen.legend(lines.map(([color, , name]) => [name, color] as const))
    chart.read(lines.map(([color, f]) => [color, f, (v: number) => show(v, 1, '%')] as const), (x) => show(x, 0, '°'))
  },
}
const clarity: MathFigure = {
  id: 'clarity', name: 'Color with depth', height: 150,
  note: ({ s }) => `Light left after passing through ${s.liquid.toLowerCase()}`,
  when: ({ s }) => shareOf(s, 'Liquid metal') < 1,
  draw(pen, { s }) {
    // Deep enough for the first color to fade, on a scale that moves in steps.
    const reach = [1, 2, 5, 10, 20, 50].find((d) => Math.min(...transmission(s, d)) < 0.1) ?? 50
    const chart = pen.chart({ from: 0, to: reach }, { from: 0, to: 102 }, { x: 'm of liquid', y: '%', ticksY: [0, 50, 100] })
    const { c } = pen, width = chart.right - chart.left
    // What white light looks like at each depth.
    for (const i of steps(Math.ceil(width / 3))) {
      const parts = transmission(s, chart.valueAt(chart.left + i * 3)).map((v) => Math.round(255 * v ** (1 / 2.2)))
      c.fillStyle = `rgb(${parts.join(' ')})`
      c.fillRect(chart.left + i * 3, chart.bottom - 10, 3.5, 10)
    }
    const lines = rgb.map((color, i) => [color, (d: number) => 100 * transmission(s, d)[i]!] as const)
    for (const [color, f] of lines) chart.curve(f, color)
    pen.legend([['Red', rgb[0]], ['Green', rgb[1]], ['Blue', rgb[2]]])
    chart.read(lines.map(([color, f]) => [color, f, (v: number) => show(v, 1, '%')] as const), (x) => show(x, 2, 'm'))
  },
}
const bow: MathFigure = {
  id: 'bow', name: 'Where the rainbow stands', height: 150,
  note: () => 'Degrees from the point opposite the sun',
  when: ({ s }) => !!s.bowGain && (shareOf(s, 'Water') > 0 || shareOf(s, 'Methane') > 0),
  draw(pen, { s }) {
    const center = { x: pen.width / 2, y: pen.height - 18 }, scale = (pen.height - 34) / 60
    for (const angle of [20, 40, 60]) {
      pen.ring(center, angle * scale, plotInk.grid, 1, Math.PI, 0)
      pen.text(angle + '°', { x: center.x + angle * scale, y: center.y + 9 }, plotInk.quiet, 'center', 10)
    }
    sprayDispersion(s).forEach((shift, i) => {
      const first = sprayAngle(s, shift, 1), second = s.bowEcho ? sprayAngle(s, shift, 2) : undefined
      if (first) pen.ring(center, (first / rad) * scale, rgb[i]!, 3, Math.PI, 0)
      pen.c.globalAlpha = 0.55
      if (second) pen.ring(center, (second / rad) * scale, rgb[i]!, 2, Math.PI, 0)
      pen.c.globalAlpha = 1
      if (first && i === 1) pen.text(show(first / rad, 1, '°'), { x: center.x, y: center.y - (first / rad) * scale + 14 }, plotInk.text, 'center', 12)
    })
    pen.line([{ x: 10, y: center.y }, { x: pen.width - 10, y: center.y }], plotInk.axis, 1)
  },
}
const view: MathFigure = {
  id: 'view', name: 'What the lens takes in',
  note: ({ s, t }) => `${show(focalLength(s), 0)} mm sees ${show(angleOfView(s), 1)}°, sharp at ${show(focusDistance(s, t), 2)} m`,
  draw(pen, { s, t }) {
    const angle = angleOfView(s), focus = focusDistance(s, t)
    const eye = { x: 26, y: pen.height / 2 }, far = Math.max(8, Math.min(60, focus * 1.6)), scale = (pen.width - 50) / far
    const half = Math.min(80, angle / 2) * rad
    const edge = (distance: number, side: number) => ({ x: eye.x + distance * scale, y: eye.y + side * distance * scale * Math.tan(half) })
    const shade = pen.c.createLinearGradient(eye.x, 0, pen.width, 0)
    shade.addColorStop(0, pen.accent + '66')
    shade.addColorStop(1, pen.accent + '08')
    pen.fill([eye, edge(far, -1), edge(far, 1)], shade)
    pen.line([edge(far, -1), eye, edge(far, 1)], pen.accent, 1.5)
    pen.line([edge(focus, -1), edge(focus, 1)], plotInk.series[1], 2)
    pen.dot(eye, plotInk.text, 5)
    pen.text('in focus', { x: edge(focus, 0).x + 7, y: eye.y }, plotInk.text)
    pen.text(show(far, 0, 'm'), { x: pen.width - 8, y: pen.height - 10 }, plotInk.quiet, 'right', 10)
  },
}
export const optics = [ray, mirror, clarity, bow, view]

interface Body { readonly name: string, readonly azimuth: number, readonly altitude: number, readonly color: string, readonly size: number }
/** The sky as a map, with upstream at the top and right on the right. */
function dome(pen: PlotPen, bodies: readonly Body[]) {
  const radius = pen.height / 2 - 14, center = { x: pen.width / 2, y: pen.height / 2 }
  pen.disc(center, radius, '#0c2a3a')
  for (const altitude of [0, 30, 60]) {
    pen.ring(center, radius * (1 - altitude / 90), altitude ? plotInk.grid : plotInk.quiet)
    if (altitude) pen.text(altitude + '°', { x: center.x + 3, y: center.y + radius * (1 - altitude / 90) - 6 }, plotInk.quiet, 'left', 10)
  }
  pen.text('upstream', { x: center.x, y: 8 }, plotInk.quiet, 'center', 10)
  pen.text('behind you', { x: center.x, y: pen.height - 7 }, plotInk.quiet, 'center', 10)
  bodies.forEach(({ name, azimuth, altitude, color, size }, i) => {
    const r = radius * (1 - Math.max(0, altitude) / 90), a = azimuth * rad
    const at = { x: center.x + r * Math.sin(a), y: center.y - r * Math.cos(a) }
    if (altitude >= 0) pen.dot(at, color, size)
    else pen.ring(at, size, color, 1.5)
    // The list stays put while the bodies move.
    const row = { x: i % 2 ? pen.width - 82 : 8, y: 14 + 34 * Math.floor(i / 2) }
    pen.key(name, row, color)
    pen.text(altitude >= 0 ? show(altitude, 0) + '° up' : 'below', { x: row.x + 12, y: row.y + 13 }, plotInk.quiet, 'left', 10)
  })
}
export const sky: MathFigure = {
  id: 'sky', name: 'The sky right now', lead: true, height: 196,
  note: () => 'The center is straight overhead. The rim is the horizon.',
  draw(pen, { s, t }) {
    const orbit = s.orreryEnabled ? orreryAt(s, t) : undefined
    const suns = (['B', 'C'] as const).filter((id) => s[`sun${id}Power`]).map((id) => ({ ...companionAt(s, id, orbit), id }))
    // A radius of 0 means that the scene has no such body.
    const moon = orbit?.moon.radius ?? s.moon, planet = orbit?.planet.radius ?? s.planet
    dome(pen, [
      { name: 'Sun', azimuth: orbit?.star.azimuth ?? s.sun, altitude: orbit?.star.altitude ?? s.elevation, color: '#ffd76a', size: 8 },
      ...moon ? [{ name: 'Moon', azimuth: orbit?.moon.azimuth ?? s.moonX + t * s.moonSpeed, altitude: orbit?.moon.altitude ?? s.moonY, color: '#dfe6ee', size: 6 }] : [],
      ...planet ? [{ name: 'Planet', azimuth: orbit?.planet.azimuth ?? s.longitude + t * s.orbitSpeed, altitude: orbit?.planet.altitude ?? s.latitude, color: '#e76624', size: 6 }] : [],
      ...suns.map(({ id, azimuth, altitude }) => ({ name: id === 'B' ? 'Second sun' : 'Third sun', azimuth, altitude, color: id === 'B' ? '#338ced' : '#e24d8b', size: 6 })),
    ])
  },
}
const lampNames = { key: 'Key', fill: 'Fill', rim: 'Rim' } as const
const lamps: MathFigure = {
  id: 'lamps', name: 'Lamps from above', height: 170,
  note: ({ s }) => {
    const lit = fixtures.filter((id) => s[`${id}Power`] > 0).length
    return lit ? `${lit} of 3 lit, in the color of each lamp` : 'All three are off'
  },
  draw(pen, { s }) {
    const far = Math.max(6, ...fixtures.map((id) => Math.max(Math.abs(s[`${id}X`]), Math.abs(s[`${id}Z`])))) * 1.15
    const scale = (pen.height / 2 - 8) / far, center = { x: pen.width / 2, y: pen.height / 2 }
    const ring = [1, 2, 5, 10, 20].find((d) => far / d < 3) ?? 50
    for (const i of [1, 2]) pen.ring(center, i * ring * scale, plotInk.grid)
    pen.text(show(ring, 0, 'm'), { x: center.x, y: center.y + ring * scale - 6 }, plotInk.quiet, 'center', 10)
    pen.disc(center, 3, plotInk.quiet)
    for (const id of fixtures) {
      const power = s[`${id}Power`], at = { x: center.x + s[`${id}X`] * scale, y: center.y + s[`${id}Z`] * scale }
      const color = glow(s[`${id}Kelvin`])
      if (power > 0) {
        const aim = s[`${id}Azimuth`] * rad - Math.PI / 2, cone = Math.min(180, s[`${id}Cone`]) * rad
        const size = 26 + 50 * Math.min(1, Math.sqrt(power / 120)), { c } = pen
        const beam = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, size)
        beam.addColorStop(0, color.replace(')', ' / .7)'))
        beam.addColorStop(1, color.replace(')', ' / 0)'))
        c.beginPath()
        c.moveTo(at.x, at.y)
        c.arc(at.x, at.y, size, aim - cone, aim + cone)
        c.closePath()
        c.fillStyle = beam
        c.fill()
        pen.dot(at, color, 5)
      } else pen.ring(at, 4, plotInk.quiet, 1.5)
      pen.text(lampNames[id] + (power > 0 ? ' ' + show(power, 0) : ' off'), { x: at.x + 10, y: at.y }, plotInk.text)
    }
  },
}
const falloff: MathFigure = {
  id: 'falloff', name: 'Light fades with distance',
  note: () => 'Twice as far away leaves a quarter of the light',
  when: ({ s }) => fixtures.some((id) => s[`${id}Power`] > 0),
  draw(pen, { s }) {
    const lit = fixtures.flatMap((id, i) => (s[`${id}Power`] > 0 ? [[id, plotInk.series[i]!] as const] : []))
    const light = (id: (typeof fixtures)[number]) => (d: number) => s[`${id}Power`] / (d * d + s[`${id}Radius`] ** 2)
    const top = Math.max(...lit.map(([id]) => light(id)(1)))
    const chart = pen.chart({ from: 0.5, to: 15 }, { from: 0, to: top * 1.1 }, { x: 'm away', y: 'gain' })
    for (const [id, color] of lit) {
      chart.curve(light(id), color)
      const distance = Math.hypot(s[`${id}X`], s[`${id}Y`], s[`${id}Z`])
      chart.spot(distance, light(id)(distance), color)
    }
    pen.legend(lit.map(([id, color]) => [lampNames[id], color] as const))
    chart.read(lit.map(([id, color]) => [color, light(id), (v: number) => show(v, 2)] as const), (x) => show(x, 1, 'm'))
  },
}
export const lighting = [sky, lamps, falloff]
