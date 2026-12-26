import { html, LitElement } from 'lit'
import type { Settings } from '../../../simulation/settings/settings'
import './flower-study'
import './grow-lamp'
import './grower-tag'
import './hash-jar'
import './hemp-sack'
import './hemp-sign'
import './stencil-crate'
import styles from './potting-bench.css'

/** The grower's corner: one plant under the lamp, and the brand's goods around it. */
export class PottingBench extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false } }
  declare settings: Settings

  protected override async getUpdateComplete() {
    const complete = await super.getUpdateComplete()
    await this.renderRoot.querySelector<LitElement>('flower-study')?.updateComplete
    return complete
  }
  protected override render() {
    return html`<div class="wall">
      <hemp-sign></hemp-sign>
      <div class="shelf"><hash-jar></hash-jar><hemp-sack></hemp-sack></div>
      <stencil-crate></stencil-crate>
      <grow-lamp></grow-lamp>
      <flower-study .settings=${this.settings}></flower-study>
      <grower-tag .name=${this.settings.hempForm}></grower-tag>
    </div>`
  }
}
customElements.define('potting-bench', PottingBench)
