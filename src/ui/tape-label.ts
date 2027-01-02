import { html, LitElement, type PropertyValues } from 'lit'
import { Density } from '@waterfallsim/studio/ui/hardware/density'
import { drawTape, pieces } from '@waterfallsim/studio/ui/hardware/tape'
import styles from './styles/tape-label.css'

/** A name in marker on masking tape, on two strips when it is long. The same
 * seed always tears the tape and forms the letters the same way. It is a
 * picture, so keep a real label beside it. A `scale` above 1 is for a wide
 * roll, such as on the front of a rack unit. */
export class TapeLabel extends LitElement {
  static override styles = styles
  static override properties = { text: {}, seed: {}, scale: { type: Number }, typed: { state: true } }
  declare text: string
  declare seed?: string | undefined
  declare scale?: number | undefined
  /** Which strips are set in type, because the hand has no letters for them. */
  declare private typed?: readonly boolean[]
  private names: readonly string[] = []
  private readonly density = new Density(this)
  private drawn = ''

  override connectedCallback() {
    super.connectedCallback()
    this.setAttribute('aria-hidden', 'true')
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('text')) this.names = pieces(this.text)
    if (changed.has('scale')) this.style.setProperty('--tape-scale', String(this.scale ?? 1))
  }
  protected override updated() {
    const { text } = this, seed = this.seed ?? text
    const now = this.density.now * (this.scale ?? 1)
    const key = [text, seed, now].join('/')
    if (key === this.drawn) return
    this.drawn = key
    const strips = this.renderRoot.querySelectorAll('canvas')
    this.typed = this.names.map((name, i) => !drawTape(strips[i]!, name, i ? `${seed}/${i}` : seed, now))
  }
  protected override render() {
    return this.names.map((name, i) => html`<div><canvas></canvas><span>${this.typed?.[i] ? name : ''}</span></div>`)
  }
}
customElements.define('tape-label', TapeLabel)
