import { unassignedMacro } from '../sim/macros'
import { legacyColorKey } from '../sim/material-edits'
import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { EditableKey } from '../sim/recipe'
import { SettingsPanel } from './fields'
import { GrowingList } from './growing-list'
import { recipeKeys } from './recipe-keys'
import { missingInsert } from './setting-availability'
import { pathFor } from './paths'
import controlStack from './styles/control-stack.css'
import styles from './styles/scene-recipe.css'

const order = ['Fluid', 'World', 'Motion', 'Render', 'Color', 'Macros', 'Mixer', 'Sound', 'Apps']
const section = (field: EditableKey) => pathFor(field).split(' › ')[0] ?? 'Simulation'

/** Quick mirrors authored values. Render ahead of scroll, so a complex
 * preset doesn't construct hundreds of sliders during a scene change. */
export class SceneRecipe extends SettingsPanel {
  static override styles = [...super.styles, controlStack, styles]
  static override properties = { scene: {} }
  declare scene?: string
  private fields: EditableKey[] = []
  private readonly rows = new GrowingList(this)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('settings') && !changed.has('scene')) return
    if (changed.has('scene')) this.rows.reset()
    const available = (key: EditableKey) => !legacyColorKey(key) &&
      !unassignedMacro(this.settings, key) && !missingInsert(this.settings, key)
    const list = [...recipeKeys(this.settings)]
    const previous = this.fields
    const current = this.shadowRoot?.activeElement
    // Hold the exact position while editing a slider through its default.
    // A setting that finishes at its default leaves when Quick is revisited.
    if (!changed.has('scene') && current) {
      const set = new Set(previous)
      this.fields = previous.filter(available).concat(list.filter((field) => !set.has(field)))
    } else {
      const rank = (key: EditableKey) => order.indexOf(section(key))
      this.fields = list.sort((a, b) => rank(a) - rank(b))
    }
  }
  protected override render() {
    const fields = this.fields
    if (!fields.length)
      return html`<small>All settings are at their defaults. Edit a setting or load a scene to see its controls here.</small>`
    return html`<small>${fields.length} scene settings · Mapped controls show their starting values.</small>
      ${repeat(
        this.rows.visible(fields),
        (key) => key,
        (
          key,
          i,
        ) => html`${!i || section(fields[i - 1]!) !== section(key) ? html`<h3>${section(key)}</h3>` : nothing}
        ${this.control(key)}`,
      )}
      ${this.rows.tail()}`
  }
}
customElements.define('scene-recipe', SceneRecipe)
