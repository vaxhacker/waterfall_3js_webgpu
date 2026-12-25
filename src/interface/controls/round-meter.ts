import { html, LitElement, nothing, svg, type SVGTemplateResult } from 'lit'
import { valueScale, type ValueScale } from '../../simulation/settings/value-scale'
import { emit } from './events'
import { arc, diamond, jewel, metals, polar, rotate, ticks, times } from '../sky/orrery/round-parts'
import part from './console-part.css'
import styles from './round-meter.css'

const sweep = 121
const long = times(9, i => -sweep + i * 5 * 6.05), short = times(41, i => i).filter(i => i % 5).map(i => -sweep + i * 6.05)
const plate = svg`<circle r="58" fill="#050e17" stroke="url(#lip)" stroke-width="1.6"/>
  <circle r="54" fill="url(#enamel)" stroke="#9c8051" stroke-width=".7"/><circle r="41" fill="url(#well)" stroke="#070d12"/>
  <path d=${arc(44, -sweep, sweep)} stroke="#917754" stroke-width=".75" fill="none"/>
  <path d=${ticks(52, short, 3)} stroke="#aeab99" stroke-width=".88"/><path d=${ticks(52, long, 6.5)} stroke="#fff3d5" stroke-width="1.45"/>
  <path d="M-19 39H-9M9 39H19M14 34V44" stroke="#ebc987" stroke-width="1.2"/>`
const limit = (a: number) => Math.min(sweep, Math.max(-sweep, a))

/** A small round dial for one value. Turn it anywhere around the center,
 * press the scale to go there, or press the middle to use the value without
 * changing it. `face` replaces the hand with a drawing of the value. Fires
 * the same events as a drag-value. */
export class RoundMeter extends LitElement {
  static override properties = {
    label: {}, value: { type: Number }, text: {}, help: {}, scale: { attribute: false }, face: { attribute: false }, active: { type: Boolean, reflect: true },
  }
  static override styles = [part, styles]
  declare label: string
  declare value: number
  declare text: string
  declare help?: string | undefined
  declare scale: ValueScale
  declare face?: SVGTemplateResult | undefined
  declare active?: boolean
  private grab?: { id: number, last: number, at: number, start: { x: number, y: number }, inside: boolean, moved: boolean }

  constructor() {
    super()
    this.label = this.text = ''
    this.value = 0
    this.scale = valueScale(0, 1, .01)
  }
  private set(value: number) {
    if (value !== this.value) emit(this, 'value-input', value)
  }
  private at(e: PointerEvent) {
    const { left, top, width, height } = this.getBoundingClientRect()
    const x = (e.clientX - left - width / 2) * 120 / width, y = (e.clientY - top - height / 2) * 120 / height
    return { x, y, r: Math.hypot(x, y), angle: Math.atan2(x, -y) * 180 / Math.PI }
  }
  private down(e: PointerEvent) {
    e.preventDefault()
    if (this.grab || !e.isPrimary || e.button !== 0) return
    const target = e.currentTarget as HTMLElement, p = this.at(e)
    if (p.r > 62) return
    target.focus({ preventScroll: true })
    target.setPointerCapture(e.pointerId)
    this.grab = { id: e.pointerId, last: p.angle, at: this.scale.to(this.value), start: { x: e.clientX, y: e.clientY }, inside: p.r < 22, moved: false }
    window.addEventListener('keydown', this.escape, true)
  }
  private readonly escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this.grab) return
    e.preventDefault()
    e.stopImmediatePropagation()
    this.stop(true)
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.start.x, dy = g.start.y - e.clientY
    if (!g.moved) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 6)) return
      g.moved = true
      emit(this, 'value-use', undefined)
      emit(this, 'drag-start', undefined)
    }
    const fine = e.shiftKey ? .1 : 1
    if (g.inside) {
      g.at += (dx + dy) / 260 * fine
      g.start = { x: e.clientX, y: e.clientY }
    } else {
      const p = this.at(e)
      if (p.r < 10) return
      const turn = ((p.angle - g.last + 540) % 360) - 180
      g.at += turn / (2 * sweep) * fine
      g.last = p.angle
    }
    // The hand stops at the ends and turns back as soon as the pointer does.
    g.at = Math.min(1, Math.max(0, g.at))
    this.set(this.scale.round(this.scale.from(g.at)))
  }
  private up(e: PointerEvent) {
    const g = this.grab
    if (!g || g.id !== e.pointerId) return
    this.stop()
    if (g.moved) return
    const p = this.at(e)
    if (p.r < 25) emit(this, this.active ? 'value-done' : 'value-use', undefined)
    else {
      emit(this, 'value-use', undefined)
      // The two signs below the scale step the value.
      if (Math.abs(p.angle) > 138) this.set(this.scale.round(this.value + Math.sign(p.angle) * this.scale.step))
      else this.set(this.scale.round(this.scale.from((limit(p.angle) + sweep) / (2 * sweep))))
    }
  }
  private stop(cancel = false) {
    const g = this.grab
    if (!g) return
    delete this.grab
    window.removeEventListener('keydown', this.escape, true)
    if (g.moved) emit(this, cancel ? 'drag-cancel' : 'drag-end', undefined)
  }
  private key(e: KeyboardEvent) {
    const move = +(e.key === 'ArrowRight' || e.key === 'ArrowUp') - +(e.key === 'ArrowLeft' || e.key === 'ArrowDown')
    const end = e.key === 'Home' ? this.scale.min : e.key === 'End' ? this.scale.max : undefined
    if (e.ctrlKey || e.altKey || e.metaKey || !move && end === undefined && e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    e.stopPropagation()
    if (!move && end === undefined) return emit(this, this.active ? 'value-done' : 'value-use', undefined)
    emit(this, 'value-use', undefined)
    this.set(end ?? this.scale.round(this.value + move * this.scale.step * (e.shiftKey ? 10 : 1)))
  }
  override disconnectedCallback() {
    this.stop()
    super.disconnectedCallback()
  }
  protected override render() {
    const at = this.scale.to(this.value), turn = (2 * at - 1) * sweep
    const from = this.scale.min < 0 && this.scale.max > 0 ? (2 * this.scale.to(0) - 1) * sweep : -sweep
    const tip = polar(47, turn)
    return html`<svg viewBox="-60 -60 120 120" aria-hidden="true"><defs>${metals}</defs>${plate}
        ${Math.abs(turn - from) > .1 ? svg`<path d=${arc(43, from, turn)} stroke="#92dcef" stroke-width="2" fill="none"/>` : nothing}
        ${this.face ?? svg`<circle r="29" fill="none" stroke="#6e8293" stroke-width=".85"/>
          <g transform=${rotate(turn)}><path d="M0-42 3 9 0 17-3 9Z" stroke="#292114" stroke-width=".8" fill="url(#needle)"/></g>${jewel(7)}`}
        <path d=${diamond(4, 6)} fill="url(#polish)" transform=${`translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)}) ${rotate(turn)}`}/>
      </svg>
      <input type="range" min="0" max="1" step="any" .value=${String(at)} aria-label=${this.label} aria-valuetext=${this.text}
        aria-description=${this.help ?? 'Drag around the dial or press the scale. Arrow keys step it and Shift takes ten steps.'} data-tip=${this.help ?? nothing}
        @input=${(e: Event) => this.set(this.scale.round(this.scale.from((e.currentTarget as HTMLInputElement).valueAsNumber)))}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up}
        @pointercancel=${() => this.stop(true)} @lostpointercapture=${() => this.stop()} @keydown=${this.key}>`
  }
}
customElements.define('round-meter', RoundMeter)
