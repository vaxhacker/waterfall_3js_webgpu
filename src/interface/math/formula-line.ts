import { html } from 'lit'

// Single letters are quantities and lean. Words and functions stay upright.
const quantity = /(?<![\p{L}\d])(\p{L}(?:′|\u0305)?)(?!\p{L})/u

/** Set a written formula the way a book would. The text stays the same. */
export function formulaLine(text: string) {
  return html`${text.split(new RegExp(quantity, 'gu')).map((part, i) => (i % 2 ? html`<i>${part}</i>` : part))}`
}
