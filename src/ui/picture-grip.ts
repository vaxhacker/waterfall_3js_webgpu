import { html, LitElement, svg } from 'lit'
import { brassDefs, dot, glowDefs, line, times } from '@waterfallsim/studio/ui/brass-art'
import focus from './styles/focus.css'
import styles from './styles/picture-grip.css'

/** A jewelled button over the picture. Its owner captures the pointer
 * on this element so dragging the jewel or the picture uses one pad. */
export class PictureGrip extends LitElement {
  static override properties = {
    label: {}, text: {}, hue: {}, ways: { reflect: true }, asleep: { type: Boolean, reflect: true }, large: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare label: string
  /** The values in hand, for a screen reader. */
  declare text: string
  declare hue: string
  /** `all` moves over the picture, `side` is a smaller one for a width. */
  declare ways: 'all' | 'side'
  declare asleep: boolean
  declare large: boolean

  constructor() {
    super()
    this.label = this.text = ''
    this.hue = '#c294ff'
    this.ways = 'all'
    this.asleep = this.large = false
  }
  override focus() {
    this.renderRoot.querySelector('button')?.focus({ preventScroll: true })
  }
  protected override render() {
    const side = this.ways === 'side', r = side ? 9.6 : this.large ? 15.8 : 12.8
    return html`<button type="button" aria-label=${this.label} aria-describedby="how">
      <svg aria-hidden="true" viewBox="-21 -21 42 42"><defs>${brassDefs}${glowDefs(this.hue)}
        <radialGradient id="enamel" cx=".38" cy=".24" r=".78"><stop stop-color="#fff4eb"/><stop offset=".38" stop-color=${this.hue}/>
          <stop offset=".8" stop-color=${this.hue} stop-opacity=".27"/><stop offset="1" stop-color=${this.hue}/></radialGradient></defs>
        ${dot(0, 0.5, r + 1.5, '#0e0a15d8', '#fce4ba96', 0.7)}${dot(0, 0, r, 'url(#rim)', '#fff2ce', 0.9)}${dot(0, 0, r - 2, '#10091b')}
        ${dot(0, 0, r - 3, side ? 'url(#ivory)' : 'url(#enamel)')}
        ${side ? line('M-5 0H5M-2-3L-5 0l3 3M2-3L5 0 2 3', '#251128', 1.35)
          : svg`<g class="arrows">${times(4, i => line('M0-2.7V-8M-2.7-5.5L0-8l2.7 2.5', '#fff6e6', 1.45, `rotate(${i * 90})`))}</g>`}</svg>
    </button><span id="how" hidden>${this.text} Drag it, or use the arrow keys. Hold Shift to drag finely.</span>`
  }
}
customElements.define('picture-grip', PictureGrip)
