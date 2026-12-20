import { html } from 'lit'
import { nozzles, pourDefaults, pourRecipes } from '../sim/pour'
import './preset-picker'
import { ToolControls } from './tool-popover'

const position = ['pourLocked', 'pourX', 'pourZ'] as const

export class PourControls extends ToolControls {
  protected override render() {
    return html`<tool-popover heading="Pour nozzle" close-label="Close pour settings" .inline=${this.inline}>
      ${this.toggle('Continuous pour', 'pourLocked')}
      <small
        >Drag with Pour to place the nozzle. Turn on continuous flow to leave it running while you
        orbit.</small
      >
      <preset-picker
        subject="Pour patterns"
        hint="Apply this pour pattern at the current nozzle position."
        .recipes=${pourRecipes}
        .base=${pourDefaults}
        .preserve=${position}
        .settings=${this.settings}
      ></preset-picker>
      ${this.select('Nozzle shape', 'nozzle', nozzles)}
      ${this.sliders('discharge', 'pourHeight', 'pourSpeed', 'pourWidth', 'pourSize', 'pourSpread', 'pourTilt', 'pourHeading', 'pourWobble', 'pourJets', 'pourSpin', 'pourPulse', 'pourRate', 'pourX', 'pourZ')}
      <button class="replay" @click=${() => this.tune({ ...pourDefaults, discharge: 1 })}>
        Reset nozzle
      </button>
    </tool-popover>`
  }
}
customElements.define('pour-controls', PourControls)
