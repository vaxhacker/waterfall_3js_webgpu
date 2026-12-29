import { html, LitElement } from 'lit'
import { valueScale } from '@waterfallsim/studio/scene/value-scale'
import '@waterfallsim/studio/ui/drawn-slider'
import '@waterfallsim/studio/ui/precise-value'
import { word, wordWidth } from '@waterfallsim/studio/ui/stacks-letters'
import styles from './styles/surge-word.css'

const scale = valueScale(0, 1, .01)
/** Around the letters, in their own units. The sides give 20 of 640 pixels. */
const side = wordWidth / 30, rim = 8
const across = (x: number) => (x * (wordWidth + 2 * side) - side) / wordWidth

/** How many surges come, as the name of the app. The letters are holes in the
 * plate, so whatever is drawn behind them fills them. The setting opens them
 * from the left, and its value hangs from the edge that you drag. */
export class SurgeWord extends LitElement {
  static override styles = styles
  static override properties = { value: { type: Number } }
  declare value: number

  protected override render() {
    const { value } = this, edge = value * wordWidth, text = value.toFixed(2)
    return html`<drawn-slider style="--value:${value}" .param=${'realSurges'} label="Surges" .value=${value} .text=${text} .scale=${scale} .at=${across}>
      <svg viewBox="${-side} ${-rim} ${wordWidth + 2 * side} ${100 + 2 * rim}" aria-hidden="true">
        <clipPath id="closed"><rect x=${edge} y="0" width=${wordWidth} height="100"/></clipPath>
        <rect class="plate" x=${edge} y="0" width=${wordWidth} height="100"/>
        <path class="plate" fill-rule="evenodd" d="M-99-99H999V199H-99Z${word}"/>
        <path class="shut" fill-rule="evenodd" clip-path="url(#closed)" d=${word}/>
      </svg>
      <i></i>
      <p slot="value">Surges <precise-value .param=${'realSurges'} label="Surges" .value=${value} .text=${text}></precise-value></p>
    </drawn-slider>`
  }
}
customElements.define('surge-word', SurgeWord)
