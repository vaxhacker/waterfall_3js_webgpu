import { deviceKeys, localPatch, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { html } from 'lit'
import {
  converterBanks,
  clocks, converterKeys, converter, converterPresets, quantizers, type ConverterDesign,
} from '@waterfallsim/studio/scene/converter-design'
import { OutputDevice } from '@waterfallsim/studio/ui/output-device'
import '@waterfallsim/studio/ui/converter-scope'
import { valveBank, valveModels } from '@waterfallsim/studio/ui/valve-bank'
import column from './styles/column-face.css'
import chassis from './styles/valve-bank.css'
import styles from './styles/converter-device.css'

export class ConverterDevice extends OutputDevice {
  private readonly readAudio = () => this.audio
  private readonly readValves = () => (this.bus === 'Master' ? this.audio?.converter : this.audio?.insert(this.bus)?.converter)?.valves
  static override properties = { ...super.properties, track: {}, live: { attribute: false } }
  static override styles = [...super.styles, styles, chassis, column]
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
    const changes = ['audioConverterBank', 'audioConverterValve', 'audioConverterSockets', 'audioConverterClock', 'audioConverterQuantizer', 'audioConverterBypass'] as const
    if (!changes.some(key => this.settings.routes[this.ports[key]] || s[key] !== this.settings[this.ports[key]]))
      return s.audioConverterBank < .5 ? 'Switch Range to Wide for independent capture and playback filters.'
        : 'Open Deviation to fold high notes down. Raise Images to keep upper copies.'
    return ['Live', s.audioConverterBypass < 0.5 ? 'On' : 'Off', clocks[Math.round(s.audioConverterClock)],
      converterBanks[Math.round(s.audioConverterBank)], valveModels[Math.round(s.audioConverterValve)],
      quantizers[Math.round(s.audioConverterQuantizer)]].join(' · ')
  }

  protected override render() {
    const s = this.values()
    const host = this.audio?.sampleRate ?? 48000
    const wide = s.audioConverterBank >= .5
    const target = wide ? s.audioConverterWideHz : s.audioConverterRate
    const native = s.audioConverterClock >= 0.5 || target >= host
    const pre = s.audioConverterCapture >= .5 && s.audioConverterFold < 100
    const post = s.audioConverterRestore >= .5 && s.audioConverterImages < 100
    const upper = .5 * Math.min(host, s.audioConverterWideHz)
    const capture = Math.min(host * .47, upper * (1 + s.audioConverterDeviation / 100))
    const playback = Math.min(host * .47, upper + (host / 2 - upper) * s.audioConverterImages / 100)
    const stop = (f: number) => 100 * Math.log(f / 2) / Math.log(host / 4)
    const state = !wide ? 'Wide idle' : native ? 'Native' : ''
    const valve = s.audioConverterValve, where = Math.round(s.audioConverterSockets)
    const socket = (label: string, active: boolean) => ({ label, model: active ? valve : 0, drive: s.audioConverterGrid })
    const idle = native ? 'Native clock' : ''
    const continuous = s.audioConverterQuantizer < 0.5 ? 'Quantizer off' : ''
    return html`
      <device-strip label="Bitcrusher" .subject=${trackName(this.bus) + ' bitcrusher'} .field=${this.ports.audioConverterBypass}
        .hint=${converter.advice.audioConverterBypass}
        .settings=${this.writtenDials} .recipes=${converterPresets.map(item => ({ ...item, patch: localPatch(this.bus, item.patch) }))}>
        <div slot="modulation">${this.routing(this.ports.audioConverterBypass, 'Bitcrusher bypass')}</div>
      </device-strip>
      <section class="chassis" aria-label="Stereo sampler and bitcrusher">
        <header class="badge"><b>BITCRUSHER</b><i></i><span>WF 16 &nbsp; / &nbsp; VALVE SAMPLER</span></header>
        <div class="sampler stack-choices">
          ${this.indexed(this.ports.audioConverterMachine, 'Sampler')}
          ${this.indexed(this.ports.audioConverterReplay, 'Interpolation')}
          ${this.slider(this.ports.audioConverterPitch, 'Playback pitch')}
        </div>
        <div class="capture stack-choices">
          <div class="primary">
            ${wide ? this.knob(s, 'audioConverterWideHz', 'Wide Hz', idle) : this.knob(s, 'audioConverterRate', 'Rate', idle)}
            ${this.indexed(this.ports.audioConverterClock, 'Clock')}
          </div>
          <converter-scope .track=${this.bus} class="screen" .readAudio=${this.running ? this.readAudio : undefined}
            .enabled=${s.audioConverterBypass < 0.5} .dry=${s.audioConverterMix === 0}
            .rate=${native ? host : target} .bits=${Math.round(s.audioConverterBits)}
            .quantizer=${Math.round(s.audioConverterQuantizer)}></converter-scope>
          <div class="primary word">
            ${this.knob(s, 'audioConverterBits', 'Bits', continuous)}
            ${this.indexed(this.ports.audioConverterQuantizer, 'Quantizer')}
          </div>
        </div>
        <div class="bank texture dial-bank">
          ${this.knob(s, 'audioConverterFold', 'Fold', idle || (wide && s.audioConverterCapture < .5 ? 'Capture off' : ''))}
          ${this.knob(s, 'audioConverterImages', 'Images', idle || (wide && s.audioConverterRestore < .5 ? 'Playback off' : ''))}
          ${this.knob(s, 'audioConverterJitter', 'Jitter', idle)}
          ${this.knob(s, 'audioConverterDither', 'Dither', continuous)}
          ${this.knob(s, 'audioConverterDrive', 'Drive')}
          ${this.knob(s, 'audioConverterTrim', 'Trim')}
          ${this.knob(s, 'audioConverterMix', 'Mix')}
        </div>
        <div class="lattice stack-choices">
          <div class="clock-rail">
            <small class="scope face-note">${this.summary(s)}</small>
            ${this.indexed(this.ports.audioConverterBank, 'Range')}
            ${this.indexed(this.ports.audioConverterNoise, 'Dither shape')}
          </div>
          <div class="clock-face">
            <div class="bands screen" ?data-idle=${!!state} data-tip="Wide filter edges on a logarithmic scale. The white mark is half the Wide clock. The amber and green bars show capture and playback bandwidth.">
              <div>${state || 'Wide'} <span>${Math.round(upper)} Hz · ½ rate</span></div>
              <div class="bandwidth" style=${'--marker:' + stop(upper) + '%'}>
                <i style=${'width:' + (pre ? stop(capture) : 100) + '%'}></i>
                <i style=${'width:' + (post ? stop(playback) : 100) + '%'}></i>
              </div>
              <div><b>${pre ? Math.round(capture) + ' Hz' : 'Open'}</b><span>${post ? Math.round(playback) + ' Hz' : 'Open'}</span></div>
            </div>
            <div class="switches">
              ${this.indexed(this.ports.audioConverterCapture, 'Capture')}
              ${this.indexed(this.ports.audioConverterRestore, 'Playback')}
            </div>
          </div>
          <div class="bank trims dial-bank">
            ${wide ? this.knob(s, 'audioConverterRate', 'Rate', 'Original') : this.knob(s, 'audioConverterWideHz', 'Wide Hz', state)}
            ${this.knob(s, 'audioConverterDeviation', 'Deviation', state || (pre ? '' : 'Open'))}
            ${this.knob(s, 'audioConverterBoost', 'Boost')}
            ${this.knob(s, 'audioConverterProtect', 'Protect')}
          </div>
        </div>
        ${valveBank([socket('REC', where !== 1), socket('PLAY', where !== 0)],
          s.audioConverterCathode, s.audioConverterSag,
          this.running && s.audioConverterBypass < .5 && s.audioConverterMix ? this.readValves : undefined,
          this.indexed(this.ports.audioConverterValve, 'Valve'),
          this.indexed(this.ports.audioConverterSockets, 'Sockets'),
          this.dial(this.ports.audioConverterGrid, 'Grid'),
          this.dial(this.ports.audioConverterCathode, 'Cathode'),
          this.dial(this.ports.audioConverterSag, 'Sag'))}
      </section>
    `
  }
}
customElements.define('converter-device', ConverterDevice)
