import { html, LitElement } from 'lit'
import { pointingArm } from './foreman-arm'
import { foreman, type Pose } from './foreman-art'
import styles from './styles/clip-art-foreman.css'
import ink from './styles/ink.css'

/** A regional manager on a site visit, in the manner of nineties office clip
 * art. He points at something on his right, and all that moves for it is that
 * arm. The tip of his pointer is over the left end of his picture. Decorative:
 * say in text what he points at. */
export class ClipArtForeman extends LitElement {
  static override properties = { pose: {}, aim: { type: Number } }
  static override styles = [ink, styles]
  declare pose: Pose
  /** How high above his feet he points, in pixels of his full size of 208. He
   * lowers the pointer when there is nothing to point at. */
  declare aim: number | undefined

  constructor() {
    super()
    this.pose = 'grinning'
  }
  protected override render() {
    const [under, over] = foreman(this.pose)
    return html`<svg viewBox="96 0 208 212" aria-hidden="true">${under}<g class="arm">${pointingArm(this.aim)}</g>${over}</svg>`
  }
}
customElements.define('clip-art-foreman', ClipArtForeman)
