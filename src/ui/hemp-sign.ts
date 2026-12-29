import { html, LitElement, svg } from 'lit'
import { letterWidth, signLetters } from '@waterfallsim/studio/ui/sign-letters'
import '@waterfallsim/studio/ui/hemp-mark'
import styles from './styles/hemp-sign.css'

/** A painted board for the brand. `line` is the second row of capitals. */
export class HempSign extends LitElement {
  static override styles = styles
  static override properties = { line: {} }
  declare line: string
  constructor() {
    super()
    this.line = 'HEMP & HASH'
  }

  protected override render() {
    // Both rows are cut to one width, like a sign painter would lay them out.
    const wide = 200, top = 'WATERFALL CO.', small = 100 * wide / letterWidth(top, 100), big = 100 * wide / letterWidth(this.line, 100)
    const high = small + big + 9
    const rows = (shift: number) => svg`${signLetters(top, wide / 2 + shift, shift, small)}${signLetters(this.line, wide / 2 + shift, small + 9 + shift, big)}`
    return html`<div role="img" aria-label=${'Waterfall Co. ' + this.line.toLowerCase().replace(/\b[a-z]/g, x => x.toUpperCase())}>
      <hemp-mark></hemp-mark>
      <svg viewBox=${`0 0 ${wide + 2} ${high + 2}`} aria-hidden="true">
        <g fill="#04191b">${rows(1.5)}</g>
        <g class="paint">${rows(0)}</g>
      </svg>
    </div>`
  }
}
customElements.define('hemp-sign', HempSign)
