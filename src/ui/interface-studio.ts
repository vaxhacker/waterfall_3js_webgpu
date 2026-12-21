import { html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { desktopFor } from '../sim/desktops'
import { SettingsPanel } from './fields'
import styles from './styles/interface-studio.css'

/** The sample inherits the live window tokens, including period chrome.
 * It has no fake controls or separate theme state. */
export class InterfaceStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  protected override render() {
    const s = this.settings
    const desktop = desktopFor(s.theme)
    return html`
      <div class="layout">
        <section class="looks">
          <div class="display" aria-hidden="true">
            <div class="horizon"></div>
            ${keyed(
              s.theme + ' ' + s.desktopOpen,
              html`
              <div class="window glass">
                <header><h2>${s.theme}</h2></header>
                <figure>
                  <svg viewBox="0 0 100 46" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
                    <path d="M3 5h33q16 0 16 14v10M4 9h32q11 0 11 9v18M14 13h20q7 0 7 7v12M37 35h-9m27-5c6-8 7-5 9-7m-53 15h24q5 0 7 3h12q0-5 6-5h33m-32 6h18"/>
                    <circle fill="currentColor" cx="78" cy="12" r="7"/>
                  </svg>
                </figure>
                <div class="company">WaterfallSim</div>
              </div>
            `,
            )}
          </div>
          ${this.control('theme')}${this.control('lettering')}
          ${
            desktop
              ? html`<h3>${desktop.group}</h3>
            <div class="dials">
              ${this.dial('desktopRelief', 'Bevel')}
              ${desktop.stripes ? this.dial('desktopStripe', 'Stripes') : nothing}
              ${this.dial('desktopOpen', 'Open')}
              ${this.dial('desktopShade', 'Contrast')}
            </div>`
              : nothing
          }
        </section>
        <section>
          <h3>Windows</h3>
          ${this.sliders('glassTint', 'accentHue', 'glassOpacity', 'glassBlur', 'glassSaturation', 'glassShine', 'glassBorder', 'roundness')}
          <h3>Tooltips</h3>
          <div class="dials">
            ${this.dial('tipDelay', 'Wait')}${this.dial('tipOpacity', 'Opacity')}
            ${this.dial('tipSize', 'Type')}${this.dial('tipWidth', 'Width')}
          </div>
        </section>
      </div>`
  }
}
customElements.define('interface-studio', InterfaceStudio)
