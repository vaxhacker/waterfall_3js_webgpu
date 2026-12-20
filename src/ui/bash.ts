import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '../gpu/video-monitor'
import { bashPrograms } from '../sim/bash-programs'
import { controls, filters, type Parameter, type Settings } from '../sim/settings'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { wordmark } from './bash-art'
import { InstrumentPanel } from './instrument-panel'
import { displayValue } from './parameter-help'
import { materialSends } from './zone-sends'
import './bash-controls'
import './device-power'
import './settings-details'
import './video-test-card'
import styles from './styles/bash.css'

const banks = [
  ['Timing', 'scramble', 'bashJitter'],
  ['Scan lines', 'bashHeight', 'bashTrail'],
  ['Blocks', 'blockLoss', 'bashWidth'],
  ['Converter', 'bashBits', 'bashFlip'],
] as const
const powerHint = 'Switch distortion on or off. The video filter stays independent. Bash seed still sets VHS jitter.'
const hitHint = 'Choose another Bash seed and raise data corruption to at least 0.70. Power stays as set. Bash seed also sets VHS jitter.'
const presetHint = 'Set the joystick, T-bar and nine distortion dials immediately. Keep power, filter, material levels and mappings. Bash seed also sets VHS jitter.'

const filterHint = 'Process the output immediately, even with distortion off. Choose Off to keep the settings and remove only the filter. PNG capture keeps the look.'
const formatAdvice: Record<Settings['filter'], string> = {
  None: 'Switch off the video filter. Keep its settings and all distortion effects.',
  JPEG: 'Blocks share color. Fine edges show rings in brightness.',
  GIF: 'Ordered dithering with eight red and green levels and four blue levels.',
  Interlaced: 'Alternate odd and even scan lines at 59.94 fields per second.',
  'BBS ANSI': 'Ten 5×7 glyphs use two colors per cell from a 16-color palette. Try 10 px.',
  CRT: 'Staggered RGB phosphors and scan lines. Pixel block sets stripe width.',
  'Game Boy': 'Four green shades with dithering on the pixel grid.',
  VHS: 'Tape jitter, head switching noise and color bleed along each line.',
  DOS: 'Sixteen EGA colors. Set Pixel block to 4 for a 320×200 raster.',
  VGA: '216 colors plus 40 grays. Set Pixel block to 4 for a 320×200 raster.',
  Halftone: 'Ink dots on a rotated grid darken warm paper.',
}

