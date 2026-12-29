import { html, svg } from 'lit'
import { add, directionOf, directionRGB, fmtNum, fmtPair, lengthOf, SHAPES, termPair, type Pair } from '@waterfallsim/donut/math'
import { lineAlong, positionsFor, readBack } from '@waterfallsim/donut/math/analyse'
import { readPoint, sample, type Scene } from '@waterfallsim/donut/scene'
import type { Look } from '@waterfallsim/donut/guides'

export const ink = (degrees: number) => 'rgb(' + directionRGB(degrees).join(',') + ')'
const xy = (x: number, y: number) => x.toFixed(2) + ',' + y.toFixed(2)
const grid = svg`<path stroke="#b9d1ff33" fill="none" d="M5 81H315 M160 4V158"/>`

/** Plot each contribution tip to tail, including cancellation at zero. */
export function arrows(s: Scene) {
  const parts = sample(s, () => s.terms.map(t => termPair(SHAPES[s.shapeId], t, s.probe.u, s.probe.v)))
  const ends = [{ x: 0, y: 0 }]
  for (const part of parts) ends.push(add(ends.at(-1)!, part))
  const scale = 70 / Math.max(1, ...ends.map(lengthOf))
  const x = (p: Pair) => 160 + scale * p.x
  const y = (p: Pair) => 81 - scale * p.y
  const sum = ends.at(-1)!
  return html`<svg class="plot" viewBox="0 0 320 162" role="img" aria-label="Pair contributions on the complex plane">
    ${grid}<circle cx="160" cy="81" r=${scale} fill="none" stroke="#8198c6" stroke-dasharray="2 4"/>
    ${parts.map((p, i) => {
      const a = ends[i]!, b = ends[i + 1]!
      const d = directionOf(p) ?? 0
      return svg`<g stroke=${ink(d)} stroke-width="2" fill="none">
        <path d=${'M' + xy(x(a), y(a)) + 'L' + xy(x(b), y(b))}/>
        <path transform=${'translate(' + xy(x(b), y(b)) + ') rotate(' + -d + ')'} d="M-5 -3L0 0L-5 3"/></g>`
    })}
    <circle cx=${x(sum)} cy=${y(sum)} r="4" fill="white"/>
  </svg><output>Sum ${fmtPair(sum)} · Length ${fmtNum(lengthOf(sum))}</output>
  ${parts.map((p, i) => html`<div class="row"><b style=${'color:' + ink(directionOf(p) ?? 0)}>Wave ${s.terms[i]!.n}</b>
    <output>${fmtPair(p)}</output></div>`)}`
}

export function corkscrew(s: Scene, look: Look) {
  const sh = SHAPES[s.shapeId]
  const axis = s.lineAxis
  const fixed = axis === 'u' ? s.probe.v : s.probe.u
  const line = sample(s, () => lineAlong(sh, s.terms, axis, fixed, positionsFor(sh, s.terms, axis, 360)))
  let max = 1
  for (let i = 0; i < line.t.length; i++) max = Math.max(max, Math.hypot(line.x[i]!, line.y[i]!))
  const project = (f: number, x: number, y: number) => {
    const a = 60 * x / max
    const b = 60 * y / max
    if (look === 'end') return xy(160 + a, 81 - b)
    if (look === 'above') return xy(12 + 296 * f, 81 - a)
    if (look === 'front') return xy(12 + 296 * f, 81 - b)
    return xy(48 + 224 * f + a * .68, 100 - f * 38 - b * .84 + a * .28)
  }
  const trace = Array.from(line.t, (_, i) => project(i / (line.t.length - 1), line.x[i]!, line.y[i]!))
  const pair = readPoint(s)
  const c = sh[axis]
  const point = project((s.probe[axis] - c.min) / (c.max - c.min), pair.x, pair.y).split(',')
  return html`<svg class="plot" viewBox="0 0 320 162" aria-label="Pairs along the selected line" role="img">
    ${grid}<polyline fill="none" stroke="var(--aqua)" stroke-width="1.6" points=${trace.join(' ')}/>
    <circle fill="white" cx=${point[0]} cy=${point[1]} r="4"/></svg>
    <output>${c.plain} · ${fmtPair(pair)} at the dot</output>`
}

export function spectrum(s: Scene) {
  const fixed = s.lineAxis === 'u' ? s.probe.v : s.probe.u
  const bins = sample(s, () => readBack(SHAPES[s.shapeId], s.terms, fixed, -99, 99, 720, s.lineAxis))
  const peak = Math.max(1, ...bins.map(b => b.length))
  return html`<svg class="plot" viewBox="0 0 320 120" role="img" aria-label="Wave sizes from −99 through 99">
    ${bins.map(({ k, length }) => svg`<path stroke=${ink(k * 19)} stroke-width="1.4"
      d=${'M' + xy(160 + k * 1.55, 114) + 'v' + (-108 * length / peak)}/>`)}
  </svg><div class="row"><span>−99</span><span>0</span><span>99</span></div>
  ${bins.filter(b => b.length > 1e-6).sort((a,b) => b.length - a.length).map(b =>
    html`<div class="row"><b>Wave ${b.k}</b><output>${fmtPair(b.pair)} · ${fmtNum(b.length)}</output></div>`)}`
}

export function trace(values: number[]) {
  const span = Math.max(1, ...values.map(Math.abs))
  const points = values.map((v, i) => xy(4 + 312 * i / Math.max(1, values.length - 1), 50 - 44 * v / span))
  return html`<svg class="plot" role="img" aria-label="Values along the path" viewBox="0 0 320 100">
    <path d="M0 50H320" stroke="#a1bfec55"/><polyline fill="none" stroke="var(--aqua)" stroke-width="1.6"
      points=${points.join(' ')}/></svg>`
}
