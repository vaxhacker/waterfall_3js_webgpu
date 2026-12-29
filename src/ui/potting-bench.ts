import { html, LitElement } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/flower-study'
import '@waterfallsim/studio/ui/grow-lamp'
import '@waterfallsim/studio/ui/grower-tag'
import '@waterfallsim/studio/ui/hash-jar'
import '@waterfallsim/studio/ui/hemp-sack'
import '@waterfallsim/studio/ui/hemp-sign'
import '@waterfallsim/studio/ui/stencil-crate'
import styles from './styles/potting-bench.css'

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
