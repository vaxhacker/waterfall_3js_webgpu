import { controls } from '@waterfallsim/studio/scene/settings'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { nozzles, pourDefaults } from '@waterfallsim/studio/scene/pour'
import '@waterfallsim/studio/ui/preset-picker'
import { ToolControls } from '@waterfallsim/studio/ui/tool-face'
import styles from './styles/pour.css'

const dimensions = ['discharge', 'pourHeight', 'pourSpeed'] as const

export class PourControls extends ToolControls {
  static override styles = [...super.styles, styles]

  protected override render() {
    return html`<tool-face instrument="Pour" heading="Pour nozzle" .inline=${this.inline}>
      ${this.inline ? nothing : html`<div slot="scope" class="spray">
        ${this.trace('pour')}
        <div aria-hidden="true" class="dimensions">${dimensions.map(key => html`
          <span>${controls[key][0]} · ${displayValue(key, +this.settings[key].toFixed(2))}</span>`)}
        </div>
      </div>`}
      <preset-picker slot=${this.inline ? nothing : 'primary'} ?instant=${!this.inline}
        subject="Pour patterns"
        hint="Apply this pour pattern at the current nozzle position."
        .bank=${appBanks.pour}
        .settings=${this.settings}
      ></preset-picker>
      ${this.select('Nozzle shape', 'nozzle', nozzles)}
      ${this.toolDials(...dimensions)}
      ${this.toggle('Continuous pour', 'pourLocked')}
      ${this.bank(this.sliders('pourWidth', 'pourSize', 'pourSpread', 'pourTilt'))}
      ${this.sliders('pourHeading', 'pourWobble', 'pourJets', 'pourSpin', 'pourPulse', 'pourRate', 'pourX', 'pourZ')}
      <button class="replay" @click=${() => this.tune({ ...pourDefaults, discharge: 1 })}>
        Reset nozzle
      </button>
    </tool-face>`
  }
}
customElements.define('pour-controls', PourControls)
