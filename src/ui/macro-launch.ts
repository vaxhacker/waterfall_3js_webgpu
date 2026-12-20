import { html, LitElement, svg } from 'lit'
import { macroKeys } from '../sim/macro-dials'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
import launchStyles from './styles/macro-launch.css'

/** The miniature bank follows the same eight values as the floating rack. */
export class MacroLaunch extends LitElement {
  static override properties = {
    settings: { attribute: false },
    expanded: { type: Boolean },
  }
  static override styles = [...foundation, launchStyles]
  declare settings: Settings
  declare expanded: boolean
  protected override render() {
    return html`<button
      type="button"
      aria-label="Macros"
      aria-expanded=${this.expanded}
      aria-keyshortcuts="K"
      data-tip="Scene macros · Move several settings with one fader. Press K."
      aria-description="Open eight editable controls in a movable window. Press K."
      @click=${() => emit(this, 'toggle-macros', null)}>
      <svg viewBox="0 0 28 17" aria-hidden="true">
        ${macroKeys.map((key, i) => {
          const level = this.settings[key]
          return svg`<g transform="translate(${1.5 + i * 3.55} 0)">
            <path d="M0 1v15" stroke="currentColor" opacity=".43"/>
            <rect x="-1.35" y=${14 - level*.14} width="2.7" height="3" rx=".65" fill="currentColor"/>
          </g>`
        })}
      </svg>
      <span>Macros</span>
      <kbd>K</kbd>
    </button>`
  }
}
customElements.define('macro-launch', MacroLaunch)
