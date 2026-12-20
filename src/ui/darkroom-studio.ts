import { html, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { darkroomPrograms, loadStock, type DarkroomDial } from '../sim/darkroom-programs'
import { lensExposure } from '../sim/lens'
import { controls, stocks, type Settings } from '../sim/settings'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { aperture, cartridge, gainMeter } from './darkroom-art'
import { InstrumentPanel } from './instrument-panel'
import { displayValue } from './parameter-help'
import { materialSends } from './zone-sends'
import './device-power'
import './settings-details'
import styles from './styles/darkroom.css'

const stockNotes: Record<Settings['stock'], string> = {
  Neutral: 'Choose a stock to blend its color.',
  'Kodak Portra 400': 'Soft whites and lifted shadows.',
  'Kodak Gold 200': 'Warm reds and golden midtones.',
  'Fujifilm Velvia 50': 'Deep blacks and vivid color.',
  'CineStill 800T': 'Blue shadows and warm lights.',
  'Ilford HP5 Plus': 'High contrast black and white.',
}
const powerHint = 'Compare without stock, contrast, halation or grain. ISO and exposure stay active. Selecting a stock or preset turns film on.'
const presetHint = 'Turn film on and set the stock, camera gain, contrast, halation and grain. Keep material levels and mappings.'
const stockHint = 'Each stock approximates a film response. Selecting one turns film on and restores zero strength to full. Camera gain stays as set.'

export class DarkroomStudio extends InstrumentPanel {
  static override properties = { watchVideo: { attribute: false }, live: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare watchVideo?: VideoFeed
  declare live?: Settings
  private feed: VideoFeed | undefined
  private release: (() => void) | undefined

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }

  override disconnectedCallback() {
    this.release?.()
    this.release = this.feed = undefined
    super.disconnectedCallback()
  }

  protected override updated() {
    const next = this.settings ? this.watchVideo : undefined
    if (!this.isConnected || next === this.feed) return
    this.release?.()
    this.feed = next
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = canvas && next ? next(canvas) : undefined
  }

  private changeStock(event: CustomEvent<Pick<Settings, 'stock'>>) {
    event.stopPropagation()
    const stock = event.detail.stock
    if (stock !== this.settings.stock) this.tune(loadStock(this.settings, stock))
  }

  private knob(key: DarkroomDial) {
    const [label, , , step] = controls[key]
    const live = this.live?.[key]
    const mapped = live !== undefined && (this.settings.routes[key] || live !== this.settings[key])
    const digits = String(step).split('.')[1]?.length ?? 0
    return html`<div class="dial">
      ${this.dial(key, label)}
      <output aria-live="off" aria-label=${`Live ${label}`}>
        ${mapped ? `→ ${displayValue(key, Number(live.toFixed(digits)))}` : nothing}
      </output>
    </div>`
  }

  protected override render() {
    const s = this.settings
    if (!s) return nothing
    const live = this.live ?? s
    const off = live.filmBypass
    const color = !off && live.stock !== 'Neutral' && live.filmMix > 0
    const grain = !off && live.grain > 0
    const light = zones.some(zone => live[sendKey('halation', zone)] > 0)
    const stock = !live.filmMix ? 'New stock restores film and strength.'
      : off ? 'Stock selection turns film on.' : stockNotes[live.stock]
    const sends = materialSends('halation', this)
    const gain = lensExposure(live) + Math.log2(live.iso / 100)
    return html`<article ?data-bypass=${off}>
      <header>
        <h2>${aperture}Darkroom</h2>
        <div class="programs">
          <preset-picker instant compact subject="Darkroom" .recipes=${darkroomPrograms}
            .settings=${s} .hint=${presetHint}></preset-picker>
          <small>Presets turn film on and set camera gain.</small>
        </div>
        <div class="power">
          <device-power field="filmBypass" label="Film" accessible="Darkroom film power"
            .enabled=${!s.filmBypass} .hint=${powerHint}
            @power-change=${(event: CustomEvent<boolean>) => this.tune({ filmBypass: !event.detail })}></device-power>
          ${this.pin('filmBypass', 'Bypass Darkroom')}
        </div>
      </header>

      <figure class="gate" data-tip="The rendered scene, including any effects after the film stage. Pausing freezes motion while the controls still update the picture.">
        <div class="strip">
          <figcaption>
            <b>${this.watchVideo ? this.running ? 'Live' : 'Paused' : 'No feed'}</b>
            <span>${off ? 'Film bypassed' : live.stock}</span>
            <span>ISO ${Math.round(live.iso)}</span>
          </figcaption>
          <div class="frame">
            <canvas width="640" height="360" role="img" aria-label="Scene output" ?hidden=${!this.watchVideo}></canvas>
            ${this.watchVideo ? nothing : html`<span>Scene preview unavailable</span>`}
          </div>
        </div>
      </figure>

      <section class="stock" aria-label="Film stock">
        <flow-select field="stock" label="Stock emulation" .options=${stocks} .value=${s.stock}
          @tune=${this.changeStock}>${this.pin('stock', 'Stock emulation')}</flow-select>
        <div class="cassette" ?data-inactive=${!color}>
          ${cartridge(s.stock)}${this.knob('filmMix')}
        </div>
        <small data-tip=${stockHint}>${stock}</small>
      </section>

      <section class="camera" aria-label="Camera gain">
        <h3>Camera gain</h3>
        ${gainMeter(gain)}
        <div class="pair">${this.knob('iso')}${this.knob('exposure')}</div>
        <small>Active even with film off.</small>
      </section>

      <section class="print" aria-label="Print" ?data-inactive=${off}>
        <h3>Print</h3>
        <div class="pair">${this.knob('contrast')}${this.knob('halation')}</div>
        <small>${off ? 'Film off · settings kept' : !live.halation ? 'Raise halation for a warm halo.'
          : light ? 'Bright areas cast a warm halo.' : 'Raise a material level below.'}</small>
      </section>

      <section class="texture" aria-label="Grain" ?data-inactive=${!grain}>
        <h3>Grain</h3>
        <div class="row">
          ${this.knob('grain')}${this.knob('grainSize')}${this.knob('grainColor')}${this.knob('filmRate')}
        </div>
        <small>${off ? 'Film off · settings kept' : !live.grain ? 'Raise film grain to use size, noise and cadence.'
          : this.running ? `New grain every ${Math.round(1000 / live.filmRate)} ms of scene time.`
          : 'Resume to advance the grain pattern.'}</small>
      </section>

      <footer>
        ${sends === nothing ? html`<small>${s.filmBypass ? 'Turn film on and raise halation to edit material levels.'
          : 'Raise halation to edit material levels.'}</small>` : sends}
      </footer>
    </article>`
  }
}
customElements.define('darkroom-studio', DarkroomStudio)
