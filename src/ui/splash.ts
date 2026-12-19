import { html } from 'lit'
import { splashDefaults, splashRecipes } from '../sim/splash'
import { emit } from './fields'
import './recipes'
import { ToolControls } from './tool-popover'

class SplashControls extends ToolControls {
  protected override render() {
    return html`<tool-popover heading="Splash" close-label="Close splash settings" .inline=${this.inline}>
      <recipe-buttons
        subject="Splash patterns"
        hint="Load this splash pattern. Use Test burst to try it in the pool."
        .recipes=${splashRecipes}
        .base=${splashDefaults}
        .settings=${this.settings}
      ></recipe-buttons>
      <button class="replay" @click=${() => emit(this, 'test-splash', null)}>Test burst</button>
      ${this.sliders('burstPower', 'burstDrops', 'burstLift', 'burstReach', 'burstRing', 'burstArc', 'burstYaw', 'burstSpin', 'burstJets', 'burstNoise', 'burstWake', 'burstRadius', 'burstToss', 'spray', 'splashSize', 'crown', 'dropMin', 'dropMax', 'dropBias')}
      <button class="replay" @click=${() => this.tune({ ...splashDefaults })}>Reset pattern</button>
    </tool-popover>`
  }
}
customElements.define('splash-controls', SplashControls)
