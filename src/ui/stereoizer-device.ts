import { html } from 'lit'
import { stereoizer } from '@waterfallsim/studio/scene/stereoizer-design'
import { OutputDevice } from '@waterfallsim/studio/ui/output-device'
import '@waterfallsim/studio/ui/stereo-image-meter'
import column from './styles/column-face.css'
import styles from './styles/stereoizer-device.css'

export class StereoizerDevice extends OutputDevice {
  static override styles = [...super.styles, styles, column]
  protected override render() {
    return html`
      <section class="chassis" aria-label="Master Stereoizer">
        <header>
          ${this.bypassSwitch('audioImageBypass', 'Stereoizer', stereoizer.advice.audioImageBypass)}
          <small>Before limiter</small>
        </header>
        <stereo-image-meter class="screen"
          .read=${this.running ? this.audio?.readImage : undefined}></stereo-image-meter>
        <div class="controls">
          <div class="bank dial-bank">
            ${this.dial('audioImageWidth', 'Width')}
            ${this.dial('audioImageCreate', 'Create')}
            ${this.dial('audioImageTrim', 'Trim')}
          </div>
          <small class="face-note">0% mono · 100% original Side · 200% double Side</small>
          <small class="face-note">Create spreads mono sources. Trim peaks before limiting.</small>
        </div>
      </section>
    `
  }
}
customElements.define('stereoizer-device', StereoizerDevice)
