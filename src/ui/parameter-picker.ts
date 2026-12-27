import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Parameter } from '../sim/settings'
import { ownerIcon } from './app-activity'
import { searchSettings, sliderLabel } from './catalog'
import { emit } from './events'
import type { Field } from './fields'
import { foundation } from './foundation'
import { pathFor } from './paths'
import './search-field'
import styles from './styles/parameter-picker.css'

/** A reusable numeric setting search. Keep the query here, so an animation
 * frame in the parent cannot rerun the search or replace the typing field.
 * @fires choose-parameter the selected key, never the displayed label */
export class ParameterPicker extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    hint: {}, from: { attribute: false },
    label: {}, compact: { type: Boolean }, allow: { attribute: false }, suggestions: { attribute: false },
    query: { state: true },
  }
  declare label: string
  declare hint?: string
  /** Moving an existing mapping between macros must be explicit. */
  declare from?: (key: Parameter) => string | undefined
  declare compact?: boolean
  declare allow: (key: string) => key is Parameter
  declare suggestions?: readonly Parameter[]
  declare private query?: string

  override focus(options?: FocusOptions) {
    if (!this.isConnected) return
    const field = this.renderRoot?.querySelector<LitElement>('search-field')
    if (field?.hasUpdated) field.focus(options)
    else void this.focusWhenReady(options)
  }

  private async focusWhenReady(options?: FocusOptions) {
    // Wait once for each Lit boundary. A removed or empty picker must
    // not keep retrying focus on an already resolved update promise.
    await this.updateComplete
    const field = this.renderRoot.querySelector<LitElement>('search-field')
    if (!field) return
    await field.updateComplete
    if (field.isConnected && this.renderRoot.contains(field)) field.focus(options)
  }

  private choose(key: Parameter) {
    if (!this.isConnected || !this.allow(key)) return
    this.query = ''
    this.focus({ preventScroll: true })
    emit(this, 'choose-parameter', key)
  }

  protected override render() {
    const query = this.query?.trim()
    const candidates: readonly Field[] = query ? searchSettings(query) : this.suggestions ?? []
    const choices = candidates.filter(this.allow).slice(0, 8)
    const compact = !query && this.compact
    return html`<search-field .label=${this.label} .hint=${this.hint} .value=${this.query ?? ''}
      @search-change=${(e: CustomEvent<string>) => { this.query = e.detail }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'Enter' && !e.isComposing && query && choices.length === 1) {
          e.preventDefault()
          e.stopPropagation()
          this.choose(choices[0]!)
        }
      }}></search-field>
      ${query && !choices.length ? html`<small role="status">No available matches</small>` : nothing}
      <div class=${compact ? 'suggestions' : 'results'}>
        ${repeat(choices, key => key, key => {
          const path = pathFor(key)
          const from = this.from?.(key)
          const detail = from ? 'Move from ' + from + ' · ' + path : path
          return html`<button type="button" class="result" aria-label=${sliderLabel(key)} aria-description=${detail} data-tip=${detail}
            @click=${() => this.choose(key)}>
            <span>${ownerIcon(key, path)}${sliderLabel(key)}</span>
            ${compact ? nothing : html`<small>${detail}</small>`}
          </button>`
        })}
      </div>`
  }
}

customElements.define('parameter-picker', ParameterPicker)
