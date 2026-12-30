import { html, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { rotor, rotorPresets, rotorSpeeds, type RotorFrame } from '@waterfallsim/studio/scene/rotor-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/rotor-reservoir'
import style from './styles/rotor-device.css'

class RotorDevice extends MeteredInsert<keyof RotorFrame> {
  static override styles = [...super.styles, style]
  protected readonly design = rotor
  protected get powerKey() { return 'audioRotorBypass' as const }
  protected get unit() { return this.audio?.rotor?.(this.track) }
  protected override get mix() { return this.settings[this.keys.audioRotorMix] }

  constructor() {
    super()
    new VisibleMeter(this, 32, () => {
      if (!this.active) this.indicate()
      return this.active
    }, () => {
      const data = this.sample()
      this.indicate(data?.state === 'active' ? data.values : undefined)
    })
  }

  // Read positions from the two actual motors. Never run a second clock
  // for the animation or update the controls on every audio reading.
  private indicate(values?: Float32Array) {
    const reels = this.renderRoot?.querySelectorAll<HTMLElement>('.bearing')
    reels?.forEach((el, i) => {
      el.style.setProperty('--phase', `${values?.[i] ?? (i ? 2.1 : 0)}rad`)
      const rpm = el.querySelector('output')
      const speed = values?.[2 + i]
      const text = speed === undefined ? '— rpm' : `${Math.round(speed)} rpm`
      if (rpm && rpm.textContent !== text) rpm.textContent = text
    })
  }
  private motor() {
    const key = this.keys.audioRotorSpeed, choice = Math.round(this.writtenDials[key])
    const tip = rotor.advice.audioRotorSpeed
    return html`<div class="motor">
      <div class="speeds" role="group" aria-label="Motor">
        ${rotorSpeeds.map((name, i) => html`<button type="button" aria-pressed=${choice === i}
          data-setting=${choice === i ? key : nothing} data-tip=${tip} aria-description=${tip}
          @click=${() => this.pick('audioRotorSpeed', i)}>${name}</button>`)}
      </div>
      ${this.routing(key, 'Motor')}
    </div>`
  }
  protected override render() {
    const s = this.settings, k = this.keys, base = this.writtenDials
    return html`<section class="chassis" aria-label="ROT0R rotary speaker">
      ${this.strip('ROT0R', rotorPresets)}
      <div class="plate">
        <div class="print">
          ${guard([this.track, this.sliderVisit, s[k.audioRotorSpread], s[k.audioRotorDrift],
            base[k.audioRotorSpread], base[k.audioRotorDrift], base.routes], () => html`
            <rotor-reservoir .track=${this.track} .scene=${this.sliderVisit}
              .settings=${base} .live=${s}></rotor-reservoir>`)}
          <div class="title" aria-hidden="true">ROT0R<span>Stereo rotary speaker</span></div>
        </div>
        <div class="cabinet">
          <div class="reels">
            ${['Horn', 'Drum'].map(name => html`<div class="bearing">
              <span>${name}</span><div class="rim"><div class="wheel"></div></div>
              <output aria-live="off" aria-label=${`${name} speed`}>— rpm</output>
            </div>`)}
          </div>
          <div class="signal" role="status">${this.status || rotorSpeeds[Math.round(s[k.audioRotorSpeed])]}</div>
        </div>
      </div>
      <div class="switches">
        ${this.motor()}${this.latch('audioRotorHold')}${this.knob('audioRotorRamp')}
      </div>
      <div class="console">
        <div class="bank sound">
          ${this.knobs('audioRotorDrive', 'audioRotorDrift', 'audioRotorSpread', 'audioRotorMix')}
        </div>
        <div class="bank speeds-bank" ?data-held=${s[k.audioRotorHold] >= .5}>
          ${this.knobs('audioRotorHornSlow', 'audioRotorHornFast', 'audioRotorDrumSlow', 'audioRotorDrumFast')}
        </div>
      </div>
    </section>`
  }
}
customElements.define('rotor-device', RotorDevice)
