import { html, LitElement, nothing } from 'lit'
import type { LabelStyle } from '../sim/macro-look'
import { makeStrip } from './lettering/strips'
import styles from './styles/label-strip.css'

/** A name written on tape, a plate or the panel itself. It is only the
 * picture of a label. The control beside it keeps the readable one. */
export class LabelStrip extends LitElement {
  static override styles = styles
  static override properties = {
    kind: { reflect: true },
    text: {},
    seed: {},
    roll: {},
    tone: { type: Number },
    room: { type: Number },
  }
  declare kind: LabelStyle
  declare text: string
  /** Fixes the tear, the angle and the hand. */
  declare seed?: string
  /** Shared by the strips of one panel, which come off the same roll. */
  declare roll?: string
  declare tone?: number
  /** The widest the strip may be, in pixels. A long name is squeezed, then
   * split over two lines, before it is written smaller. */
  declare room?: number

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
  }
  protected override render() {
    const { kind, text, seed = text, roll = '', tone = 0, room = 120 } = this
    if (kind === 'Plain' || !text) return nothing
    const { width, height, tilt, art } = makeStrip(kind, { text, seed, roll, tone, room })
    return html`<svg viewBox=${`0 0 ${width.toFixed(2)} ${height}`} width=${width.toFixed(2)} height=${height}
      style=${`--tilt:${tilt.toFixed(2)}deg`}>${art}</svg>`
  }
}
customElements.define('label-strip', LabelStrip)
