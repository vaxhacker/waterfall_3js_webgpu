import { html, LitElement } from 'lit'
import { toneCurve, type TonePoint } from '../sim/equalizer'
import type { MeterId, SpectrumReader } from '../sim/mixer'
import { emit } from './fields'
import style from './styles/eq-plot.css'

export const plotFrequencies = Array.from({ length: 151 }, (_, i) => 20 * 1000 ** (i / 150))
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const x = (hz: number) => 4 + (92 * Math.log10(hz / 20)) / 3
const y = (gain: number) => 50 - limit(gain, -18, 18) * 2.4
export type PointEdit = { index: number; hz: number; gain: number }

/** A single interactive surface for the channel, output and detector EQs.
 * The live FFT paints one path. It never schedules a render of the controls. */
class EqPlot extends LitElement {
  static override properties = {
    points: { attribute: false },
    curve: { attribute: false },
    selected: { type: Number },
    label: {},
    bus: {},
    bypass: { type: Boolean },
    sampleRate: { type: Number },
    spectrum: { attribute: false },
  }
  static override styles = style
  declare points: readonly TonePoint[]
  declare curve?: readonly number[]
  declare selected: number
  declare label: string
  declare bypass?: boolean
  declare bus?: MeterId
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  private pointer = -1
  private choice = 0
  private timer: number | undefined
  private visible = false
  private observer: IntersectionObserver | undefined
  private readonly bins = new Float32Array(80)
  override connectedCallback() {
    super.connectedCallback()
    this.observer ??= new IntersectionObserver((entries) => {
      this.visible = !!entries.at(-1)?.isIntersecting
      this.follow()
    })
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.observer?.disconnect()
    this.visible = false
    this.follow()
    super.disconnectedCallback()
  }
  protected override updated() {
    this.follow()
  }
  private follow() {
    if (this.spectrum && this.bus && this.isConnected && this.visible) {
      if (this.timer === undefined) this.draw()
    } else {
      clearTimeout(this.timer)
      this.timer = undefined
      this.renderRoot?.querySelector('.spectrum')?.removeAttribute('d')
    }
  }
  private draw = () => {
    const trace = this.renderRoot.querySelector('.spectrum')
    if (trace) {
      if (!document.hidden && this.bus && this.spectrum?.(this.bus, this.bins)) {
        let d = 'M4 96'
        for (const [i, value] of this.bins.entries()) {
          d += 'L' + (4 + (92 * (i + 0.5)) / this.bins.length).toFixed(2) + ' ' + (96 - 91 * value).toFixed(2)
        }
        trace.setAttribute('d', d + 'L96 96Z')
      } else trace.removeAttribute('d')
    }
    this.timer = window.setTimeout(this.draw, 80)
  }
  private updatePoint(index: number, hz: number, gain: number) {
    const detail: PointEdit = {
      index,
      hz: limit(Math.round(hz), 20, 20000),
      gain: limit(Math.round(gain * 10) / 10, -18, 18),
    }
    emit(this, 'edit-point', detail)
  }
  private drag(e: PointerEvent) {
    const target = e.currentTarget as SVGSVGElement
    const rect = target.getBoundingClientRect()
    const u = (100 * (e.clientX - rect.left)) / rect.width
    const v = (100 * (e.clientY - rect.top)) / rect.height
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      let dist = 23
      this.choice = this.selected
      this.points.forEach(({ hz, gain }, index) => {
        const d = Math.hypot(((u - x(hz)) * rect.width) / 100, ((v - y(gain)) * rect.height) / 100)
        if (d < dist) {
          dist = d
          this.choice = index
        }
      })
      this.pointer = e.pointerId
      target.setPointerCapture(e.pointerId)
      emit(this, 'select-point', this.choice)
      if (dist < 23) return
    }
    if (e.pointerId !== this.pointer || !target.hasPointerCapture(e.pointerId)) return
    this.updatePoint(this.choice, 20 * 1000 ** ((u - 4) / 92), (50 - v) / 2.4)
  }
  private nudge(e: KeyboardEvent, index: number) {
    const point = this.points[index]!
    const step = e.shiftKey ? 0.1 : 1
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy && e.key !== 'Home') return
    e.stopPropagation()
    e.preventDefault()
    const hz = e.shiftKey ? point.hz + dx : point.hz * 2 ** (dx / 12)
    this.updatePoint(index, hz, e.key === 'Home' ? 0 : point.gain + dy * step)
  }
  protected override render() {
    const curve = this.curve ?? toneCurve(this.points, plotFrequencies, this.sampleRate, this.bypass)
    const path = curve.map((db, i) => x(plotFrequencies[i]!).toFixed(2) + ',' + y(db).toFixed(2)).join(' ')
    return html`<div class="surface">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"
        role="img" aria-label=${this.label + ' response preview from 20 Hz to 20 kHz'}
        @pointerdown=${this.drag} @pointermove=${this.drag} @lostpointercapture=${() => {
          this.pointer = -1
        }}>
        <path class="spectrum"/>
        <path class="grid" d="M4 21.2H96M4 78.8H96M4 7V93M25.44 7V93M56.1 7V93M86.77 7V93M96 7V93"/>
        <path class="zero" d="M4 50H96"/>
        <polyline points=${path}/>
      </svg>
      <span class="db top">+12</span><span class="db bottom">−12</span>
      ${this.points.map(
        ({ label, hz, gain }, index) => html`<button type="button"
          style=${'left:' + x(hz) + '%;top:' + y(gain) + '%'}
          aria-label=${this.label + ' ' + label + ' · ' + hz + ' Hz · ' + gain.toFixed(1) + ' dB'}
          aria-pressed=${index === this.selected}
          aria-description="Left and right move frequency. Up and down adjust gain. Hold Shift for fine control. Home resets gain."
          @focus=${() => emit(this, 'select-point', index)}
          @click=${() => emit(this, 'select-point', index)}
          @keydown=${(e: KeyboardEvent) => this.nudge(e, index)}></button>`,
      )}
    </div>
    <div class="scale" aria-hidden="true">${[20, 100, 1000, 10000].map(
      (hz) => html`<span
      style=${'left:' + x(hz) + '%'}>${hz >= 1000 ? hz / 1000 + 'k' : hz}</span>`,
    )}</div>`
  }
}
customElements.define('eq-plot', EqPlot)
