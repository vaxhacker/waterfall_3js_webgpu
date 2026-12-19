import { html } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { sceneRecipe } from '../sim/recipe'
import { emit, SettingsPanel } from './fields'
import controlStack from './styles/control-stack.css'
import styles from './styles/scene-recipe.css'

/** Show the stored control values, unaffected by the animation clock. */
export class SceneRecipe extends SettingsPanel {
  static override styles = [...super.styles, controlStack, styles]
  protected override render() {
    const changed = sceneRecipe(this.settings)
    return html`
      <small
        >${changed.length} settings from the defaults. Click a number to enter its exact value. Mapped
        controls show their starting value here.</small
      >
      <div class="actions">
        <button
          type="button"
          @click=${() => emit(this, 'restart-recipe', null)}
          aria-description="Restart the camera, physics and modulation clocks with these settings."
        >
          Restart scene
        </button>
        <button
          type="button"
          @click=${() => emit(this, 'start-defaults', null)}
          aria-description="Clear scene edits and return to the basic settings. Keeps resolution, quality and HDR."
        >
          Start from defaults
        </button>
      </div>
      ${repeat(
        changed,
        (key) => key,
        (key) => this.control(key),
      )}
    `
  }
}
customElements.define('scene-recipe', SceneRecipe)
