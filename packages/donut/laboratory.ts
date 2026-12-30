import { stepKey } from '@waterfallsim/studio/ui/reference/step-key'
import { html, svg } from 'lit'
import { calculus } from '@waterfallsim/donut/calculus'
import { fmtNum } from '@waterfallsim/donut/math'
import type { Scene } from '@waterfallsim/donut/scene'
import type { Edit } from '@waterfallsim/donut/settings'

const fixed = (v: number) => fmtNum(v, 6)
export function calculusView(s: Scene, edit: Edit) {
  const { a, b, t, value, points, area, refinement, derivatives, c } = calculus(s)
  const span = Math.max(1e-10, ...points.map(Math.abs))
  const y = (v: number) => 90 - 75 * v / span
  const x = (fraction: number) => 10 + 300 * fraction
  const n = points.length - 1
  const path = points.map((v, i) => x(i/n).toFixed(2) + ',' + y(v).toFixed(2))
  const lo = Math.round(Math.min(s.lower, s.upper) * n)
  const hi = Math.round(Math.max(s.lower, s.upper) * n)
  const pick = (e: PointerEvent) => {
    const el = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId)) return
    const box = el.getBoundingClientRect()
    edit({ tangent: Math.max(0, Math.min(1, (320 * (e.clientX-box.left)/box.width - 10)/300)) }, 'tangent')
  }
  const units = c.unit || 'unit'
  return html`<b>${s.component} along ${c.plain}</b>
    <svg class="plot interactive" viewBox="0 0 320 180" role="img" aria-label="Drag the tangent along the function"
      tabindex="0" @keydown=${(e:KeyboardEvent) => {
        const step = stepKey(e,s.tangent*1000,1001)
        if (step !== undefined) edit({tangent:step/1000},'tangent')
      }}
      @pointerdown=${pick} @pointermove=${pick}>
      <path d="M10 90H310 M10 10V170" stroke="#a5caff66"/>
      <polygon fill="#6eead540" points=${x(lo/n) + ',90 ' + path.slice(lo,hi+1).join(' ') + ' ' + x(hi/n) + ',90'}/>
      <polyline fill="none" stroke="var(--aqua)" stroke-width="1.7" points=${path.join(' ')}/>
      ${derivatives ? svg`<line stroke="#ffbf68" stroke-width="1.6" x1="10" x2="310"
        y1=${y(value + derivatives.first * (c.min-t))} y2=${y(value + derivatives.first * (c.max-t))}/>` : ''}
      <circle cx=${x(s.tangent)} cy=${y(value)} r="4" fill="white"/>
    </svg>
    <output>f(${fixed(t)}${c.unit}) = ${fixed(value)}<br>
    ${derivatives ? html`f′ ≈ ${fixed(derivatives.first)} / ${units} · f″ ≈ ${fixed(derivatives.second)} / ${units}²
      ${derivatives.oneSided ? '(one-sided)' : ''}` : 'No stable tangent at this point.'}
    <br>∫ ${fixed(a)} → ${fixed(b)} ≈ ${fixed(area)} ${units}</output>
    <small>Drag the gold tangent or use the arrow keys. Bounds are fractions of the line. Shading shows the interval.
      Reversing the bounds reverses the sign.</small>
    <details><summary>How the estimates work</summary>
      Finite differences compare nearby heights. Simpson’s rule adds weighted samples over
      ${n} intervals. Doubling the resolution changed the area by ${fixed(refinement)}.
      Corners and seams can make local estimates unreliable.</details>`
}
