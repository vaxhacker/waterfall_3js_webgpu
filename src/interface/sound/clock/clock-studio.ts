import { html } from 'lit'
import { controls, type Parameter } from '../../../simulation/settings/settings'
import type { FallsAudio } from '../../../simulation/sound/sound'
import { pitchName } from '../../../simulation/instruments/sankyoku/sankyoku-rhythm'
import { SettingsPanel } from '../../settings/fields'
import { insignia } from './clock-orbit'
import { nixies, tubeParts } from './clock-tubes'
import styles from '../audio.css'

const time: Parameter[] = ['audioTempo', 'audioSwing', 'audioRoot']

class ClockStudio extends SettingsPanel {
  static override properties = {
    enabled:{type:Boolean}, paused:{type:Boolean}, audio:{attribute:false},
  }
  static override styles=[...super.styles,styles]
  declare enabled:boolean
  declare paused:boolean
  declare audio?:FallsAudio
  protected override render() {
    const s = this.settings
    return html`<section class="master" aria-label="Clock &amp; tuning">
      <div class="console">
        <div class="plate">
          ${insignia}
          <b lang="ru" aria-hidden="true">Орбита</b>
          <h3>Clock &amp; tuning</h3>
        </div>
        <div class="instruments">
          ${tubeParts}
          ${nixies(s.audioTempo, 'BPM', `${Math.round(60000 / s.audioTempo)} ms`)}
          ${nixies(s.audioSwing, 'Swing %')}
          ${nixies(s.audioRoot, 'Hz', pitchName(s.audioRoot))}
        </div>
        <clock-orbit .readStep=${this.enabled ? this.audio?.readStep : undefined} .paused=${this.paused}></clock-orbit>
      </div>
      <div class="controls">
        <div class="time">
          <h4>Reference</h4>
          ${time.map(key => this.dial(key, controls[key][0]))}
        </div>
      </div>
    </section>`
  }
}
customElements.define('clock-studio',ClockStudio)