export class BashStudio extends InstrumentPanel {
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
    this.feed = undefined
    this.release = undefined
    super.disconnectedCallback()
  }
  protected override updated() {
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.release?.()
    this.feed = this.watchVideo
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = canvas && this.feed ? this.feed(canvas) : undefined
  }

  // A phone keeps the picture in view. Shift+Tab can move a button inside
  // a dial's shadow root behind it, where host scroll margins have no effect.
  private revealFocus(event: FocusEvent) {
    const path = event.composedPath()
    const control = path[0]
    if (!(control instanceof HTMLElement) || !control.matches(':focus-visible')) return
    if (path.some(node => node instanceof HTMLElement && node.hasAttribute('popover'))) return
    const monitor = this.renderRoot.querySelector('.monitor')
    if (!monitor || getComputedStyle(monitor).position !== 'sticky') return
    const screen = monitor.getBoundingClientRect()
    const target = control.getBoundingClientRect()
    if (target.top < screen.bottom && target.bottom > screen.top)
      control.scrollIntoView({ block: 'center', inline: 'center' })
  }

  private bash() {
    const { glitch, glitchSeed } = this.settings
    const seed = (glitchSeed + 1 + Math.floor(Math.random() * 999)) % 1000
    this.tune({ glitch: Math.max(0.7, glitch), glitchSeed: seed })
  }

  private animated(key: Parameter) {
    const live = this.live?.[key]
    const mapped = live !== undefined && (this.settings.routes[key] || live !== this.settings[key])
    const digits = String(controls[key][3]).split('.')[1]?.length ?? 0
    return html`<output aria-live="off">${mapped ? `→ ${displayValue(key, Number(live.toFixed(digits)))}` : nothing}</output>`
  }

  private knob(key: Parameter) {
    return html`<div class="dial">${this.dial(key, controls[key][0])}${this.animated(key)}</div>`
  }

  private axis(key: 'glitch' | 'tear' | 'split', legend: string) {
    const value = this.settings[key]
    return html`<div class="axis" role="group" aria-label=${controls[key][0]} data-setting=${key}>
      <b>${legend}</b>
      <precise-value .param=${key} .label=${controls[key][0]} .value=${value}
        .text=${key === 'split' ? displayValue(key, value) : value.toFixed(2)}></precise-value>
      ${this.routing(key)}
      ${this.animated(key)}
    </div>`
  }

  private filterBank(live: Settings) {
    const { filter, look } = this.settings
    const enabled = filter !== 'None'
    const raster = filter === 'CRT' && look !== 'PlayStation'
    const status = !enabled ? 'Filter off' : live.filterMix > 0
      ? `${filter} · ${Math.round(live.filterMix * 100)}%`
      : 'Raise filter strength'
    return html`<section class="format" aria-label="Video filter" ?data-filtered=${enabled}>
      <h3>Video filter</h3>
      <div class="format-field">
        <label for="format">Format</label>
        <select id="format" aria-label="Video filter format" data-setting="filter"
          aria-description=${filterHint} data-tip=${filterHint}
          @change=${(e: Event) => {
            const next = filters[(e.currentTarget as HTMLSelectElement).selectedIndex]
            if (next && next !== filter) this.tune({ filter: next })
          }}>
          ${filters.map(name => html`<option value=${name} .selected=${name === filter}
            title=${formatAdvice[name]}>${name === 'None' ? 'Off · None' : name}</option>`)}
        </select>
        ${this.pin('filter', 'Filter')}
      </div>
      <div class="format-info">
        <video-test-card .format=${filter} .strength=${enabled ? live.filterMix : 0}
          .block=${enabled ? Math.round(live.pixel) : 0}
          data-tip="This test pattern illustrates the selected format. Video out shows the processed scene."></video-test-card>
        <div>
          <b>${status}</b>
          <span>${enabled ? formatAdvice[filter] : 'Choose a format to process the picture. The filter works even with distortion off.'}</span>
        </div>
      </div>
      ${enabled ? html`<div class="filter-dials">
        ${this.knob('filterMix')}${this.knob('pixel')}${raster ? this.knob('rasterLines') : nothing}
      </div>` : nothing}
    </section>`
  }

  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const dry = !zones.some(z => live[sendKey('glitch', z)] > 0)
    const sends = materialSends('glitch', this)
    const active = !live.bashBypass && live.glitch > 0 && !dry
    const status = live.bashBypass ? 'Bypassed · power off'
      : !live.glitch ? 'Raise data corruption'
      : dry ? 'Raise a material level'
      : `Corruption ${Math.round(live.glitch * 100)}%`
    return html`<div class="deck" ?data-active=${active} @focusin=${this.revealFocus}>
      <header>
        <div class="brand">${wordmark}<span>Digital video mixer</span></div>
        <preset-picker instant compact subject="Glitch & Bash" .recipes=${bashPrograms} .settings=${s}
          .hint=${presetHint}></preset-picker>
        <div class="power">
          <device-power field="bashBypass" label="Distortion" accessible="Glitch & Bash power · Distortion"
            .enabled=${!s.bashBypass} .hint=${powerHint}
            @power-change=${(e: CustomEvent<boolean>) => this.tune({ bashBypass: !e.detail })}></device-power>
          ${this.pin('bashBypass', 'Bypass Glitch & Bash')}
        </div>
      </header>

      <div class="performance">
        <section class="stick" aria-label="Joystick">
          <h3>Joystick</h3>
          <video-joystick .tear=${s.tear} .split=${s.split}></video-joystick>
          <div class="axes">${this.axis('tear', 'Tear →')}${this.axis('split', 'Split ↑')}</div>
        </section>
        <div class="monitor">
          <div class="picture">
            <canvas ?hidden=${!this.watchVideo} role="img" aria-label="Stage video output"></canvas>
            ${!this.watchVideo ? html`<span>Video feed unavailable</span>` : nothing}
          </div>
          <div class="readout">
            <b>Video out</b>
            <span class="meter" aria-hidden="true" style=${`--level:${active ? live.glitch * 100 : 0}%`}></span>
            <output aria-live="off">${status}</output>
          </div>
        </div>
        <section class="mix" aria-label="T-bar">
          <h3>T-bar mix</h3>
          <video-tbar .mix=${s.glitch}></video-tbar>
          ${this.axis('glitch', 'Corruption')}
        </section>
        <section class="pattern" aria-label="Pattern">
          <h3>Pattern</h3>
          ${this.knob('glitchSeed')}
          <button type="button" class="bash" @click=${this.bash} data-tip=${hitHint}
            aria-description=${hitHint}>Bash image</button>
        </section>
      </div>
      ${this.filterBank(live)}
      <div class="banks">
        ${repeat(banks, ([name]) => name, ([name, a, b]) => html`
          <section aria-label=${name}>
            <h3>${name}</h3>
            ${repeat([a, b], key => key, key => this.knob(key))}
          </section>`)}
      </div>
      <footer>
        ${sends === nothing ? html`<small>${s.bashBypass ? 'Distortion is off. Bash seed still sets VHS jitter.'
          : live.glitch ? 'Automation controls the mix. Raise the T-bar to edit material levels.'
          : 'Raise the T-bar or press Bash image to add distortion. Bash seed also sets VHS jitter.'}</small>` : sends}
      </footer>
    </div>`
  }
}
customElements.define('bash-studio', BashStudio)
