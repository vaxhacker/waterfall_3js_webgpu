import { html, nothing } from 'lit'
import { splashDefaults, splashRecipes } from '../../simulation/water/splash'
import { emit } from '../controls/events'
import '../settings/preset-picker'
import { ToolControls } from '../apps/tools/tool-face'

class SplashControls extends ToolControls {
  protected override render() {
    return html`<tool-face instrument="Splash" heading="Splash" .inline=${this.inline}>
      ${this.trace('splash')}
      <preset-picker slot=${this.inline ? nothing : 'primary'} ?instant=${!this.inline}
        subject="Splash patterns"
        hint="Load this splash pattern. Use Test burst to try it in the pool."
        .recipes=${splashRecipes}
        .base=${splashDefaults}
        .settings=${this.settings}
      ></preset-picker>
      ${this.toolDials('burstPower', 'burstLift', 'burstReach')}
      ${this.bank(html`<button class="replay" @click=${() => emit(this, 'test-splash', null)}>Test burst</button>`,
        this.sliders('burstDrops', 'burstRing', 'burstArc'))}
      ${this.sliders('burstYaw', 'burstSpin', 'burstJets', 'burstNoise', 'burstWake', 'burstRadius', 'burstToss', 'spray', 'splashSize', 'crown')}
      <button class="replay" @click=${() => this.tune({ ...splashDefaults })}>Reset pattern</button>
    </tool-face>`
  }
}
customElements.define('splash-controls', SplashControls)
