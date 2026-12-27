import { appBanks } from './app-banks'
import { html } from 'lit'
import { grainFigures } from '../sim/grain-score'
import { grainStudies } from '../sim/grain-studies'
import { busAudible } from '../sim/mixer'
import { addChainRoutes, suggestedRoutes } from '../sim/sidechain-presets'
import type { FallsAudio } from '../sim/sound'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import './grain-display'
import styles from './styles/grain-studio.css'

const figures = grainFigures.map(({ name }) => name)
const plate = html`<svg viewBox="0 0 196 33" aria-hidden="true" fill="currentColor" fill-rule="evenodd">
  <path d="M0 0h9l7 12H7zm13 0h9l7 12h-9zm13 0h9l7 12h-9zM8 15h34l-8 8H16zm9 11h6v6h-6zm10 0h6v6h-6z"/>
  <path d="M53 0h15l4 4v6h-8V7h-7v19h7v-6h-4v-7h12v16l-4 4H53l-4-4V4Z
    M76 0h19l4 4v11l-4 3 6 15h-9l-5-13h-3v13h-8zm8 7v6h7V7Z
    M108 0h13l6 33h-8l-1-7h-7l-1 7h-8zm6 7-2 13h5l-2-13Z
    M130 0h8v33h-8Z M142 0h8l8 16V0h8v33h-8l-8-16v16h-8Z
    M174 0h17l4 4v6h-9V7h-7v5l12 2 4 4v11l-4 4h-17l-4-4v-6h9v3h7v-5l-12-2-4-4V4Z"/>
</svg>`

