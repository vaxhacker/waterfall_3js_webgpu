import { css, html, LitElement, nothing, svg } from 'lit'
import { logarithmicDial } from '../sim/dials'
import { followerReading } from '../sim/route-followers'
import { controls, type Parameter, type RouteRange, type Settings } from '../sim/settings'
import { display } from './input-routing'
import { VisibleMeter } from './visible-meter'

type Point = { time: number; value: number }

/** Keep the scale of the actual slider even if other assignments take it
 * outside this route's Min and Max. Reads never advance playback. */
class FollowerTrace extends LitElement {
  static override properties = { base: { attribute: false }, param: {}, label: {}, range: { attribute: false } }
  declare base: Settings
  declare param: Parameter
  declare label: string
  declare range?: RouteRange
  private readonly points: Point[] = []
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private reset = () => { this.points.length = 0 }
  constructor() {
    super()
    new VisibleMeter(this, 50, () => true, () => this.requestUpdate(), this.reset)
  }
  static override styles = css`
    :host { display:grid; gap:5px; padding:7px 9px 8px; border:1px solid #04090c; border-radius:5px;
      background:linear-gradient(#102e34,#0c1a20); box-shadow:inset 0 2px 5px #0009,0 1px #ffffff24;
      color:#bbd4d8; font:600 11px/1.35 ui-monospace,monospace; overflow-wrap:anywhere; }
    header { display:flex; justify-content:space-between; align-items:baseline; gap:3px 8px; flex-wrap:wrap; }
    strong { color:#ffcb72; font-size:14px; }
    .plot { display:grid; grid-template-columns:auto minmax(0,1fr); gap:8px; }
    .axis { display:flex; flex-direction:column; justify-content:space-between; text-align:right; font-size:10px; }
    .axis span { color:#92b5bb; }
    svg { width:100%; height:var(--movement-height,96px); overflow:visible; background:repeating-linear-gradient(transparent 0 2px,#0002 2px 3px); }
    path { fill:none; stroke:currentColor; vector-effect:non-scaling-stroke; stroke-width:1; }
    .grid { color:#52727a; opacity:.47; }
    .limits { color:#83e8d5; stroke-dasharray:4 3; }
    .band { fill:#80edd713; }
    .area { fill:url(#glow); stroke:none; }
    .response,.tip { color:#ffcb72; stroke-width:2; stroke-linejoin:round; stroke-linecap:round; }
    .tip { stroke-width:6; }
    @media (forced-colors:active) {
      path { stroke:CanvasText; }
      .area,.band { display:none; }
    }
  `
  protected override render() {
    const { base, param, range, points } = this
    const sample = followerReading(base, param)
    const last = points.at(-1)
    if (!sample || this.reduced.matches || last && (sample.time < last.time || sample.time - last.time > .3)) this.reset()
    if (sample && !this.reduced.matches) {
      const { time, value } = sample
      if (last && last.time === time) last.value = value
      else {
        while (points.length && (points[0]!.time < time - 3 || points.length >= 120)) points.shift()
        points.push({ time, value })
      }
    }
    const [, min, max] = controls[param]
    const log = logarithmicDial(param)
    const y = (value: number) => {
      const position = log ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min)
      return Number((94 - 88 * Math.min(1, Math.max(0, position))).toFixed(2))
    }
    const now = sample?.time ?? 0
    const x = (p: Point) => (298 - (now - p.time) * 98).toFixed(1)
    const line = points.map((p, i) => (i ? 'L' : 'M') + x(p) + ' ' + y(p.value)).join('')
    const live = sample ? display(param, sample.value) : '—'
    return html`<header><span>Base ${display(param, base[param])}</span><strong>Live ${live}</strong></header>
      ${this.reduced.matches ? nothing : html`<div class="plot">
        <div class="axis" aria-hidden="true">${display(param, max)}<span>3 s</span>${display(param, min)}</div>
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img"
          aria-label=${this.label + ' over the last three seconds. Live ' + live}>
          <defs><linearGradient id="glow" x2="0" y2="1">
            <stop stop-color="#ffc26b" stop-opacity=".32"/><stop offset="1" stop-color="#ffc26b" stop-opacity=".02"/>
          </linearGradient></defs>
          <path class="grid" d="M4 6H298M4 28H298M4 50H298M4 72H298M4 94H298M4 6V94M102 6V94M200 6V94M298 6V94"/>
          ${range ? svg`<rect class="band" x="4" width="294" y=${y(range.max)} height=${y(range.min) - y(range.max)}/>
            <path class="limits" d=${'M4 ' + y(range.min) + 'H298M4 ' + y(range.max) + 'H298'}/>` : nothing}
          ${points.length ? svg`<path class="area" d=${line + 'L298 94H' + x(points[0]!) + 'Z'}/>` : nothing}
          <path class="response" d=${line}/>
          ${sample ? svg`<path class="tip" d=${'M298 ' + y(sample.value) + 'h0'}/>` : nothing}
        </svg>
      </div>`}`
  }
}
customElements.define('follower-trace', FollowerTrace)
