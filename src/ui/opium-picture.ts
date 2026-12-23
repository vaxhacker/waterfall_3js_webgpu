import { html, LitElement } from 'lit'
import type { CameraRig } from '../sim/camera'
import type { VideoFeed } from '../gpu/video-monitor'
import { fitCrop, inPicture, pictureAspect, wholeScene } from '../sim/scene-crop'
import { emit } from './events'
import { foundation } from './foundation'
import './poppy-glass'
import './scene-glass'
import styles from './styles/opium-picture.css'

/** One flower of the bank, close by, with the running scene behind it. A
 * scene without poppies shows its bare banks and offers to plant them. */
export class OpiumPicture extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { watchVideo: { attribute: false }, rig: { attribute: false }, planted: { type: Boolean } }
  declare watchVideo?: VideoFeed | undefined
  declare rig?: CameraRig | undefined
  declare planted: boolean

  private readonly banks = (shape: number) => {
    const camera = this.rig?.camera
    if (!camera) return wholeScene
    const bank = inPicture(camera, 0, .9, 2.5)
    return fitCrop(pictureAspect(camera), shape, .5, bank && bank.y > 0 && bank.y < 1 ? bank.y : .6)
  }
  protected override render() {
    if (this.planted) return html`<poppy-glass .watchVideo=${this.watchVideo} label="A poppy on the bank, live"></poppy-glass>`
    return html`<scene-glass .watchVideo=${this.watchVideo} .cut=${this.banks} label="The banks of the scene, live"></scene-glass>
      <button class="plant" @click=${() => emit(this, 'plant', undefined)}>Plant poppies</button>`
  }
}
customElements.define('opium-picture', OpiumPicture)
