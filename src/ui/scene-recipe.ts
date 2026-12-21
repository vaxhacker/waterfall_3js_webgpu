import { legacyColorKey } from '../sim/material-edits'
import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { sceneRecipe, type EditableKey } from '../sim/recipe'
import { SettingsPanel } from './fields'
import { pathFor } from './paths'
import controlStack from './styles/control-stack.css'
import styles from './styles/scene-recipe.css'

const order = ['Fluid', 'World', 'Motion', 'Render', 'Color', 'Macros', 'Mixer', 'Sound', 'Apps']
const section = (field: EditableKey) => pathFor(field).split(' › ')[0] ?? 'Simulation'
const chunk = 16

/** Quick mirrors authored values. Render ahead of scroll, so a complex
 * preset doesn't construct hundreds of sliders during a scene change. */
export class SceneRecipe extends SettingsPanel {
  static override styles = [...super.styles, controlStack, styles]
  static override properties = { scene: {}, limit: { state: true } }
  declare scene?: string
  declare private limit: number
  private fields: EditableKey[] = []
  private sentinel?: HTMLElement
  private readonly more = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.target === this.sentinel)) this.advance()
    },
    { rootMargin: '160px' },
  )

  constructor() {
    super()
    this.limit = chunk
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.sentinel) this.more.observe(this.sentinel)
  }
  override disconnectedCallback() {
    this.more.disconnect()
    super.disconnectedCallback()
  }
  private advance() {
    if (this.limit < this.fields.length) this.limit += chunk
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('settings') && !changed.has('scene')) return
    if (changed.has('scene')) this.limit = chunk
    const list = sceneRecipe(this.settings).filter(key => !legacyColorKey(key))
    const previous = this.fields
    const current = this.shadowRoot?.activeElement
    // Hold the exact position while editing a slider through its default.
    // A setting that finishes at its default leaves when Quick is revisited.
    if (!changed.has('scene') && current) {
      const set = new Set(previous)
      this.fields = previous.concat(list.filter((field) => !set.has(field)))
    } else {
      const rank = (key: EditableKey) => order.indexOf(section(key))
      this.fields = list.sort((a, b) => rank(a) - rank(b))
    }
  }
  protected override updated() {
    this.more.disconnect()
    const next = this.renderRoot.querySelector<HTMLElement>('[data-tail]')
    if (next && this.isConnected) this.more.observe(next)
    if (next) this.sentinel = next
    else delete this.sentinel
  }
  protected override render() {
    const fields = this.fields
    if (!fields.length)
      return html`<small>All settings are at their defaults. Edit a setting or load a scene to see its controls here.</small>`
    return html`<small>${fields.length} scene settings · Mapped controls show their starting values.</small>
      ${repeat(
        fields.slice(0, this.limit),
        (key) => key,
        (
          key,
          i,
        ) => html`${!i || section(fields[i - 1]!) !== section(key) ? html`<h3>${section(key)}</h3>` : nothing}
        ${this.control(key)}`,
      )}
      ${fields.length > this.limit ? html`<span data-tail aria-hidden="true"></span>` : nothing}`
  }
}
customElements.define('scene-recipe', SceneRecipe)
