import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import type { Bus } from '../sim/mixer'
import { instruments, instrumentsOn, instrumentFor, type InstrumentId } from './instrument-catalog'
import { SettingsPanel, type Field } from './fields'
import styles from './styles/audio.css'
import './instrument-view'

const shared: Parameter[] = ['audioResponse', 'audioDrive', 'audioCutoff', 'audioEcho', 'audioOrbit']

/** Render only the sound generator on the selected channel. Processor
 * parameters, returns and routing never belong to a source editor. */
export class SoundStudio extends SettingsPanel {
  static override properties = {
    base:{attribute:false}, track:{}, enabled:{type:Boolean}, paused:{type:Boolean},
    audio:{attribute:false}, selected:{state:true}
  }
  static override styles=[...super.styles,styles]
  declare base?:Settings
  declare track:Bus|'Master'
  declare enabled:boolean
  declare paused:boolean
  declare audio?:FallsAudio
  declare private selected?: InstrumentId

  inspect(field: Field) {
    const app = instrumentFor(field)
    if (app && this.track !== 'Master' && instrumentsOn(this.track).includes(app)) this.selected = app
  }

  protected override render(){
    const id=this.track, s=this.settings
    if(id==='Master') return html`<section class="master" aria-label="Master sound">
      <div class="controls"><div class="shared">
        <h4>Shared sound</h4>
        ${shared.map(key => this.dial(key, controls[key][0]))}
      </div></div>
    </section>`
    const apps = instrumentsOn(id)
    // Keep each source mounted, including its transport and authored
    // settings. Only the selected source needs each modulation sample.
    const editor = (app: InstrumentId, hidden = false) =>
      guard([app, hidden, this.audio, this.enabled, this.paused, this.base, hidden ? this.base ?? s : s], () =>
        html`<instrument-view id=${app} ?hidden=${hidden} .app=${app} .base=${this.base}
          .audio=${this.audio} .settings=${s} .playing=${!this.paused} .audible=${this.enabled}></instrument-view>`)
    if (apps.length === 1) return editor(apps[0]!)
    const selected = this.selected && apps.includes(this.selected) ? this.selected : apps[0]
    return html`<div class="sources" role="group" aria-label=${id + ' instruments'}>
      ${apps.map(app => html`<button type="button" aria-pressed=${selected === app} aria-controls=${app}
        @click=${() => this.selected = app}>${instruments[app].title}</button>`)}
    </div>
    ${apps.map(app => editor(app, app !== selected))}`
  }
}
customElements.define('sound-studio',SoundStudio)
