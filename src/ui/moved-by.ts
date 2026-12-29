import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import part from './styles/console-part.css'
import styles from './styles/moved-by.css'

/** The line under a value that moves by itself. It names what moves it and
 * ends in the button that stops it. While `held` its lamp is out. --mover
 * colors the lamp. Fires `stop-mover`. */
export class MovedBy extends LitElement {
  static override properties = { by: {}, value: {}, act: {}, held: { type: Boolean, reflect: true } }
  static override styles = [part, styles]
  /** Everything the button stops, in words. */
  declare by: string
  /** The name of the value, for a screen reader. */
  declare value?: string | undefined
  /** The word on the button. */
  declare act: string
  declare held: boolean
  constructor() {
    super()
    this.by = ''
    this.act = 'Stop'
    this.held = false
  }
  protected override render() {
    const { act, value } = this
    // The line describes the button, so no hover hint repeats it over the console.
    return html`<i></i><p id="by">${this.by}</p><button type="button" aria-label=${value ? `${act} · ${value}` : nothing} aria-describedby="by"
      @click=${() => emit(this, 'stop-mover', undefined)}>${act}</button>`
  }
}
customElements.define('moved-by', MovedBy)
