import { keyed } from 'lit/directives/keyed.js'
import { css, html, LitElement, nothing, svg } from 'lit'
import { initialFollower, maximumTime, type Follower } from '../sim/route-envelope'
import { followerReading } from '../sim/route-followers'
import { editFollower } from '../sim/routing'
import type { Parameter, Settings } from '../sim/settings'
import { emit } from './events'
import { numberField } from './number-field'
import { VisibleMeter } from './visible-meter'
import focus from './styles/focus.css'
import lcd from './styles/route-display.css'
import fields from './styles/route-range.css'

const windowSeconds = 3
type Point = { time: number; input: number; level: number }
const y = (level: number) => 66 - 62 * Math.min(1, Math.max(0, level))
const pct = (level?: number) => level === undefined ? '—' : Math.round(level * 100) + '%'

/** Only the visible scope collects points. Draw nothing for missed time. */
class FollowerTrace extends LitElement {
  static override properties = { base: { attribute: false }, param: {}, source: {} }
  declare base: Settings
  declare param: Parameter
  declare source: string
  private readonly points: Point[] = []
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private reset = () => { this.points.length = 0 }
  constructor() {
    super()
    new VisibleMeter(this, 50, () => true, () => this.requestUpdate(), this.reset)
  }
  static override styles = css`
    :host { display:grid; min-width:0; gap:4px; padding:6px 8px; border:1px solid #04090c; border-radius:5px;
      background:linear-gradient(#102e34,#0c1a20); box-shadow:inset 0 2px 5px #0009,0 1px #ffffff24; }
    div { display:flex; justify-content:space-between; gap:4px; flex-wrap:wrap; font:600 11px/1.4 ui-monospace,monospace; }
    span { display:flex; align-items:center; gap:5px; }
    span::before { content:''; width:13px; border-top:2px solid; }
    span.source::before { border-top-style:dashed; }
    svg { width:100%; height:70px; fill:none; background:repeating-linear-gradient(transparent 0 2px,#0002 2px 3px); }
    path { stroke:currentColor; vector-effect:non-scaling-stroke; stroke-width:2; }
    .grid { color:#618a94; opacity:.38; stroke-width:1; }
    .source { color:#8aece3; stroke-dasharray:4 3; stroke-width:1.5; }
    .response { color:#ffcb72; }
    circle { fill:currentColor; }
    @media (forced-colors:active) { path { stroke:CanvasText; } }
  `
  protected override render() {
    const sample = followerReading(this.base, this.param)
    const points = this.points, last = points.at(-1)
    if (!sample || this.reduced.matches || last && (sample.time < last.time || sample.time - last.time > .3)) this.reset()
    if (sample && !this.reduced.matches && sample.time !== points.at(-1)?.time) {
      const { time, input, level } = sample
      while (points.length && (points[0]!.time < time - windowSeconds || points.length >= 120)) points.shift()
      points.push({ time, input, level })
    }
    const trace = (key: 'input' | 'level') => points.map((p, i) =>
      (i ? 'L' : 'M') + (296 - (sample!.time - p.time) * 98).toFixed(1) + ' ' + y(p[key]).toFixed(1)).join('')
    return html`<div>
      <span class="source">Source ${pct(sample?.input)}</span>
      <span class="response">Follower ${pct(sample?.level)}</span>
      ${this.reduced.matches ? nothing : html`<small>3 s</small>`}
    </div>
    ${this.reduced.matches ? nothing : html`<svg viewBox="0 0 300 70" preserveAspectRatio="none" role="img"
      aria-label=${this.source + ' and the slider envelope over the last three seconds'}>
      <path class="grid" d="M2 4H296M2 35H296M2 66H296M100 4V66M198 4V66M296 4V66"/>
      <path class="source" d=${trace('input')}/>
      <path class="response" d=${trace('level')}/>
      ${sample ? svg`<circle class="response" cx="296" cy=${y(sample.level)} r="3"/>` : nothing}
    </svg>`}`
  }
}
customElements.define('follower-trace', FollowerTrace)

const controls = [
  ['attack', 'Attack', 'Time to close 63% of a rising gap. Zero follows the rise immediately.'],
  ['hold', 'Hold', 'Wait after the last rise before falling.'],
  ['release', 'Release', 'Time to close 63% of a falling gap. Zero follows the fall immediately.'],
] as const

/** The same small editor in SC and the expanded Sens0R connection. */
class RouteFollower extends LitElement {
  static override properties = { base: { attribute: false }, param: {}, label: {}, source: {} }
  declare base: Settings
  declare param: Parameter
  declare label: string
  declare source: string
  static override styles = [focus, lcd, fields, css`
    .toggle { overflow-wrap:anywhere; }
    .fields { margin:6px 0 0; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; font-size:11px; }
    .fields label { gap:3px; }
    .fields input[type=range] { padding:0; background:none; box-shadow:none; border:none; width:100%; margin:0;
      accent-color:#80edd7; min-height:23px; cursor:ew-resize; }
  `]
  protected override render() {
    const { base, param, label, source } = this
    const response = base.chainFollowers[param]
    const set = (patch: Partial<Follower>) => emit(this, 'tune', editFollower(base, param, { ...initialFollower, ...response, ...patch }))
    return html`<label class="toggle"><input type="checkbox" .checked=${!!response?.enabled}
        aria-description="Smooth this slider independently. Switching off keeps the times."
        @change=${(e: Event) => set({ enabled: (e.target as HTMLInputElement).checked })}>
        Follower · ${label}</label>
    ${response?.enabled ? html`
      ${keyed(param + source, html`<follower-trace .base=${base} .param=${param} .source=${source}></follower-trace>`)}
      <div class="fields">${controls.map(([key, name, tip]) => {
        const value = response[key]
        return html`<div>
          ${numberField(name + ' ms', value, 0, maximumTime, tip, v => set({ [key]: v }), true)}
          <input type="range" aria-label=${label + ' ' + name} aria-valuetext=${value + ' ms'}
            min="0" max="1000" .value=${String(Math.round(Math.sqrt(value / maximumTime) * 1000))}
            @input=${(e: Event) => {
              const ms = Math.round(maximumTime * ((e.target as HTMLInputElement).valueAsNumber / 1000) ** 2)
              if (ms !== value) set({ [key]: ms })
            }}>
        </div>`
      })}</div>` : nothing}`
  }
}
customElements.define('route-follower', RouteFollower)
