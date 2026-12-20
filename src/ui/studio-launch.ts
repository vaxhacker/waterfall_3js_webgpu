import { html, LitElement, svg } from 'lit'
import { macroKeys } from '../sim/macro-dials'
import { mixKey, mixerBuses, busAudible, type Bus } from '../sim/mixer'
import { bands } from '../sim/zones'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
import launchStyles from './styles/studio-launch.css'

const channels: readonly Bus[] = ['Falls', 'Field', 'Grains', 'Drone', 'Bells', 'Drums', 'Synth']
const labels = {
  macros: ['Macros', 'K', 'Move several settings with one of eight editable faders or play Macro Sessions.'],
  color: ['Color', 'G', 'Edit eight hue bands, a palette and the print curve. Use zones and masks to target materials.'],
  mixer: ['Mixer', 'L', `Balance ${mixerBuses.length} channels, shape their tone and adjust the room sends.`],
} as const

/** Small live controls use the same settings as the matching full-size window. */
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
  private symbol() {
    const s = this.settings
    if (this.kind === 'color') {
      return bands.map(id => svg`<rect x=${1 + (id - 1) * 3.35} y=${2 + Math.abs(id - 4.5) * 0.7}
        width="3" height=${13 - Math.abs(id - 4.5) * 1.4} rx="1.5"
        fill=${'hsl(' + s[`eq${id}Center`] + ' 92% 62%)'} opacity=${s.gradeBypass || s[`eq${id}Bypass`] ? .45 : 1}/>`)
    }
    if (this.kind === 'mixer') {
      return channels.map((id, i) => {
        const ratio = busAudible(s, id) ? (s[mixKey(id, 'Dry')] + 60) / 66 : 0
        const h = 1 + ratio * [8, 13, 7, 16, 12, 9, 5][i]!
        return svg`<rect x=${1 + i * 3.9} y=${16 - h} width="2.55" height=${h} rx=".85" fill="currentColor"/>`
      })
    }
    return macroKeys.map(
      (key, i) => svg`<g transform="translate(${1.5 + i * 3.55} 0)">
      <path d="M0 1v15" stroke="currentColor" opacity=".43"/>
      <rect x="-1.35" y=${14 - s[key] * 0.14} width="2.7" height="3" rx=".65" fill="currentColor"/>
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
