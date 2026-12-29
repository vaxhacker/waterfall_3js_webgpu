import { html, nothing } from 'lit'
import { color, colorFields, colorPower, type ColorEffect, type ColorKey } from '@waterfallsim/studio/scene/color-catalog'
import { flightPresets } from '@waterfallsim/studio/scene/flight-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import { keyed } from 'lit/directives/keyed.js'
import type { FlightLevels } from '@waterfallsim/studio/ui/flight-levels'
import '@waterfallsim/studio/ui/flight-levels'
import '@waterfallsim/studio/ui/flight-radar'
import chassis from './styles/valve-bank.css'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import sky from './turbulence.webp'
import style from './styles/color-device.css'

class ColorDevice extends MeteredInsert<ColorKey> {
  static override properties = { ...super.properties, effect: {} }
  static override styles = [...super.styles, style, chassis]
  declare effect: ColorEffect
  protected readonly design = color
  protected get powerKey() { return colorPower[this.effect] }

  protected get unit() { return this.effect === 'TURBULENCE' ? this.audio?.flight?.(this.track) : undefined }
  protected override get mix() { return this.effect === 'TURBULENCE' ? this.settings[this.keys.audioFlightMix] : 100 }
  private readonly light = (step: number) => {
    this.renderRoot.querySelector<FlightLevels>('flight-levels')?.light(step)
  }

  private flight() {
    const keys = this.keys, s = this.settings
    const studio = s[keys.audioFlightBank] >= .5
    const time = (key: 'audioFlightLeft' | 'audioFlightRight') => {
      return this.beatStrip(keys[key], color.controls[key][0], s,
        studio ? undefined : 'Switch to Studio to use independent echo times.')
    }
    const a = s[keys.audioFlightValve], drive = s[keys.audioFlightGrid]
    return html`<div class="cockpit">
        <div class="window"><img src=${sky} alt="A twin-engine plane banks over a waterfall">
          <strong>TURBULENCE</strong><span>WF · 16</span></div>
        <flight-radar .settings=${this.writtenDials} .live=${this.settings} .track=${this.track}
          .sample=${this.sample} .active=${this.active} .indicate=${this.light} .status=${this.status}></flight-radar>
      </div>
      <div class="guide" ?data-studio=${studio}>
        ${this.indexed(keys.audioFlightBank, color.controls.audioFlightBank[0])}
        <span>${studio ? 'Drag the plane for cutoff and echo. Set each open step with its fader.'
          : 'Switch to Studio for step levels, color, movement, twin echoes and valves.'}</span>
      </div>
      ${keyed(this.track, html`<flight-levels .track=${this.track} .scene=${this.sliderVisit} .pins=${this.pins}
        .settings=${this.settings} .base=${this.writtenDials}></flight-levels>`)}
      <div class="knobs primary">${this.knobs('audioFlightDrive', 'audioFlightCutoff', 'audioFlightResonance',
        'audioFlightDepth', 'audioFlightEcho', 'audioFlightFeedback', 'audioFlightMix')}</div>
      <div class="trail-bank">
        ${this.latch('audioFlightTrails')}
        <span>${studio ? 'Studio uses the two beat times below.' :
          s[keys.audioFlightTrails] >= .5 ? 'Original · Stereo repeats' : 'Original · Dotted eighth'}</span>
        ${this.knobs('audioFlightTrailTime', 'audioFlightTrailWidth')}
      </div>
      <div class="engine" ?data-idle=${!studio}>
        <div class="label">${studio ? 'Studio' : 'Studio idle'} · Parallel color</div>
        <div class="knobs">${this.knobs('audioFlightLow', 'audioFlightHigh', 'audioFlightFold',
          'audioFlightExcite', 'audioFlightCrush', 'audioFlightBass', 'audioFlightPress')}</div>
        <div class="label">Motion</div>
        <div class="knobs">${this.knobs('audioFlightAttack', 'audioFlightRelease', 'audioFlightShuffle',
          'audioFlightPan', 'audioFlightSweep', 'audioFlightFollow', 'audioFlightFlange')}</div>
        <div class="timing">
          ${time('audioFlightLeft')}
          ${time('audioFlightRight')}
          ${this.knob('audioFlightTone')}
        </div>
        ${valveBank([{ label: 'PRE', model: studio ? a : 0, drive }], s[keys.audioFlightCathode], s[keys.audioFlightSag], this.valveReader,
          this.indexed(keys.audioFlightValve, color.controls.audioFlightValve[0]), ...this.knobs('audioFlightGrid', 'audioFlightCathode', 'audioFlightSag'))}
      </div>`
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
      ${id === 'TURBULENCE' ? nothing : html`<div class="knobs">${colorFields[id].map(k => k === power
        ? nothing : this.knob(k))}</div>`}
      ${id === 'Peak' ? html`<small>Stereo sample peaks · The final output guard stays on.</small>` : nothing}
    </section>`
  }
}
customElements.define('color-device', ColorDevice)
