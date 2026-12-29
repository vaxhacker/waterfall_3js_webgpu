import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { copyParkedLevels, sourceOn, sourcePower } from '@waterfallsim/studio/scene/arrival'
import { noSignal, type MeterReader } from '@waterfallsim/studio/scene/mixer'
import { controls } from '@waterfallsim/studio/scene/settings'
import { fallsStrip } from '@waterfallsim/studio/scene/strip-catalog'
import { advice } from '@waterfallsim/studio/ui/advice'
import { LayerFaders } from '@waterfallsim/studio/ui/layer-faders'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { paintBasin, paintCurtain, paintMist, shimmer } from '@waterfallsim/studio/ui/falls-plate'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/falls-studio.css'

const layers = fallsStrip.sources
type Layer = typeof layers[number]

// A mix never changes the tide.
const dryTip = 'Stereo peaks on Falls after inserts, pan and Dry gain. The meter excludes sends, Recording and Master processing.'
const tideTip = 'Level preview over 30 seconds. The tide also changes the brightness of Falls. The curve starts at a crest.'
const logo = html`<svg width="45" height="45" viewBox="0 0 46 46" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8">
  <path d="M9 36A20 20 0 1 1 40 33M5 36h36M10 40h26M17 44h12"/>
  <path d="M2 16H11Q19 16 19 25V31Q19 36 13 36M5 12H11Q23 12 23 24V36M8 8H11Q27 8 27 24V30Q27 36 33 36M43 20H39Q31 20 31 27V31H37"/>
  <circle cx="33.5" cy="13.5" r="3.2" fill="currentColor" stroke="none"/>
</svg>`

// sound-studio feeds both water inlets with 1 - depth/2 + sin(t) * depth/2.
// Use a fixed time scale, independent of playback and the live audio phase.
function tide(swell: number, period: number) {
  let curve = ''
  for (let i = 0; i <= 480; i++) {
    const t = i / 16
    const dip = swell * (1 - Math.cos(2 * Math.PI * t / period)) / 2
    curve += `${i ? 'L' : 'M'}${i} ${dip.toFixed(2)}`
  }
  const range = swell ? `${Math.round(100 - swell)}–100%` : '100% · steady'
  return html`<div class="scope" role="img" aria-label=${`Tide level preview · ${range} over 30 seconds`}
      aria-description=${tideTip} data-tip=${tideTip}>
    <div class="legend"><span>Level preview</span><strong>${range}</strong></div>
    <svg viewBox="0 -5 480 110" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="tide" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <stop stop-color="currentColor" stop-opacity=".32"/>
          <stop offset="1" stop-color="currentColor" stop-opacity=".02"/>
        </linearGradient>
      </defs>
      <path d=${`${curve}V100H0Z`} fill="url(#tide)"/>
      <path class="curve" d=${curve} fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div class="ticks"><span>0</span><span>10</span><span>20</span><span>30 s</span></div>
  </div>`
}

/** The picture is an editor for the three independent sources. Only the dry
 * meter and moving glints need readings from the running audio graph. */
