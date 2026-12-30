import { html, svg } from 'lit'
import { add, directionOf, directionRGB, fmtDeg, stripLineNote, fmtNum, fmtPair, lengthOf, termPair, type Pair } from '@waterfallsim/donut/math'
import { compareSpectrum, lineAlong, positionsFor } from '@waterfallsim/donut/math/analyse'
import { morphReading, readPoint, sample, sceneShape, type Scene } from '@waterfallsim/donut/scene'
import { isPrime } from '@waterfallsim/donut/math/primes'
import type { Look } from '@waterfallsim/donut/guides'

export const ink = (degrees: number) => 'rgb(' + directionRGB(degrees).join(',') + ')'
const xy = (x: number, y: number) => x.toFixed(2) + ',' + y.toFixed(2)
const grid = svg`<path stroke="#b9d1ff33" fill="none" d="M5 81H315 M160 4V158"/>`

/** Plot each contribution tip to tail, including cancellation at zero. */
export function arrows(s: Scene) {
  const m = morphReading(s)
  const parts = m ? [{x:(1-m.f)*m.a.x,y:(1-m.f)*m.a.y},{x:m.f*m.b.x,y:m.f*m.b.y}]
    : sample(s, () => s.terms.map(t => termPair(sceneShape(s), t, s.probe.u, s.probe.v)))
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
  ${parts.map((p, i) => html`<div class="row"><b style=${'color:' + ink(directionOf(p) ?? 0)}>${m ? i?'Target':'Source' : 'Wave '+s.terms[i]!.n}</b>
    <output>${fmtPair(p)}</output></div>`)}`
}

export function corkscrew(s: Scene, look: Look) {
  const sh = sceneShape(s)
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
  const shape = sceneShape(s)
  const fixed = s.lineAxis === 'u' ? s.probe.v : s.probe.u
  const { bins, count, limit, fractional } = sample(s, () => compareSpectrum(shape, s.terms, fixed, s.lineAxis))
  const peak = Math.max(1, ...bins.map(b => Math.max(b.length, b.input ? lengthOf(b.input) : 0)))
  const width = 310 / bins.length
  const y = (value: number) => 110 - 104 * value / peak
  const rows = bins.filter(b => b.length > 1e-6 || (b.input && lengthOf(b.input) > 1e-6))
    .sort((a,b) => b.length - a.length)
  const reasons = new Set(rows.filter(b => b.residual === null || b.residual > 1e-6).flatMap(b => b.reasons))
  const note = stripLineNote(shape, s.lineAxis, fixed)
  const describe = (p: Pair) => {
    const d = directionOf(p)
    return fmtPair(p) + ' · ' + fmtNum(lengthOf(p)) + (d === null ? '' : ' at ' + fmtDeg(d))
  }
  return html`<small>Solid · measured length　Outline · original length<br>
    ${count} midpoints along ${shape[s.lineAxis].plain} · peak scale ${fmtNum(peak)}</small>
    <svg class="plot" viewBox="0 0 320 120" role="img" aria-label="Measured and original wave sizes">
      ${bins.map(({ k, length, input, pair }) => {
        const left = 160 + k * width
        const top = input ? y(lengthOf(input)) : 110
        return svg`<g><title>${k} · ${describe(pair)}</title>
          <rect x=${left - .3*width} width=${.6*width} y=${y(length)} height=${110-y(length)} fill="#70dbff"/>
          ${top < 110 ? svg`<rect x=${left - .43*width} width=${.86*width} y=${top}
            height=${110-top} fill="none" stroke="#ffa561"/>` : ''}
          ${limit > 12 && isPrime(k) ? svg`<circle cx=${left} cy="115" r="1.5" fill="#ffd381"/>` : ''}</g>`
      })}
      <path d="M5 110H315" stroke="#a0bcde"/>
    </svg><div class="row"><span>−${limit}</span><span>0</span><span>${limit}</span></div>
    ${limit > 12 ? html`<small>Gold dots mark primes.</small>` : ''}
    ${note ? html`<small>${note}</small>` : ''}
    ${fractional.length ? html`<small>${fractional.join(', ')} · fractional waves spread into nearby whole bins.</small>` : ''}
    ${reasons.has('fade') ? html`<small>The surface scales each input by
      ${shape.family === 'sphere' ? 'sin(T)' : 'radius'} raised to |n|.</small>` : ''}
    ${reasons.has('cancel') ? html`<small>Terms sharing an index can reinforce or cancel along this line.</small>` : ''}
    ${reasons.has('other') ? html`<small>This coordinate has no input frequency. The bars describe its profile.</small>` : ''}
    ${!shape[s.lineAxis].wraps ? html`<small>The full coordinate interval counts as one turn.</small>` : ''}
    ${rows.length ? rows.map(b => html`<section><b>Wave ${b.k}</b>
      <output>Read ${describe(b.pair)}${b.input ? html`<br>Put in ${describe(b.input)}
        <br>Distance ${fmtNum(b.residual!)}` : ''}</output></section>`)
      : html`<p>All tested amounts are zero to six decimal places.</p>`}`
}

export function trace(values: number[]) {
  const span = Math.max(1, ...values.map(Math.abs))
  const points = values.map((v, i) => xy(4 + 312 * i / Math.max(1, values.length - 1), 50 - 44 * v / span))
  return html`<svg class="plot" role="img" aria-label="Values along the path" viewBox="0 0 320 100">
    <path d="M0 50H320" stroke="#a1bfec55"/><polyline fill="none" stroke="var(--aqua)" stroke-width="1.6"
      points=${points.join(' ')}/></svg>`
}
