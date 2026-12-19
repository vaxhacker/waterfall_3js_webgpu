import { html, nothing } from 'lit'
import { prints, printRecipe, textureGroups, type StudioLook } from '../sim/textures'
import { SettingsPanel } from './fields'
import './recipes'
import controlStack from './styles/control-stack.css'

const printBanks = Object.fromEntries(
  (Object.keys(prints) as StudioLook[]).map((look) => [
    look,
    Object.entries(prints[look]).map(([name, patch]) => ({
      name,
      patch: printRecipe(look, patch),
      description: `Apply ${name} to ${look}. Keep the camera and scene.`,
    })),
  ]),
)

class TextureStudio extends SettingsPanel {
  static override styles = [...super.styles, controlStack]

  protected override render() {
    if (!Object.hasOwn(prints, this.settings.look)) return nothing
    const look = this.settings.look as StudioLook
    return html`${look === 'Guild classic' ? html`<small>Play The Bell of Briarfall in Tours to explore the guild.</small>` : nothing}
      <recipe-buttons
        subject=${look + ' textures'}
        .recipes=${printBanks[look]}
        .settings=${this.settings}
      ></recipe-buttons>
      ${look === 'Comic ink' ? this.sliders('ink', 'hatching', 'inkLevels') : nothing}
      ${this.sliders(...textureGroups[look])}`
  }
}
customElements.define('texture-studio', TextureStudio)
