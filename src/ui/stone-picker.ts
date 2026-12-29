import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { type Arc, arcPoint } from '@waterfallsim/studio/ui/arc-slider'
import { emit } from '@waterfallsim/studio/ui/events'
import { radioPlace } from '@waterfallsim/studio/ui/radio-keys'
import styles from './styles/stone-picker.css'

export interface Stone<T extends string = string> { id: T, /** The style of its picture. */ picture: string }

/** One of several things, each a picture with its name. They stand along an
 * arc around whatever lies in the middle: the host is the square around that
 * ring and lets every press through except those on the pictures. Where the
 * nearest container is narrow they stand in a row that scrolls.
 *
 * @fires choose with the id of a picture
 * @cssprop --stone width of a picture
 * @cssprop --stone-lit color of the chosen name
 */
export class StonePicker extends LitElement {
  static override styles = styles
  static override properties = {
    options: { attribute: false }, value: {}, label: {}, hint: {}, arc: { attribute: false }, away: { type: Number }, side: { reflect: true },
  }
  declare options: readonly Stone[]
  declare value: string
  declare label: string
  declare hint: string
  /** From the first picture to the last, clockwise from the top. */
  declare arc: Arc
  /** How far they stand from the middle, in radii of the ring. */
  declare away: number
  /** Names stand on the outer side of the pictures. */
  declare side: 'left' | 'right'

  constructor() {
    super()
    this.options = []
    this.value = this.label = this.hint = ''
    this.arc = { from: 48, to: 132 }
    this.away = 1.34
    this.side = 'right'
  }
  private readonly keys = (event: KeyboardEvent) => {
    const { options } = this, at = options.findIndex(({ id }) => id === (event.target as HTMLElement).dataset.id)
    const to = radioPlace(event, at, options.length), stone = to === undefined ? undefined : options[to]
    if (!stone) return
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'choose', stone.id)
    this.renderRoot.querySelectorAll('button')[to!]?.focus({ preventScroll: true })
  }
  protected override render() {
    const { arc, away, hint, label, options, value } = this
    return html`<div role="radiogroup" aria-label=${label} aria-description=${hint} @keydown=${inputDispatcher.focused(this.keys)}>${options.map(({ id, picture }, i) => {
      const [x, y] = arcPoint(arc.from + (arc.to - arc.from) * i / Math.max(1, options.length - 1), 50 * away), on = id === value
      return html`<button type="button" role="radio" data-id=${id} aria-label=${id} aria-description=${on ? hint : nothing}
        aria-checked=${on} ?data-entry=${on} tabindex=${on ? 0 : -1}
        style=${`--x:${(50 + x).toFixed(2)}%;--y:${(50 + y).toFixed(2)}%`} @click=${() => { if (!on) emit(this, 'choose', id) }}>
        <i style=${picture}></i><span>${id}</span></button>`
    })}</div>`
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('value') || this.scrollWidth <= this.clientWidth) return
    // The row on a phone is longer than the window: bring the chosen one to the middle.
    const chosen = this.renderRoot.querySelector<HTMLElement>('[aria-checked=true]')
    if (chosen) this.scrollLeft = chosen.offsetLeft + (chosen.offsetWidth - this.clientWidth) / 2
  }
}
customElements.define('stone-picker', StonePicker)
