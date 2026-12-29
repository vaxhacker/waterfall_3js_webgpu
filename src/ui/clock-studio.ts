import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html } from 'lit'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { inMood, moodOf } from '@waterfallsim/studio/scene/mood-design'
import { pitchName } from '@waterfallsim/studio/scene/sankyoku-rhythm'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { insignia } from '@waterfallsim/studio/ui/clock-orbit'
import { nixies, tubeParts } from '@waterfallsim/studio/ui/clock-tubes'
import styles from './styles/audio.css'

const time: Parameter[] = ['audioTempo', 'audioSwing', 'audioRoot']

class ClockStudio extends SettingsPanel {
  static override properties = {
    base:{attribute:false}, enabled:{type:Boolean}, paused:{type:Boolean}, audio:{attribute:false},
  }
  static override styles=[...super.styles,styles]
  declare base?: Settings
  protected override get writtenDials() { return this.base ?? this.settings }
  declare enabled:boolean
  declare paused:boolean
  declare audio?:Pick<FallsAudio, 'readStep'>
  protected override render() {
    const s = this.settings
    const heard = inMood(s)
    return html`<section class="master" aria-label="Clock &amp; tuning">
      <div class="console">
        <div class="plate">
          ${insignia}
          <b lang="ru" aria-hidden="true">${appTitles.orbita}</b>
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
          <h4>Reference${heard.audioRoot === s.audioRoot ? '' : html`
            <output aria-label="Effective root">${moodOf(s)?.name} root · ${pitchName(heard.audioRoot)} · ${+heard.audioRoot.toFixed(2)} Hz</output>
          `}</h4>
          ${time.map(key => this.dial(key, controls[key][0]))}
        </div>
      </div>
    </section>`
  }
}
customElements.define('clock-studio',ClockStudio)
