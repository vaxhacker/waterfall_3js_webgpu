import toolpopoverStyles from './styles/tool-popover.css'
import { html, nothing } from 'lit'
import { SettingsPanel, emit } from './fields'
import { splashDefaults, splashRecipes } from '../sim/splash'
import { action } from './shared'

class SplashControls extends SettingsPanel {
  static override properties = { inline: { type: Boolean } }
  declare inline: boolean
  static override styles = [...super.styles, toolpopoverStyles]
  protected override render() {
    return html`<section aria-label="Splash settings" class=${this.inline ? '' : 'glass'}>
      ${
        this.inline
          ? nothing
          : html`<header>
              <h2>Splash</h2>
              ${action('close', 'Close splash settings', () => emit(this, 'dismiss', null))}
            </header>`
      }
      <div class="choices">
        ${Object.entries(splashRecipes).map(([name, recipe]) => html`<button data-tip=${'Load the ' + name.toLowerCase() + ' splash pattern.'} @click=${() => this.tune({ ...splashDefaults, ...recipe })}>${name}</button>`)}
      </div>
      <button class="replay" @click=${() => emit(this, 'test-splash', null)}>Test burst</button>
      ${this.sliders('burstPower', 'burstDrops', 'burstLift', 'burstReach', 'burstRing', 'burstArc', 'burstYaw', 'burstSpin', 'burstJets', 'burstNoise', 'burstWake', 'burstRadius', 'burstToss', 'spray', 'splashSize', 'crown', 'dropMin', 'dropMax', 'dropBias')}
      <button class="replay" @click=${() => this.tune({ ...splashDefaults })}>Reset pattern</button>
    </section>`
  }
}
customElements.define('splash-controls', SplashControls)
