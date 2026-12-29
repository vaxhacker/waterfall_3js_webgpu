import { html, LitElement, nothing } from 'lit'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/fields'
import styles from './styles/level-line.css'

/** A water level across a picture, with a grip that moves it. The shared
 * slider underneath takes the keyboard. */
export class LevelLine extends LitElement {
  static override styles = styles
  static override properties = {
    param: {}, label: {}, note: {}, text: {}, settings: { attribute: false }, scale: { type: Number }, idle: {}, bare: { type: Boolean, reflect: true },
  }
  declare param: Parameter
  /** The setting's own name. */
  declare label: string
  /** What the line shows, in plain words. */
  declare note: string
  declare text: string
  declare settings: Settings
  /** The change in the setting for one pixel up. */
  declare scale: number
  /** Why the line can't be moved now. */
  declare idle?: string | undefined
  /** Only the grip and its value, where the picture has no place for a line. */
  declare bare: boolean
  private grab: { id: number, y: number, value: number } | undefined

  private readonly start = (event: PointerEvent) => {
    if (!event.isPrimary || event.button || this.idle) return
    event.preventDefault()
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    this.renderRoot.querySelector('flow-slider')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
    this.grab = { id: event.pointerId, y: event.clientY, value: this.settings[this.param] }
  }
  private readonly move = (event: PointerEvent) => {
    const { grab } = this
    if (grab?.id !== event.pointerId) return
    // Move by steps, so Shift can slow the hand in the middle of a drag.
    grab.value += (grab.y - event.clientY) * this.scale * (event.shiftKey ? .2 : 1)
    grab.y = event.clientY
    const [, low, high, step] = controls[this.param]
    const next = Number(Math.min(high, Math.max(low, Math.round(grab.value / step) * step)).toFixed(2))
    if (next !== this.settings[this.param]) emit(this, 'tune', { [this.param]: next })
  }
  /** Moving focus from one line to the next stays inside the picture, so its
   * focus events do too. */
  private readonly choose = () => emit(this, 'choose-level', this.param)

  protected override render() {
    return html`<flow-slider @focusin=${this.choose} .param=${this.param} .label=${this.label} .compact=${true} .direct=${true} .mask=${0}
        .idleHint=${this.idle} .value=${this.settings[this.param]}></flow-slider>
      ${this.idle ? nothing : html`<div class="grip" aria-hidden="true" @pointerdown=${this.start} @pointermove=${this.move}
        @lostpointercapture=${() => { this.grab = undefined }}>
        <svg viewBox="0 0 20 20"><path d="M10 2v16M6 6l4-4 4 4M6 14l4 4 4-4"/></svg></div>
      <p>${this.label} <precise-value .param=${this.param} .label=${this.label} .value=${this.settings[this.param]} .text=${this.text}></precise-value>${this.bare ? nothing : html`<span> · ${this.note}</span>`}</p>`}`
  }
}
customElements.define('level-line', LevelLine)
