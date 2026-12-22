import { html, LitElement } from 'lit'
import { Density } from './hardware/density'
import { drawTape } from './hardware/tape'
import styles from './styles/tape-label.css'

/** A name in marker on a strip of masking tape. The same seed always tears
 * the tape and forms the letters the same way. It is a picture, so keep a
 * real label beside it. */
export class TapeLabel extends LitElement {
  static override styles = styles
  static override properties = { text: {}, seed: {}, plain: { state: true } }
  declare text: string
  declare seed?: string | undefined
  /** The name when the hand has no letters for it. */
  declare private plain?: string
  private readonly density = new Density(this)
  private drawn = ''

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
  }
  protected override updated() {
    const { text, density: { now } } = this, seed = this.seed ?? text
    const key = [text, seed, now].join('/')
    if (key === this.drawn) return
    this.drawn = key
    this.plain = drawTape(this.renderRoot.querySelector('canvas')!, text, seed, now) ? '' : text
  }
  protected override render() {
    return html`<canvas></canvas><span>${this.plain}</span>`
  }
}
customElements.define('tape-label', TapeLabel)
