import { html } from 'lit'
import { moteDefaults, moteRecipes } from '../sim/motes'
import { SettingsPanel } from './fields'
import { icon } from './icons'
import './recipes'
import './settings-details'
import controlStack from './styles/control-stack.css'

export class MoteControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack]

  protected override render() {
    return html`
      <small>Layer effects by selecting more than one recipe. Firestorm and Last coals light the fire.</small>
      <recipe-buttons grid subject="Particles and fog" .recipes=${moteRecipes} .settings=${this.settings}>
      </recipe-buttons>
      <settings-details heading="Embers &amp; ash" open>
        <small>Embers and campfire ash need a lit fire. Falling ash works anywhere.</small>
        ${this.sliders(
          'cinders',
          'emberLife',
          'emberLift',
          'emberSpread',
          'emberCurl',
          'emberSize',
          'emberTrail',
          'emberGlow',
          'emberBurst',
          'fireAsh',
          'ash',
          'ashSize',
          'ashFall',
          'ashFlutter',
          'ashLight',
        )}
      </settings-details>
      <settings-details heading="Glitter">
        ${this.sliders('glitter', 'glitterSize', 'glitterFall', 'glitterSpin', 'glitterHue', 'glitterSpread', 'glitterGain', 'glitterStars', 'glitterDrift', 'glitterReach', 'glitterHeight', 'glitterZ')}
      </settings-details>
      <settings-details heading="Pollen &amp; insects">
        ${this.sliders('pollen', 'pollenSize', 'pollenFall', 'pollenLight', 'pollenHue')}
        <small>For gnats, turn Firefly glow down to zero.</small>
        ${this.sliders('fireflies', 'flySize', 'flySpeed', 'flyGlow', 'flyBlink')}
      </settings-details>
      <settings-details heading="Ground fog">
        ${this.sliders('groundFog', 'fogX', 'fogZ', 'fogRadius', 'fogHeight', 'fogSize', 'fogDepth', 'fogSpeed', 'fogOpacity')}
      </settings-details>
      <settings-details heading="Waterfall mist">
        <small>Billows follow the landing points of the flowing ribbons.</small>
        ${this.sliders('impactMist', 'mistRise', 'mistFan', 'mistLife', 'mistTwist', 'mistSize', 'mistAspect', 'mistSoftness', 'mistOpacity')}
      </settings-details>
      <settings-details heading="Shared air currents">
        ${this.sliders('wind', 'moteWind', 'moteTurbulence', 'moteSeed')}
      </settings-details>
      <button
        class="replay"
        @click=${() => this.tune(moteDefaults)}
        data-tip="Restore the original particle settings. Keep the fire switch and scene wind unchanged."
      >
        ${icon('reset', 14)} Reset particles
      </button>
    `
  }
}
customElements.define('mote-controls', MoteControls)
