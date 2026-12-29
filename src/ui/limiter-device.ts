import { html } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { limiter, limiterPresets } from '@waterfallsim/studio/scene/limiter-design'
import { OutputDevice } from '@waterfallsim/studio/ui/output-device'
import { effectPower } from '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/limiter-gauge'
import styles from './styles/limiter-device.css'

const stamp = html`<div class="seal" aria-hidden="true">
  <b>${brand.wordmark}</b>
  <svg viewBox="0 0 100 67">
    <path d="M4 5H28C69 5 42 51 76 51H60C38 51 52 13 26 13H4ZM4 18H26C45 18 36 52 52 52H38C26 52 39 26 24 26H4Z"/>
    <circle cx="72" cy="18" r="13"/>
    <path d="M26 57H96M8 57H20M18 63H60M67 63H78" stroke="currentColor" stroke-width="3"/>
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
              ${effectPower({
                settings: this.writtenDials, field: 'audioLimiterBypass', label: 'Limiter', hint: limiter.advice.audioLimiterBypass,
              })}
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