export class FallsStudio extends InstrumentPanel {
  static override properties: PropertyDeclarations = { meterLevels: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare meterLevels?: MeterReader
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private surface?: HTMLCanvasElement
  private moving = false
  private readonly faders = new LayerFaders(this, this.gestures)

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.still)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.still)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    const [basin, curtain, mist, surface] = this.renderRoot.querySelectorAll('canvas')
    if (basin) paintBasin(basin)
    if (curtain) paintCurtain(curtain)
    if (mist) paintMist(mist)
    if (surface) this.surface = surface
  }
  protected override updated(changes: PropertyValues<this>) {
    const s = changes.get('settings')
    if (!changes.has('scene')) copyParkedLevels(this.base ? changes.get('base') : s, this.own, this.scene)
    if (changes.has('running') || changes.has('meterLevels') || (!this.moving && s?.audioDrops !== this.settings.audioDrops))
      this.still()
  }
  // Share the three saved levels with Source in Channel & FX.
  private readonly power = (event: CustomEvent<boolean>) => {
    this.tune(sourcePower(this.own, fallsStrip, event.detail, this.scene))
  }
  private readonly still = () => {
    const s = this.settings
    if (this.surface) shimmer(this.surface, s.audioRoar, s.audioSpray, s.audioDrops, 0, 0)
    this.moving = false
  }
  // Reuse the visibility-gated stereo meter polling. No second analyser,
  // playback clock or settings rerender. Freeze the picture on silence.
  private readonly dry: MeterReader = id => {
    const levels = this.meterLevels?.(id) ?? noSignal
    const peak = Math.max(...levels)
    if (peak < .001) {
      if (this.moving) this.still()
    } else if (this.surface && !this.reduced.matches) {
      const s = this.settings
      shimmer(this.surface, s.audioRoar, s.audioSpray, s.audioDrops, performance.now() / 1000, peak)
      this.moving = true
    }
    return levels
  }

  private get block() {
    const s = this.settings
    const source = sourceOn(this.own, fallsStrip) ? '' : 'Raise a Falls fader'
    return channelStatus(s, this.running, 'Falls', source, undefined, this.outputs)
  }

  private fader(key: Layer) {
    const amount = this.faders.value(key)
    const hint = `${advice[key]} Drag up, tap the scale or use the arrow keys. Escape cancels a drag. Double-click to reset.`
    return html`<div class="lane" style=${`--level:${amount}%`}>
      ${this.faders.draw(key, hint, true)}
    </div>`
  }
  private caption(key: Layer) {
    const [name, , , , unit] = controls[key]
    const amount = this.faders.value(key)
    return html`<div class="caption">
      <label for=${key} data-tip=${advice[key]}>${name}</label>
      ${this.rangeReading(key, name, amount, n => Math.round(n) + unit)}
      ${this.routing(key)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const block = this.block
    // Low roar controls the brightness of the falls. Keep the water visible in a silent mix.
    const curtain = .58 + .42 * Math.sqrt(s.audioRoar / 100)
    // Bubble gaps are (0.25 + 1.5 * random) / rate, so this is the
    // long-run mean, not a count of notes the engine has just scheduled.
    const rate = s.audioDrops ? (.5 + .13 * s.audioDrops).toFixed(1) : '0'
    return html`<div class="case">
      <header>
        <h2>${logo}${appTitles.falls}</h2>
        <preset-picker .scene=${this.scene} instant compact subject="Falls mix" .bank=${appBanks.falls} .settings=${this.own}
          hint="Sets Low roar, Fine spray and Bubble density. Keeps the tide."></preset-picker>
        <div class="power">
          <device-power label="Falls" .enabled=${sourceOn(this.own, fallsStrip)}
            hint="Turn off roar, spray and bubbles together. Turn back on to restore their levels. Recording and the tide stay unchanged."
            @power-change=${this.power}></device-power>
          ${channelIndicator(s, 'Falls', block)}
        </div>
      </header>
      <section class="mix" aria-label="Falls mix">
        <div class="stage">
          <canvas class="basin" aria-hidden="true"></canvas>
          <canvas class="curtain" aria-hidden="true" style=${`opacity:${curtain}`}></canvas>
          <canvas class="mist" aria-hidden="true" style=${`opacity:${s.audioSpray / 100}`}></canvas>
          <canvas class="surface" width="640" height="320" aria-hidden="true"></canvas>
          ${layers.map(key => this.fader(key))}
        </div>
        <div class="labels">${layers.map(key => this.caption(key))}</div>
        <div class="monitor">
          <span data-tip=${dryTip}>Dry peaks</span>
          <stereo-meter graduated bus="Falls" label="Falls dry" data-tip=${dryTip}
            .reader=${this.running && this.meterLevels ? this.dry : undefined}></stereo-meter>
          <span class="rate" data-tip="Average rate of rising bubble tones. The gaps vary at random.">
            ${s.audioDrops ? '≈ ' : ''}${rate} bubbles/s
          </span>
        </div>
      </section>
      <section class="tide" aria-label="Tide">
        <div class="heading">
          <h3>Tide</h3>
          <p>Shape the level and brightness of the falling water.</p>
        </div>
        ${guard([s.audioSwell, s.audioCycle], () => tide(s.audioSwell, s.audioCycle))}
        <div class="dials">
          ${this.dial('audioSwell', controls.audioSwell[0])}
          ${this.dial('audioCycle', controls.audioCycle[0])}
        </div>
        <p class="period">${s.audioSwell ? `Crests every ${s.audioCycle.toFixed(1)} s` : 'Raise swell to hear the period'}</p>
      </section>
    </div>`
  }
}
customElements.define('falls-studio', FallsStudio)
