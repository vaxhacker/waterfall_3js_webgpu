import { html, LitElement } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/poppy-glass'
import styles from './styles/opium-picture.css'

/** The poppies that the settings grow, as an example on their own. It never
 * shows the scene. A scene without poppies gets the button that plants them. */
export class OpiumPicture extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { watchVideo: { attribute: false }, planted: { type: Boolean } }
  declare watchVideo?: VideoFeed | undefined
  declare planted: boolean

  protected override render() {
    return html`<poppy-glass .watchVideo=${this.watchVideo} label="An example of the poppies"></poppy-glass>
      ${this.planted ? '' : html`<button class="plant" @click=${() => emit(this, 'plant', undefined)}>Plant poppies</button>`}`
  }
}
customElements.define('opium-picture', OpiumPicture)
