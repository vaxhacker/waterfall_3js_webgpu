import { html, nothing } from 'lit'
import { brand } from '../brand'
import { carrierControls, carrierDepth, carrierPartials, type Carrier } from '../sim/carrier'
import { busAudible, type MeterReader } from '../sim/mixer'
import { emit } from './fields'
import { InstrumentPanel } from './instrument-panel'
import { carrierRecipes, marks, noteName, position, ribbonBeat, ribbonKey, ribbonPitch } from './carrier-tuning'
import { emblem, inlay } from './carrier-optics'
import './carrier-scope'
import styles from './styles/carrier.css'

const scale = marks.map(({ left, label }) => html`<span class=${label ? 'octave' : ''} style=${`left:${left}`}>${label}</span>`)
const ribbonTip = 'Touch a pitch and slide left or right. Drag up or down to bend the beat offset. Left and right arrows move one semitone, or 0.1 Hz with Shift. Up and down adjust the beat by 0.1 Hz. Escape cancels a drag. The gold marker shows Tone II. The two rows of dots show their upper partials.'
const sweepTip = 'The band spans Tone I’s sweep. The second tone always stays above it by the beat offset. Period controls the sweep when its depth is above zero.'

const harmonics = carrierPartials.map((gain, multiple) => ({ gain, multiple })).filter(({ gain, multiple }) => multiple > 1 && gain)
const upper = carrierControls.audioCarrierHz[2]
function overtones(hz: number, blend: number) {
  return harmonics.map(({ gain, multiple }) => {
    const pitch = hz * multiple
    if (!blend || pitch > upper) return nothing
    return html`<i style=${`left:${100 * position(pitch)}%;opacity:${Math.sqrt(gain * blend / 100)}`}></i>`
  })
}

type Pitch = Pick<Carrier, 'audioCarrierHz' | 'audioCarrierOffset'>
type Drag = { id: number, target: HTMLElement, start: Pitch, x: number, y: number, grabbed: boolean }

