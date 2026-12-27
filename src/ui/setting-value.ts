import { html, nothing, type PropertyDeclarations } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import { isMacro } from '../sim/macro-dials'
import { macroLabel } from '../sim/macros'
import type { Settings } from '../sim/settings'
import { choices, isChoice, isSwitch, isText, settingLabel } from './catalog'
import { emit } from './events'
import type { Field } from './fields'
import { foundation } from './foundation'
import { displayValue } from './parameter-help'
import type { PreciseValue } from './precise-value'
import { selectField } from './select-field'
import { inactiveSetting } from './setting-availability'
import { valueText } from './setting-changes'
import { FeedReader } from './setting-feed'
import './precise-value'
import styles from './styles/setting-value.css'

/** A single setting with a native editor. A tree can supply the visible name.
 * The editor always writes the authored value, even during playback. */
export class SettingValue extends FeedReader {
  static override styles = [...foundation, styles]
  static override properties: PropertyDeclarations = {
    field: {}, alias: {}, bare: { type: Boolean, reflect: true }, editKey: { attribute: false },
  }
  declare field: Field
  declare alias?: string
  declare bare: boolean
  declare editKey: NonNullable<PreciseValue['editKey']>
  private base?: Settings
  private value: unknown

  protected read() {
    const { base, settings } = this.feed
    if (!this.field || !base || !settings) return
    const value = settings[this.field]
    if (this.base === base && this.value === value) return
    this.base = base
    this.value = value
    this.requestUpdate()
  }

  private editor(field: Field, label: string, base: Settings, settings: Settings) {
    if (inactiveSetting(base, field)) return html`<output aria-label=${label}>—</output>`
    // A layout or sequence is edited in its own designer. Show its summary.
    if (isText(field)) return html`<output aria-label=${label}>${valueText(field, base[field])}</output>`
    if (isSwitch(field)) return html`<label><input type="checkbox" aria-label=${label} data-setting=${field}
      .checked=${live(base[field])} @change=${(event: Event) =>
        emit(this, 'tune', { [field]: (event.currentTarget as HTMLInputElement).checked })}></label>`
    if (isChoice(field)) return selectField({ label, setting: field },
      choices[field][1].map(name => html`<option .selected=${name === base[field]}>${name}</option>`),
      value => emit(this, 'tune', { [field]: value }))
    return html`<precise-value tabindex="-1" .param=${field} .label=${label} .editKey=${this.editKey}
      .value=${base[field]} .text=${displayValue(field, base[field])}
      .live=${settings[field] !== base[field] ? valueText(field, settings[field]) : undefined}></precise-value>`
  }

  protected override render() {
    const { field, feed } = this
    if (!field || !feed?.base || !feed.settings) return nothing
    const { base, settings } = feed
    const name = isMacro(field) ? macroLabel(base, field) : settingLabel(field)
    const label = this.alias || name
    return html`${this.bare ? nothing : html`<span title=${name}>${label}</span>`}${keyed(feed, this.editor(field, label, base, settings))}`
  }
}
customElements.define('setting-value', SettingValue)
