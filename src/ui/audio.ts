import { html, nothing } from 'lit'
import type { Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import type { Bus } from '../sim/mixer'
import { instrumentOn } from './instrument-catalog'
import { SettingsPanel } from './fields'
import styles from './styles/audio.css'
import './instrument-view'

/** Render only the sound generator on the selected channel. Processor
 * parameters, returns and routing never belong to a source editor. */
class SoundStudio extends SettingsPanel {
  static override properties = {
    base:{attribute:false}, track:{}, enabled:{type:Boolean}, paused:{type:Boolean},
    audio:{attribute:false}
  }
  static override styles=[...super.styles,styles]
  declare base?:Settings
  declare track:Bus|'Master'
  declare enabled:boolean
  declare paused:boolean
  declare audio?:FallsAudio

  protected override render(){
    const id=this.track, s=this.settings
    if(id==='Master')return html`<section class="master">
      <h3>Clock &amp; tuning</h3>
      ${this.sliders('audioTempo','audioSwing','audioRoot')}
      <h3>Shared sound</h3>
      ${this.sliders('audioResponse','audioDrive','audioCutoff','audioEcho','audioOrbit')}
    </section>`
    const app=instrumentOn(id)
    return app ? html`<instrument-view .app=${app} .base=${this.base} .audio=${this.audio} .settings=${s}
      .playing=${!this.paused} .audible=${this.enabled}></instrument-view>` : nothing
  }
}
customElements.define('sound-studio',SoundStudio)
