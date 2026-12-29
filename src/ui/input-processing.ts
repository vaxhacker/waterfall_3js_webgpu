import { html, nothing } from 'lit'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/equalizer'
import '@waterfallsim/studio/ui/mini-device'
import '@waterfallsim/studio/ui/preset-picker'
import dials from './styles/device-dials.css'
import styles from './styles/input-processing.css'

/** The actual analysis graph is fixed in this order. No mixer inserts
 * or playback controls are mounted on the input bus. */
export class InputProcessing extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, version: { type: Number }, base: { attribute: false },
  }
  static override styles = [...super.styles, dials, styles]
  declare chain: Sidechain
  declare version: number
  declare base: Settings

  protected override get writtenDials() { return this.base }
  protected override render() {
    const mode = this.chain?.testing ?? this.chain?.mode
    return html`
      ${mode === 'Water' ? html`<small>Water bypasses both devices. Edits are saved for audio.</small>`
        : mode === 'Mix' ? html`<small>Mixer output uses EQ and skips compression.</small>` : nothing}
      <eq-studio bus="chain" linked compact .authored=${this.base} .settings=${this.settings} .pins=${this.pins}></eq-studio>
      <mini-device position="2" label="Input compressor">
        <device-power slot="power" label="Compressor" accessible="Compress external input" field="chainCompress"
          hint="Compress mic or tab audio. Keep the settings when switched off."
          .enabled=${this.base.chainCompress}
          @power-change=${(event: CustomEvent<boolean>) => this.tune({ chainCompress: event.detail })}></device-power>
        <div slot="presets">
          <preset-picker instant compact subject="Input compressor" .bank=${appBanks.input}
            .settings=${this.base}></preset-picker>
          ${this.pin('chainCompress', 'Compress external input')}
        </div>
        <div class="controls">
          ${this.dial('chainCompThreshold', 'Threshold')}
          ${this.dial('chainCompRatio', 'Ratio')}
          ${this.dial('chainCompTrim', 'Makeup')}
        </div>
        <details>
          <summary>Advanced compressor</summary>
          <div class="controls">
            ${this.dial('chainCompAttack', 'Attack')}
            ${this.dial('chainCompRelease', 'Release')}
            ${this.dial('chainCompKnee', 'Knee')}
          </div>
        </details>
      </mini-device>`
  }
}
customElements.define('input-processing', InputProcessing)
