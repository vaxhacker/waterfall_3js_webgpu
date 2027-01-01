import { html, LitElement } from 'lit'
import { surgeKinds, type SurgeKind } from '@waterfallsim/studio/scene/surge-kinds'
import pictures from './samples/surges.webp'
import styles from './styles/kind-picture.css'

/** One picture for each kind, in their order, all in one file. The command
 * that makes them is in tests/surge-samples.mjs. */
const width = 256, height = 232

/** One kind of surge as a button: a picture of the falls with it, printed in
 * ink. The chosen one, and the one under the pointer, are in full colour. */
export class KindPicture extends LitElement {
  static override styles = styles
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static override properties = { kind: {}, chosen: { type: Boolean, reflect: true } }
  declare kind: SurgeKind
  declare chosen: boolean

  protected override render() {
    const { kind, chosen } = this
    return html`<button type="button" role="radio" aria-label=${kind} aria-checked=${chosen} tabindex=${chosen ? 0 : -1} ?data-entry=${chosen}>
      <svg viewBox="0 ${height * surgeKinds.indexOf(kind)} ${width} ${height}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <image href=${pictures} width=${width} height=${height * surgeKinds.length}></image>
      </svg>
      <b>${kind}</b>
    </button>`
  }
}
customElements.define('kind-picture', KindPicture)
