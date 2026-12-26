import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import {
  clocks, converter, converterPresets, filterPositions, filterTypes, quantizers, type ConverterDesign,
} from '../../../simulation/effects/converter/converter-design'
import { OutputDevice } from '../output-device'
import './converter-scope'
import styles from './converter-device.css'

// Magnitude of the same prewarped state variable filter as the processor.
// This plot shows only the resonant filter, independently from resampling.
function response(s: ConverterDesign, host: number) {
  const mode = Math.round(s.audioConverterFilter)
  const edge = Math.min(host * 0.46, s.audioConverterCutoff)
  const warp = Math.tan(Math.PI * edge / host)
  const top = Math.min(20000, host * 0.49)
  const end = 96 * Math.log10(top / 20)
  let curve = ''
  for (let i = 0; i <= 144; i++) {
    const hz = 20 * (top / 20) ** (i / 144)
    const x = Math.tan(Math.PI * hz / host) / warp
    const width = x / s.audioConverterResonance
    const denominator = Math.hypot(1 - x*x, width)
    const numerator = mode === 1 ? 1 : mode === 2 ? x*x : mode === 3 ? width : Math.abs(1 - x*x)
    const db = mode ? 20 * Math.log10(numerator / denominator) : 0
    curve += `${i ? 'L' : 'M'}${(i * end / 144).toFixed(1)} ${Math.min(75, 25 - db * 1.4).toFixed(1)}`
  }
  const caption = !mode ? 'Filter off' : filterTypes[mode] + ' · ' + filterPositions[Math.round(s.audioConverterPosition)]
  return html`<div class="response screen" data-tip="Resonant filter response from 20 Hz to 20 kHz. The upper horizontal line marks unity gain.">
    <div><b>${caption}</b><span>${mode ? Math.round(edge) + ' Hz' : 'Flat'}</span></div>
    <svg viewBox="0 0 288 76" preserveAspectRatio="none" role="img" aria-label=${caption + ' frequency response'}>
      <path class="grid" d="M0 25H288M0 50H288M67 0V76M163 0V76M259 0V76"/>
      <path class="fill" d=${curve + 'V76H0Z'}/>
      <path class="line" d=${curve}/>
    </svg>
    <div class="axis"><span>20</span><span>100</span><span>1k</span><span>10k</span></div>
  </div>`
}

export class ConverterDevice extends OutputDevice {
  static override properties = { ...super.properties, live: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare live?: ConverterDesign

  private knob(key: keyof ConverterDesign, label: string, idle = '') {
    const s = this.live ?? this.settings
    const [, , , step, unit] = converter.controls[key]
    const digits = step === 1 ? 0 : 1
    const mapped = this.settings.routes[key] || s[key] !== this.settings[key]
    const note = mapped ? 'Live ' + s[key].toFixed(digits) + ' ' + unit : idle
    return html`<div class="knob" ?data-idle=${!!idle}>
      ${this.dial(key, label)}
      <small>${note}</small>
    </div>`
  }

  private summary(s: ConverterDesign) {
    const changes = ['audioConverterClock', 'audioConverterQuantizer', 'audioConverterFilter',
      'audioConverterPosition', 'audioConverterBypass'] as const
    if (!changes.some(key => this.settings.routes[key] || s[key] !== this.settings[key]))
      return 'Fold high notes down or raise Images to keep upper copies.'
    return ['Live', s.audioConverterBypass < 0.5 ? 'On' : 'Off', clocks[Math.round(s.audioConverterClock)],
      quantizers[Math.round(s.audioConverterQuantizer)], filterTypes[Math.round(s.audioConverterFilter)],
      filterPositions[Math.round(s.audioConverterPosition)]].join(' · ')
  }

  protected override render() {
    const s = this.live ?? this.settings
    const host = this.audio?.sampleRate ?? 48000
    const native = s.audioConverterClock >= 0.5 || s.audioConverterRate >= host
    const idle = native ? 'Native clock' : ''
    const continuous = s.audioConverterQuantizer < 0.5 ? 'Quantizer off' : ''
    const flat = s.audioConverterFilter < 0.5 ? 'Filter off' : ''
    return html`
      <device-strip label="Converter" subject="Master converter" field="audioConverterBypass"
        .enabled=${this.settings.audioConverterBypass < 0.5} .hint=${converter.advice.audioConverterBypass}
        .settings=${this.settings} .recipes=${converterPresets}
        @power-change=${(event: CustomEvent<boolean>) => this.tune({ audioConverterBypass: +!event.detail })}>
        <div slot="modulation">${this.routing('audioConverterBypass', 'Converter bypass')}</div>
        <small class="scope">${this.summary(s)}</small>
      </device-strip>
      <section class="chassis" aria-label="Master stereo sample rate and bit depth converter">
        <div class="capture">
          <div class="primary">
            ${this.knob('audioConverterRate', 'Rate', idle)}
            ${this.indexed('audioConverterClock', 'Clock', clocks)}
          </div>
          <converter-scope class="screen" .audio=${this.running ? this.audio : undefined}
            .enabled=${s.audioConverterBypass < 0.5} .dry=${s.audioConverterMix === 0}
            .rate=${native ? host : s.audioConverterRate} .bits=${Math.round(s.audioConverterBits)}
            .quantizer=${Math.round(s.audioConverterQuantizer)}></converter-scope>
          <div class="primary word">
            ${this.knob('audioConverterBits', 'Bits', continuous)}
            ${this.indexed('audioConverterQuantizer', 'Quantizer', quantizers)}
          </div>
        </div>
        <div class="bank texture">
          ${this.knob('audioConverterFold', 'Fold', idle)}
          ${this.knob('audioConverterImages', 'Images', idle)}
          ${this.knob('audioConverterJitter', 'Jitter', idle)}
          ${this.knob('audioConverterDither', 'Dither', continuous)}
          ${this.knob('audioConverterDrive', 'Drive')}
          ${this.knob('audioConverterTrim', 'Trim')}
          ${this.knob('audioConverterMix', 'Mix')}
        </div>
        <div class="filter">
          <div class="choices">
            ${this.indexed('audioConverterFilter', 'Filter', filterTypes)}
            ${this.indexed('audioConverterPosition', 'Position', filterPositions)}
          </div>
          ${guard([s.audioConverterFilter, s.audioConverterPosition, s.audioConverterCutoff, s.audioConverterResonance, host],
            () => response(s, host))}
          <div class="bank tone">
            ${this.knob('audioConverterCutoff', 'Cutoff', flat)}
            ${this.knob('audioConverterResonance', 'Resonance', flat)}
          </div>
        </div>
      </section>
    `
  }
}
customElements.define('converter-device', ConverterDevice)
