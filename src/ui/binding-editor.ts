import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { commands, isTrigger, isNote, hostCommand, hostDial, hostKeys, hostName, type ControllerTargets, type NoteTarget, movement, output, route, shapes, slider, type Route, type Target } from '@waterfallsim/studio/controls/bindings'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { curve, type SceneBindings } from '@waterfallsim/studio/ui/binding-curve'
import { emit } from '@waterfallsim/studio/ui/events'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import shared from './styles/binding-controls.css'
import styles from './styles/binding-editor.css'

const common: Parameter[] = ['spray', 'flow', 'mist', 'wind', 'ripple', 'bloom', 'audioLevel', 'macro1']
const suggestions: Target[] = ['+spray', '+mist', '+bloom', '+flow', '+wind', '+ripple']

/** Edit a copy. Only the host can commit a change or remove a connection.
 * Live samples and scene updates leave the draft and search field alone. */
export class BindingEditor extends LitElement {
  static override properties = {
    sceneFields: { attribute: false }, targets: { attribute: false }, routes: { attribute: false }, index: { type: Number }, input: { type: Number }, stale: { type: Boolean },
    base: { attribute: false }, live: { attribute: false }, draft: { state: true }, search: { state: true },
  }
  static override styles = [shared, styles]
  declare sceneFields?: SceneBindings
  declare targets?: ControllerTargets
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
    this.page = 0
    const options = this.targets ? this.hostOptions(this.targets) : suggestions
    const used = new Set<string>(this.routes.map(link => link.target))
    const next = options.find(t => !used.has(t))
    const current = this.routes[this.index]
    if (current) this.draft = { ...current }
    else if (next !== undefined) this.draft = route(next)
    else if (this.targets) this.draft = route(options[0]!)
    else this.draft = route('pause')
  }
  // A host can expose tens of thousands of insert parameters. Cache the
  // immutable catalog separately from live input, and mount a page at a time.
  private catalog?: ControllerTargets
  private options: Target[] = []
  private query = ''
  private matching: Target[] = []
  private page = 0
  private hostOptions(targets: ControllerTargets) {
    if (this.catalog === targets) return this.options
    this.catalog = targets
    this.page = 0
    this.query = ''
    const notes = Object.keys(targets.notes ?? {}) as NoteTarget[]
    // Begin with middle C, the centre of the playable range.
    const options: Target[] = [...notes.slice(60), ...notes.slice(0, 60), ...hostKeys(targets.commands)]
    for (const id of hostKeys(targets.dials)) options.push(`+${id}`, `-${id}`)
    this.matching = this.options = options
    return options
  }
  private destinations(targets: ControllerTargets, selected: Target) {
    const options = this.hostOptions(targets)
    const query = this.search.trim().toLowerCase()
    if (query !== this.query) {
      this.page = 0
      this.query = query
      this.matching = !query ? options : options.filter(id =>
        id.toLowerCase().includes(query) || hostName(id, targets).toLowerCase().includes(query))
    }
    const size = 256
    const count = this.matching.length
    const start = size * this.page
    const choices = this.matching.slice(start, start + size)
    const matches = !query || this.matching.includes(selected)
    if (matches && !choices.includes(selected)) choices.unshift(selected)
    const turn = (by: number) => { this.page += by; this.requestUpdate() }
    return { choices, matches, count, pager: count <= size ? nothing : html`<div class="modes">
      <button ?disabled=${!start} @click=${() => turn(-1)}>Previous</button>
      <small>${start + 1}–${Math.min(start + size, count)} of ${count}</small>
      <button ?disabled=${start + size >= count} @click=${() => turn(1)}>Next</button>
    </div>` }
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
    const dial = hostDial(target) ?? key
    const catalog = this.targets
    const resultsPage = catalog && this.destinations(catalog, target)
    const command = isTrigger(target)
    const note = isNote(target)
    const option = (value: Target) =>
      html`<option value=${value} .selected=${value === target}>${catalog ? hostName(value, catalog) : this.sceneFields!.outputName(value, base)}</option>`
    const results = this.search.trim() ? this.searchResults : common
    const sliders = new Set(key ? [key, ...results] : results)
    const duplicate = this.routes.some((r, i) => i !== index && r.target === target)
    return html`<div class="editor">
      ${catalog ? html`<input type="search" aria-label="Filter destinations" placeholder="Filter destinations"
        .value=${this.search} @input=${(e: Event) => { this.search = (e.target as HTMLInputElement).value }}>` :
        this.sceneFields!.routeSearch('Find a slider', 'Find a slider, e.g. spray', this.search, base, (query, matches) => {
        this.search = query
        this.searchResults = matches.slice(0, 24)
      })}
      ${!catalog && this.search.trim() && !results.length ? html`<small>No matching sliders</small>` : nothing}
      ${resultsPage?.count === 0 ? html`<small role="status">No matching destinations</small>` : nothing}
      <select aria-label="Destination" ?disabled=${resultsPage?.count === 0} @change=${(e: Event) => {
        const next = (e.currentTarget as HTMLSelectElement).value as Target
        this.revise(isNote(next) === note && isTrigger(next) === command && !!(hostDial(next) ?? slider(next)) === !!dial ? { target: next } : route(next))
      }}>
        ${resultsPage && !resultsPage.matches ? html`<option selected disabled value="">Choose a destination</option>` : nothing}
        ${catalog ? ['Notes', 'Commands', 'Dials'].map(group => {
          const choices = resultsPage!.choices.filter(id => group === 'Notes' ? isNote(id) :
            group === 'Commands' ? hostCommand(id) : !!hostDial(id))
          return choices.length ? html`<optgroup label=${group}>${choices.map(option)}</optgroup>` : nothing
        }) :
          html`<optgroup label="Sliders">${[...sliders].map(k => html`${option(`+${k}`)}${option(`-${k}`)}`)}</optgroup>
        <optgroup label="Motion">${(Object.keys(movement) as Target[]).map(option)}</optgroup>
        <optgroup label="Commands">${(Object.keys(commands) as Target[]).map(option)}</optgroup>`}
      </select>
      ${resultsPage?.pager}
      ${key ? html`<div class="destination">
        <control-path link .field=${key} .scene=${base}></control-path>
        ${base ? this.sceneFields!.routeReading(key, base, this.live ?? base) : nothing}
      </div>` : nothing}
      ${dial ? html`<div class="modes">
        ${(['Hold','Adjust','Absolute'] as const).map(value => html`<button aria-pressed=${mode === value}
          @click=${() => this.revise({ mode: value, ...(value === 'Absolute' && { amount: 100, attack: 0, release: 0 }) })}>${value}</button>`)}
        <small>${mode === 'Hold' ? 'Returns on release' : mode === 'Absolute' ? 'Match position' : 'Keeps the change'}</small>
      </div>` : nothing}
      <label class="strength">
        <span>${note ? 'Velocity' : command ? 'Fire at' : dial && mode === 'Adjust' ? 'Speed' : 'Amount'} <b>${amount}%</b></span>
        ${rangeInput({ label: note ? 'Velocity' : command ? 'Fire at' : 'Amount', value: amount, min: command ? 1 : 0, max: 100, step: 1, unit: '%',
          tip: note ? 'Scale the strike velocity.' : command ? 'Trigger once when the shaped input crosses this threshold.' : 'Scale the shaped input by this percentage.',
          change: value => this.revise({ amount: value }) })}
      </label>
      <div class="shape-label">Response curve <small>${signalPercent(input)} in → ${signalPercent(output(draft, input))} out</small></div>
      <div class="shapes" role="group" aria-label="Response curve">
        ${shapes.map(s => html`<button aria-pressed=${s === shape} @click=${() => this.revise({ shape: s })}>
          ${curve(s, input)}${s}</button>`)}
      </div>
      ${note ? html`<small>Plays while held. Release ends this note.</small>` : command ? html`<small>Fires once when the shaped signal reaches ${amount}%.</small>` :
        mode === 'Absolute' ? nothing : html`<div class="envelope">${this.time('attack', 'Attack')}${this.time('release', 'Release')}</div>`}
      ${this.stale ? html`<strong role="alert">This input changed in another view. Cancel and reopen it to edit the new routes.</strong>`
        : duplicate ? html`<strong role="alert">This output is already connected.</strong>` : nothing}
      <div class="actions">
        ${index >= 0 ? html`<button class="remove" ?disabled=${this.stale} @click=${() => emit(this, 'remove-binding', null)}>Unbind</button>` : nothing}
        <button @click=${() => emit(this, 'cancel-binding', null)}>Cancel</button>
        <button class="go" ?disabled=${this.stale || duplicate || resultsPage?.matches === false} @click=${() => emit<Route>(this, 'save-binding', { ...draft })}>
          ${index >= 0 ? 'Save' : 'Add output'}</button>
      </div>
    </div>`
  }
}
customElements.define('binding-editor', BindingEditor)
