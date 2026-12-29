import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing } from 'lit'
import { splashDefaults } from '@waterfallsim/studio/scene/splash'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/preset-picker'
import { ToolControls } from '@waterfallsim/studio/ui/tool-face'

class SplashControls extends ToolControls {
  protected override render() {
    return html`<tool-face instrument="Splash" heading=${appTitles.splash} .inline=${this.inline}>
      ${this.trace('splash')}
      <button type="button" class="replay" slot=${this.inline ? nothing : 'primary'}
        @click=${() => emit(this, 'test-splash', null)}>Test burst</button>
      <preset-picker slot=${this.inline ? nothing : 'primary'} ?instant=${!this.inline}
        subject="Splash patterns"
        hint="Load this splash pattern. Use Test burst to try it in the pool."
        .bank=${appBanks.splash}
        .settings=${this.settings}
      ></preset-picker>
      ${this.toolDials('burstPower', 'burstLift', 'burstReach')}
      ${this.bank(this.sliders('burstDrops', 'burstRing', 'burstArc'))}
      ${this.sliders('burstYaw', 'burstSpin', 'burstJets', 'burstNoise', 'burstWake', 'burstRadius', 'burstToss', 'spray', 'splashSize', 'crown')}
      <button class="replay" @click=${() => this.tune({ ...splashDefaults })}>Reset pattern</button>
    </tool-face>`
  }
}
customElements.define('splash-controls', SplashControls)
