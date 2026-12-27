import { html, LitElement, svg } from 'lit'
import styles from './styles/playtest-star.css'

/** A folded gold star, independent of the medal's locked state. */
class PlaytestStar extends LitElement {
  static override properties = { complete: { type: Boolean } }
  declare complete: boolean
  static override styles = styles
  protected override render() {
    if (this.complete) return html`<svg class="check" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="#198049" stroke="#f5fff5" stroke-width="2"/>
      <path d="m8 16 5 5 11-11" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/>
    </svg>`
    return html`<svg viewBox="0 0 32 32" aria-hidden="true">
      <path fill="#ffce35" d="M16 1.5 20.1 10.34 29.79 11.52 22.66 18.16 24.52 27.73 16 23 7.48 27.73 9.34 18.16 2.21 11.52 11.9 10.34Z"/>
      ${[0, 72, 144, 216, 288].map(angle => svg`
        <g transform=${`rotate(${angle} 16 16)`}>
          <path fill="#fff3a0" d="M16 1.5V16L11.9 10.34Z"/>
          <path fill="#efa017" d="M16 1.5V16L20.1 10.34Z"/>
          <path fill="none" stroke="#895008" stroke-width="1.8" stroke-linejoin="round" d="M11.9 10.34 16 1.5 20.1 10.34"/>
        </g>`)}
    </svg>`
  }
}
customElements.define('playtest-star', PlaytestStar)
