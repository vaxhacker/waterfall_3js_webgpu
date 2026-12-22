import { html, LitElement } from 'lit'
import { foreman, type Pose } from './foreman-art'
import styles from './styles/clip-art-foreman.css'

/** A regional manager on a site visit, in the manner of nineties office clip
 * art. He holds a pointer up and to the left. Its tip is at 1% across and 32%
 * down, whatever he is doing. Decorative: say in text what he points at. */
export class ClipArtForeman extends LitElement {
  static override properties = { pose: {} }
  static override styles = styles
  declare pose: Pose

  constructor() {
    super()
    this.pose = 'grinning'
  }
  protected override render() {
    return html`<svg viewBox="96 0 208 212" aria-hidden="true">${foreman(this.pose)}</svg>`
  }
}
customElements.define('clip-art-foreman', ClipArtForeman)
