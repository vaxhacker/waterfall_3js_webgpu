import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { ownerIcon } from '@waterfallsim/studio/ui/app-activity'
import { searchSettings, settingLabel } from '@waterfallsim/studio/ui/catalog'
import { controlAvailable, keepsFocus } from '@waterfallsim/studio/ui/concealed'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { listedParameters, omittedParameters, type ParameterGroup } from '@waterfallsim/studio/ui/input-routing'
import { pageControls } from '@waterfallsim/studio/ui/page-controls'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import '@waterfallsim/studio/ui/search-field'
import styles from './styles/parameter-picker.css'
import terminal from './styles/signal-terminal.css'

const pageSize = 8

/** Search any allowed subset of settings. Keep the query here, so an animation
 * frame in the parent cannot rerun the search or replace the typing field.
 * @fires choose-parameter the selected key, never the displayed label */
export class ParameterPicker<Key extends Field = Parameter> extends LitElement {
  static override styles = [...foundation, styles, terminal]
  static override properties = {
    hint: {}, from: { attribute: false }, scene: { attribute: false }, editKey: { attribute: false },
    label: {}, compact: { type: Boolean }, allow: { attribute: false }, suggestions: { attribute: false },
    browse: { type: Boolean }, query: { state: true }, page: { state: true }, group: { state: true },
  }
  declare label: string
  declare hint?: string
  /** Moving an existing mapping between macros must be explicit. */
  declare from?: (key: Key) => string | undefined
  declare compact?: boolean
  /** Show the devices of the host and their parameters until something is typed. */
  declare browse?: boolean
  declare allow: (key: string) => key is Key
  declare suggestions?: readonly Key[]
  declare scene?: Settings
  declare editKey?: (event: KeyboardEvent) => string | undefined
  declare private query?: string
  declare private page?: number
  declare private group?: string
  private groups: readonly ParameterGroup[] = []
  /** The device of each listed parameter. */
  private places: ReadonlyMap<string, string> = new Map()
  private results: readonly Field[] = []
  private omitted: ReadonlySet<string> = new Set()

  override connectedCallback() {
    super.connectedCallback()
    this.omitted = omittedParameters(this)
    if (this.browse) this.groups = listedParameters(this)
    this.places = new Map(this.groups.flatMap(({ label, fields }) => fields.map(({ key }) => [key, label] as const)))
  }
  private offers(key: string): key is Key {
    return !this.omitted.has(key) && this.allow(key)
  }

  /** What is in use comes up alone. Anything else is found when that has no match. */
  private found(query: string) {
    const all = searchSettings(query, this.scene), typed = query.toLowerCase()
    // An exact registry key is found wherever it belongs.
    return all.some(key => this.places.has(key)) ? all.filter(key => this.places.has(key) || key.toLowerCase() === typed) : all
  }

  private search(text: string) {
    const query = text.trim()
    if (query !== this.query?.trim()) this.results = query ? this.found(query) : []
    this.query = text
    this.page = 0
  }

  override focus(options?: FocusOptions) {
    if (!this.isConnected) return
    const field = this.renderRoot?.querySelector<LitElement>('search-field')
    if (!field?.hasUpdated) void this.focusWhenReady(options)
    else if (controlAvailable(field)) field.focus(options)
  }

  private async focusWhenReady(options?: FocusOptions) {
    // Wait once for each Lit boundary. A removed or empty picker must
    // not keep retrying focus on an already resolved update promise.
    const current = keepsFocus(this)
    await this.updateComplete
    const field = this.renderRoot.querySelector<LitElement>('search-field')
    if (!field) return
    await field.updateComplete
    if (current() && this.renderRoot.contains(field) && controlAvailable(field)) field.focus(options)
  }

  private choose(key: Key) {
    if (!this.offers(key) || !controlAvailable(this)) return
    this.search('')
    this.focus({ preventScroll: true })
    emit(this, 'choose-parameter', key)
  }

  private menu() {
    const groups = this.groups.map(({ label, fields }) => ({ label, fields: fields.filter(field => this.offers(field.key)) }))
      .filter(({ fields }) => fields.length)
    const shown = groups.find(({ label }) => label === this.group) ?? groups[0]
    return shown && html`<div class="browse">
      <div role="group" aria-label="Devices">${groups.map(({ label }) => html`<button type="button" aria-pressed=${label === shown.label}
        @click=${() => { this.group = label }}>${label}</button>`)}</div>
      <div role="group" aria-label=${shown.label}>${repeat(shown.fields, ({ key }) => key, ({ key, label }) => html`<button type="button"
        @click=${() => { if (this.offers(key)) this.choose(key) }}>${label}</button>`)}</div>
    </div>`
  }

  protected override render() {
    const query = this.query?.trim() ?? ''
    const candidates: readonly Field[] = query ? this.results : this.suggestions ?? []
    const eligible = candidates.filter((key): key is Key & Field => this.offers(key))
    // An exact registry key stays unambiguous as new settings arrive.
    // If that key is occupied, explain why even when several longer keys
    // match. Neither audioMacawChance nor audioMacawStrike can replace it.
    const typed = query.toLowerCase()
    const single = eligible.length === 1 ? eligible[0] : eligible.find(key => key.toLowerCase() === typed)
    const blocked = !!typed && eligible.length > 0 &&
      candidates.some(key => (key.toLowerCase() === typed || settingLabel(key).toLowerCase() === typed) && !this.omitted.has(key) && !this.allow(key))
    const pages = Math.ceil(eligible.length / pageSize)
    const page = Math.min(this.page ?? 0, Math.max(0, pages - 1))
    const choices = eligible.slice(page * pageSize, (page + 1) * pageSize)
    const compact = !query && this.compact
    const menu = query ? undefined : this.menu()
    return html`<search-field .label=${this.groups.length ? 'Find a parameter…' : this.label} .hint=${this.hint} .value=${this.query ?? ''}
      @search-change=${(e: CustomEvent<string>) => this.search(e.detail)}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        // Enter on the neighbouring Clear button must still click it.
        const [input] = e.composedPath()
        const accept = this.editKey ? this.editKey(e) === 'accept' : e.key === 'Enter'
        if (accept && !e.defaultPrevented && !e.isComposing && input instanceof HTMLInputElement &&
            query && input.value.trim() === query && single) {
          e.preventDefault()
          e.stopPropagation()
          if (!blocked) this.choose(single)
        }
      })}></search-field>
      ${query && !choices.length ? html`<small role="status">No available matches</small>` : nothing}
      ${blocked ? html`<small role="status">That setting is unavailable. Select a different result.</small>` : nothing}
      ${pageControls(page, pages, next => { this.page = next })}
      ${menu ?? html`<div class=${compact ? 'suggestions' : 'results'}>
        ${repeat(choices, key => key, key => {
          const path = pathFor(key), place = this.places.get(key) ?? path
          const from = this.from?.(key)
          const detail = from ? 'Move from ' + from + ' · ' + place : place
          return html`<button type="button" class="result" aria-label=${settingLabel(key)} aria-description=${detail} data-tip=${detail}
            @click=${() => this.choose(key)}>
            <span>${ownerIcon(key, path)}${settingLabel(key)}</span>
            ${compact ? nothing : html`<small>${detail}</small>`}
          </button>`
        })}
      </div>`}`
  }
}

customElements.define('parameter-picker', ParameterPicker)
