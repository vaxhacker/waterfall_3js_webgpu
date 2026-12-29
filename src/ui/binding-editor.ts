import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { commands, isCommand, movement, output, route, shapes, slider, type Route, type Target } from '@waterfallsim/studio/controls/bindings'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { curve, outputName } from '@waterfallsim/studio/ui/binding-output'
import { emit } from '@waterfallsim/studio/ui/events'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { routeReading, routeSearch } from '@waterfallsim/studio/ui/route-fields'
import { signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import '@waterfallsim/studio/ui/control-path'
import shared from './styles/binding-controls.css'
import styles from './styles/binding-editor.css'

const common: Parameter[] = ['spray', 'flow', 'mist', 'wind', 'ripple', 'bloom', 'audioLevel', 'macro1']
const suggestions: Target[] = ['+spray', '+mist', '+bloom', '+flow', '+wind', '+ripple']

/** Edit a copy. Only the host can commit a change or remove a connection.
 * Live samples and scene updates leave the draft and search field alone. */
export class BindingEditor extends LitElement {
  static override properties = {
    routes: { attribute: false }, index: { type: Number }, input: { type: Number }, stale: { type: Boolean },
    base: { attribute: false }, live: { attribute: false }, draft: { state: true }, search: { state: true },
  }
  static override styles = [shared, styles]
  declare routes: readonly Route[]
  declare index: number
  declare input: number
  declare stale: boolean
  declare base: Settings
  declare live?: Settings
  declare private draft: Route
  declare private search: string
  private searchResults: Parameter[] = []

  constructor() {
    super()
    this.routes = []
    this.index = -1
    this.input = 0
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('routes') && !changes.has('index')) return
    this.search = ''
    this.draft = { ...(this.routes[this.index] ??
      route(suggestions.find(t => !this.routes.some(r => r.target === t)) ?? 'pause')) }
  }
  private revise(change: Partial<Route>) {
    this.draft = { ...this.draft, ...change }
  }
  private time(key: 'attack' | 'release', label: string) {
    const value = this.draft[key]
    return html`<label><span>${label} <b>${value} ms</b></span>
      ${rangeInput({ label, value, min: 0, max: 4000, step: 10, unit: 'ms',
        tip: key === 'attack' ? 'Time to reach full input.' : 'Time to return from full input to zero.',
        change: ms => this.revise({ [key]: ms }) })}
    </label>`
  }
  protected override render() {
    const { draft, input, base, index } = this
    const { target, amount, shape, mode } = draft
    const key = slider(target)
    const command = isCommand(target)
    const option = (value: Target) =>
      html`<option value=${value} .selected=${value === target}>${outputName(value, base)}</option>`
    const results = this.search.trim() ? this.searchResults : common
    const sliders = new Set(key ? [key, ...results] : results)
    const duplicate = this.routes.some((r, i) => i !== index && r.target === target)
    return html`<div class="editor">
      ${routeSearch('Find a slider', 'Find a slider, e.g. spray', this.search, base, (query, matches) => {
        this.search = query
        this.searchResults = matches.slice(0, 24)
      })}
      ${this.search.trim() && !results.length ? html`<small>No matching sliders</small>` : nothing}
      <select aria-label="Destination" @change=${(e: Event) => {
        const next = (e.currentTarget as HTMLSelectElement).value as Target
        this.revise(isCommand(next) === command && !!slider(next) === !!key ? { target: next } : route(next))
      }}>
        <optgroup label="Sliders">${[...sliders].map(k => html`${option(`+${k}`)}${option(`-${k}`)}`)}</optgroup>
        <optgroup label="Motion">${(Object.keys(movement) as Target[]).map(option)}</optgroup>
        <optgroup label="Commands">${(Object.keys(commands) as Target[]).map(option)}</optgroup>
      </select>
      ${key ? html`<div class="destination">
        <control-path link .field=${key} .scene=${base}></control-path>
        ${base ? routeReading(key, base, this.live ?? base) : nothing}
      </div>
      <div class="modes">
        ${(['Hold','Adjust'] as const).map(value => html`<button aria-pressed=${mode === value}
          @click=${() => this.revise({ mode: value })}>${value}</button>`)}
        <small>${mode === 'Hold' ? 'Returns on release' : 'Keeps the change'}</small>
      </div>` : nothing}
      <label class="strength">
        <span>${command ? 'Fire at' : key && mode === 'Adjust' ? 'Speed' : 'Amount'} <b>${amount}%</b></span>
        ${rangeInput({ label: command ? 'Fire at' : 'Amount', value: amount, min: command ? 1 : 0, max: 100, step: 1, unit: '%',
          tip: command ? 'Trigger once when the shaped input crosses this threshold.' : 'Scale the shaped input by this percentage.',
          change: value => this.revise({ amount: value }) })}
      </label>
      <div class="shape-label">Response curve <small>${signalPercent(input)} in → ${signalPercent(output(draft, input))} out</small></div>
      <div class="shapes" role="group" aria-label="Response curve">
        ${shapes.map(s => html`<button aria-pressed=${s === shape} @click=${() => this.revise({ shape: s })}>
          ${curve(s, input)}${s}</button>`)}
      </div>
      ${command ? html`<small>Fires once when the shaped signal reaches ${amount}%.</small>` :
        html`<div class="envelope">${this.time('attack', 'Attack')}${this.time('release', 'Release')}</div>`}
      ${this.stale ? html`<strong role="alert">This input changed in another view. Cancel and reopen it to edit the new routes.</strong>`
        : duplicate ? html`<strong role="alert">This output is already connected.</strong>` : nothing}
      <div class="actions">
        ${index >= 0 ? html`<button class="remove" ?disabled=${this.stale} @click=${() => emit(this, 'remove-binding', null)}>Unbind</button>` : nothing}
        <button @click=${() => emit(this, 'cancel-binding', null)}>Cancel</button>
        <button class="go" ?disabled=${this.stale || duplicate} @click=${() => emit<Route>(this, 'save-binding', { ...draft })}>
          ${index >= 0 ? 'Save' : 'Add output'}</button>
      </div>
    </div>`
  }
}
customElements.define('binding-editor', BindingEditor)
