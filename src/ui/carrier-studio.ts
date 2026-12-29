import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { playingScore } from '@waterfallsim/studio/ui/playing-score'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { html, nothing } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { carrierControls, carrierDepth, carrierPartials, type Carrier } from '@waterfallsim/studio/scene/carrier'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { marks, noteName, position, ribbonBeat, ribbonKey, ribbonPitch } from '@waterfallsim/studio/ui/carrier-tuning'
import { emblem, inlay } from '@waterfallsim/studio/ui/carrier-optics'
import '@waterfallsim/studio/ui/carrier-scope'
import styles from './styles/carrier.css'

const panelTitle = accentTitle(appTitles.carrier, /(\S+ \S+)$/, part => html`<em>${part}</em>`)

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
type Drag = { id: number, target: HTMLElement, hz: GestureAxis, beat: GestureAxis, x: number, y: number, grabbed: boolean }

export class CarrierStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly heard = playingScore(this)
  private readonly port = new RackConnection(this)
  private drag?: Drag

  override disconnectedCallback() {
    this.finish()
    super.disconnectedCallback()
  }

  private get status() {
    const s = this.settings
    if (!s.audioCarrier) return 'Level at zero'
    return monitorStatus(s, this.running, 'Carrier', 'Carrier', this.outputs)
  }

  private finish = (e?: Event) => {
    const drag = this.drag
    if (!drag || (e instanceof PointerEvent && drag.id !== e.pointerId)) return
    this.manual.end('audioCarrierHz')
    this.manual.end('audioCarrierOffset')
    delete this.drag
    if (e?.type === 'pointercancel' || e instanceof KeyboardEvent) this.editOwn({
      audioCarrierHz: drag.hz.cancel(this.own.audioCarrierHz),
      audioCarrierOffset: drag.beat.cancel(this.own.audioCarrierOffset),
    })
    if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    window.removeEventListener('blur', this.finish)
  }

  private pointer(e: PointerEvent) {
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0 || this.drag) return
      const target = e.currentTarget as HTMLElement
      target.focus({ preventScroll: true })
      this.gestures.capture(e, () => this.finish())
      const { audioCarrierHz, audioCarrierOffset } = this.own
      const { left, width } = target.getBoundingClientRect()
      const grabbed = Math.abs(e.clientX - left - width * position(this.settings.audioCarrierHz)) <= 6
      this.drag = { id: e.pointerId, target, hz: new GestureAxis(audioCarrierHz), beat: new GestureAxis(audioCarrierOffset), x: e.clientX, y: e.clientY, grabbed }
      window.addEventListener('blur', this.finish)
    }
    const drag = this.drag
    if (!drag || drag.id !== e.pointerId) return
    const rect = drag.target.getBoundingClientRect()
    if (!rect.width) return
    const hz = drag.hz.start
    const delta = e.clientX - drag.x
    const x = drag.grabbed ? position(hz) + delta / rect.width : (e.clientX - rect.left) / rect.width
    this.editRibbon(e, {
      audioCarrierHz: drag.hz.move(drag.grabbed && !delta ? hz : ribbonPitch(x), this.own.audioCarrierHz),
      audioCarrierOffset: drag.beat.move(ribbonBeat(drag.beat.start, drag.y - e.clientY), this.own.audioCarrierOffset),
    })
  }

  private editRibbon(event: PointerEvent | KeyboardEvent, patch: Partial<Pitch>) {
    for (const key of ['audioCarrierHz', 'audioCarrierOffset'] as const) {
      const next = patch[key]
      if (next === undefined || next === this.own[key]) continue
      if (!this.manual.begin(event, key, this.own[key])) return
      this.manual.move(key, next)
    }
    this.editOwn(patch)
  }

  private key(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.drag) {
      this.finish(e)
    } else {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const patch = ribbonKey(this.own, e.key, e.shiftKey)
      if (!patch) return
      if (!this.drag) this.editRibbon(e, patch)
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
    const span = amount ? `Sweep ${this.tunedHz(low).toFixed(1)}–${this.tunedHz(high).toFixed(1)} Hz` : 'Raise Sweep to use Period'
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
          @keydown=${inputDispatcher.focused(this.key)} @blur=${this.finish}>
          <div class="ruler" aria-hidden="true">${scale}</div>
          <div class="span" style=${`left:${100 * position(low)}%;right:${100 * (1 - position(high))}%`}></div>
          <div class="partials first" aria-hidden="true">${overtones(hz, s.audioCarrierBlend)}</div>
          <div class="partials second" aria-hidden="true">${overtones(second, s.audioCarrierBlend)}</div>
          ${s.audioCarrierOffset && second <= upper ? html`<span class="offset" style=${`left:${100 * position(second)}%`}></span>` : nothing}
          <div class="cursor" style=${`left:${100 * position(hz)}%`}>${noteName(hz)}</div>
        </div>
      </div>
      <span id="tones">${noteName(hz)} · ${this.tunedHz(hz).toFixed(1)} Hz · +${s.audioCarrierOffset.toFixed(1)} Hz. ${ribbonTip}</span>
    </div>`
  }

  protected override render() {
    return html`<section class="case" aria-label=${appTitles.carrier}>
      <header>
        <div class="signature">${emblem}<div>
          <span>${brand.wordmark}</span>
          <h3>${panelTitle}</h3>
        </div></div>
        <preset-picker .scene=${this.scene} instant compact subject="Carrier" .bank=${appBanks.carrier} .settings=${this.own}></preset-picker>
      </header>
      <div class="console">
        <carrier-scope .scene=${this.scene} .base=${this.own} .root=${this.own.audioRoot} .pair=${this.heard()} .status=${this.status} .reader=${this.port.current?.meterLevels}></carrier-scope>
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
