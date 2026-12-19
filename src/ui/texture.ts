import { css, html, nothing } from 'lit'
import { prints, printRecipe, textureGroups, type StudioLook } from '../sim/textures'
import { SettingsPanel } from './fields'

class TextureStudio extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 13px;
      }
      .recipes {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      button {
        flex: auto;
        font-size: 12px;
        padding: 7px 6px;
        border: 1px solid #ffffff30;
      }
      button:hover {
        border-color: var(--aqua);
        color: var(--aqua);
      }
    `,
  ]
  protected override render() {
    if (!Object.hasOwn(prints, this.settings.look)) return nothing
    const look = this.settings.look as StudioLook
    return html`${look === 'Guild classic' ? html`<small>For the RuneScape-inspired adventure, play The Bell of Briarfall from the tour menu.</small>` : nothing}
      <div class="recipes">
        ${Object.entries(prints[look]).map(
          ([name, patch]) =>
            html`<button
              title=${`Apply ${name} to ${look}. Keep the camera and scene.`}
              @click=${() => this.tune(printRecipe(look, patch))}
            >
              ${name}
            </button>`,
        )}
      </div>
      ${look === 'Comic ink' ? this.sliders('ink', 'hatching', 'inkLevels') : nothing}
      ${this.sliders(...textureGroups[look])}`
  }
}
customElements.define('texture-studio', TextureStudio)
