import { inputDispatcher } from '../controls/input-dispatcher'
import { html, LitElement } from 'lit'
import { controls, defaults, type Parameter } from '../sim/settings'
import { emit } from './events'
import focus from './styles/focus.css'
import styles from './styles/figure-grip.css'

/** One part of an illustration that can be taken hold of. Place it with left
 * and top inside a positioned figure. `span` is how far the setting would
 * move over the figure's whole width or height, negative when it falls. A
 * curved scale gives `track` instead: where the handle stands for a value, as
 * a part of the width or height. */
export class FigureGrip extends LitElement {
  static override properties = {
    param: {}, label: {}, hint: {}, value: { type: Number }, live: { type: Number }, span: { type: Number }, track: { attribute: false }, axis: { reflect: true },
  }
  static override styles = [focus, styles]
  declare param: Parameter
  declare label: string
  declare hint: string
  declare value: number
  /** What automation makes of the value right now. */
  declare live?: number
  declare span: number
  declare track?: (value: number) => number
  declare axis: 'x' | 'y'
  private held: { id: number; from: number; value: number } | undefined

  private set(raw: number) {
    const [, min, max, step] = controls[this.param]
    const digits = String(step).split('.')[1]?.length ?? 0
    const value = Number(Math.min(max, Math.max(min, raw)).toFixed(digits))
    if (value !== this.value) emit(this, 'tune', { [this.param]: value })
  }
  /** The value whose handle would stand `moved` further along the figure. */
  private find(from: number, moved: number) {
    if (!this.track) return from + moved * this.span
    const [, min, max] = controls[this.param]
    const goal = this.track(from) + moved, up = this.track(max) > this.track(min)
    let low = min, high = max, a = this.track(min) - goal, b = this.track(max) - goal
    if (a < 0 !== up) return low
    if (b > 0 !== up) return high
    // False position with the Illinois rule. The curve is smooth, so a few looks find it.
    for (let i = 0; i < 12; i++) {
      const next = high - b * (high - low) / (b - a), off = this.track(next) - goal
      if (Math.abs(off) < 2e-4) return next
      if (off < 0 === b < 0) a /= 2
      else { low = high; a = b }
      high = next
      b = off
    }
    return high
  }
  private at(e: PointerEvent) { return this.axis === 'x' ? e.clientX : e.clientY }
  private down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return
    e.preventDefault()
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    target.setPointerCapture(e.pointerId)
    this.held = { id: e.pointerId, from: this.at(e), value: this.value }
  }
  private move = (e: PointerEvent) => {
    const { held } = this
    const box = this.offsetParent?.getBoundingClientRect()
    if (held?.id !== e.pointerId || !box?.width || !box.height) return
    const moved = this.at(e) - held.from
    // A press, or a drag back to where it began, keeps an exact typed value.
    if (!moved) {
      if (this.value !== held.value) emit(this, 'tune', { [this.param]: held.value })
    } else this.set(this.find(held.value, moved / (this.axis === 'x' ? box.width : box.height)))
  }
  private up = (e: PointerEvent) => {
    if (this.held?.id === e.pointerId) this.held = undefined
  }
  private key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const { held } = this
    if (e.key === 'Escape') {
      if (!held) return
      this.held = undefined
      emit(this, 'tune', { [this.param]: held.value })
    } else {
      const [, min, max, step] = controls[this.param]
      // Arrows push the drawn part the way they point.
      const across = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const down = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
      const way = (this.axis === 'x' ? across || -down : down || -across) * (this.track ? Math.sign(this.track(max) - this.track(min)) : Math.sign(this.span))
      if (way) this.set(this.value + way * step * (e.shiftKey ? 10 : 1))
      else if (e.key === 'Home') this.set(min)
      else if (e.key === 'End') this.set(max)
      else return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  protected override render() {
    const [, min, max, step, unit] = controls[this.param]
    const digits = String(step).split('.')[1]?.length ?? 0
    const text = `${this.value.toFixed(digits)} ${unit}`.trim()
    const now = this.live?.toFixed(digits)
    const moved = now !== undefined && now !== this.value.toFixed(digits)
    const help = `${this.hint} Arrow keys adjust it, Shift takes larger steps. Double-click to reset.`
    return html`<div part="handle" role="slider" tabindex="0" aria-label=${this.label} aria-description=${help}
      aria-orientation=${this.axis === 'x' ? 'horizontal' : 'vertical'}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${this.value} aria-valuetext=${text}
      @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up}
      @pointercancel=${this.up} @lostpointercapture=${this.up} @keydown=${inputDispatcher.focused(this.key)}
      @dblclick=${() => this.set(defaults[this.param])}>
      <svg part="mark" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="9.5"/>
        <path transform=${this.axis === 'x' ? 'rotate(90)' : ''} d="M0-6.5V6.5M-3-3.5 0-6.5 3-3.5M-3 3.5 0 6.5 3 3.5"/></svg>
      <span part="name">${this.label} <b>${text}</b>${moved ? html`<i>now ${now}</i>` : null}</span>
    </div>`
  }
}
customElements.define('figure-grip', FigureGrip)
