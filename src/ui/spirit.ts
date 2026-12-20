import { html } from 'lit'
import { bandSpan, bandStart, beacons, spirit, spiritPresets } from '../sim/spirit-design'
import { busAudible } from '../sim/mixer'
import { VisibleMeter } from './visible-meter'
import { InstrumentPanel } from './instrument-panel'
import { bandPosition, carrierMap, swellPlot } from './spirit-scale'
import styles from './styles/spirit.css'

type Gesture = 'audioSpiritTune' | 'audioSpiritWidth' | 'audioSpiritShape'
const help = {
  audioSpiritTune: 'Drag across the scale to tune. Hold parks the scan. Arrow keys step by 1 kHz.',
  audioSpiritWidth: 'Drag this bracket outward to widen the band around Tune. Both brackets move together.',
  audioSpiritShape: 'Drag right to sharpen the swell, or left to round it. Raise Swell to hear the effect.',
}

class SpiritStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private previous: number | undefined
  private lastPaint = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private dragState: { id: number; field: Gesture; value: number; start: number; side: number } | undefined

  constructor() {
    super()
    new VisibleMeter(this, 42, () => this.monitor, () => {
      const now = performance.now()
      if (this.reduced.matches && now - this.lastPaint < 500) return
      this.lastPaint = now
      this.paint(true)
    })
  }
  override disconnectedCallback() {
    this.dragState = undefined
    this.previous = undefined
    super.disconnectedCallback()
  }
  private get monitor() {
    return !!this.running && !!this.readVoice && this.settings.audioSpirit > 0
  }
  protected override updated() {
    if (!this.monitor || this.previous === undefined) this.paint(false)
  }

  private get status() {
    const s = this.settings
    if (s.audioSpirit <= 0) return 'Raise Level'
    if (!this.running) return 'Audio stopped'
    if (!s.audioLevel) return 'Master at 0'
    if (s.audioMixSpiritMute >= 0.5) return 'Strip muted'
    if (!busAudible(s, 'Spirit')) return 'Solo elsewhere'
    if (!s.audioSpiritStatic && !s.audioSpiritWash && !s.audioSpiritInterference && !s.audioSpiritWhistle)
      return 'Sources down'
    return s.audioSpiritHold >= 0.5 || !s.audioSpiritDrift ? 'Manual' : 'Scanning'
  }

  // Only the instrument's own readout is animated. Leave Lit's settings
  // fields alone while typing a value or dragging a knob.
  private paint(live: boolean) {
    const face = this.renderRoot.querySelector<HTMLElement>('.glass-dial')
    if (!face) return
    const measurement = live ? this.readVoice?.() : undefined
    const point = measurement?.points?.[0]
    const actual = point?.[0] ?? this.settings.audioSpiritTune
    const level = 20 * Math.log10(measurement?.level || 0)
    const previous = this.previous
    if (point && previous !== undefined && previous !== actual) {
      const low = Math.min(previous, actual), high = Math.max(previous, actual)
      for (const { khz } of beacons) {
        if (khz < low || khz > high) continue
        face.style.setProperty('--last', bandPosition(khz))
        if (actual < previous) break
      }
    } else if (!point || previous === undefined) face.style.removeProperty('--last')
    this.previous = point?.[0]
    face.style.setProperty('--rx', bandPosition(actual))
    face.style.setProperty('--rms', `${Math.max(0, Math.min(100, (level + 60) * 100 / 60))}%`)
    face.toggleAttribute('data-reading', !!point)
    face.toggleAttribute('data-crossing', !!face.style.getPropertyValue('--last'))
    const put = (selector: string, value: string) => {
      const output = face.querySelector(selector)
      if (output && output.textContent !== value) output.textContent = value
    }
    put('.number', actual.toFixed(1))
    put('.power', level > -90 ? level.toFixed(1) : '−∞')
    put('.reduction', point ? Math.abs(point[1]).toFixed(1) : '—')
  }

  private change(field: Gesture, value: number) {
    const [, min, max] = spirit.controls[field]
    const next = Math.max(min, Math.min(max, Math.round(value)))
    if (this.settings[field] !== next) this.tune({ [field]: next })
  }
  private key(event: KeyboardEvent, field: Gesture) {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Escape' && this.dragState?.field === field) {
      event.stopPropagation()
      this.change(field, this.dragState.value)
      this.dragState = undefined
      return
    }
    const [, min, max] = spirit.controls[field]
    const current = this.settings[field]
    const amount = event.shiftKey ? 10 : 1
    const commands: Record<string, number> = {
      Home: min, End: max, ArrowUp: current + amount, ArrowRight: current + amount,
      ArrowDown: current - amount, ArrowLeft: current - amount, PageUp: current + 10, PageDown: current - 10,
    }
    const value = commands[event.key]
    if (typeof value !== 'number') return
    event.stopPropagation()
    event.preventDefault()
    this.change(field, value)
  }
  private drag(event: PointerEvent, field: Gesture, side: number) {
    if (!event.isPrimary || event.button !== 0 || this.dragState) return
    event.preventDefault()
    const target = event.currentTarget as HTMLElement
    this.dragState = { id: event.pointerId, field, value: this.settings[field], start: event.clientX, side }
    target.focus({ preventScroll: true })
    target.setPointerCapture(event.pointerId)
    this.move(event)
  }
  private move(event: PointerEvent) {
    if (this.dragState?.id !== event.pointerId) return
    const { field, value, start, side } = this.dragState
    const target = event.currentTarget as HTMLElement
    const surface = field === 'audioSpiritShape' ? target : (target.parentElement ?? target)
    const { left, width } = surface.getBoundingClientRect()
    const x = (event.clientX - left) / width
    this.change(field, field === 'audioSpiritTune' ? bandStart + x * bandSpan
      : field === 'audioSpiritShape' ? x * 100
      : value + side * 2 * (event.clientX - start) * bandSpan / width)
  }
  private release(event: PointerEvent) {
    if (event.pointerId === this.dragState?.id) this.dragState = undefined
  }
  private surface(field: Gesture, label: string, styleClass: string, side = 0) {
    const [, min, max, , unit] = spirit.controls[field]
    const value = this.settings[field]
    return html`<div role="slider" tabindex="0" class=${styleClass} aria-label=${label}
      aria-valuenow=${value} aria-valuemin=${min} aria-valuemax=${max} aria-valuetext="${value} ${unit}"
      aria-description=${help[field]} data-tip=${help[field]}
      @pointermove=${this.move} @pointerup=${this.release}
      @lostpointercapture=${this.release} @pointercancel=${this.release}
      @keydown=${(e: KeyboardEvent) => this.key(e, field)}
      @pointerdown=${(e: PointerEvent) => this.drag(e, field, side)}>
        ${field === 'audioSpiritShape' ? html`Swell${swellPlot(this.settings.audioSpiritSwell, value)}` : ''}
    </div>`
  }

  private receiver() {
    const s = this.settings
    const hold = s.audioSpiritHold >= 0.5
    const center = s.audioSpiritTune, half = s.audioSpiritWidth / 2
    return html`<div class="glass-dial">
      <div class="console">
        <div class="frequency" data-tip="The model shows your tuned frequency while idle and the current receiver frequency during playback.">
          <div>Model <span>·</span> ${this.status}</div><strong class="number"></strong><span> kHz</span>
        </div>
        <div class="lock">
          <button data-setting="audioSpiritHold" aria-label="Hold tuning" aria-pressed=${hold} data-tip=${spirit.advice.audioSpiritHold}
            aria-description=${spirit.advice.audioSpiritHold}
            @click=${() => this.tune({ audioSpiritHold: hold ? 0 : 1 })}>
            <i></i> Hold <b>${hold ? 'On' : 'Off'}</b>
          </button>
          ${this.routing('audioSpiritHold', 'Hold tuning')}
        </div>
        ${this.surface('audioSpiritShape', 'Swell contour', 'shape')}
        <div class="output" data-tip="Stereo RMS after compression and Level, before strip mute, solo and effects. Reduction shows the compressor’s gain change.">
          <div>RMS <span><b class="power"></b> dBFS</span></div>
          <div class="bar"></div>
          <div>Reduction <span><b class="reduction"></b> dB</span></div>
        </div>
      </div>
      <div class="band">
        <div class="scale" style="--center:${bandPosition(center)};--low:${bandPosition(center-half)};--high:${bandPosition(center+half)}">
          ${carrierMap}
          <span class="last"></span>
          <span class="pass"></span>
          <span class="needle"></span>
          <span class="received"></span>
          ${this.surface('audioSpiritTune', 'Shortwave scale', 'tune')}
          ${this.surface('audioSpiritWidth', 'Left bandwidth bracket', 'grip left', -1)}
          ${this.surface('audioSpiritWidth', 'Right bandwidth bracket', 'grip right', 1)}
        </div>
      </div>
      <div class="guide">
        <span>Drag to tune</span><span>Pull brackets for width</span><span class="legend">Live drift</span>
      </div>
    </div>`
  }

  protected override render() {
    return html`<section class="receiver" aria-label="SP1R1TB0X simulated radio">
      <header>
        <div class="signature">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M13 32a16 16 0 1 1 22 0M17 28a10 10 0 1 1 14 0M15 43l9-22 9 22M19 35h10"/>
              <circle cx="24" cy="20" r="3" fill="currentColor"/>
            </g>
          </svg>
          <div><strong>SP1R1TB0X</strong><div>Simulated radio</div></div>
        </div>
        <div class="grille"></div>
        <preset-picker instant compact subject="Radio" .settings=${this.settings} .recipes=${spiritPresets}></preset-picker>
      </header>
      ${this.receiver()}
      <div class="knobs">
        ${this.dial('audioSpirit', 'Level')}${this.dial('audioSpiritTune', 'Tune')}${this.dial('audioSpiritWidth', 'Bandwidth')}
        ${this.dial('audioSpiritDrift', 'Drift')}${this.dial('audioSpiritCycle', 'Scan period')}
        ${this.dial('audioSpiritCompress', 'Compress')}
        ${this.dial('audioSpiritStatic', 'Static')}${this.dial('audioSpiritWhistle', 'Whistle')}
        ${this.dial('audioSpiritInterference', 'Interference')}${this.dial('audioSpiritWash', 'Wash')}
        ${this.dial('audioSpiritSwell', 'Swell')}${this.dial('audioSpiritShape', 'Shape')}
      </div>
    </section>`
  }
}
customElements.define('spirit-studio', SpiritStudio)
