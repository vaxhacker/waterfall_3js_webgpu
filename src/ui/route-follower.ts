import { keyed } from 'lit/directives/keyed.js'
import { css, html, LitElement, nothing } from 'lit'
import { initialFollower, maximumTime, type Follower } from '../sim/route-envelope'
import { editFollower } from '../sim/routing'
import type { Parameter, RouteRange, Settings } from '../sim/settings'
import { emit } from './events'
import { numberField } from './number-field'
import './follower-trace'
import focus from './styles/focus.css'
import lcd from './styles/route-display.css'
import fields from './styles/route-range.css'

const controls = [
  ['attack', 'Attack', 'Time to close 63% of a rising gap. Zero follows the rise immediately.'],
  ['hold', 'Hold', 'Wait after the last rise before falling.'],
  ['release', 'Release', 'Time to close 63% of a falling gap. Zero follows the fall immediately.'],
] as const

/** The same small editor in SC and the expanded Sens0R connection. */
class RouteFollower extends LitElement {
  static override properties = { base: { attribute: false }, param: {}, label: {}, source: {}, range: { attribute: false } }
  declare base: Settings
  declare param: Parameter
  declare label: string
  declare source: string
  declare range?: RouteRange
  static override styles = [focus, lcd, fields, css`
    :host { display:grid; grid-template-columns:minmax(0,1fr); }
    .toggle { justify-self:start; }
    .fields { margin:6px 0 0; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; font-size:11px; }
    .fields .lcd { min-width:0; padding:3px 5px 0; }
    .fields label { color:inherit; font:600 11px/1.3 Arial,sans-serif; gap:2px; }
    .fields input { padding:0; border:0; box-shadow:none; }
    .fields input[type=number] { background:transparent; height:21px; }
    .fields input[type=number]:is(:hover,:focus-visible) { background:#e5eed2; }
    .fields input[type=range] { height:25px; }
    @media (pointer:coarse) { .fields input[type=range] { height:32px; } }
  `]
  protected override render() {
    const { base, param, label, source } = this
    const response = base.chainFollowers[param]
    const set = (patch: Partial<Follower>) => emit(this, 'tune', editFollower(base, param, { ...initialFollower, ...response, ...patch }))
    return html`<label class="toggle"><input type="checkbox" .checked=${!!response?.enabled}
        aria-label=${'Follower · ' + label} aria-description="Smooth this slider independently. Switching off keeps the times."
        @change=${(e: Event) => set({ enabled: (e.target as HTMLInputElement).checked })}>
        Follower</label>
    ${response?.enabled ? keyed(param + source, html`
      <follower-trace .base=${base} .param=${param} .label=${label} .range=${this.range}></follower-trace>`) : html`<slot name="readout"></slot>`}
    <slot></slot>
    ${response?.enabled ? html`
      <div class="fields">${controls.map(([key, name, tip]) => {
        const value = response[key]
        const position = Math.round(Math.sqrt(value / maximumTime) * 1000)
        return html`<div class="lcd">
          ${numberField(name + ' ms', value, 0, maximumTime, tip, v => set({ [key]: v }), true)}
          <input type="range" aria-label=${label + ' ' + name} aria-valuetext=${value + ' ms'}
            min="0" max="1000" .value=${String(position)} style=${'--lo:0%;--hi:' + position / 10 + '%'}
            @input=${(e: Event) => {
              const ms = Math.round(maximumTime * ((e.target as HTMLInputElement).valueAsNumber / 1000) ** 2)
              if (ms !== value) set({ [key]: ms })
            }}>
        </div>`
      })}</div>` : nothing}`
  }
}
customElements.define('route-follower', RouteFollower)
