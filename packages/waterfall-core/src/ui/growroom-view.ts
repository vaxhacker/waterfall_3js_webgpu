import { html, LitElement, nothing } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/glass-house'
import '@waterfallsim/studio/ui/hemp-bank'
import '@waterfallsim/studio/ui/potting-bench'
import styles from './styles/growroom-view.css'

/**
 * The planted glasshouse beside the grower's bench. Each part redraws itself
 * only for the settings that it shows. `sample` picks the part that a menu
 * previews.
 */
export class GrowroomView extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    running: { type: Boolean },
    sample: { reflect: true },
  }
  declare settings: Settings
  declare running?: boolean
  declare sample?: 'plant' | 'pattern'

  /** An update is complete when every part of the picture is drawn. */
  protected override async getUpdateComplete() {
    const complete = await super.getUpdateComplete()
    await Promise.all(Array.from(this.renderRoot.querySelectorAll<LitElement>('glass-house,hemp-bank,potting-bench'), part => part.updateComplete))
    return complete
  }
  protected override render() {
    const s = this.settings
    const state = !s.foliage ? 'Vegetation off' : s.plantLayout + ', hemp density ' + s.hemp + '%'
    return html`<div role="img" aria-label=${'Illustrated bank. ' + state + '. On the bench: ' + s.hempForm}>
      <section>
        <glass-house ?lit=${s.foliage}></glass-house>
        <hemp-bank .settings=${s} .running=${this.running}></hemp-bank>
      </section>
      ${this.sample === 'pattern' ? nothing : html`<potting-bench .settings=${s}></potting-bench>`}
    </div>`
  }
}
customElements.define('growroom-view', GrowroomView)
