import { html, LitElement, svg, type PropertyValues } from 'lit'
import { macroKeys } from '../sim/macro-dials'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
import launchStyles from './styles/studio-launch.css'

const labels = {
  simulation: [
    'Simulation',
    'N',
    'Show or hide Simulation. Drag its title to move it. Double-click to fold or expand. Press Home on the title to dock.',
  ],
  explorer: ['Explorer', 'Y', 'Every setting in one place: search, folders, what you changed, favorites and your own tags.'],
  macros: ['Macros', 'K', 'Move several settings together, recall a macro preset or play Macro Sessions.'],
} as const

/** Toolbar keys for the panels that shape the whole scene. Every other
 * window opens from Apps. */
export class StudioLaunch extends LitElement {
  static override properties = {
    kind: {},
    settings: { attribute: false },
    expanded: { type: Boolean },
  }
  static override styles = [...foundation, launchStyles]
  declare settings: Settings
  declare expanded: boolean
  declare kind: keyof typeof labels
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (!this.hasUpdated || changed.size !== 1 || !changed.has('settings')) return true
    // Only the macro symbol uses the live settings. The others are static.
    const before = changed.get('settings')
    return this.kind === 'macros' && (!before || macroKeys.some(key => before[key] !== this.settings[key]))
  }
  private symbol() {
    const s = this.settings
    if (this.kind === 'simulation') {
      return svg`<g fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round">
        <path d="M3 3h4m5 0h13M3 8.5h13m5 0h4M3 14h7m5 0h10"/>
        <circle cx="9.5" cy="3" r="2"/><circle cx="18.5" cy="8.5" r="2"/><circle cx="12.5" cy="14" r="2"/>
      </g>`
    }
    if (this.kind === 'explorer') {
      // Streams gathering into one river, which is also a tree on its side.
      return svg`<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 2.5h5c4 0 4 6 8 6h10M2 8.5h13M2 14.5h5c4 0 4-6 8-6"/>
        <circle cx="25" cy="8.5" r="1.7" fill="currentColor"/>
      </g>`
    }
    return macroKeys.map(
      (key, i) => svg`<g transform="translate(${1 + i * 26 / (macroKeys.length - 1)} 0)">
      <path d="M0 1v15" stroke="currentColor" opacity=".43"/>
      <rect x="-.86" y=${14 - s[key] * 0.14} width="1.72" height="3" rx=".65" fill="currentColor"/>
    </g>`,
    )
  }
  protected override render() {
    const [name, shortcut, description] = labels[this.kind]
    return html`<button
      type="button"
      aria-label=${name}
      aria-expanded=${this.expanded}
      aria-keyshortcuts=${shortcut}
      aria-description=${description + ' Press ' + shortcut + '.'}
      @click=${() => emit(this, 'toggle-window', null)}>
      <svg viewBox="0 0 28 17" aria-hidden="true">${this.symbol()}</svg>
      <span>${name}</span><kbd>${shortcut}</kbd>
    </button>`
  }
}
customElements.define('studio-launch', StudioLaunch)
