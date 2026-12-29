import { unassignedMacro } from '@waterfallsim/studio/scene/macros'
import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { EditableKey } from '@waterfallsim/studio/scene/recipe'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { GrowingList } from '@waterfallsim/studio/ui/growing-list'
import { recipeKeys } from '@waterfallsim/studio/ui/recipe-keys'
import { missingInsert } from '@waterfallsim/studio/ui/setting-availability'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import controlStack from './styles/control-stack.css'
import styles from './styles/scene-recipe.css'

const order = ['Fluid', 'World', 'Motion', 'Render', 'Color', 'Macros', 'Mixer', 'Sound', 'Apps']
/** The first step of the path to a setting. It depends on the setting alone, and sorting asks for it thousands of times. */
const sections = new Map<EditableKey, string>()
const section = (field: EditableKey) => {
  let name = sections.get(field)
  if (name === undefined) {
    name = pathFor(field).split(' › ')[0] ?? ''
    sections.set(field, name)
  }
  return name
}

/** The settings that make a scene, with its authored values. Render ahead of scroll, so a complex
 * preset doesn't construct hundreds of sliders during a scene change. */
export class SceneRecipe extends SettingsPanel {
  static override styles = [...super.styles, controlStack, styles]
  static override properties = { scene: {} }
  declare scene?: string
  private fields: EditableKey[] = []
  private readonly rows = new GrowingList(this)
  /** Lit leaves an empty comment behind for every row that goes. Each scene
   * starts a new list, so they don't pile up. Focus keeps the one it is in. */
  private list: string | undefined

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('settings') && !changed.has('scene')) return
    const available = (key: EditableKey) => !legacyControlKey(key) &&
      !unassignedMacro(this.settings, key) && !missingInsert(this.settings, key)
    const keys = [...recipeKeys(this.settings)]
    const previous = this.fields
    const current = this.shadowRoot?.activeElement
    if (changed.has('scene')) {
      this.rows.reset()
      if (!current) this.list = this.scene
    }
    // Hold the exact position while editing a slider through its default.
    // A setting that finishes at its default leaves when Quick is revisited.
    if (!changed.has('scene') && current) {
      const set = new Set(previous)
      this.fields = previous.filter(available).concat(keys.filter((field) => !set.has(field)))
    } else {
      const rank = (key: EditableKey) => order.indexOf(section(key))
      this.fields = keys.sort((a, b) => rank(a) - rank(b))
    }
  }
  protected override render() {
    const fields = this.fields
    if (!fields.length)
      return html`<small>All settings are at their defaults. Edit a setting or load a scene to see its controls here.</small>`
    return html`<small>${fields.length} scene settings · Mapped controls show their starting values.</small>
      ${keyed(this.list, repeat(
        this.rows.visible(fields),
        (key) => key,
        (
          key,
          i,
        ) => html`${!i || section(fields[i - 1]!) !== section(key) ? html`<h3>${section(key)}</h3>` : nothing}
        ${this.control(key)}`,
      ))}
      ${this.rows.tail()}`
  }
}
customElements.define('scene-recipe', SceneRecipe)
