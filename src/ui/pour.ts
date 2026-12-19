import toolpopoverStyles from './styles/tool-popover.css'
import { html, nothing } from 'lit'
import { nozzles, pourDefaults, pourRecipes } from '../sim/pour'
import { SettingsPanel, emit } from './fields'
import { action } from './shared'

export class PourControls extends SettingsPanel {
  static override properties = { inline: { type: Boolean } }
  declare inline: boolean
  static override styles = [...super.styles, toolpopoverStyles]
  protected override render() {
    return html`<section aria-label="Pour nozzle" class=${this.inline ? '' : 'glass'}>
      ${
        this.inline
          ? nothing
          : html`<header>
              <h2>Pour nozzle</h2>
              ${action('close', 'Close pour settings', () => emit(this, 'dismiss', null))}
            </header>`
      }
      ${this.toggle('Continuous pour', 'pourLocked')}
      <small
        >Drag with Pour to place the nozzle. Turn on continuous flow to leave it running while you
        orbit.</small
      >
      <div class="choices">
        ${Object.entries(pourRecipes).map(([name, recipe]) => html`<button @click=${() => this.tune({ ...pourDefaults, ...recipe, pourLocked: this.settings.pourLocked, pourX: this.settings.pourX, pourZ: this.settings.pourZ })}>${name}</button>`)}
      </div>
      ${this.select('Nozzle shape', 'nozzle', nozzles)}
      ${this.sliders('discharge', 'pourHeight', 'pourSpeed', 'pourWidth', 'pourSize', 'pourSpread', 'pourTilt', 'pourHeading', 'pourWobble', 'pourJets', 'pourSpin', 'pourPulse', 'pourRate', 'pourX', 'pourZ')}
      <button class="replay" @click=${() => this.tune({ ...pourDefaults, discharge: 1 })}>
        Reset nozzle
      </button>
    </section>`
  }
}
customElements.define('pour-controls', PourControls)
