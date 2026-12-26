import { html, nothing } from 'lit'
import { nozzles, pourDefaults, pourRecipes } from '../../../simulation/water/pour/pour'
import '../../settings/preset-picker'
import { ToolControls } from '../../apps/tools/tool-face'

const position = ['pourLocked', 'pourX', 'pourZ'] as const

export class PourControls extends ToolControls {
  protected override render() {
    return html`<tool-face instrument="Pour" heading="Pour nozzle" .inline=${this.inline}>
      ${this.trace('pour')}
      <preset-picker slot=${this.inline ? nothing : 'primary'} ?instant=${!this.inline}
        subject="Pour patterns"
        hint="Apply this pour pattern at the current nozzle position."
        .recipes=${pourRecipes}
        .base=${pourDefaults}
        .preserve=${position}
        .settings=${this.settings}
      ></preset-picker>
      ${this.select('Nozzle shape', 'nozzle', nozzles)}
      ${this.toolDials('discharge', 'pourHeight', 'pourSpeed')}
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