export class GrainStudio extends InstrumentPanel {
  static override properties = { pressed: { state: true } }
  static override styles = [...super.styles, styles]
  declare private pressed: number | undefined
  private audio?: FallsAudio
  private release: (() => void) | undefined
  private tap = 0
  private owner: string | number | undefined

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio) => {
      this.audio = audio
      this.requestUpdate()
    })
    window.addEventListener('blur', this.stop)
    document.addEventListener('visibilitychange', this.stop)
  }
  override disconnectedCallback() {
    this.stop()
    delete this.audio
    window.removeEventListener('blur', this.stop)
    document.removeEventListener('visibilitychange', this.stop)
    super.disconnectedCallback()
  }
  private get playable() {
    return this.running && this.settings.audioGrains > 0 && !!this.audio?.holdGrain
  }
  protected override willUpdate() {
    if (!this.playable) this.stop()
  }
  private stop = () => {
    clearTimeout(this.tap)
    this.release?.()
    this.release = undefined
    this.owner = undefined
    this.pressed = undefined
  }
  private start(pitch: number, owner?: string | number) {
    if (!this.playable) return
    this.stop()
    this.release = this.audio?.holdGrain(pitch)
    if (this.release) {
      this.owner = owner
      this.pressed = pitch
    }
  }
  private pad(pitch: number) {
    const label = pitch ? `+${pitch}` : '0'
    const release = () => { if (this.pressed === pitch) this.stop() }
    const pointerUp = (e: PointerEvent) => { if (this.owner === e.pointerId) release() }
    const hint = 'Hold for a tuned roll above Transpose. Release to return to the figure.'
    return html`<button type="button" class="pad" ?disabled=${!this.playable}
      aria-label=${`Play grain · ${label} semitones`}
      aria-description=${hint} data-tip=${hint} aria-pressed=${this.pressed === pitch}
      @pointerdown=${(e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0) return
        const button = e.currentTarget as HTMLButtonElement
        button.focus({ preventScroll: true })
        button.setPointerCapture(e.pointerId)
        this.start(pitch, e.pointerId)
      }}
      @pointerup=${pointerUp} @pointercancel=${pointerUp} @lostpointercapture=${pointerUp} @blur=${release}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'Escape' && this.pressed === pitch) {
          e.stopPropagation()
          release()
          return
        }
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) this.start(pitch, e.code || e.key)
      }}
      @keyup=${(e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          e.stopPropagation()
          if (this.owner === (e.code || e.key)) release()
        }
      }}
      @click=${(e: MouseEvent) => {
        // Assistive activation can arrive without key or pointer events.
        if (e.detail || this.release || !this.playable) return
        this.start(pitch)
        this.tap = window.setTimeout(release, 180)
      }}>${label}</button>`
  }

  private get status() {
    const s = this.settings
    if (!this.running) return 'Audio off or paused'
    if (!s.audioGrains) return 'Raise Grain level'
    if (!this.outputs.destination) return this.outputs.muteReason()
    if (!busAudible(s, 'Grains')) return s.audioMixGrainsMute >= 0.5 ? 'Grains muted' : 'Another strip soloed'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5) return 'Return soloed'
    if (s.audioMixGrainsDry <= -60) return 'Dry off · check sends'
    return ''
  }

  private freeze() {
    const on = this.settings.audioGrainFreeze >= 0.5
    const tip = 'Hold the live Falls buffer. Switch off to record again. With Live waterfall at zero, turning this on arms the next capture.'
    return html`<div class="freeze">
      <button type="button" role="switch" aria-checked=${on} aria-label="Freeze capture"
        aria-description=${tip} data-tip=${tip} data-setting="audioGrainFreeze"
        @click=${() => this.tune({ audioGrainFreeze: on ? 0 : 1 })}>
        <span>Freeze capture</span><strong>${on ? 'On' : 'Off'}</strong>
      </button>
      ${this.routing('audioGrainFreeze')}
    </div>`
  }

  private links() {
    const s = this.settings
    return html`<section class="links" aria-label="Grain links">
      <h3>Grain links</h3>
      ${grainStudies.map(({ name, links }) => {
        const tip = `${name} · ${links.description} Existing sidechains stay connected.`
        const free = suggestedRoutes(s, links).length
        return html`<button type="button" class="link" aria-description=${tip} data-tip=${tip}
          ?disabled=${!free} @click=${() => this.tune(addChainRoutes(this.settings, links))}>
          ${links.title}
        </button>`
      })}
      <span>Keeps existing sidechains</span>
    </section>`
  }

  protected override render() {
    const s = this.settings
    return html`<section class="rack" aria-label="Grains">
      <header>
        <h2 aria-label="Grains">${plate}</h2>
        <span class="scope">Sets Grains, Falls, recording level, tempo, root and effects.</span>
        <preset-picker instant compact subject="Live waterfall studies" .settings=${s} .bank=${appBanks.grains}></preset-picker>
      </header>
      <div class="monitor">
        ${this.dial('audioGrains', 'Grain level')}
        ${this.dial('audioGrainLive', 'Live waterfall')}
        <grain-display .score=${s} .authored=${this.own.audioPlayhead} .running=${this.running} .status=${this.status}
          .reader=${this.audio?.grainMeter} .levels=${this.audio?.meterLevels}></grain-display>
      </div>
      <div class="banks">
        <section class="bank capture">
          <h3>Source <span>${s.audioGrainLive ? 'Falls · pre-fader' : s.audioGrainFreeze >= 0.5 ? 'Freeze armed' : 'Live capture off'}</span></h3>
          ${this.dial('audioGrainHistory', 'Capture history')}
          ${this.dial('audioPlayhead', 'Sample position')}
          ${this.dial('audioSpread', 'Grain scatter')}
          ${this.dial('audioReverse', 'Reverse grains')}
        </section>
        <section class="bank envelope">
          <h3>Window <span>${s.audioGrainBurst === 100 ? 'Bursts only' : s.audioGrainBurst ? 'Cloud + bursts' : 'Cloud only'}</span></h3>
          ${this.dial('audioGrainSize', 'Grain length')}
          ${this.dial('audioDensity', 'Grains / sec')}
          ${this.dial('audioGrainRise', 'Grain attack')}
          ${this.dial('audioGrainHold', 'Grain plateau')}
        </section>
        <section class="bank pitch">
          <h3>Pitch &amp; bursts <span>${s.audioResonance ? `Root ${s.audioRoot} Hz` : 'Q affects pads only'}</span></h3>
          ${this.dial('audioPitch', 'Transpose')}
          ${this.dial('audioResonance', 'Tuned grains')}
          ${this.dial('audioGrainQ', 'Grain Q')}
          ${this.dial('audioGrainBurst', 'Burst mix')}
          ${this.dial('audioGrainStride', 'Steps / burst')}
          ${this.dial('audioGrainRoll', 'Grains / burst')}
        </section>
      </div>
      <div class="performance">
        ${this.freeze()}
        ${this.indexed('audioGrainFigure', 'Burst figure', figures)}
        <grain-figure .score=${s} .running=${this.running && s.audioGrains > 0}
          .clock=${this.audio?.readTick ?? this.beatClock} .pressed=${this.pressed}></grain-figure>
        <div class="pads" role="group" aria-label="Play tuned grains">
          <span>${this.playable ? 'Hold a pad to play above Transpose' : 'Pads need audio and Grain level'}</span>
          ${[0, 2, 4, 7, 9, 12].map((pitch) => this.pad(pitch))}
        </div>
      </div>
      ${this.links()}
    </section>`
  }
}
customElements.define('grain-studio', GrainStudio)
