import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { busAudible, noSignal, type MeterReader } from '../sim/mixer'
import { controls, defaults } from '../sim/settings'
import { advice } from './advice'
import { HeldSettings } from './held-value'
import { InstrumentPanel } from './instrument-panel'
import { paintBasin, paintCurtain, paintMist, shimmer } from './falls-plate'
import './stereo-meter'
import styles from './styles/falls-studio.css'

const layers = ['audioRoar', 'audioSpray', 'audioDrops'] as const
type Layer = typeof layers[number]

// A mix never changes the shared tide or the level of the recording.
const mix = (audioRoar: number, audioSpray: number, audioDrops: number) => ({ audioRoar, audioSpray, audioDrops })
const mixes = {
  'Ravine at dusk': mix(defaults.audioRoar, defaults.audioSpray, defaults.audioDrops),
  'Tumpak Sewu': mix(47, 63, 37),
  'Angel mist': mix(9, 78, 3),
  'Gorge springs': mix(4, 9, 76),
  'Basalt plunge': mix(91, 17, 0),
  'Still pool': mix(0, 0, 16),
}
const dryTip = 'Stereo peaks on Falls after inserts, pan and Dry gain. The meter excludes sends, Recording and Master processing.'
const tideTip = 'Level preview over 30 seconds. The same tide changes brightness on Falls and Recording. The curve starts at a crest.'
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
  static override properties: PropertyDeclarations = { meterLevels: { attribute: false }, scene: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare meterLevels?: MeterReader
  declare scene?: object
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private surface?: HTMLCanvasElement
  private moving = false
  private drag?: { key: Layer; value: number; cancelled?: boolean; released?: boolean }
  private readonly held = new HeldSettings(this)

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.still)
  }
  override disconnectedCallback() {
    delete this.drag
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
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('scene') && this.drag) {
      this.drag.cancelled = true
      this.held.end(this.drag.key)
    }
  }
  protected override updated(changes: PropertyValues<this>) {
    const s = changes.get('settings')
    if (changes.has('running') || changes.has('meterLevels') || (!this.moving && s?.audioDrops !== this.settings.audioDrops))
      this.still()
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
    if (!this.running) return 'Audio off or paused'
    if (!this.outputs.destination) return this.outputs.muteReason()
    if (s.audioMixFallsMute >= .5) return 'Falls muted'
    if (!busAudible(s, 'Falls')) return 'Another strip soloed'
    if (!layers.some(key => s[key] || s.routes[key])) return 'Raise a Falls fader'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5) return 'Return soloed'
    if (s.audioMixFallsDry <= -60) {
      return Math.max(s.audioMixFallsTapeA, s.audioMixFallsTapeB) <= -60
        ? 'Dry and sends off' : 'Dry off · check sends'
    }
    return ''
  }

  // Native range inputs keep firing after Escape until the pointer lifts.
  private cancel() {
    const drag = this.drag
    if (!drag || drag.cancelled) return
    drag.cancelled = true
    if (drag.value !== this.own[drag.key]) this.tune({ [drag.key]: drag.value })
    this.held.end(drag.key)
  }
  private release(event: Event) {
    const drag = this.drag
    if (!drag || drag.released || (event.currentTarget as HTMLInputElement).id !== drag.key) return
    if (event.type === 'pointercancel') this.cancel()
    // Firefox can send one final input after pointerup. Let a new drag
    // take over immediately, even before this one has been cleared.
    if (drag.cancelled) {
      drag.released = true
      setTimeout(() => { if (this.drag === drag) delete this.drag }, 0)
    } else delete this.drag
  }
  private fader(key: Layer) {
    const [name, min, max, step, unit] = controls[key]
    const amount = this.held.value(key, this.settings[key])
    const hint = `${advice[key]} Drag up, tap the scale or use the arrow keys. Escape cancels a drag. Double-click to reset.`
    return html`<div class="lane" style=${`--level:${amount}%`}>
      <input type="range" min=${min} max=${max} step=${step} data-setting=${key} id=${key} .value=${String(amount)}
        aria-label=${name} data-tip=${hint} aria-description=${hint} aria-orientation="vertical"
        aria-valuetext=${Math.round(amount) + unit}
        @pointerdown=${(event: PointerEvent) => {
          this.held.press(event, key, amount)
          // Not the value an LFO has it at.
          if (event.isPrimary && !event.button) this.drag = { key, value: this.own[key] }
        }}
        @pointerup=${this.release} @lostpointercapture=${this.release} @blur=${this.release}
        @pointercancel=${this.release}
        @keydown=${(event: KeyboardEvent) => {
          // The first key after release belongs to a new edit, even before the timer.
          if (this.drag?.released && this.drag.key === key) delete this.drag
          this.held.key(event, key, amount)
          if (event.key !== 'Escape' || this.drag?.key !== key) return
          event.preventDefault()
          event.stopPropagation()
          this.cancel()
        }}
        @input=${(event: Event) => {
          const input = event.currentTarget as HTMLInputElement
          if (this.drag?.key === key && this.drag.cancelled) input.valueAsNumber = amount
          else if (input.valueAsNumber !== amount) {
            this.held.move(key, input.valueAsNumber)
            this.tune({ [key]: input.valueAsNumber })
          }
        }}
        @dblclick=${() => this.tune({ [key]: defaults[key] })}/>
    </div>`
  }
  private caption(key: Layer) {
    const [name, , , , unit] = controls[key]
    const amount = this.held.value(key, this.settings[key])
    return html`<div class="caption">
      <label for=${key} data-tip=${advice[key]}>${name}</label>
      <precise-value .param=${key} .label=${name} .value=${amount} .text=${Math.round(amount) + unit}></precise-value>
      ${this.routing(key)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const block = this.block
    // Bubble gaps are (0.25 + 1.5 * random) / rate, so this is the
    // long-run mean, not a count of notes the engine has just scheduled.
    const rate = s.audioDrops ? (.5 + .13 * s.audioDrops).toFixed(1) : '0'
    return html`<div class="case">
      <header>
        <h2>${logo}Falls</h2>
        <preset-picker instant compact subject="Falls mix" .recipes=${mixes} .settings=${s}
          hint="Sets Low roar, Fine spray and Bubble density. Keeps the shared tide."></preset-picker>
        <span class="status" ?data-ready=${!block} role="status">${block || 'Audio running'}</span>
      </header>
      <section class="mix" aria-label="Falls mix">
        <div class="stage">
          <canvas class="basin" aria-hidden="true"></canvas>
          <canvas class="curtain" aria-hidden="true" style=${`opacity:${Math.sqrt(s.audioRoar / 100)}`}></canvas>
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
      <section class="tide" aria-label="Shared tide">
        <div class="heading">
          <h3>Shared tide</h3>
          <p>Both dials shape level and brightness on <strong>Falls</strong> and <strong>Recording</strong>.</p>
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
