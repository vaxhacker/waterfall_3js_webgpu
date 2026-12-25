import { html } from 'lit'
import { controls, type Parameter, type Settings } from '../../simulation/settings/settings'
import type { CameraRig } from '../../simulation/camera/camera'
import type { FallsAudio } from '../../simulation/sound/sound'
import type { VideoFeed } from '../../renderer/windows/video-monitor'
import type { Bus } from '../../simulation/sound/mixer/mixer'
import { instrumentOn } from '../apps/instrument-catalog'
import { SettingsPanel } from '../settings/fields'
import styles from './audio.css'
import '../apps/instrument-view'

const shared: Parameter[] = ['audioResponse', 'audioDrive', 'audioCutoff', 'audioEcho', 'audioOrbit']

/** Render only the sound generator on the selected channel. Processor
 * parameters, returns and routing never belong to a source editor. */
export class SoundStudio extends SettingsPanel {
  static override properties = {
    base:{attribute:false}, track:{}, enabled:{type:Boolean}, paused:{type:Boolean},
    audio:{attribute:false}, watchVideo:{attribute:false}, rig:{attribute:false},
  }
  static override styles=[...super.styles,styles]
  declare base?:Settings
  declare track:Bus|'Master'
  declare enabled:boolean
  declare paused:boolean
  declare audio?:FallsAudio
  /** The live scene, for a face with a window on it. */
  declare watchVideo?:VideoFeed
  declare rig?:CameraRig

  protected override render(){
    const id=this.track, s=this.settings
    if(id==='Master') return html`<section class="master" aria-label="Master sound">
      <div class="controls"><div class="shared">
        <h4>Shared sound</h4>
        ${shared.map(key => this.dial(key, controls[key][0]))}
      </div></div>
    </section>`
    const app = instrumentOn(id)
    return html`<instrument-view id=${app} .app=${app} .base=${this.base} .audio=${this.audio}
      .settings=${s} .playing=${!this.paused} .audible=${this.enabled}
      .watchVideo=${this.watchVideo} .rig=${this.rig}></instrument-view>`
  }
}
customElements.define('sound-studio',SoundStudio)
