import { VisibleMeter } from './visible-meter'
import { html, LitElement, nothing, svg } from 'lit'
import { grainFigure, grainRate, grainWindow } from '../sim/grain-score'
import { grainStudies } from '../sim/grain-studies'
import { addChainRoutes, suggestedRoutes } from '../sim/sidechain-presets'
import type { AudioDesign } from '../sim/audio-design'
import type { FallsAudio } from '../sim/sound'
import { emit, SettingsPanel } from './fields'
import { foundation } from './foundation'
import './recipes'
import './settings-details'
import styles from './styles/grain-studio.css'

const states = { rolling: 'Rolling', held: 'Frozen', arming: 'Filling', loading: 'Starting', unavailable: 'Live unavailable' }

/** Only this display reads the audio port. The sliders keep their focus
 * and the browser does no waveform polling behind a folded window. */
class GrainDisplay extends LitElement {
  static override properties = {
    score: { attribute: false },
    enabled: { type: Boolean },
    reader: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare score: AudioDesign
  declare enabled: boolean
  declare reader?: FallsAudio['grainMeter']
  private clock?: () => number
  private readonly meter = new VisibleMeter(this,80,()=>!!(
      (this.enabled && this.reader && this.score.audioGrainLive) || (this.clock && this.score.audioGrainBurst)
    ))
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'rhythm-clock', (read: () => number) => { this.clock = read })
  }

  private scrub(e: PointerEvent, span: number) {
    const target = e.currentTarget as SVGSVGElement
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      target.setPointerCapture(e.pointerId)
    } else if (!target.hasPointerCapture(e.pointerId)) return
    const rect = target.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const position = (x - span / 2) / (1 - span)
    emit(this, 'tune', { audioPlayhead: Math.round(100 * Math.min(1, Math.max(0, position))) })
  }

  protected override render() {
    const s = this.score
    const live = s.audioGrainLive > 0
    const meter = this.enabled && this.meter.shown && live ? this.reader?.() : undefined
    const ms = Math.min(s.audioGrainHistory, (meter?.seconds || 4) * 1000)
    const state = !live ? 'Field recording' : meter ? states[meter.state] : this.enabled ? 'Waiting' : 'Audio off'
    const value = meter?.seconds ? (ms / 1000).toFixed(2) + ' s' : ''
    const span = Math.min(1, s.audioGrainSize * grainRate(s) / ms)
    const center = s.audioPlayhead / 100
    const scatter = s.audioSpread / 200
    const from = Math.max(0, center - scatter) * (1 - span)
    const to = Math.min(1, center + scatter) * (1 - span) + span
    const shape = Array.from({ length: 81 }, (_, i) =>
      (i ? 'L' : 'M') + i * 4 + ',' + (42 - 36 * grainWindow(s, i / 80)).toFixed(2)).join('')
    const { name, steps } = grainFigure(s)
    const step = Math.floor((this.clock?.() ?? 0) / Math.round(s.audioGrainStride)) % steps.length
    const dx = 320 / steps.length
    const scrub = (e: PointerEvent) => { if (span < 1) this.scrub(e, span) }
    return html`
      <div class="status"><b>${state}</b><span>${value}</span><span>${s.audioReverse}% reverse</span></div>
      ${meter?.state === 'unavailable' ? html`<small>Set Live waterfall to zero for the recording. Live capture needs AudioWorklet.</small>` :
        live ? html`<svg class="history" ?data-full=${span === 1} viewBox="0 0 320 58" preserveAspectRatio="none" role="img"
          aria-label=${'Falls history · ' + state + ' ' + value + ' · sample position ' + s.audioPlayhead + '%'}
          aria-description="Drag to scrub or use Sample position. The solid band shows one slice before scatter and burst tuning."
          @pointerdown=${scrub} @pointermove=${scrub}>
          <path d="M0 29H320" stroke="currentColor" opacity=".25"/>
          <rect x=${320 * from} width=${320 * (to - from)} height="58" fill="var(--aqua)" opacity=".1"/>
          ${meter?.seconds ? svg`<path d=${this.waveform(meter.peaks)}
              stroke="var(--aqua)" stroke-width="2.25" opacity=".8"/>` : nothing}
          <rect x=${320 * center * (1 - span)} width=${320 * span} height="58"
            fill="var(--warm, #ffc984)" fill-opacity=".24" stroke="var(--warm, #ffc984)" stroke-width="2"/>
        </svg>` : nothing}
      ${live && span === 1 && ms === s.audioGrainHistory && meter?.state !== 'unavailable'
        ? html`<small>The slice fills the history. Shorten Grain length or increase Capture history to scrub.</small>` : nothing}
      <svg viewBox="0 0 320 48" preserveAspectRatio="none" role="img"
        aria-label=${'Grain window · attack ' + s.audioGrainRise + '% · plateau ' + s.audioGrainHold + '%'}>
        <path d=${shape + 'V48H0Z'} fill="var(--aqua)" fill-opacity=".11"/>
        <path d=${shape} stroke="var(--aqua)" stroke-width="2" fill="none"/>
      </svg>
      ${s.audioGrainBurst ? html`<div class="status"><b>${name}</b><span>${s.audioTempo} BPM · ${s.audioRoot} Hz</span></div>
        <svg viewBox="0 0 320 42" preserveAspectRatio="none" role="img" aria-label=${name + ' · ' + steps.length + ' steps'}>
          ${steps.map((pitch, i) => pitch == null
            ? svg`<path d=${'M' + (dx * i + 5) + ' 21h' + (dx - 10)} stroke="currentColor" opacity=".4"/>`
            : svg`<rect x=${dx * i + 2} y=${18 - pitch} width=${dx - 4} height="6" rx="1"
                fill="var(--warm, #ffc984)" fill-opacity=${step === i ? 1 : 0.45}/>`)}
        </svg>` : nothing}
    `
  }

  private waveform(peaks: Float32Array) {
    const count = peaks.length
    let path = ''
    for (let i = 0; i < count; i++) {
      const value = 27 * Math.min(1, Math.sqrt(2 * peaks[i]!))
      path += 'M' + ((i + 0.5) * 320 / count) + ' ' + (29 - value) + 'v' + value * 2
    }
    return path
  }
}
customElements.define('grain-display', GrainDisplay)

