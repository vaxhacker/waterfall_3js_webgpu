import { deviceKeys, localPatch, trackName, type TrackId } from '../sim/insert-design'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import {
  clocks, converterKeys, converter, converterPresets, filterPositions, filterTypes, quantizers, type ConverterDesign,
} from '../sim/converter-design'
import { OutputDevice } from './output-device'
import './converter-scope'
import styles from './styles/converter-device.css'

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
    // 20 Hz to 20 kHz spans three decades in 144 steps. Every 48th step multiplies
    // frequency by ten. At lower sample rates the plot ends just below Nyquist.
    const hz = 20 * (top / 20) ** (i / 144)
    // The processor uses tan(π f / sampleRate) for its filter coefficient. Taking
    // the ratio in that same space puts x = 1 at the corner even near Nyquist.
    const x = Math.tan(Math.PI * hz / host) / warp
    const width = x / s.audioConverterResonance
    // The common denominator has real part 1 − x² and imaginary part x/Q. At x = 1
    // it has magnitude 1/Q. With Q = 4, both low and high pass reach 4× (+12.04
    // dB) there. Band pass gives unity and the notch gives zero.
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
  private readonly readAudio = () => this.audio
  static override properties = { ...super.properties, track: {}, live: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare live?: typeof this.settings
  declare track?: TrackId
  private get bus() { return this.track ?? 'Master' }
  private get ports() { return deviceKeys(this.bus) }
  private values() {
    const source = this.live ?? this.settings
    const ports = this.ports
    return Object.fromEntries(converterKeys.map(key => [key, source[ports[key]]])) as ConverterDesign
  }

  private knob(s: ConverterDesign, key: keyof ConverterDesign, label: string, idle = '') {
    const [, , , step, unit] = converter.controls[key]
    const digits = step === 1 ? 0 : 1
    const mapped = this.settings.routes[this.ports[key]] || s[key] !== this.settings[this.ports[key]]
    const note = mapped ? 'Live ' + s[key].toFixed(digits) + ' ' + unit : idle
    return html`<div class="knob" ?data-idle=${!!idle}>
      ${this.dial(this.ports[key], label)}
      <small>${note}</small>
    </div>`
  }

  private summary(s: ConverterDesign) {
    const changes = ['audioConverterClock', 'audioConverterQuantizer', 'audioConverterFilter',
      'audioConverterPosition', 'audioConverterBypass'] as const
    if (!changes.some(key => this.settings.routes[this.ports[key]] || s[key] !== this.settings[this.ports[key]]))
      return 'Fold high notes down or raise Images to keep upper copies.'
    return ['Live', s.audioConverterBypass < 0.5 ? 'On' : 'Off', clocks[Math.round(s.audioConverterClock)],
      quantizers[Math.round(s.audioConverterQuantizer)], filterTypes[Math.round(s.audioConverterFilter)],
      filterPositions[Math.round(s.audioConverterPosition)]].join(' · ')
  }

  protected override render() {
    const s = this.values()
    const host = this.audio?.sampleRate ?? 48000
    const native = s.audioConverterClock >= 0.5 || s.audioConverterRate >= host
    const idle = native ? 'Native clock' : ''
    const continuous = s.audioConverterQuantizer < 0.5 ? 'Quantizer off' : ''
    const flat = s.audioConverterFilter < 0.5 ? 'Filter off' : ''
    return html`
      <device-strip label="Bitcrusher" .subject=${trackName(this.bus) + ' bitcrusher'} .field=${this.ports.audioConverterBypass}
        .hint=${converter.advice.audioConverterBypass}
        .settings=${this.writtenDials} .recipes=${converterPresets.map(item => ({ ...item, patch: localPatch(this.bus, item.patch) }))}>
        <div slot="modulation">${this.routing(this.ports.audioConverterBypass, 'Bitcrusher bypass')}</div>
        <small class="scope">${this.summary(s)}</small>
      </device-strip>
      <section class="chassis" aria-label="Stereo sampler and bitcrusher">
        <header class="badge"><b>BITCRUSHER</b> <span>WF • 16 &nbsp; / &nbsp; DIGITAL SAMPLER</span></header>
        <div class="capture">
          <div class="primary">
            ${this.knob(s, 'audioConverterRate', 'Rate', idle)}
            ${this.indexed(this.ports.audioConverterClock, 'Clock', clocks)}
          </div>
          <converter-scope .track=${this.bus} class="screen" .readAudio=${this.running ? this.readAudio : undefined}
            .enabled=${s.audioConverterBypass < 0.5} .dry=${s.audioConverterMix === 0}
            .rate=${native ? host : s.audioConverterRate} .bits=${Math.round(s.audioConverterBits)}
            .quantizer=${Math.round(s.audioConverterQuantizer)}></converter-scope>
          <div class="primary word">
            ${this.knob(s, 'audioConverterBits', 'Bits', continuous)}
            ${this.indexed(this.ports.audioConverterQuantizer, 'Quantizer', quantizers)}
          </div>
        </div>
        <div class="bank texture">
          ${this.knob(s, 'audioConverterFold', 'Fold', idle)}
          ${this.knob(s, 'audioConverterImages', 'Images', idle)}
          ${this.knob(s, 'audioConverterJitter', 'Jitter', idle)}
          ${this.knob(s, 'audioConverterDither', 'Dither', continuous)}
          ${this.knob(s, 'audioConverterDrive', 'Drive')}
          ${this.knob(s, 'audioConverterTrim', 'Trim')}
          ${this.knob(s, 'audioConverterMix', 'Mix')}
        </div>
        <div class="filter">
          <div class="choices">
            ${this.indexed(this.ports.audioConverterFilter, 'Filter', filterTypes)}
            ${this.indexed(this.ports.audioConverterPosition, 'Position', filterPositions)}
          </div>
          ${guard([s.audioConverterFilter, s.audioConverterPosition, s.audioConverterCutoff, s.audioConverterResonance, host],
            () => response(s, host))}
          <div class="bank tone">
            ${this.knob(s, 'audioConverterCutoff', 'Cutoff', flat)}
            ${this.knob(s, 'audioConverterResonance', 'Resonance', flat)}
          </div>
        </div>
      </section>
    `
  }
}
customElements.define('converter-device', ConverterDevice)
