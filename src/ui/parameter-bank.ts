import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { RecipeButtons } from './recipes'
import { SettingsPanel, type Field } from './fields'
import type { Settings } from '../sim/settings'
import './recipes'
import './settings-details'
import bankStyles from './styles/control-stack.css'

export interface ParameterBankSpec {
  title: string
  help?: string
  recipes?: RecipeButtons['recipes']
  base?: Partial<Settings>
  fields?: readonly Field[]
  groups?: readonly {
    title: string
    fields: readonly Field[]
    open?: boolean
    recipes?: RecipeButtons['recipes']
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
      (key) => this.control(key),
    )
  }
  protected override render() {
    const { title, help, recipes, base, fields, groups } = this.bank
    return html`
      ${help ? html`<small>${help}</small>` : nothing}
      ${recipes ? html`<recipe-buttons .recipes=${recipes} .base=${base} .settings=${this.settings} .subject=${title}></recipe-buttons>` : nothing}
      ${fields ? this.controls(fields) : nothing}
      ${groups?.map((group) => html`<settings-details .heading=${group.title} ?open=${group.open}>
        ${group.recipes ? html`<recipe-buttons .subject=${group.title} .settings=${this.settings}
          .recipes=${group.recipes} ?grid=${group.grid}></recipe-buttons>` : nothing}
        ${this.controls(group.fields)}
        ${group.slot ? html`<slot name=${group.slot}></slot>` : nothing}
      </settings-details>`)}
      <slot></slot>
    `
  }
}
customElements.define('parameter-bank', ParameterBank)
