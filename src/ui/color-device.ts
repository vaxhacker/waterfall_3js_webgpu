import { html, nothing } from 'lit'
import { color, colorFields, colorPower, type ColorEffect, type ColorKey } from '../sim/color-design'
import { InsertDevice } from './insert-device'
import { effectNames } from './rack-add'
import sky from './turbulence.webp'
import style from './styles/color-device.css'

const flightPresets = {
  'Mist approach': { audioFlightPattern: 46811, audioFlightDepth: 65,
    audioFlightDrive: 6, audioFlightCutoff: 4600, audioFlightResonance: 24, audioFlightEcho: 22, audioFlightFeedback: 29 },
  'Wake turbulence': { audioFlightPattern: 21845, audioFlightDepth: 96,
    audioFlightDrive: 14, audioFlightCutoff: 2100, audioFlightResonance: 50, audioFlightEcho: 43, audioFlightFeedback: 48 },
  'Clear air': { audioFlightPattern: 65535, audioFlightDepth: 0,
    audioFlightDrive: 2, audioFlightCutoff: 12500, audioFlightResonance: 8, audioFlightEcho: 12, audioFlightFeedback: 15 },
}

class ColorDevice extends InsertDevice<ColorKey> {
  static override properties = { ...super.properties, effect: {} }
  static override styles = [...super.styles, style]
  declare effect: ColorEffect
  protected readonly design = color
  protected get powerKey() { return colorPower[this.effect] }

  private flight() {
    const pattern = this.keys.audioFlightPattern
    const mask = Math.round((this.base ?? this.settings)[pattern])
    return html`<div class="window"><img src=${sky} alt="A twin-engine plane banks over a waterfall">
      <strong>TURBULENCE</strong><span>WF · 16</span></div>
      <div class="steps" role="group" aria-label="Gate pattern in sixteenth notes" data-setting=${pattern}>
        ${Array.from({ length: 16 }, (_, i) => html`<button type="button"
          aria-label=${'Gate step ' + (i + 1)} aria-pressed=${!!(mask & (1 << i))}
          @click=${() => this.pick('audioFlightPattern', mask ^ (1 << i))}>${i + 1}</button>`)}
      </div>
      <div class="legend"><b>GATE · 1/16</b>${this.routing(pattern, 'Gate pattern')}</div>`
  }

  protected override render() {
    const id = this.effect, ports = this.keys
    const power = this.powerKey
    return html`<section class="panel" data-effect=${id}>
      ${this.strip(effectNames[id], id === 'TURBULENCE' ? flightPresets : undefined)}
      ${id === 'TURBULENCE' ? this.flight() : nothing}
      ${id === 'Spectrum' ? html`<div class="spectrum" aria-label="Delay times from bass to treble">
        ${colorFields.Spectrum.slice(0, 8).map(k => html`<i style=${'height:'+(3+97*this.settings[ports[k]]/1200)+'%'}></i>`)}
      </div>` : nothing}
      <div class="knobs">${colorFields[id].map(k => k === power || k === 'audioFlightPattern'
        ? nothing : this.knob(k))}</div>
      ${id === 'Peak' ? html`<small>Stereo sample peaks · The final output guard stays on.</small>` : nothing}
    </section>`
  }
}
customElements.define('color-device', ColorDevice)
