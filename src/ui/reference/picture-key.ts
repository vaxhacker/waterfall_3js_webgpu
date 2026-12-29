import { html, LitElement } from 'lit'
import focus from '../styles/focus.css'
import styles from '../styles/picture-key.css'
import type { Ink } from '@waterfallsim/studio/ui/reference/brush'

/** A large raised key with a painted picture, a title and a line under it.
 * The picture is painted once for each size. */
export class PictureKey extends LitElement {
  static override styles = [focus, styles]
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = { label: {}, note: {}, hint: {}, paint: { attribute: false }, tall: { type: Boolean, reflect: true } }
  declare label: string
  declare note: string
  declare hint: string
  declare paint: (ink: Ink, width: number, height: number) => void
  /** Picture above the words instead of beside them. */
  declare tall: boolean
  private readonly resize = new ResizeObserver(() => this.draw())

  constructor() {
    super()
    this.label = this.note = this.hint = ''
    this.paint = () => {}
    this.tall = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas')!
    const { clientWidth: width, clientHeight: height } = canvas
    const density = Math.min(2, devicePixelRatio)
    const [w, h] = [Math.round(width * density), Math.round(height * density)]
    if (!w || !h || (canvas.width === w && canvas.height === h)) return
    canvas.width = w
    canvas.height = h
    const ink = canvas.getContext('2d')
    if (!ink) return
    ink.scale(density, density)
    this.paint(ink, width, height)
  }
  protected override render() {
    return html`<button type="button" data-tip=${this.hint}>
      <canvas aria-hidden="true"></canvas>
      <span><b>${this.label}</b>${this.note ? html`<small>${this.note}</small>` : ''}</span>
    </button>`
  }
}
customElements.define('picture-key', PictureKey)
