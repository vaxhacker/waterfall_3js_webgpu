import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { copyParkedLevels, sourcePower } from '@waterfallsim/studio/scene/arrival'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { noiseColors, noiseTargets } from '@waterfallsim/studio/scene/noise-machine-design'
import { noiseStrip } from '@waterfallsim/studio/scene/strip-catalog'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/stereo-meter'
import styles from './styles/noise-machine-studio.css'

// The marks show the spectral slope of each color.
const marks = noiseColors.map((name, color) => {
  // Rolling surf is a modulated sound. Show two swells instead of a steady slope.
  if (name === 'Ocean') return 'M2 18Q8 4 14 14T26 18Q32 4 38 14T50 18'
  return Array.from({ length: 13 }, (_, i) => {
    const height = (19 + 2 * Math.sin(i * 2)) * Math.exp(-color * i * .075)
    return `M${2 + 4 * i} 24v-${height}`
  }).join('')
})

export class NoiseMachineStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = { meterLevels: { attribute: false } }
  declare meterLevels?: MeterReader

  protected override updated(changes: PropertyValues<this>) {
    if (!changes.has('scene')) copyParkedLevels(this.base ? changes.get('base') : changes.get('settings'), this.own, this.scene)
  }

  private power(event: CustomEvent<boolean>) {
    this.tune(sourcePower(this.own, noiseStrip, event.detail, this.scene))
  }

  private trace(id: 'A' | 'B') {
    const s = this.settings
    const triangle = Math.round(s[`audioNoiseMachine${id}Shape`])
    const depth = s[`audioNoiseMachine${id}Depth`] / 100
    // Both scopes cover the same interval, two periods of the faster LFO.
    const rate = s[`audioNoiseMachine${id}Rate`]
    const span = 2 / Math.max(s.audioNoiseMachineARate, s.audioNoiseMachineBRate)
    const curve = Array.from({ length: 81 }, (_, i) => {
      const sine = Math.sin(2 * Math.PI * rate * span * i / 80)
      const value = triangle ? Math.asin(sine) * 2 / Math.PI : sine
      return `${i ? 'L' : 'M'}${i * 3} ${(-18 * value).toFixed(2)}`
    }).join('')
    const seconds = Number((1 / rate).toFixed(2))
    const target = noiseTargets[Math.round(s[`audioNoiseMachine${id}Target`])]
    return html`<div class="scope" data-tip=${`Both previews show ${Number(span.toFixed(2))} seconds. The dotted line shows full depth.`}>
      <svg viewBox="0 0 240 44" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 22H240M60 0V44M120 0V44M180 0V44" opacity=".24"/>
        <path d=${curve} transform="translate(0 22)" stroke-dasharray="2 3" opacity=".5"/>
        <path d=${curve} transform=${`translate(0 22) scale(1 ${depth})`} stroke-width="2" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="legend"><span>${depth ? `→ ${target}` : 'Off'}</span><span>${seconds} s / cycle</span></div>
    </div>`
  }

  private modulator(id: 'A' | 'B') {
    const name = `LFO ${id}`
    return html`<section class="lfo" aria-label=${name}>
      <div class="caption">${name}<span>Free-running</span></div>
      ${this.trace(id)}
      <div class="dials">
        ${this.dial(`audioNoiseMachine${id}Rate`, 'Rate')}
        ${this.dial(`audioNoiseMachine${id}Depth`, 'Depth')}
      </div>
      <div class="choices">
        ${this.indexed(`audioNoiseMachine${id}Shape`, 'Shape')}
        ${this.indexed(`audioNoiseMachine${id}Target`, 'Target')}
      </div>
    </section>`
  }

  protected override render() {
    const s = this.settings
    const color = Math.round(s.audioNoiseMachineColor)
    const saved = Math.round(this.own.audioNoiseMachineColor)
    // A moving color can leave Ocean during a keyboard edit. Keep the period
    // available for the next wave while the automation keeps playing.
    const waves = saved === 3 || color === 3 || this.modulated('audioNoiseMachineColor')
    const status = channelStatus(s, this.running, 'NoiseMachine', s.audioNoiseMachine ? '' : 'Generator off', 'Noise Machine', this.outputs)
    return html`<div class="case">
      <header>
        <h2>${appTitles.noisemachine}</h2>
        <preset-picker .scene=${this.scene} instant compact subject="Noise" .bank=${appBanks.noisemachine} .settings=${this.own}></preset-picker>
        <device-power label="Noise" .enabled=${this.own.audioNoiseMachine > 0} @power-change=${this.power}></device-power>
      </header>
      <section class="generator" aria-label="Noise generator">
        <div class="caption">Noise color ${this.routing('audioNoiseMachineColor')}</div>
        <div class="colors" data-setting="audioNoiseMachineColor" role="group" aria-label="Noise color" data-tip="Change the noise color without changing level, tone or modulation.">
          ${noiseColors.map((name, i) => html`<button type="button"
            aria-label=${name} aria-description=${'Use ' + name.toLowerCase() + ' noise without changing the level, tone or modulation.'}
            aria-pressed=${saved === i} ?data-live=${i === color}
            @click=${() => this.editOwn({ audioNoiseMachineColor: i })}>
            <svg viewBox="0 0 52 28" aria-hidden="true"><path d=${marks[i]}/></svg>${name}
          </button>`)}
        </div>
        <div class="dials">
          ${this.dial('audioNoiseMachine', 'Noise level')}
          ${this.dial('audioNoiseMachineTone', 'Tone')}
        </div>
        ${this.slider('audioNoiseMachinePeriod', 'Wave period', undefined, false, waves ? undefined : 'Choose Ocean to set the time between waves.')}
      </section>
      ${this.modulator('A')}
      ${this.modulator('B')}
      <footer>
        ${channelIndicator(s, 'NoiseMachine', status)}
        <div class="peaks">Dry
          <stereo-meter graduated bus="NoiseMachine" label="Noise Machine dry"
            .reader=${this.running ? this.meterLevels : undefined}></stereo-meter>
        </div>
      </footer>
    </div>`
  }
}
customElements.define('noise-machine-studio', NoiseMachineStudio)
