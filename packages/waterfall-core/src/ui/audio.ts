import { html } from 'lit'
import { type Settings } from '@waterfallsim/studio/scene/settings'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { SceneSlot } from '@waterfallsim/studio/scene/crossfader'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { instrumentOn } from '@waterfallsim/studio/ui/instrument-catalog'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import styles from './styles/audio.css'
import '@waterfallsim/studio/ui/instrument-view'

/** Render only the sound generator on the selected channel. Processor
 * parameters, returns and routing never belong to a source editor. */
export class SoundStudio extends SettingsPanel {
  static override properties = {
    deck: { attribute: false },
    base:{attribute:false}, scene:{attribute:false}, track:{}, enabled:{type:Boolean}, paused:{type:Boolean},
    audio:{attribute:false}, watchVideo:{attribute:false}, rig:{attribute:false},
  }
  declare deck?: SceneSlot
  static override styles=[...super.styles,styles]
  declare scene?: object
  declare base?:Settings
  declare track:Bus
  declare enabled:boolean
  declare paused:boolean
  declare audio?:FallsAudio
  /** The live scene, for a face with a window on it. */
  declare watchVideo?:VideoFeed
  declare rig?:CameraRig

  protected override render(){
    const id=this.track, s=this.settings
    const app = instrumentOn(id)
    return html`<instrument-view .deck=${this.deck} .owner=${this.scene} id=${app} .app=${app} .base=${this.base} .audio=${this.audio}
      .settings=${s} .playing=${!this.paused} .audible=${this.enabled}
      .watchVideo=${this.watchVideo} .rig=${this.rig}></instrument-view>`
  }
}
customElements.define('sound-studio',SoundStudio)
