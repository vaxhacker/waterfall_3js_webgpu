import { html, nothing } from 'lit'
import type { PoolFeed } from '../gpu/pool-monitor'
import { ripplezKeys } from '../sim/ripples'
import type { Parameter, Settings } from '../sim/settings'
import { SettingsPanel, type Field } from './fields'
import { revealSetting } from './reveal'
import { ripplezMark } from './ripplez-mark'
import './pool-basin'
import './ring-pads'
import styles from './styles/ripplez.css'

/** Waves on the pool. Three models add up to the surface: rings from
 * impacts, long swells, and the pool solver that reflects off the banks.
 * In practice the same controls edit a private draft, never the scene. */
export class RipplezStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false },
    watchPool: { attribute: false },
    practice: { state: true },
    draft: { state: true },
  }
  declare live?: Settings
  declare watchPool?: PoolFeed
  declare private practice: boolean
  declare private draft: Partial<Settings>

  constructor() {
    super()
    this.compactSliders = true
    this.practice = false
    this.draft = {}
  }
  /** Search and Explorer mean the scene's own control, not the draft. */
  async reveal(key: Field) {
    if (!ripplezKeys.some((k) => k === key)) return false
    this.practice = false
    await this.updateComplete
    return revealSetting(this, key)
  }
  private keep(event: CustomEvent<Partial<Settings>>) {
    if (!this.practice) return
    event.stopPropagation()
    this.draft = { ...this.draft, ...event.detail }
  }
  private send() {
    const patch = this.draft
    this.draft = {}
    this.practice = false
    this.tune(patch)
  }
  /** A practice value has no pin or modulation of its own. */
  private knobs(...keys: Parameter[]) {
    if (!this.practice) return this.sliders(...keys)
    const values = { ...this.settings, ...this.draft }
    return keys.map((key) => html`<flow-slider .param=${key} .direct=${true} .compact=${true} .mask=${0}
      .value=${values[key]}></flow-slider>`)
  }
  private place(practice: boolean, name: string, hint: string) {
    return html`<button type="button" aria-pressed=${this.practice === practice} data-tip=${hint} aria-description=${hint}
      @click=${() => { this.practice = practice }}>${name}</button>`
  }
  protected override render() {
    const { practice } = this
    const s = practice ? { ...this.settings, ...this.draft } : this.live ?? this.settings
    const authored = practice ? s : this.settings
    const changed = ripplezKeys.filter((key) => Object.hasOwn(this.draft, key)).length
    return html`<section class="wall" aria-label="RiPPLEZ" @tune=${this.keep}>
      <header><h1>${ripplezMark}</h1></header>
      <div class="stage">
        <pool-basin .settings=${s} .practice=${practice} .watchPool=${this.watchPool}>
          <div slot="mode" class="places" role="group" aria-label="Pool to touch">
            ${this.place(false, 'Live waterfall', 'Taps and sliders change the waterfall behind this window.')}
            ${this.place(true, 'Practice', 'A separate still pool. Taps and sliders here leave the waterfall alone.')}
          </div>
          ${practice && changed ? html`<div slot="actions" role="group" aria-label="Practice settings">
            <button type="button" data-tip="Go back to the waterfall’s settings." @click=${() => { this.draft = {} }}>Discard</button>
            <button type="button" class="send" data-tip="Copy the settings you changed here to the waterfall."
              @click=${this.send}>Use in waterfall</button>
          </div>` : nothing}
        </pool-basin>
      </div>
      <div class="controls">
        <section aria-label="All waves"><h2>All waves</h2>${this.knobs('ripple')}</section>
        <section aria-label="Swell and pool waves"><h2>Swell and pool waves</h2>${this.knobs('travel')}</section>
        <section aria-label="Rings" class="wide">
          <h2>Rings</h2>
          <div class="pair">
            <div>${this.knobs('rippleSize', 'rippleBands')}<ring-shape .settings=${authored} .live=${s}></ring-shape></div>
            <div>${this.knobs('rippleRate', 'rippleDecay')}<ring-reach .settings=${authored} .live=${s}></ring-reach></div>
          </div>
        </section>
        <section aria-label="Pool waves"><h2>Pool waves</h2>${this.knobs('damping')}</section>
        <section aria-label="Swell"><h2>Swell</h2>${this.knobs('swell', 'waveK', 'harmonic', 'phase')}</section>
        <section aria-label="Ring details" class="wide">
          <h2>Ring details</h2>
          <div class="pair">
            <div>${this.knobs('rippleSharp', 'rippleEcho', 'rippleTwist')}</div>
            <div>${this.knobs('rippleDrift', 'rippleSkew')}</div>
          </div>
        </section>
        ${practice ? nothing : html`<section aria-label="Surface finish" class="wide">
          <h2>Surface finish</h2>
          <p>Look at the waterfall for these. The basin draws only the height of the water.</p>
          <div class="pair">
            <div>${this.knobs('rippleFoam', 'rippleGlint')}</div>
            <div>${this.knobs('rippleScatter', 'chop')}</div>
          </div>
        </section>`}
      </div>
    </section>`
  }
}
customElements.define('ripplez-studio', RipplezStudio)
