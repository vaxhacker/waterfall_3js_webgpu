import { html } from 'lit'
import { limiter, limiterPresets } from '../sim/limiter-design'
import { OutputDevice } from './output-device'
import './device-power'
import './preset-picker'
import './limiter-gauge'
import styles from './styles/limiter-device.css'

const stamp = html`<div class="seal" aria-hidden="true">
  <b>Cascade</b>
  <svg viewBox="0 0 100 67">
    <path d="M9 61L44 6H59L24 61ZM35 61L64 15L72 27L50 61ZM61 61L77 36L93 61Z"/>
    <path d="M6 34H29M54 34H94" stroke="currentColor" stroke-width="3"/>
  </svg>
  <b>Limiter</b>
</div>`

export class LimiterDevice extends OutputDevice {
  static override styles = [...super.styles, styles]
  protected override render() {
    const s = this.settings
    const on = s.audioLimiterBypass < 0.5
    return html`
      <section class="chassis" aria-label="Master stereo limiter">
        <div class="face">
          <div class="power">
            ${stamp}
            <div class="switches">
              <device-power label="Limiter" field="audioLimiterBypass"
                .enabled=${on} .hint=${limiter.advice.audioLimiterBypass}
                @power-change=${(e: CustomEvent<boolean>) => this.tune({ audioLimiterBypass: +!e.detail })}>
              </device-power>
              ${this.routing('audioLimiterBypass', 'Limiter bypass')}
              <small class="guard" data-tip="The fixed output guard protects playback and capture even when the limiter is bypassed.">
                Output guard on
              </small>
            </div>
          </div>
          <limiter-gauge class="screen" .enabled=${on} .audio=${this.running ? this.audio : undefined}
            .ceiling=${s.audioLimiterCeiling}></limiter-gauge>
          <div class="controls">
            <div class="bank">
              ${this.dial('audioLimiterGain', 'Input gain')}
              ${this.dial('audioLimiterCeiling', 'Ceiling')}
              ${this.dial('audioLimiterRelease', 'Release')}
            </div>
            <preset-picker instant compact subject="Master limiter"
              .settings=${this.base ?? s} .recipes=${limiterPresets}></preset-picker>
          </div>
        </div>
      </section>
    `
  }
}
customElements.define('limiter-device', LimiterDevice)
