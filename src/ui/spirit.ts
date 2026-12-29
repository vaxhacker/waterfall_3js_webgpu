import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html } from 'lit'
import { bandSpan, bandStart, beacons, reception, spirit } from '@waterfallsim/studio/scene/spirit-design'
import type { SpiritReading } from '@waterfallsim/studio/scene/spirit'
import { crest, seal, segments, stations, tuningPlate } from '@waterfallsim/studio/ui/spirit-face'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { bandPosition, carrierMap, swellPlot } from '@waterfallsim/studio/ui/spirit-scale'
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
  private dragState?: {
    id: number; target: HTMLElement; field: Gesture; axis: GestureAxis; start: number; last: number; side: number
  }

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
    this.finish(false)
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
    const block = channelStatus(s, this.running, 'Spirit', '', 'Strip', this.outputs)
    if (block) return block
    if (!s.audioSpiritStatic && !s.audioSpiritWash && !s.audioSpiritInterference && !s.audioSpiritWhistle)
      return 'Sources down'
    return s.audioSpiritHold >= 0.5 || !s.audioSpiritDrift ? 'Manual' : 'Scanning'
  }

  // Only the instrument's own readout is animated. Leave Lit's settings
  // fields alone while typing a value or dragging a knob.
  private paint(live: boolean) {
    const face = this.renderRoot.querySelector<HTMLElement>('.glass-dial')
    if (!face) return
    const measurement: SpiritReading | undefined = live ? this.readVoice?.() : undefined
    const point = measurement?.points?.[0]
    const actual = point?.[0] ?? this.settings.audioSpiritTune
    const level = amplitudeDb(measurement?.level || 0)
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
    const digits = actual.toFixed(1)
    if (face.querySelector('.number')?.textContent !== digits) {
      put('.number', digits)
      face.querySelector('.lit')?.setAttribute('d', segments(digits))
    }
    const tuned = this.reduced.matches ? this.settings.audioSpiritTune : actual
    face.querySelectorAll<SVGElement>('.station').forEach((mark, i) => {
      const beacon = beacons[i]
      if (!beacon) return
      const strength = reception((beacon.khz - tuned) / this.settings.audioSpiritWidth)
      mark.style.opacity = (.42 + .58 * strength).toFixed(2)
      mark.classList.toggle('strong', strength >= .5)
    })
    const spectrum = face.querySelector('.spectrum')
    if (spectrum) {
      let trace = ''
      if (!this.reduced.matches) measurement?.spectrum?.forEach((db, i) => {
        // A 90 dB scale with the quietest bins at the bottom.
        const height = Math.min(90, Math.max(0, 90 + db))
        if (height) trace += `M${i + .5} 90v-${height.toFixed(1)}`
      })
      if (trace !== spectrum.getAttribute('d')) spectrum.setAttribute('d', trace)
    }
    put('.power', level > -90 ? level.toFixed(1) : '−∞')
    put('.reduction', point ? Math.abs(point[1]).toFixed(1) : '—')
  }

  private change(field: Gesture, value: number) {
    const [, min, max] = spirit.controls[field]
    const current = this.own[field]
    const snapped = Math.max(min, Math.min(max, Math.round(value)))
    const next = this.dragState?.field === field ? this.dragState.axis.move(snapped, current) : snapped
    this.manual.move(field, next)
    if (current !== next) this.tune({ [field]: next })
  }
  private key(event: KeyboardEvent, field: Gesture) {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Escape' && this.dragState?.field === field) {
      event.preventDefault()
      event.stopPropagation()
      this.finish(true)
      return
    }
    const [, min, max] = spirit.controls[field]
    const current = this.own[field]
    const amount = event.shiftKey ? 10 : 1
    const commands: Record<string, number> = {
      Home: min, End: max, ArrowUp: current + amount, ArrowRight: current + amount,
      ArrowDown: current - amount, ArrowLeft: current - amount, PageUp: current + 10, PageDown: current - 10,
    }
    const value = commands[event.key]
    if (typeof value !== 'number') return
    if (event.defaultPrevented || !this.manual.begin(event, field, current)) return
    event.stopPropagation()
    event.preventDefault()
    this.change(field, value)
  }
  private drag(event: PointerEvent, field: Gesture, side: number) {
    if (!event.isPrimary || event.button !== 0 || event.ctrlKey || this.dragState) return
    event.preventDefault()
    const target = event.currentTarget as HTMLElement
    const value = this.own[field]
    if (!this.manual.begin(event, field, value)) return
    const drag = { id: event.pointerId, target, field, axis: new GestureAxis(value),
      start: event.clientX, last: event.clientX, side }
    this.dragState = drag
    this.gestures.capture(event, () => { if (this.dragState === drag) this.finish(false) })
    target.focus({ preventScroll: true })
    this.move(event)
  }
  private move(event: PointerEvent) {
    const drag = this.dragState
    if (!drag || drag.id !== event.pointerId || drag.target !== event.currentTarget) return
    const { field, target, side } = drag
    const surface = field === 'audioSpiritShape' ? target : (target.parentElement ?? target)
    const { left, width } = surface.getBoundingClientRect()
    if (!width) return
    // Only the two bandwidth brackets are relative to their grab point.
    if (side && !drag.axis.tracks(this.own[field])) {
      drag.axis = new GestureAxis(this.own[field])
      drag.start = drag.last
    }
    drag.last = event.clientX
    const x = (event.clientX - left) / width
    this.change(field, field === 'audioSpiritTune' ? bandStart + x * bandSpan
      : field === 'audioSpiritShape' ? x * 100
      : drag.axis.start + side * 2 * (event.clientX - drag.start) * bandSpan / width)
  }
  private release(event: PointerEvent) {
    if (event.pointerId === this.dragState?.id) this.finish(event.type === 'pointercancel')
  }
  private finish(cancel: boolean) {
    const drag = this.dragState
    if (!drag) return
    delete this.dragState
    const { field, axis, target, id } = drag
    this.manual.end(field)
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
    if (cancel) this.editOwn({ [field]: axis.cancel(this.own[field]) })
  }
  private surface(field: Gesture, label: string, styleClass: string, side = 0) {
    const [, min, max, , unit] = spirit.controls[field]
    const value = this.settings[field]
    return html`<div role="slider" tabindex="0" class=${styleClass} aria-label=${label}
      aria-valuenow=${value} aria-valuemin=${min} aria-valuemax=${max} aria-valuetext="${value} ${unit}"
      aria-description=${help[field]} data-tip=${help[field]}
      @pointermove=${this.move} @pointerup=${this.release}
      @lostpointercapture=${this.release} @pointercancel=${this.release}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, field))}
      @pointerdown=${(e: PointerEvent) => this.drag(e, field, side)}>
        ${field === 'audioSpiritShape' ? html`Swell${swellPlot(this.settings.audioSpiritSwell, value)}` : ''}
    </div>`
  }

  private receiver() {
    const s = this.settings
    const center = s.audioSpiritTune, half = s.audioSpiritWidth / 2
    return html`<div class="glass-dial">
      <div class="console">
        <div class="frequency" data-tip="Receiver frequency in the simulated shortwave band. The needle shows Tune. The pale triangle follows the live scan.">
          <div class="readout"><strong class="number"></strong>
            <svg aria-hidden="true" viewBox="0 0 112 32">
              <path d=${segments('8888.8')} opacity=".08"/>
              <path class="lit"/>
            </svg>
            kHz
          </div>
          <div class="status">${this.status}</div>
        </div>
        ${this.surface('audioSpiritShape', 'Swell contour', 'shape')}
        <div class="output" data-tip="Audio spectrum from 0 to 8 kHz, −90 to 0 dBFS. Stereo RMS and gain reduction are measured before the channel strip.">
          <div class="meter">RMS <span><b class="power"></b> dBFS</span></div>
          <div class="spectrum-display">
            <svg aria-hidden="true" viewBox="0 0 80 90" preserveAspectRatio="none">
              <path class="spectrum" fill="none" stroke="currentColor" stroke-width=".8"/>
            </svg>
            <div class="spectrum-scale" aria-hidden="true"><span>0</span><span>4</span><span>8 kHz</span></div>
            <div class="bar"></div>
          </div>
          <div class="meter">Reduction <span><b class="reduction"></b> dB</span></div>
        </div>
      </div>
      <div class="band">
        <div class="scale" style="--center:${bandPosition(center)};--low:${bandPosition(center-half)};--high:${bandPosition(center+half)}">
          ${carrierMap}
          ${stations}
          <span class="last"></span>
          <span class="pass"></span>
          <span class="needle"></span>
          <span class="received"></span>
          ${this.surface('audioSpiritTune', 'Shortwave scale', 'tune')}
          ${this.surface('audioSpiritWidth', 'Left bandwidth bracket', 'grip left', -1)}
          ${this.surface('audioSpiritWidth', 'Right bandwidth bracket', 'grip right', 1)}
        </div>
      </div>
    </div>`
  }

  private lock() {
    const hold = this.settings.audioSpiritHold >= 0.5
    return html`<div class="lock">
      <button data-setting="audioSpiritHold" aria-label="Hold tuning" aria-pressed=${hold}
        data-tip=${spirit.advice.audioSpiritHold} aria-description=${spirit.advice.audioSpiritHold}
        @click=${() => this.tune({ audioSpiritHold: hold ? 0 : 1 })}>
        Hold <i aria-hidden="true"></i><b>${hold ? 'On' : 'Off'}</b>
      </button>
      ${this.routing('audioSpiritHold', 'Hold tuning')}
    </div>`
  }

  protected override render() {
    return html`<section class="receiver" aria-label="${appTitles.spirit} simulated radio">
      <header>
        <div class="signature">
          ${crest}
          <div><strong>${appTitles.spirit}</strong>Simulated shortwave</div>
        </div>
        <div class="grille"></div>
        <preset-picker .scene=${this.scene} instant compact subject="Radio" .settings=${this.own} .bank=${appBanks.spirit}></preset-picker>
      </header>
      <div class="stage">
        <div class="tuner">${tuningPlate}${this.dial('audioSpiritTune', 'Tune')}${seal}</div>
        ${this.receiver()}
      </div>
      <div class="knobs">
        ${this.dial('audioSpirit', 'Level')}${this.dial('audioSpiritWidth', 'Bandwidth')}
        ${this.dial('audioSpiritDrift', 'Drift')}${this.dial('audioSpiritCycle', 'Scan period')}
        ${this.lock()}${this.dial('audioSpiritCompress', 'Compress')}
        ${this.dial('audioSpiritStatic', 'Static')}${this.dial('audioSpiritWhistle', 'Whistle')}
        ${this.dial('audioSpiritInterference', 'Interference')}${this.dial('audioSpiritWash', 'Wash')}
        ${this.dial('audioSpiritSwell', 'Swell')}${this.dial('audioSpiritShape', 'Shape')}
      </div>
    </section>`
  }
}
customElements.define('spirit-studio', SpiritStudio)
