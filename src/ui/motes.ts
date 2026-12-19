import recipegridStyles from './styles/recipe-grid.css'
import { html } from 'lit'
import { moteDefaults, moteRecipes } from '../sim/motes'
import { SettingsPanel } from './fields'
import { icon } from './icons'

export class MoteControls extends SettingsPanel {
  static override styles = [...super.styles, recipegridStyles]

  protected override render() {
    const s = this.settings
    return html`
      <small>Layer effects by selecting more than one recipe. Firestorm and Last coals light the fire.</small>
      <div class="recipes">
        ${moteRecipes.map(
          ({ name, description, patch }) => html`
            <button
              data-tip=${description}
              aria-description=${description}
              aria-pressed=${Object.keys(patch).every(
                (key) => s[key as keyof typeof patch] === patch[key as keyof typeof patch],
              )}
              @click=${() => this.tune(patch)}
            >
              ${name}
            </button>
          `,
        )}
      </div>
      <details open>
        <summary>Embers &amp; ash</summary>
        <div class="controls">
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
        </div>
      </details>
      <details>
        <summary>Pollen &amp; insects</summary>
        <div class="controls">
          ${this.sliders('pollen', 'pollenSize', 'pollenFall', 'pollenLight', 'pollenHue')}
          <small>For gnats, turn Firefly glow down to zero.</small>
          ${this.sliders('fireflies', 'flySize', 'flySpeed', 'flyGlow', 'flyBlink')}
        </div>
      </details>
      <details>
        <summary>Ground fog</summary>
        <div class="controls">
          ${this.sliders('groundFog', 'fogX', 'fogZ', 'fogRadius', 'fogHeight', 'fogSize', 'fogDepth', 'fogSpeed', 'fogOpacity')}
        </div>
      </details>
      <details>
        <summary>Waterfall mist</summary>
        <div class="controls">
          <small>Billows follow the landing points of the flowing ribbons.</small>
          ${this.sliders('impactMist', 'mistRise', 'mistFan', 'mistLife', 'mistTwist', 'mistSize', 'mistAspect', 'mistSoftness', 'mistOpacity')}
        </div>
      </details>
      <details>
        <summary>Shared air currents</summary>
        <div class="controls">${this.sliders('wind', 'moteWind', 'moteTurbulence', 'moteSeed')}</div>
      </details>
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
