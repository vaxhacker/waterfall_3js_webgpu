import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, svg } from 'lit'
import styles from './styles/suno-mark.css'

/** One solar mark for the directory, the floating caption and the faceplate. */
class SunoMark extends LitElement {
  static override styles = styles

  protected override render() {
    const title = appTitles.suno
    // The illustration replaces the solar disc and waves at the end of the name.
    if (!title.endsWith('O)))')) return html`<span>${title}</span>`
    return html`<span role="img" aria-label=${title}>${title.slice(0, -4)}
      <svg viewBox="0 0 110 80" aria-hidden="true">
        <g transform="translate(38 40)">
          <g fill="#ef6226">
            ${Array.from(
              { length: 14 },
              (_, i) => svg`<path transform=${'rotate(' + ((i * 360) / 14) + ')'}
              d="M-6-24Q-3-31 0-37Q4-31 6-24Z"/>`,
            )}
          </g>
          <circle r="26" fill="#ffbd37" stroke="#ef6226" stroke-width="2"/>
          <path d="M-17-13Q-11-20-4-20" stroke="#fff2ad" stroke-width="3" stroke-linecap="round" fill="none"/>
          <g fill="#311b23">
            <ellipse rx="3.8" ry="5" cx="-9" cy="-2"/>
            <ellipse rx="3.8" ry="5" cx="9" cy="-2"/>
            <circle r="1.2" fill="#fff" cx="-9.6" cy="-3.5"/>
            <circle r="1.2" fill="#fff" cx="8.4" cy="-3.5"/>
            <path d="M-7 5Q0 8 7 5Q6 14 0 14T-7 5"/>
            <path d="M-4 10Q0 7 4 10Q0 15-4 10" fill="#ff8770"/>
          </g>
          <g fill="#fb7740">
            <ellipse rx="4.3" ry="2.9" cx="-14" cy="5"/>
            <ellipse rx="4.3" ry="2.9" cx="14" cy="5"/>
          </g>
          <g class="echo" stroke-width="7" stroke-linecap="round" fill="none">
            <path d="M37-19Q52 0 37 19" stroke="#e95127"/>
            <path d="M46-25Q66 0 46 25" stroke="#b4332d"/>
            <path d="M55-31Q80 0 55 31" stroke="currentColor"/>
          </g>
        </g>
      </svg>
    </span>`
  }
}

customElements.define('suno-mark', SunoMark)
