import { appTitles } from '../app-titles'
import { appBanks } from './app-banks'
import { html, nothing } from 'lit'
import { splashDefaults } from '../sim/splash'
import { emit } from './events'
import './preset-picker'
import { ToolControls } from './tool-face'

class SplashControls extends ToolControls {
  protected override render() {
    return html`<tool-face instrument="Splash" heading=${appTitles.splash} .inline=${this.inline}>
      ${this.trace('splash')}
      <preset-picker slot=${this.inline ? nothing : 'primary'} ?instant=${!this.inline}
        subject="Splash patterns"
        hint="Load this splash pattern. Use Test burst to try it in the pool."
        .bank=${appBanks.splash}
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