export class CarrierStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private reader?: MeterReader
  private drag?: Drag

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: { meterLevels: MeterReader }) => {
      this.reader = audio.meterLevels
      this.requestUpdate()
    })
  }

  override disconnectedCallback() {
    this.finish()
    delete this.reader
    super.disconnectedCallback()
  }

  private get status() {
    const s = this.settings
    if (!s.audioCarrier) return 'Level at zero'
    if (!this.running) return 'Audio off or paused'
    if (!busAudible(s, 'Carrier')) return s.audioMixCarrierMute >= .5 ? 'Carrier muted' : 'Other strip solo'
    if (!s.audioLevel) return 'Master at zero'
    if (s.audioMixCarrierDry <= -60) return 'Dry off'
    return ''
  }

  private edit(patch: Partial<Pitch>) {
    if (patch.audioCarrierHz === this.settings.audioCarrierHz) delete patch.audioCarrierHz
    if (patch.audioCarrierOffset === this.settings.audioCarrierOffset) delete patch.audioCarrierOffset
    if (Object.keys(patch).length) this.tune(patch)
  }

  private finish = (e?: Event) => {
    const drag = this.drag
    if (!drag || (e instanceof PointerEvent && drag.id !== e.pointerId)) return
    delete this.drag
    if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    window.removeEventListener('blur', this.finish)
  }

  private pointer(e: PointerEvent) {
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0 || this.drag) return
      const target = e.currentTarget as HTMLElement
      target.focus({ preventScroll: true })
      target.setPointerCapture(e.pointerId)
      const { audioCarrierHz, audioCarrierOffset } = this.settings
      const { left, width } = target.getBoundingClientRect()
      const grabbed = Math.abs(e.clientX - left - width * position(audioCarrierHz)) <= 6
      const start = { audioCarrierHz, audioCarrierOffset }
      this.drag = { id: e.pointerId, target, start, x: e.clientX, y: e.clientY, grabbed }
      window.addEventListener('blur', this.finish)
    }
    const drag = this.drag
    if (!drag || drag.id !== e.pointerId) return
    const rect = drag.target.getBoundingClientRect()
    if (!rect.width) return
    const hz = drag.start.audioCarrierHz
    const delta = e.clientX - drag.x
    const x = drag.grabbed ? position(hz) + delta / rect.width : (e.clientX - rect.left) / rect.width
    this.edit({
      audioCarrierHz: drag.grabbed && !delta ? hz : ribbonPitch(x),
      audioCarrierOffset: ribbonBeat(drag.start.audioCarrierOffset, drag.y - e.clientY),
    })
  }

  private key(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.drag) {
      const { start } = this.drag
      this.finish()
      this.edit(start)
    } else {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const patch = ribbonKey(this.settings, e.key, e.shiftKey)
      if (!patch) return
      if (!this.drag) this.edit(patch)
    }
    e.preventDefault()
    e.stopPropagation()
  }

  private ribbon() {
    const s = this.settings
    const hz = s.audioCarrierHz
    const second = hz + s.audioCarrierOffset
    const { centre, amount } = carrierDepth(s.audioCarrierSweep)
    const low = hz * (centre - amount), high = hz * (centre + amount)
    const span = amount ? `Sweep ${low.toFixed(1)}–${high.toFixed(1)} Hz` : 'Raise Sweep to use Period'
    return html`<div class="ribbon">
      <div class="caption">
        <span>Drag <b>↔ Pitch</b> <b>↕ Beat offset</b></span>
        <span data-tip=${sweepTip}>${span}</span>
      </div>
      <div class="neck">
        <div class="strip" tabindex="0" role="group" aria-label="Pitch ribbon"
          aria-describedby="tones" aria-description=${ribbonTip} data-tip=${ribbonTip}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End"
          @pointerdown=${this.pointer} @pointermove=${this.pointer}
          @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}
          @keydown=${this.key} @blur=${this.finish}>
          <div class="ruler" aria-hidden="true">${scale}</div>
          <div class="span" style=${`left:${100 * position(low)}%;right:${100 * (1 - position(high))}%`}></div>
          <div class="partials first" aria-hidden="true">${overtones(hz, s.audioCarrierBlend)}</div>
          <div class="partials second" aria-hidden="true">${overtones(second, s.audioCarrierBlend)}</div>
          ${s.audioCarrierOffset && second <= upper ? html`<span class="offset" style=${`left:${100 * position(second)}%`}></span>` : nothing}
          <div class="cursor" style=${`left:${100 * position(hz)}%`}>${noteName(hz)}</div>
        </div>
      </div>
      <span id="tones">${noteName(hz)} · ${hz.toFixed(1)} Hz · +${s.audioCarrierOffset.toFixed(1)} Hz. ${ribbonTip}</span>
    </div>`
  }

  protected override render() {
    return html`<section class="case" aria-label="Divine Moment of Truth">
      <header>
        <div class="signature">${emblem}<div>
          <span>${brand.wordmark}</span>
          <h3>Divine Moment <em>of Truth</em></h3>
        </div></div>
        <preset-picker instant compact subject="Carrier" .recipes=${carrierRecipes} .settings=${this.settings}></preset-picker>
      </header>
      <div class="console">
        <carrier-scope .root=${this.settings.audioRoot} .pair=${this.settings} .status=${this.status} .reader=${this.reader}></carrier-scope>
        <div class="bank tuning">
          ${inlay}
          <h4>Tuning</h4>
          ${this.dial('audioCarrierHz', 'Pitch')}
          ${this.dial('audioCarrierOffset', 'Beat offset')}
          ${this.dial('audioCarrierGlide', 'Glide')}
          ${this.dial('audioCarrierWidth', 'Spread')}
        </div>
        <div class="bank motion">
          ${inlay}
          <h4>Motion & tone</h4>
          ${this.dial('audioCarrierSweep', 'Sweep')}
          ${this.dial('audioCarrierCycle', 'Period')}
          ${this.dial('audioCarrierBlend', 'Overtone')}
          ${this.dial('audioCarrier', 'Level')}
        </div>
        ${this.ribbon()}
      </div>
    </section>`
  }
}
customElements.define('carrier-studio', CarrierStudio)
