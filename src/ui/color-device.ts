import { html, nothing } from 'lit'
import { color, colorFields, colorPower, type ColorEffect } from '../sim/color-design'
import { deviceKeys, localPatch, type TrackId } from '../sim/insert-design'
import { OutputDevice } from './output-device'
import { effectNames } from './rack-add'
import sky from './turbulence.webp'
import style from './styles/color-device.css'

class ColorDevice extends OutputDevice {
  static override properties = { ...super.properties, track: {}, effect: {} }
  static override styles = [...super.styles, style]
  declare track: TrackId
  declare effect: ColorEffect

  private flight() {
    const pattern = deviceKeys(this.track).audioFlightPattern
    const mask = Math.round((this.base ?? this.settings)[pattern])
    return html`<div class="window"><img src=${sky} alt="A twin-engine plane banks over a waterfall">
      <strong>TURBULENCE</strong><span>WF · 16</span></div>
      <div class="steps" role="group" aria-label="Gate pattern in sixteenth notes" data-setting=${pattern}>
        ${Array.from({ length: 16 }, (_, i) => html`<button type="button"
          aria-label=${'Gate step ' + (i + 1)} aria-pressed=${!!(mask & (1 << i))}
          @click=${() => this.tune({ [pattern]: mask ^ (1 << i) })}>${i + 1}</button>`)}
      </div>
      <div class="legend"><b>GATE · 1/16</b>${this.routing(pattern, 'Gate pattern')}</div>`
  }

  protected override render() {
    const id = this.effect, ports = deviceKeys(this.track)
    const power = colorPower[id], field = ports[power]
    const presets = id === 'TURBULENCE' ? {
      'Mist approach': localPatch(this.track, { audioFlightPattern: 46811, audioFlightDepth: 65,
        audioFlightDrive: 6, audioFlightCutoff: 4600, audioFlightResonance: 24, audioFlightEcho: 22, audioFlightFeedback: 29 }),
      'Wake turbulence': localPatch(this.track, { audioFlightPattern: 21845, audioFlightDepth: 96,
        audioFlightDrive: 14, audioFlightCutoff: 2100, audioFlightResonance: 50, audioFlightEcho: 43, audioFlightFeedback: 48 }),
      'Clear air': localPatch(this.track, { audioFlightPattern: 65535, audioFlightDepth: 0,
        audioFlightDrive: 2, audioFlightCutoff: 12500, audioFlightResonance: 8, audioFlightEcho: 12, audioFlightFeedback: 15 }),
    } : undefined
    return html`<section class="panel" data-effect=${id}>
      <device-strip .label=${effectNames[id]} .field=${field} .settings=${this.base ?? this.settings}
        .recipes=${presets} .enabled=${this.settings[field] < .5} .hint=${color.advice[power]}
        @power-change=${(e: CustomEvent<boolean>) => this.tune({ [field]: +!e.detail })}>
        <div slot="modulation">${this.routing(field, effectNames[id] + ' bypass')}</div>
      </device-strip>
      ${id === 'TURBULENCE' ? this.flight() : nothing}
      ${id === 'Spectrum' ? html`<div class="spectrum" aria-label="Delay times from bass to treble">
        ${colorFields.Spectrum.slice(0, 8).map(k => html`<i style=${'height:'+(3+97*this.settings[ports[k]]/1200)+'%'}></i>`)}
      </div>` : nothing}
      <div class="knobs">${colorFields[id].map(k => k === power || k === 'audioFlightPattern'
        ? nothing : this.dial(ports[k], color.controls[k][0]))}</div>
      ${id === 'Peak' ? html`<small>Stereo sample peaks · The final output guard stays on.</small>` : nothing}
    </section>`
  }
}
customElements.define('color-device', ColorDevice)
