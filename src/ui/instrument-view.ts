import { html, literal } from 'lit/static-html.js'
import type { PropertyDeclarations } from 'lit'
import type { Settings } from '../sim/settings'
import type { VideoFeed } from '../gpu/video-monitor'
import type { SkyFeed } from '../gpu/sky-monitor'
import type { FallsAudio } from '../sim/sound'
import { SettingsPanel } from './fields'
import { PinController } from './pins'
import { instruments, type InstrumentId, type InstrumentSpec } from './instrument-catalog'
import './droplets'
import './orrery'
import './interface-studio'
import './break-editor'
import './rhythm'
import './skybox'
import './saver-studio'
import './hall-studio'
import './resort-studio'
import './darkroom-studio'
import './bash'
import './metal-studio'
import './drone-studio'
import './choir-studio'
import './bells-studio'
import './falls-studio'
import './fire-studio'
import './aviary'
import './mushikago'
import './field-recorder'
import './chant-studio'
import './synth-studio'
import './grain-studio'
import './steel-pan'
import './didgeridoo'
import './spirit'
import './tekher'
import './rainmaker'
import './sankyoku'
import './carrier-studio'

const elements = {
  interface: literal`interface-studio`,
  orrery: literal`orrery-studio`,
  skybox: literal`skybox-studio`,
  saver: literal`saver-studio`,
  hall: literal`hall-studio`,
  resort: literal`resort-studio`,
  darkroom: literal`darkroom-studio`,
  bash: literal`bash-studio`,
  fire: literal`fire-studio`,
  metal: literal`metal-studio`,
  drone: literal`drone-studio`,
  choir: literal`choir-studio`,
  bells: literal`bells-studio`,
  falls: literal`falls-studio`,
  birds: literal`aviary-studio`,
  grains: literal`grain-studio`,
  synth: literal`synth-studio`,
  chant: literal`chant-studio`,
  field: literal`field-recorder`,
  crickets: literal`mushikago-studio`,
  droplets: literal`droplet-studio`,
  drums: literal`break-editor`,
  agate: literal`rhythm-studio`,
  carrier: literal`carrier-studio`,
  steel: literal`steel-pan`,
  sankyoku: literal`sankyoku-studio`,
  rainmaker: literal`rainmaker-studio`,
  tekher: literal`tekher-studio`,
  spirit: literal`spirit-studio`,
  didgeridoo: literal`wind-drone`,
} satisfies Record<InstrumentId, ReturnType<typeof literal>>

/** This is an editor of the selected scene's state. Generators stay on the
 * audio deck and keep running when a window closes or a view is folded. */
export class InstrumentView extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    app: {},
    base: { attribute: false },
    audio: { attribute: false },
    playing: { type: Boolean },
    audible: { type: Boolean },
    readTime: { attribute: false },
    watchSky: { attribute: false },
    watchVideo: { attribute: false },
  }
  declare app: InstrumentId
  declare base?: Settings
  declare audio: FallsAudio
  declare playing: boolean
  declare audible: boolean
  declare readTime: () => number
  declare watchSky?: SkyFeed
  declare watchVideo?: VideoFeed

  constructor() {
    super()
    new PinController(this)
  }

  private get spec(): InstrumentSpec {
    return instruments[this.app]
  }
  private readonly readVoice = () => {
    const voice = this.spec.monitor ?? this.spec.voice
    return voice && this.audio?.readVoice(voice)
  }
  private play(event: CustomEvent<{ note: number; velocity: number }>) {
    const voice = this.spec.voice
    if (this.playing && this.audible && voice)
      this.audio?.playVoice(voice, event.detail.note, event.detail.velocity)
  }
  protected override render() {
    const tag = elements[this.app]
    if (this.app === 'field') return html`<${tag} .settings=${this.settings} .pins=${this.pins}
      .running=${this.playing && this.audible} .readField=${this.audio?.readField}
      .meterLevels=${this.audio?.meterLevels}></${tag}>`
    if (this.app === 'saver' || this.app === 'hall' || this.app === 'resort' || this.app === 'darkroom' || this.app === 'bash') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .readTime=${this.readTime} .watchVideo=${this.watchVideo}></${tag}>`
    if (this.app === 'skybox') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .watchSky=${this.watchSky}></${tag}>`
    if (this.app === 'orrery') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .readTime=${this.readTime}></${tag}>`
    return html`<${tag} .settings=${this.settings} .pins=${this.pins}
      .running=${this.playing && (this.spec.group !== 'Sound' || this.audible)}
      .readTime=${this.readTime} .beatClock=${this.audio?.readStep} .readTick=${this.audio?.readTick}
      .meterLevels=${this.audio?.meterLevels} .base=${this.base ?? this.settings}
      .readVoice=${this.readVoice} @instrument-note=${this.play}></${tag}>`
  }
}
customElements.define('instrument-view', InstrumentView)
