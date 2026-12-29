import { html, LitElement } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { live } from 'lit/directives/live.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { controlStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/star-rating.css'

/** A name with a row of stars. Knows nothing about what is rated.
 * The star that is already chosen takes the rating away again.
 *
 * @fires rate with the number of stars, 0 for none */
export class StarRating extends LitElement {
  static override styles = [...controlStyles, styles]
  static override properties = { label: {}, hint: {}, value: { type: Number }, most: { type: Number }, disabled: { type: Boolean, reflect: true } }
  declare label: string
  /** What the name means, under the pointer and for screen readers. */
  declare hint: string
  declare value: number
  declare most: number
  declare disabled: boolean

  constructor() {
    super()
    this.label = 'Rating'
    this.hint = ''
    this.value = 0
    this.most = 5
    this.disabled = false
  }
  private choose(stars: number) {
    emit(this, 'rate', stars === this.value ? 0 : stars)
    // The browser has already marked the star that was taken away.
    this.requestUpdate()
  }
  protected override render() {
    const { label, value, most, disabled } = this
    const hint = ifDefined(this.hint || undefined)
    return html`<fieldset ?disabled=${disabled} aria-description=${hint}>
      <legend title=${hint}>${label}</legend>
      <div>${Array.from({ length: most }, (_, i) => i + 1).map(stars => html`<label ?data-on=${stars <= value}>
        <input type="radio" name="stars" aria-label=${stars === 1 ? '1 star' : `${stars} stars`} .checked=${live(stars === value)}
          @click=${() => this.choose(stars)} />${icon('star', 18)}</label>`)}</div>
    </fieldset>`
  }
}
customElements.define('star-rating', StarRating)
