import { html, LitElement, svg } from 'lit'
import styles from './styles/playtest-star.css'

/** A folded gold star, independent of the medal's locked state. */
class PlaytestStar extends LitElement {
  static override styles = styles
  protected override render() {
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
