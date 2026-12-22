import { html, LitElement } from 'lit'
import { emit } from '../events'
import focus from '../styles/focus.css'
import styles from '../styles/letter-strip.css'

const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

/** A to Z in a row of small raised keys. Letters with nothing under them
 * are grayed. */
export class LetterStrip extends LitElement {
  static override styles = [focus, styles]
  static override properties = { letters: { attribute: false } }
  /** The letters that lead somewhere. */
  declare letters: ReadonlySet<string>

  constructor() {
    super()
    this.letters = new Set()
  }
  protected override render() {
    return html`<div role="group" aria-label="Go to letter">${alphabet.map((letter) => html`<button
      type="button" ?disabled=${!this.letters.has(letter)} data-hint=${`Goes to the first title under ${letter}`} @click=${() => emit(this, 'letter', letter)}
    >${letter}</button>`)}</div>`
  }
}
customElements.define('letter-strip', LetterStrip)
