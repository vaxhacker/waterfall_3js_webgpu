import { html, nothing } from 'lit'
import { materialSends } from '@waterfallsim/studio/ui/zone-sends'
import { effectFor } from '@waterfallsim/studio/scene/zone-effects'
import { repeat } from 'lit/directives/repeat.js'
import type { PresetPicker } from '@waterfallsim/studio/ui/preset-picker'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/settings-details'
import bankStyles from './styles/control-stack.css'

export interface ParameterBankSpec {
  title: string
  help?: string
  recipes?: PresetPicker['recipes']
  instant?: boolean
  base?: Partial<Settings>
  fields?: readonly Field[]
  groups?: readonly {
    title: string
    fields: readonly Field[]
    open?: boolean
    recipes?: PresetPicker['recipes']
    grid?: boolean
    slot?: string
  }[]
}

/** A reusable group of named settings, optional recipes and subgroups.
 * All controls go through the same catalogue, pins and event handlers. */
export class ParameterBank extends SettingsPanel {
  static override properties = { ...super.properties, bank: { attribute: false } }
  static override styles = [...super.styles, bankStyles]
  declare bank: ParameterBankSpec

  private controls(keys: readonly Field[]) {
    return repeat(
      keys,
      (key) => key,
      (key) => effectFor(key) ? html`${this.control(key)}${materialSends(key,this)}` : this.control(key),
    )
  }
  protected override render() {
    const { title, help, recipes, base, fields, groups } = this.bank
    return html`
      ${help ? html`<small>${help}</small>` : nothing}
      ${recipes ? html`<preset-picker ?instant=${this.bank.instant} .recipes=${recipes} .base=${base}
        .settings=${this.settings} .subject=${title}></preset-picker>` : nothing}
      ${fields ? this.controls(fields) : nothing}
      ${groups?.map((group) => html`<settings-details .heading=${group.title} ?open=${group.open}>
        ${group.recipes ? html`<preset-picker .subject=${group.title} .settings=${this.settings}
          .recipes=${group.recipes}></preset-picker>` : nothing}
        ${this.controls(group.fields)}
        ${group.slot ? html`<slot name=${group.slot}></slot>` : nothing}
      </settings-details>`)}
      <slot></slot>
    `
  }
}
customElements.define('parameter-bank', ParameterBank)