class GrainStudio extends SettingsPanel {
  static override properties = {
    enabled: { type: Boolean },
    pressed: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare enabled: boolean
  declare private pressed: number | undefined
  private audio?: FallsAudio
  private release: (() => void) | undefined
  private tap = 0

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio) => { this.audio = audio })
    window.addEventListener('blur', this.stop)
    document.addEventListener('visibilitychange', this.stop)
  }
  override disconnectedCallback() {
    this.stop()
    window.removeEventListener('blur', this.stop)
    document.removeEventListener('visibilitychange', this.stop)
    super.disconnectedCallback()
  }
  private get playable() {
    return this.enabled && this.settings.audioGrains > 0 && !!this.audio?.holdGrain
  }
  protected override willUpdate() {
    if (!this.playable) this.stop()
  }
  private stop = () => {
    clearTimeout(this.tap)
    this.release?.()
    this.release = undefined
    this.pressed = undefined
  }
  private start(pitch: number) {
    if (!this.playable) return
    this.stop()
    this.release = this.audio?.holdGrain(pitch)
    if (this.release) this.pressed = pitch
  }
  private pad(pitch: number) {
    const label = pitch ? '+' + pitch : '0'
    const release = () => { if (this.pressed === pitch) this.stop() }
    const hint = 'Hold for a tuned roll above Transpose. Release to return to the figure.'
    return html`<button type="button" ?disabled=${!this.playable}
      aria-label=${'Play grain · ' + label + ' semitones'}
      aria-description=${hint} data-tip=${hint} aria-pressed=${this.pressed === pitch}
      @pointerdown=${(e: PointerEvent) => {
        if (!e.isPrimary || e.button !== 0) return
        const button = e.currentTarget as HTMLButtonElement
        button.focus({ preventScroll: true })
        button.setPointerCapture(e.pointerId)
        this.start(pitch)
      }}
      @pointerup=${release} @pointercancel=${release} @lostpointercapture=${release} @blur=${release}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) this.start(pitch)
      }}
      @keyup=${(e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          e.stopPropagation()
          release()
        }
      }}
      @click=${(e: MouseEvent) => {
        // Assistive activation can arrive without key or pointer events.
        if (e.detail || this.release) return
        this.start(pitch)
        this.tap = window.setTimeout(release, 180)
      }}>${label}</button>`
  }

  protected override render() {
    const s = this.settings
    return html`
      <small>Slice the recording or raise Live waterfall to capture Falls before its fader. Solo Grains to hear it alone.</small>
      <recipe-buttons grid subject="Live waterfall studies" .settings=${s} .recipes=${grainStudies}></recipe-buttons>
      <small>These studies set the water, grains, tempo, root and effects. Channel strips and master volume stay put.</small>
      <grain-display .enabled=${this.enabled} .score=${s} .reader=${this.audio?.grainMeter}></grain-display>
      <div class="pads" role="group" aria-label="Play tuned grains">
        ${[0, 2, 4, 7, 9, 12].map((pitch) => this.pad(pitch))}
      </div>
      <small>${this.playable ? 'Hold a pad for a tuned roll above Transpose.' :
        'Play pads with audio running and Grain level above zero.'}</small>
      <div class="dials">
        ${this.sliders('audioGrains', 'audioGrainLive')}
        ${this.slider('audioGrainFreeze', 'Freeze capture · ' + (s.audioGrainFreeze >= 0.5 ? 'hold' : 'roll'))}
        ${this.sliders('audioGrainHistory', 'audioPlayhead', 'audioSpread', 'audioGrainSize', 'audioDensity',
          'audioPitch', 'audioReverse', 'audioResonance', 'audioGrainBurst')}
      </div>
      <settings-details heading="Window & bursts">
        <small>Bursts follow Audio tempo in Rhythm. Tuned grains ring relative to Root pitch in Voices.</small>
        <div class="dials">
          ${this.sliders('audioGrainRise', 'audioGrainHold', 'audioGrainQ')}
          ${this.slider('audioGrainFigure', 'Burst figure · ' + grainFigure(s).name)}
          ${this.sliders('audioGrainStride', 'audioGrainRoll')}
        </div>
      </settings-details>
      <settings-details heading="Grain links">
        <small>Pair pictures and sound in study order. Existing sidechain routes stay in place.
          Hold a slider’s pink dot or press ↓ on it to choose Grain burst or Grain pitch.</small>
        <div class="links">
          ${grainStudies.map(({ name, links }) => html`
            <button type="button" aria-description=${name + ' · ' + links.description}
              data-tip=${name + ' · ' + links.description}
              ?disabled=${!suggestedRoutes(s, links).length}
              @click=${() => this.tune(addChainRoutes(s, links))}>
              ${links.title}
            </button>`)}
        </div>
      </settings-details>
    `
  }
}
customElements.define('grain-studio', GrainStudio)
