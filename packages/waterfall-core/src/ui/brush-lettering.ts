import { html, LitElement, svg } from 'lit'
import { letterText, space } from '@waterfallsim/studio/ui/brush-letters'
import styles from './styles/brush-lettering.css'

/** A few words in inked brush capitals, as large as they fit, with no balloon
 * or box. They are also there as text, for a search and for screen readers. */
export class BrushLettering extends LitElement {
  static override properties = { text: {} }
  static override styles = styles
  declare text: string

  constructor() {
    super()
    this.text = ''
  }
  protected override render() {
    const drawn = letterText(this.text).map(({ letter, outline, place }) =>
      svg`<path class=${'!?'.includes(letter) ? 'mark' : ''} d=${outline} transform=${place}></path>`)
    return html`<span>${this.text}</span><svg viewBox="-6 -8 ${space.width + 12} ${space.height + 18}" aria-hidden="true">
      <g class="shadow">${drawn}</g><g class="ink">${drawn}</g><g class="color">${drawn}</g></svg>`
  }
}
customElements.define('brush-lettering', BrushLettering)
