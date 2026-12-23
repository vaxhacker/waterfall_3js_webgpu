import { html, LitElement, nothing } from 'lit'
import { emit } from './events'
import part from './styles/console-part.css'
import styles from './styles/moved-by.css'

/** The line under a value that moves by itself. It names what moves it, says
 * where that has it `now`, and ends in the button that stops it. While `held`
 * its lamp is out. --mover colors the lamp and the place. It is empty while
 * nothing moves the value, and keeps its room. Fires `stop-mover`. */
export class MovedBy extends LitElement {
  static override properties = { by: {}, now: {}, value: {}, act: {}, held: { type: Boolean, reflect: true } }
  static override styles = [part, styles]
  /** Everything that moves the value, in words. */
  declare by?: string | undefined
  /** The formatted place, when the value itself shows something else. */
  declare now?: string | undefined
  /** The name of the value, for a screen reader. */
  declare value: string
  /** The word on the button. */
  declare act: string
  declare held: boolean
  constructor() {
    super()
    this.value = ''
    this.act = 'Stop'
    this.held = false
  }
  protected override render() {
    const { by, now, act } = this
    // The line describes the button, so no hover hint repeats it over the console.
    return by ? html`<i></i><p id="by">${by}</p>${now ? html`<output aria-live="off">→ ${now}</output>` : nothing}
      <button type="button" aria-label=${`${act} · ${this.value}`} aria-describedby="by" @click=${() => emit(this, 'stop-mover', undefined)}>${act}</button>` : nothing
  }
}
customElements.define('moved-by', MovedBy)
