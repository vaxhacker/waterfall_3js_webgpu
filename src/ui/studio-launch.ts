import { html, LitElement, svg, type PropertyValues } from 'lit'
import { macroKeys } from '../sim/macro-dials'
import { mixerBuses, type SpectrumReader } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { foundation } from './foundation'
import launchStyles from './styles/studio-launch.css'

const idleShape = [4, 9, 5, 14, 9, 6, 3]
const labels = {
  simulation: [
    'Simulation',
    'N',
    'Show or hide Simulation. Drag its title to move it. Double-click to fold or expand. Press Home on the title to dock.',
  ],
  watershed: ['Watershed', 'Y', 'Every setting in one place: search, folders, what you changed, favorites and your own tags.'],
  macros: ['Macros', 'K', 'Move several settings together, recall a macro preset or play Macro Sessions.'],
  input: [
    'Input',
    'O',
    'Connect a tab, file, mic or Mixer output. Test silently and shape sidechain signals.',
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
    settings: { attribute: false },
    expanded: { type: Boolean },
  }
  static override styles = [...foundation, launchStyles]
  declare settings: Settings
  declare expanded: boolean
  declare kind: keyof typeof labels
  declare spectrum?: SpectrumReader
  declare inputSignal?: () => number
  private readonly bins = new Float32Array(7)
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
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
    // Coverage can stop the clock without a Lit render. Retire the
    // spectrum's small compositor layer when the button disappears.
    () => { if (this.isConnected && !this.meter.shown) this.requestUpdate() },
  )
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.redraw)
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.redraw)
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (!this.hasUpdated || changed.size !== 1 || !changed.has('settings')) return true
    // Only the macro symbol uses the live settings. The other indicators
    // have independent signal readers or a static drawing.
    const before = changed.get('settings')
    return this.kind === 'macros' && (!before || macroKeys.some(key => before[key] !== this.settings[key]))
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
    if (this.kind === 'watershed') {
      // Streams gathering into one river, which is also a tree on its side.
      return svg`<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 2.5h5c4 0 4 6 8 6h10M2 8.5h13M2 14.5h5c4 0 4-6 8-6"/>
        <circle cx="25" cy="8.5" r="1.7" fill="currentColor"/>
      </g>`
    }
    if (this.kind === 'mixer') {
      const live = !!this.spectrum && !this.motion.matches && this.meter.shown
      return idleShape.map((rest, i) => {
        const h = live ? Math.max(1.2, this.bins[i]! * 15.25) : rest
        // Keep SVG geometry fixed. Animating y and height invalidates layout
        // across the desk on every frame between spectrum samples. A 1px
        // bleed lets the rounded clip antialias each edge only once.
        return svg`<rect class="level" x=${i * 3.9} y="-1" width="4.55" height="18"
          fill="currentColor" style=${`clip-path: inset(${17 - h}px 1px 1px round .85px) fill-box`}/>`
      })
    }
    return macroKeys.map(
      (key, i) => svg`<g transform="translate(${1 + i * 26 / (macroKeys.length - 1)} 0)">
      <path d="M0 1v15" stroke="currentColor" opacity=".43"/>
      <rect x="-.86" y=${14 - s[key] * 0.14} width="1.72" height="3" rx=".65" fill="currentColor"/>
    </g>`,
    )
  }
  private get active() {
    if (this.motion.matches) return false
    if (this.kind === 'input') return !!this.inputSignal && this.incoming.shown
    return this.kind === 'mixer' && !!this.spectrum && this.meter.shown
  }
  private indicator() {
    if (!this.active) return ''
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
