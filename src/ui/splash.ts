import { html } from 'lit'
import { splashDefaults, splashRecipes } from '../sim/splash'
import { emit } from './fields'
import './preset-picker'
import { ToolControls } from './tool-popover'

class SplashControls extends ToolControls {
  protected override render() {
    return html`<tool-popover instrument="Splash" heading="Splash" close-label="Close splash settings" .inline=${this.inline}>
      ${this.trace('splash')}
      <preset-picker ?instant=${!this.inline}
        subject="Splash patterns"
        hint="Load this splash pattern. Use Test burst to try it in the pool."
        .recipes=${splashRecipes}
        .base=${splashDefaults}
        .settings=${this.settings}
      ></preset-picker>
      ${this.toolDials('burstPower', 'burstLift', 'burstReach')}
      <button class="replay" @click=${() => emit(this, 'test-splash', null)}>Test burst</button>
      ${this.sliders('burstDrops', 'burstRing', 'burstArc', 'burstYaw', 'burstSpin', 'burstJets', 'burstNoise', 'burstWake', 'burstRadius', 'burstToss', 'spray', 'splashSize', 'crown')}
      <button class="replay" @click=${() => this.tune({ ...splashDefaults })}>Reset pattern</button>
    </tool-popover>`
  }
}
customElements.define('splash-controls', SplashControls)
