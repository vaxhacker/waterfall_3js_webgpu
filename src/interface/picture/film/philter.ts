import { html, nothing, type PropertyValues } from 'lit'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { chooseFormat, displayActive, displayPower, type Format } from '../../../simulation/picture/film/philter'
import { controls, type Settings } from '../../../simulation/settings/settings'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { displayValue } from '../../settings/parameter-help'
import { displays, formatAdvice } from '../textures/mode-samples'
import '../../effects/device-power'
import './video-test-card'
import styles from './philter.css'

const guide = 'Browse a still from Hidden Sanctuary. Choosing a format applies it immediately, after film and lens effects. Choose None to remove it.'
const power = 'Bypass the selected format without losing its controls. With no format selected, switching on starts CRT.'
const examples = ['CRT', 'BBS ANSI', 'Halftone'] as const

export class PhilterStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { watchVideo: { attribute: false }, live: { attribute: false } }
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
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const old = changes.get('live')
    const next = this.live
    return changes.size !== 1 || !old || !next || old.filter !== next.filter ||
      old.filterMix !== next.filterMix || old.pixel !== next.pixel ||
      old.rasterLines !== next.rasterLines || old.philterBypass !== next.philterBypass
  }
  protected override updated() {
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.release?.()
    this.feed = this.watchVideo
    // The shared stage feed owns visibility, folding and frame pacing.
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = canvas && this.feed ? this.feed(canvas) : undefined
  }

  private selectFormat(e: CustomEvent<Format>) {
    const patch = chooseFormat(this.settings, e.detail)
    if (patch) this.tune(patch)
  }
  private knob(key: 'pixel' | 'filterMix' | 'rasterLines') {
    const live = this.live?.[key]
    const mapped = live !== undefined && (this.settings.routes[key] || live !== this.settings[key])
    const digits = key === 'filterMix' ? 2 : 0
    return html`<div class="dial">
      ${this.dial(key, controls[key][0])}
      <output aria-live="off">${mapped ? '→ ' + displayValue(key, Number(live.toFixed(digits))) : nothing}</output>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const { filter } = s
    const selected = filter !== 'None'
    const on = selected && !s.philterBypass
    const live = this.live ?? s
    const raster = filter === 'CRT' && s.look !== 'PlayStation'
    const stage = !!this.watchVideo
    const status = !selected ? 'No format' : s.philterBypass ? filter + ' bypassed' :
      !live.filterMix ? 'Raise filter strength' : filter + ' · ' + Math.round(live.filterMix * 100) + '%'
    return html`<article aria-label="PHiLTER" ?data-active=${displayActive(live)}>
      <header>
        <h2><svg viewBox="0 0 42 36" width="42" height="36" aria-hidden="true">
          <path d="M0 18 12 0h14L14 18l12 18H12Z" fill="#ff5464"/>
          <path d="M11 18 23 0h8L19 18l12 18h-8Z" fill="#fac451"/>
          <path d="M22 18 34 0h8L30 18l12 18h-8Z" fill="#40ebc9"/>
        </svg>PHiLTER</h2>
        <span class="legend">Display processor</span>
        <div class="power">
          <device-power field="philterBypass" label="Filter" accessible="PHiLTER power"
            .enabled=${on} .hint=${power} @power-change=${(e: CustomEvent<boolean>) =>
              this.tune(displayPower(s, e.detail))}></device-power>
          ${this.pin('philterBypass', 'Bypass PHiLTER')}
        </div>
      </header>
      <figure class="monitor">
        <div class="glass">
          <canvas width="640" height="360" role="img" aria-label="Stage video output" ?hidden=${!stage}></canvas>
          ${stage ? nothing : displays.picture(displayActive(live) ? filter : 'None')}
        </div>
        <figcaption>
          <b>${stage ? this.running ? 'Live' : 'Paused' : 'Example'}</b>
          <span class="level" aria-hidden="true" style=${`--mix:${on ? live.filterMix * 100 : 0}%`}></span>
          <output aria-live="off">${stage ? status : 'Hidden Sanctuary'}</output>
        </figcaption>
      </figure>
      <section aria-label="Display format">
        <div class="field">
          <span>Display format</span>
          ${this.pin('filter', 'Filter')}
        </div>
        <face-picker frames setting="filter" label="Video filter format"
          .hint=${guide} .value=${filter} .options=${displays.options}
          .preview=${displays.preview} @choose=${this.selectFormat}></face-picker>
        <div class="character">
          <video-test-card .format=${filter} .strength=${on ? live.filterMix : 0} .block=${live.pixel}
            data-tip="Illustrative test pattern. The monitor shows the final scene when a stage is connected."></video-test-card>
          <span>${formatAdvice[filter]}</span>
        </div>
        ${selected ? html`<div class="dials" ?data-raster=${raster}>
          ${this.knob('filterMix')}${this.knob('pixel')}${raster ? this.knob('rasterLines') : nothing}
        </div>` : html`<div class="examples" aria-label="Format examples">
          ${examples.map(mode => html`<figure>${displays.picture(mode)}<figcaption>${mode}</figcaption></figure>`)}
        </div>`}
      </section>
      <footer>${!stage && selected ? status : filter === 'CRT' && s.look === 'PlayStation'
        ? 'Raster height follows PlayStation in Textures.'
        : nothing}</footer>
    </article>`
  }
}
customElements.define('philter-studio', PhilterStudio)
