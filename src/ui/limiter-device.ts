import { html, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { brand } from '@waterfallsim/studio/app/brand'
import { peakCurve } from '@waterfallsim/studio/audio/peak-limiter'
import { limiter, limiterFactors, limiterOptions, limiterPresets, type LimiterDesign } from '@waterfallsim/studio/scene/limiter-design'
import { limiterAhead, limiterKeys } from '@waterfallsim/studio/scene/limiter-processor'
import { OutputDevice } from '@waterfallsim/studio/ui/output-device'
import { responseChoices } from '@waterfallsim/studio/ui/response-plot'
import '@waterfallsim/studio/ui/device-badge'
import '@waterfallsim/studio/ui/device-snapshots'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/limiter-gauge'
import hardware from './styles/rack-hardware.css'
import styles from './styles/limiter-device.css'

// Compare the same gain dip and recovery on one time axis. Studio
// shows separate traces for the two channels of a one-sided hit.
const algorithms = responseChoices([
  ['M4 7H13L18 31H23Q37 12 68 8', 'M4 7H68'],
  ['M4 7H13L18 31H23Q32 8 68 7', 'M4 7H13L18 31H23Q41 22 68 17'],
  ['M4 7H13L18 31H23C27 10 40 15 68 8', 'M4 7H68'],
  ['M4 7H13Q16 7 18 31H23Q25 7 36 7H68', 'M4 11H68'],
])
const transients = responseChoices([
  ['M4 31H18L28 14H44L54 31H68', 'M18 31L36 2L54 31'],
  ['M4 31H18L28 18Q36 10 44 18L54 31H68', 'M18 31L36 2L54 31'],
  ['M4 31H12C23 31 23 14 36 14S49 31 60 31H68', 'M18 31L36 2L54 31'],
])
const envelopes = responseChoices([
  ['M4 31H16Q21 8 38 8H68', 'M4 31H16V8H68'],
  ['M4 31H16C33 31 25 8 52 8H68', 'M4 31H16V8H68'],
])

const character = [
  'Fixed recovery after every peak.',
  'Slower recovery through sustained peaks.',
  'Fast recovery from deep cuts, gentle near unity.',
]

const detection = { labels: ['Sample', '2× TP', '4× TP', '8× TP'] }
const peakMeter = { labels: ['Follow', 'Sample', '2× TP', '4× TP', '8× TP'] }

export class LimiterDevice extends OutputDevice {
  static override styles = [...super.styles, hardware, styles]
  private readonly curve = peakCurve()

  private studioControls() {
    // Open on a saved mode change only. Live modulation must never collapse
    // a control the user is editing or change the scroll position.
    const studio = Math.round(this.writtenDials.audioLimiterAlgorithm) === 3
    return html`<details class="studio" ?open=${studio}>
      <summary>Studio dynamics <span>Leveler · stereo link · transient shaping</span></summary>
      ${studio ? nothing : html`<div class="enable">
        <span>These controls shape the Studio algorithm.</span>
        <button @click=${() => this.tune({ audioLimiterAlgorithm: 3 })}>Use Studio</button>
      </div>`}
      <div class="program">
        <div class="bank">
          ${this.dial('audioLimiterLevel', 'Leveler')}
          ${this.dial('audioLimiterAttack', 'Attack')}
          ${this.dial('audioLimiterRecovery', 'Recovery')}
          ${this.dial('audioLimiterLink', 'Link')}
          ${this.dial('audioLimiterEnhance', 'Enhance')}
          ${this.dial('audioLimiterMasking', 'Masking')}
        </div>
        <div class="modes">
          ${this.indexed('audioLimiterOrder', 'Envelope', undefined, envelopes)}
          ${this.indexed('audioLimiterTransient', 'Transient', undefined, transients)}
          ${this.indexed('audioLimiterSafe', 'Voicing')}
        </div>
      </div>
      <small>Leveler at 0 dB is off. Link couples the main stage. Each side catches its own short peaks.</small>
    </details>`
  }

  private monitoring() {
    return html`<details class="monitor">
      <summary>Output &amp; meters</summary>
      <div class="output">
        <div class="bank">
          ${this.dial('audioLimiterTrim', 'Trim')}
          ${this.dial('audioLimiterRecon', 'Peak meter', peakMeter)}
        </div>
        ${this.toggle('Match drive', 'audioLimiterAuto')}
        ${this.toggle('Pre-gain input', 'audioLimiterInput')}
      </div>
    </details>`
  }

  // The diagram follows modulation and stays readable when stopped.
  private response(rate: number) {
    const s = this.settings
    const mode = Math.round(s.audioLimiterAlgorithm)
    const factor = limiterFactors[Math.round(s.audioLimiterOversample)] ?? 1
    const knee = s.audioLimiterKnee
    const ahead = Math.round(limiterAhead * rate)
    this.curve.configure(knee, factor, mode === 3 ? ahead - Math.floor(ahead / 4) : ahead, mode === 3)
    const reserve = Number(this.curve.reserveDb.toFixed(2))
    const timing = `${limiterAhead * 1000} ms lookahead`
    const name = limiterOptions.audioLimiterAlgorithm[mode]
    const detector = factor === 1 ? 'Sample' : factor + '× TP'
    const studio = mode === 3
    const first = Math.floor(ahead / 4)
    const hint = studio
      ? `${first} frames for transient control and ${ahead - first} for peak correction at ${rate} Hz. ${reserve} dB reserve.`
      : 'Output versus driven input around the ceiling. The diagonal is unity. ' +
        (reserve ? 'The detector reserves ' + reserve + ' dB between measured peaks.' : 'Sample peak uses the full ceiling.')
    // Studio has two independent catches, so show routing there instead of a static transfer function.
    const description = studio
      ? `${Math.round(s.audioLimiterLink)}% link · ${limiterOptions.audioLimiterTransient[Math.round(s.audioLimiterTransient)]}`
      : character[mode]
    return html`<div class="response" data-tip=${hint}>
      <response-plot .label=${hint}
        .grid=${studio ? 'M7 15H83M7 75H83M7 45H83' : 'M9 9H81V81H9ZM9 27H81M9 63H81M27 9V81M63 9V81'}
        .reference=${studio ? 'M20 12V78M55 12V78' : 'M9 81L81 9M45 9V81M9 45H81'}
        .curve=${studio
          ? 'M6 33H21Q28 33 28 43V47Q28 57 21 57H6M28 45H50Q58 45 58 38V33Q58 25 66 25H84M50 45Q58 45 58 52V57Q58 65 66 65H84'
          : this.transfer()}></response-plot>
      <div class="behavior">
        <strong>${name} · ${detector}</strong>
        <span>${description}</span>
        <small>${timing}</small>
      </div>
    </div>`
  }

  // ±9 dB around the selected ceiling, with a unity reference.
  private transfer() {
    let path = ''
    for (let i = -18; i <= 18; i++) {
      const input = 10 ** (i / 40)
      const out = 20 * Math.log10(input * this.curve.gain(input, 1))
      path += (i === -18 ? 'M' : 'L') + (45 + i * 2) + ' ' + (45 - out * 4).toFixed(2)
    }
    return path
  }

  protected override render() {
    const s = this.settings
    const on = s.audioLimiterBypass < 0.5
    const rate = this.audio?.sampleRate ?? 48000
    const recon = Math.round(s.audioLimiterRecon)
    const factor = limiterFactors[recon ? recon - 1 : Math.round(s.audioLimiterOversample)] ?? 1
    return html`
      <section class="chassis" aria-label=${this.localDials ? "Haptics stereo limiter" : "Master stereo limiter"}>
        <div class="face">
          <div class="power">
            <device-badge aria-hidden="true" .maker=${brand.wordmark} label="Limiter"></device-badge>
            <div class="switches">
              ${this.bypassSwitch('audioLimiterBypass', 'Limiter', this.localDials ? "Bypass the Haptics limiter." : limiter.advice.audioLimiterBypass)}
              <small ?hidden=${this.localDials} class="guard" data-tip="Playback and broadcast keep the output guard during bypass. WAV and MP3 exports take the signal before the guard.">
                Output guard on
              </small>
            </div>
          </div>
          <limiter-gauge class="screen" .enabled=${on} .audio=${this.running ? this.audio : undefined}
            .studio=${Math.round(s.audioLimiterAlgorithm) === 3} .pre=${s.audioLimiterInput >= .5}
            .factor=${factor} .ceiling=${s.audioLimiterCeiling}></limiter-gauge>
          <div class="controls">
            <div class="bank">
              ${this.dial('audioLimiterGain', 'Input gain')}
              ${this.dial('audioLimiterCeiling', 'Ceiling')}
              ${this.dial('audioLimiterRelease', 'Release')}
            </div>
            <preset-picker instant compact subject="Master limiter"
              .settings=${this.base ?? s} .recipes=${limiterPresets}></preset-picker>
            <device-snapshots label="Limiter" .keys=${limiterKeys} .values=${this.writtenDials}
              @recall=${(event: CustomEvent<LimiterDesign>) => this.tune(event.detail)}></device-snapshots>
          </div>
          <div class="dynamics">
            <div class="modes">
              ${this.indexed('audioLimiterAlgorithm', 'Algorithm', undefined, algorithms)}
            </div>
            ${guard([s.audioLimiterAlgorithm, s.audioLimiterOversample, s.audioLimiterKnee,
              s.audioLimiterLink, s.audioLimiterTransient, rate], () => this.response(rate))}
            <div class="bank shape">
              ${this.dial('audioLimiterOversample', 'Peak detection', detection)}
              ${this.dial('audioLimiterHold', 'Hold')}
              ${this.dial('audioLimiterKnee', 'Knee')}
            </div>
          </div>
          <div class="extensions">
            ${this.studioControls()}
            ${this.monitoring()}
          </div>
        </div>
      </section>
    `
  }
}
customElements.define('limiter-device', LimiterDevice)
