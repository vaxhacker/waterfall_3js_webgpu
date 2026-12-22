import { html, LitElement } from 'lit'
import styles from './styles/desk-note.css'

/** A yellow note, as one lay on a nineties desktop: a thin frame, a title
 * strip, a cut corner and the next sheet behind it. It holds whatever is put
 * in it, and grows with that. */
export class DeskNote extends LitElement {
  static override properties = { heading: {} }
  static override styles = styles
  declare heading: string

  constructor() {
    super()
    this.heading = ''
  }
  protected override render() {
    return html`<div class="next"></div><div class="sheet"><div class="strip"><span>${this.heading}</span></div><slot></slot></div>`
  }
}
customElements.define('desk-note', DeskNote)
