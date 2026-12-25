import { html, nothing } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { darkroomPrograms, loadStock, type DarkroomDial } from '../../../simulation/picture/film/darkroom-programs'
import { lensExposure } from '../../../simulation/camera/lens/lens'
import { controls, type Settings } from '../../../simulation/settings/settings'
import { sendKey } from '../../../simulation/picture/zone-effects'
import { zones } from '../../../simulation/picture/zones'
import { aperture, filmMenu, cartridge, gainMeter } from './darkroom-art'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { displayValue } from '../../settings/parameter-help'
import { materialSends } from '../zone-sends'
import '../../effects/device-power'
import '../../controls/face-picker'
import '../../settings/settings-details'
import styles from './darkroom.css'

const stockNotes: Record<Settings['stock'], string> = {
  Neutral: 'Neutral color response.',
  'Kodak Portra 400': 'Soft whites and lifted shadows.',
  'Kodak Gold 200': 'Warm reds and golden midtones.',
  'Fujifilm Velvia 50': 'Deep blacks and vivid color.',
  'CineStill 800T': 'Blue shadows and warm lights.',
  'Ilford HP5 Plus': 'High contrast black and white.',
  'ILFORD DELTA 400': 'Fine tonal steps through the midtones.',
  'ILFORD DELTA 3200': 'Open shadows, soft highlights.',
  'ILFORD ORTHO PLUS': 'Dark reds and bright blue skies.',
  'ILFORD SFX 200': 'Pale leaves under a near-black sky.',
  'LomoChrome Purple': 'Green leaves turn violet. Blue turns green.',
  'LomoChrome Turquoise': 'Gold skies and teal sunlight.',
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

  private changeStock({ detail: stock }: CustomEvent<Settings['stock']>) {
    if (stock !== this.settings.stock || this.settings.filmBypass || !this.settings.filmWet || !this.settings.filmMix) {
      this.tune(loadStock(this.settings, stock))
    }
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
    const off = live.filmBypass || !live.filmWet
    const color = !off && live.stock !== 'Neutral' && live.filmMix > 0
    const grain = !off && live.grain > 0
    const lit = zones.filter((zone) => live[sendKey('halation', zone)] > 0).length
    const stock = off ? (live.filmBypass ? 'Film bypassed' : 'Dry print')
      : !live.filmMix ? 'Stock strength at zero' : stockNotes[live.stock]
    const amount = off ? 0 : live.filmWet / 100
    const contrast = 1 + (live.contrast - 1) * amount
    const density = (live.look === 'Film' ? 0.42 : 0.36) * amount * live.grain * Math.sqrt(live.iso / 100)
    const sends = materialSends('halation', this)
    const gain = lensExposure(live) + Math.log2(live.iso / 100)
    return html`<article ?data-bypass=${off}>
      <header>
        <h2>${aperture}Darkroom</h2>
        <div class="programs">
          <preset-picker instant compact subject="Darkroom" .recipes=${darkroomPrograms}
            .settings=${s} .hint=${presetHint}></preset-picker>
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
            <span>${live.filmBypass ? 'Film bypassed' : off ? 'Dry' : live.stock}</span>
            <span>ISO ${Math.round(live.iso)}</span>
          </figcaption>
          <div class="frame">
            <canvas width="640" height="360" role="img" aria-label="Scene output" ?hidden=${!this.watchVideo}></canvas>
            ${this.watchVideo ? nothing : html`<span>Scene preview unavailable</span>`}
          </div>
        </div>
      </figure>

      <section class="stock" aria-label="Film stock">
        <div class="roll-select">
          <face-picker setting="stock" label="Stock emulation" .hint=${stockHint} .options=${filmMenu}
            .value=${s.stock} @choose=${this.changeStock}></face-picker>
          ${this.pin('stock', 'Stock emulation')}
        </div>
        <div class="cassette" ?data-inactive=${!color}>
          ${cartridge(s.stock)}${this.knob('filmMix')}
        </div>
        <small data-tip=${stockHint}>${stock}</small>
        <div class="develop">${this.slider('filmWet')}</div>
      </section>

      <section class="camera" aria-label="Camera gain">
        <h3>Camera gain</h3>
        ${gainMeter(gain)}
        <div class="pair">${this.knob('iso')}${this.knob('exposure')}</div>
        <small>ƒ/${+live.fStop.toFixed(1)} · 1/${Math.round(live.exposureTime)} s · ND ${+live.neutralDensity.toFixed(1)} EV</small>
      </section>

      <section class="print" aria-label="Print" ?data-inactive=${off}>
        <h3>Print</h3>
        <div class="pair">${this.knob('contrast')}${this.knob('halation')}</div>
        <div class="develop">${this.slider('localContrast')}</div>
        <small>Contrast ${contrast.toFixed(2)}× · Halo ${(live.halation * amount).toFixed(2)}</small>
      </section>

      <section class="texture" aria-label="Grain" ?data-inactive=${!grain}>
        <h3>Grain</h3>
        <div class="row">
          ${this.knob('grain')}${this.knob('grainSize')}${this.knob('grainColor')}${this.knob('filmRate')}
        </div>
        <small>${grain ? `Grain gain ${density.toFixed(1)}% · ${this.running ? Math.round(1000 / live.filmRate) + ' ms' : 'Paused'}` : 'Grain off'}</small>
      </section>

      <footer>
        ${sends === nothing ? html`<small>Halation · ${off || !live.halation ? 'Off' : `${lit} of ${zones.length} materials`}</small>` : sends}
      </footer>
    </article>`
  }
}
customElements.define('darkroom-studio', DarkroomStudio)
