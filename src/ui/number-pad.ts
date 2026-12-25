import { html, LitElement } from 'lit'
import { emit } from './events'
import styles from './styles/number-pad.css'

export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '.' | '-' | 'Backspace' | 'Enter'

const keys: readonly (readonly [key: PadKey, face: string, name?: string])[] = [
  ['7', '7'], ['8', '8'], ['9', '9'], ['Backspace', '⌫', 'Delete the last digit'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['-', '±', 'Change the sign'],
  ['1', '1'], ['2', '2'], ['3', '3'], ['.', '.', 'Decimal point'],
  ['0', '0'], ['Enter', 'Set'],
]

/** What a key does to a number that is being typed. */
export function typeKey(draft: string, key: Exclude<PadKey, 'Enter'>) {
  if (key === 'Backspace') return draft.slice(0, -1)
  if (key === '-') return draft.startsWith('-') ? draft.slice(1) : `-${draft}`
  if (key === '.') return draft.includes('.') ? draft : /\d$/.test(draft) ? `${draft}.` : `${draft}0.`
  return draft.length < 12 ? draft + key : draft
}

/** Digits for a finger. The keyboard of a phone hides half of the screen and
 * has no minus on its number keys.
 *
 * @fires pad-key a PadKey
 */
export class NumberPad extends LitElement {
  static override styles = styles
  static override properties = { whole: { type: Boolean }, signed: { type: Boolean } }
  /** There is nothing after the point. */
  declare whole?: boolean
  /** There are values below zero. */
  declare signed?: boolean

  protected override render() {
    return keys.map(([key, face, name]) => html`<button type="button" data-key=${key} aria-label=${name ?? face}
      ?disabled=${(key === '.' && !!this.whole) || (key === '-' && !this.signed)}
      @click=${() => emit(this, 'pad-key', key)}>${face}</button>`)
  }
}
customElements.define('number-pad', NumberPad)
