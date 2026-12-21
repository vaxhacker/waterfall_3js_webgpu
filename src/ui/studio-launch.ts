import { html, LitElement, svg } from 'lit'
import { macroKeys } from '../sim/macro-dials'
import { mixerBuses, type SpectrumReader } from '../sim/mixer'
import type { ScopeReader } from '../gpu/color-scope'
import { VisibleMeter } from './visible-meter'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
import launchStyles from './styles/studio-launch.css'

const fallbackColors = ['#444c59', '#607885', '#8aaabb', '#c2d2db', '#ecf5f9']
const idleShape = [4, 9, 5, 14, 9, 6, 3]
const labels = {
  simulation: [
    'Simulation',
    'N',
    'Show or hide Simulation. Drag its title to move it. Double-click to fold or expand. Press Home on the title to dock.',
  ],
  macros: ['Macros', 'K', 'Move several settings with one of eight editable faders or play Macro Sessions.'],
  color: [
    'Color',
    'G',
    'Edit eight hue bands, a palette and the print curve. Use zones and masks to target materials.',
  ],
  input: [
    'Input',
    'O',
    'Use sound or scene activity to move controls. Test a source silently and edit sidechain connections.',
  ],
  mixer: [
    'Mixer',
    'L',
    `Balance ${mixerBuses.length} channels, shape their tone and send to Echo and Reverb.`,
  ],
} as const

/** Small live controls use the same settings as the matching full-size window. */
export class StudioLaunch extends LitElement {
  static override properties = {
    kind: {},
    spectrum: { attribute: false },
    inputSignal: { attribute: false },
    scope: { attribute: false },
    settings: { attribute: false },
    expanded: { type: Boolean },
  }
  static override styles = [...foundation, launchStyles]
  declare settings: Settings
  declare expanded: boolean
  declare kind: keyof typeof labels
  declare spectrum?: SpectrumReader
  declare inputSignal?: () => number
  declare scope?: ScopeReader
  private swatches: readonly string[] = fallbackColors
  private readonly bins = new Float32Array(7)
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private retrieving = false
  private retry = 0
  private readonly redraw = () => this.requestUpdate()
  private strength = 0
  // Reuse the active detector and the silent test. Reading these values neither
  // subscribes to a microphone nor starts a separate analyser.
  private readonly incoming = new VisibleMeter(
    this,
    55,
    () => this.kind === 'input' && !!this.inputSignal && !this.motion.matches,
    () => {
      const signal = Math.round(Math.min(1, Math.max(0, this.inputSignal?.() ?? 0)) * 32) / 32
      const next = Math.max(signal, Math.floor(this.strength * 24) / 32)
      if (next === this.strength) return
      this.strength = next
      this.requestUpdate()
    },
  )
  private readonly meter = new VisibleMeter(
    this,
    55,
    () => this.kind === 'mixer' && !!this.spectrum && !this.motion.matches,
    () => {
      if (!this.spectrum?.('Master', this.bins)) this.bins.fill(0)
      this.strength = Math.max(...this.bins)
      this.requestUpdate()
    },
  )
  private readonly colors = new VisibleMeter(
    this,
    325,
    () => this.kind === 'color' && !!this.scope && !this.motion.matches,
    () => void this.readSwatches(),
  )
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.redraw)
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.redraw)
    super.disconnectedCallback()
  }
  // Use the same small GPU histogram as Color. Slow reads can't accumulate
  // or trigger a top-level update, and the render loop never waits on us.
  private async readSwatches() {
    if (!this.scope || this.retrieving || performance.now() < this.retry) return
    this.retrieving = true
    const read = this.scope
    try {
      const sample = await read()
      if (
        sample?.samples &&
        read === this.scope &&
        this.colors.shown &&
        sample.swatches.some((v, i) => v !== this.swatches[i])
      ) {
        this.swatches = sample.swatches
        this.requestUpdate()
      }
    } catch {
      this.retry = performance.now() + 5000
    } finally {
      this.retrieving = false
    }
  }
  private symbol() {
    const s = this.settings
    if (this.kind === 'input') {
      const level = this.active ? this.strength : 0
      const height = this.active ? 1.25 + 6.5 * level : 5.75
      return svg`<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d=${`M1 8H5L7 ${8 - height} 10 ${8 + height} 13 ${8 - height * 0.72} 15 8H22m-3-3 3 3-3 3M26 2v13`}/>
        <path d=${`M26 15V${15 - level * 13}`} stroke="#9effa8" stroke-width="2.8" opacity=${level > 0 ? 1 : 0}/>
      </g>`
    }
    if (this.kind === 'simulation') {
      return svg`<g fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round">
        <path d="M3 3h4m5 0h13M3 8.5h13m5 0h4M3 14h7m5 0h10"/>
        <circle cx="9.5" cy="3" r="2"/><circle cx="18.5" cy="8.5" r="2"/><circle cx="12.5" cy="14" r="2"/>
      </g>`
    }
    if (this.kind === 'color') {
      const shades = this.scope && !this.motion.matches ? this.swatches : fallbackColors
      return shades.map(
        (value, i) => svg`<rect class="ink" x=${0.6 + i * 5.4} y=${2.2 + Math.abs(i - 2) * 0.95}
        width="4.7" height=${12.6 - Math.abs(i - 2) * 1.9} rx="1.25" fill=${value} stroke="currentColor" stroke-opacity=".52" stroke-width=".48"/>`,
      )
    }
    if (this.kind === 'mixer') {
      const live = !!this.spectrum && !this.motion.matches && this.meter.shown
      return idleShape.map((rest, i) => {
        const h = live ? Math.max(1.2, this.bins[i]! * 15.25) : rest
        return svg`<rect class="level" x=${1 + i * 3.9} y=${16 - h} width="2.55" height=${h} rx=".85" fill="currentColor"/>`
      })
    }
    return macroKeys.map(
      (key, i) => svg`<g transform="translate(${1.5 + i * 3.55} 0)">
      <path d="M0 1v15" stroke="currentColor" opacity=".43"/>
      <rect x="-1.35" y=${14 - s[key] * 0.14} width="2.7" height="3" rx=".65" fill="currentColor"/>
    </g>`,
    )
  }
  private get active() {
    if (this.motion.matches) return false
    if (this.kind === 'input') return !!this.inputSignal && this.incoming.shown
    if (this.kind === 'color') return !!this.scope && this.colors.shown && this.swatches !== fallbackColors
    return this.kind === 'mixer' && !!this.spectrum && this.meter.shown
  }
  private indicator() {
    if (!this.active) return ''
    if (this.kind === 'color') return `--studio-light:${this.swatches[3]};--studio-power:.75`
    return `--studio-light:${this.kind === 'input' ? '#9effa8' : '#76dfff'};--studio-power:${this.strength}`
  }
  protected override render() {
    const [name, shortcut, description] = labels[this.kind]
    return html`<button
      type="button"
      aria-label=${name}
      style=${this.indicator()}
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
