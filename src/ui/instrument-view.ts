import { html, literal, unsafeStatic } from 'lit/static-html.js'
import type { PropertyDeclarations } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { until } from 'lit/directives/until.js'
import type { AppDefinition, AppNeed } from './app-definition'
import type { AppId } from './app-directory'
import { properties } from './app-properties'
import { type DefinedApp, definitionOf } from './apps'
import type { Preview } from './browser'
import type { Broadcast } from './broadcast'
import type { EditedScene, Sessions } from './edit-history-controller'
import type { VideoFeed } from '../gpu/video-monitor'
import type { SkyFeed } from '../gpu/sky-monitor'
import type { PoolFeed } from '../gpu/pool-monitor'
import type { FallsAudio } from '../sim/sound'
import { EffectRack } from './effect-rack'
import { emit } from './events'
import { mixKey, type Bus } from '../sim/mixer'
import { AudioPanel } from './audio-panel'
import { trackName } from '../sim/insert-design'
import rackStyles from './styles/app-rack.css'
import { PinController } from './pins'
import { instruments, type InstrumentId, type InstrumentSpec } from './instrument-catalog'
import type { CameraRig } from '../sim/camera'
import type { Terrain } from '../sim/terrain'
import type { DyeFlow } from '../sim/dye-flow'
import type { BeamClock } from './beam-stage'
import type { Quench } from '../sim/steam'
import type { MoteClocks } from '../sim/mote-clocks'
import type { PatternClocks } from '../sim/pace-clocks'
import type { EditHistory } from '../sim/edit-history'
import type { Settings } from '../sim/settings'
import type { DesignTransit } from '../sim/designer-flow'
import { loadStudios, studiosReady } from './studio-loader'
import { loupeDefaults, type LoupeSettings } from './loupe'
import type { SphereFeed } from './spheres-layout'

const elements = {
  orbit: literal`orbit-controls`,
  pour: literal`pour-controls`,
  splash: literal`splash-controls`,
  skip: literal`skip-controls`,
  drop: literal`object-controls`,
  loupe: literal`loupe-controls`,
  speed: literal`speed-controls`,
  lfo: literal`lfo-rack`,
  encascada: literal`encascada-book`,
  achievements: literal`achievements-browser`,
  history: literal`history-browser`,
  ditto: literal`ditto-editor`,
  lisp: literal`lisp-listener`,
  events: literal`event-viewer`,
  onair: literal`on-air`,
  orbita: literal`clock-studio`,
  designer: literal`waterfall-designer`,
  gallium: literal`gallium-studio`,
  caldera: literal`caldera-studio`,
  headworks: literal`headworks-studio`,
  boulder: literal`boulder-studio`,
  flood: literal`flood-studio`,
  ripplez: literal`ripplez-studio`,
  stacks: literal`stacks-studio`,
  whitewater: literal`whitewater-studio`,
  foam: literal`foam-studio`,
  wrlds: literal`wrlds-studio`,
  waterway: literal`waterway-studio`,
  river: literal`upstream-river`,
  icicle: literal`icicle-studio`,
  spheres: literal`spheres-studio`,
  spectra: literal`spectra-scope`,
  interface: literal`interface-studio`,
  orrery: literal`orrery-studio`,
  suno: literal`suno-studio`,
  moonbeamz: literal`moonbeamz-studio`,
  skybox: literal`skybox-studio`,
  saver: literal`saver-studio`,
  hall: literal`hall-studio`,
  resort: literal`resort-studio`,
  lens: literal`lens-controls`,
  darkroom: literal`darkroom-studio`,
  textures: literal`texture-studio`,
  philter: literal`philter-studio`,
  demo: literal`scene-exe`,
  julia: literal`julia-fracter`,
  bash: literal`bash-studio`,
  campfire: literal`campfire-studio`,
  dryft: literal`dryft-studio`,
  fire: literal`fire-studio`,
  metal: literal`metal-studio`,
  drone: literal`drone-studio`,
  brin: literal`brin-studio`,
  city: literal`city-studio`,
  wf2080: literal`wf2080-studio`,
  choir: literal`choir-studio`,
  bells: literal`bells-studio`,
  falls: literal`falls-studio`,
  birds: literal`aviary-studio`,
  grains: literal`grain-studio`,
  synth: literal`synth-studio`,
  chant: literal`chant-studio`,
  field: literal`field-recorder`,
  apollo: literal`apollo-studio`,
  scripture: literal`scripture-studio`,
  crickets: literal`mushikago-studio`,
  liquid: literal`liquid-mixer`,
  walker: literal`walker-house`,
  altar: literal`altar-studio`,
  droplets: literal`droplet-studio`,
  sensor: literal`sensor-studio`,
  growroom: literal`growroom-studio`,
  pelt: literal`pelt-studio`,
  hush: literal`hush-studio`,
  oldgrowth: literal`old-growth-studio`,
  tinsel: literal`tinsel-studio`,
  chroma: literal`chroma-flow`,
  grip: literal`grip-hand`,
  beamz: literal`beamz-studio`,
  forecast: literal`local-forecast`,
  drums: literal`break-editor`,
  infinity: literal`infinity-looper`,
  agate: literal`rhythm-studio`,
  carrier: literal`carrier-studio`,
  steel: literal`steel-pan`,
  sankyoku: literal`sankyoku-studio`,
  rainmaker: literal`rainmaker-studio`,
  tekher: literal`tekher-studio`,
  spirit: literal`spirit-studio`,
  didgeridoo: literal`wind-drone`,
  panford: literal`pan-ford-studio`,
} satisfies Record<Exclude<InstrumentId, DefinedApp>, ReturnType<typeof literal>>

/** This is an editor of the selected scene's state. Generators stay on the
 * audio deck and keep running when a window closes or a view is folded. */
export class InstrumentView extends AudioPanel {
  static override properties: PropertyDeclarations = {
    lispHost: { attribute: false },
    loupe: { attribute: false },
    history: { attribute: false }, sessions: { attribute: false }, moving: {},
    owner: {attribute:false}, sceneName: {}, noHdr: {attribute:false}, readOpenApps: {attribute:false}, readOpened: {attribute:false}, standalone: {type:Boolean}, app: {},
    base: { attribute: false },
    origin: { attribute: false },
    audio: { attribute: false },
    doused: { type: Boolean },
    playing: { type: Boolean },
    audible: { type: Boolean },
    rig: { attribute: false },
    terrain: { attribute: false },
    dye: { attribute: false },
    traceRevision: { attribute: false },
    readTime: { attribute: false },
    readTargetDistance: { attribute: false },
    readTransit: { attribute: false },
    readTurn: { attribute: false },
    readTerrain: { attribute: false },
    readWasteTurn: { attribute: false },
    readLand: { attribute: false },
    readSpheres: { attribute: false },
    readBeamClock: { attribute: false },
    readSails: { attribute: false },
    readQuench: { attribute: false },
    readMotes: { attribute: false },
    readPaces: { attribute: false },
    watchSky: { attribute: false },
    watchPool: { attribute: false },
    watchVideo: { attribute: false },
    black: { type: Boolean },
    renderer: { attribute: false },
    broadcast: { attribute: false },
    missing: { state: true },
  }
  static override styles = [...super.styles,rackStyles]
  private readonly effects = new EffectRack(this)
  declare lispHost?: import('./lisp-studio').StudioHost
  declare owner?: object
  /** The scene as it was loaded. Only windows that compare with it get it. */
  declare origin?: Settings | undefined
  declare sceneName?: string
  declare noHdr?: string | undefined
  declare readOpenApps?: () => ReadonlySet<AppId>
  /** Stands for the scene or tour that was opened last. */
  declare readOpened?: () => object
  declare standalone?: boolean
  declare app: InstrumentId
  declare audio: FallsAudio
  declare doused?: boolean
  declare playing: boolean
  declare audible: boolean
  declare loupe?: LoupeSettings
  declare history?: EditHistory
  declare sessions?: Sessions | undefined
  /** What is changing the scene by itself, for the prompt. */
  declare moving?: EditedScene['moving']
  declare rig?: CameraRig
  declare terrain?: Terrain | undefined
  declare dye?: DyeFlow
  declare traceRevision?: number
  declare readTime: () => number
  declare readTargetDistance?: () => number
  declare readTransit?: () => DesignTransit
  /** Rounds that the repeating pushes over the lip have made. */
  declare readTurn?: () => number
  declare readTerrain?: () => Terrain
  /** How far toxic waste is in its pulse, from 0 to 1. */
  declare readWasteTurn?: () => number
  /** The same without the boulders someone placed. */
  declare readLand?: () => Terrain | undefined
  declare readSpheres?: SphereFeed
  declare readBeamClock?: BeamClock
  declare readSails?: () => number | undefined
  declare readQuench?: () => Quench
  declare readMotes?: () => MoteClocks
  declare readPaces?: () => PatternClocks
  declare watchSky?: SkyFeed
  declare watchPool?: PoolFeed
  declare watchVideo?: VideoFeed
  declare black?: boolean
  /** Draws another scene in a small picture. Only the encyclopedia asks. */
  declare renderer?: Preview | undefined
  declare broadcast?: Broadcast | undefined
  private declare missing: boolean

  constructor() {
    super()
    new PinController(this)
  }

  override connectedCallback() {
    super.connectedCallback()
    if (studiosReady()) return
    this.missing = false
    loadStudios().then(
      () => this.requestUpdate(),
      () => {
        this.missing = true
      },
    )
  }
  /** Whoever opens a window at one of its controls waits for the editor too. */
  protected override async getUpdateComplete() {
    const settled = await super.getUpdateComplete()
    if (studiosReady() || this.missing || !this.isConnected) return settled
    await loadStudios().catch(() => {})
    return super.getUpdateComplete()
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
  protected override get audioView() {
    return this.spec.bus
  }
  private async showChannel(track: Bus) {
    if (this.spec.console) {
      emit(this, 'open-mixer', mixKey(track, 'Dry'))
      return
    }
    this.effects.openStrip(track)
    await this.updateComplete
    const heading = this.renderRoot.querySelector<HTMLButtonElement>('.channel-name button')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'start', inline: 'nearest' })
  }

  protected override render() {
    if (!studiosReady()) return this.missing
      ? html`<p role="alert">${this.spec.title} could not load. Check the connection, then reload the page.</p>`
      : html`<p role="status">Opening ${this.spec.title}…</p>`
    const track=this.spec.bus
    if (!this.standalone || !track) return this.instrument()
    const jump = html`<button type="button" class="channel-jump" @click=${() => this.showChannel(track)}>
      <span>${trackName(track)}</span>
      <strong>${this.spec.console ? 'Open Mixer ↗' : 'Channel & FX ↓'}</strong>
    </button>`
    if (this.spec.console) return html`<div class="console-face">${jump}${this.instrument()}</div>`
    return html`<section class="app-chain" aria-label=${trackName(track)+' signal chain'}>
      ${jump}
      ${this.instrument()}
      ${this.effects.channel(track, {
        scene: this.owner ?? this.sceneName, sampleRate: this.audio?.sampleRate, reader: this.audio?.meterLevels,
        enabled: this.audible, paused: !this.playing,
      })}
      ${this.effects.render(track, this.audible, this.audio?.sampleRate, !this.playing, this.audio?.meterLevels)}
    </section>`
  }
  private defined({ element, needs }: AppDefinition) {
    const all: Record<AppNeed, unknown> = {
      live: this.settings, running: this.playing, preview: !this.standalone, readTime: this.readTime, readTransit: this.readTransit,
      readTerrain: this.readTerrain, readWasteTurn: this.readWasteTurn, rig: this.rig, scene: this.owner, origin: this.origin, sceneName: this.sceneName, watchVideo: this.watchVideo,
      black: this.black,
    }
    const tag = unsafeStatic(element)
    return html`<${tag} .settings=${this.base ?? this.settings} .pins=${this.pins}
      ${properties(Object.fromEntries(needs.map((need) => [need, all[need]])))}></${tag}>`
  }
  private instrument() {
    const definition = definitionOf(this.app)
    // Source editors use the transport and meter bindings below. Scene-wide
    // controls such as PUREMOODS use their declared authored/live inputs.
    if (definition && !definition.bus) return this.defined(definition)
    const tag = definition ? unsafeStatic(definition.element) : elements[this.app as Exclude<InstrumentId, DefinedApp>]
    if (this.app === 'loupe') return html`<loupe-controls .options=${this.loupe ?? loupeDefaults}></loupe-controls>`
    if (this.spec.group === 'Tools') return html`<${tag} .settings=${this.settings} .pins=${this.pins} .rig=${this.rig}></${tag}>`
    if (this.app === 'lfo' || this.app === 'droplets' || this.app === 'altar' || this.app === 'growroom' || this.app === 'liquid' || this.app === 'walker') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime} .pins=${this.pins}></${tag}>`
    if (this.app === 'sensor') return html`<sensor-studio .owner=${this.owner} ?preview=${!this.standalone}
      .settings=${this.settings} .authored=${this.base ?? this.settings} .paused=${!this.playing}
      .playing=${this.audible} .pins=${this.pins}></sensor-studio>`
    if (this.app === 'pelt' || this.app === 'oldgrowth') return html`<${tag} ?preview=${this.app === 'oldgrowth' && !this.standalone} .scene=${this.owner} .origin=${this.origin} .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .watchVideo=${this.watchVideo}
      .pins=${this.pins}></${tag}>`
    if (this.app === 'hush' || this.app === 'tinsel') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .watchVideo=${this.watchVideo} ?preview=${!this.standalone}
      .readTerrain=${this.readTerrain} .readLand=${this.readLand} .pins=${this.pins}></${tag}>`
    if (this.app === 'chroma') return html`<chroma-flow .settings=${this.base ?? this.settings}
      .live=${this.standalone ? this.settings : undefined} .dye=${this.dye} .traceRevision=${this.traceRevision}
      .running=${this.playing} .pins=${this.pins}></chroma-flow>`
    if (this.app === 'grip') return html`<grip-hand .settings=${this.base ?? this.settings}
      .live=${this.standalone ? this.settings : undefined} .rig=${this.rig} .pins=${this.pins}></grip-hand>`
    if (this.app === 'beamz') return html`<beamz-studio .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.standalone && this.playing} .readTime=${this.readTime}
      .rig=${this.rig} .readTransit=${this.readTransit} .watchVideo=${this.watchVideo}
      .readClock=${this.readBeamClock} .pins=${this.pins}></beamz-studio>`
    if (this.app === 'campfire') return html`<campfire-studio .settings=${this.base ?? this.settings}
      .live=${this.settings} .doused=${!!this.doused} ?preview=${!this.standalone} .pins=${this.pins}></campfire-studio>`
    if (this.app === 'dryft') return html`<dryft-studio .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime} .readTransit=${this.readTransit}
      .readQuench=${this.readQuench} .readMotes=${this.readMotes} ?preview=${!this.standalone} .pins=${this.pins}></dryft-studio>`
    if (this.app === 'forecast') return html`<local-forecast .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime} .readPaces=${this.readPaces}
      .sceneName=${this.sceneName} .pins=${this.pins}></local-forecast>`
    if (this.app === 'encascada') {
      // The encyclopedia is the one large app that doesn't need to start
      // with the simulator. Share the same module between the tile and window.
      const show = () => html`<encascada-book .renderer=${this.renderer} ?preview=${!this.standalone}></encascada-book>`
      // Lending the preview renderer to a library must leave the page mounted.
      if (customElements.get('encascada-book')) return show()
      return guard([], () => until(
        import('./encascada/encascada-book').then(
          show,
          // The browser remembers a module it failed to fetch, so opening the
          // window again can't ask for it a second time.
          () => html`<p role="alert">Encascada could not load. Reload the page to try again.</p>`,
        ),
        html`<p role="status">Opening Encascada…</p>`,
      ))
    }
    if (this.app === 'achievements') return html`<achievements-browser ?preview=${!this.standalone}></achievements-browser>`
    if (this.app === 'history') return html`<history-browser .history=${this.history} .sessions=${this.sessions} ?preview=${!this.standalone}></history-browser>`
    if (this.app === 'ditto') return html`<ditto-editor .scene=${this.sceneName ?? ''} ?preview=${!this.standalone}></ditto-editor>`
    if (this.app === 'lisp') return html`<lisp-listener .hostApp=${this.lispHost} .settings=${this.base ?? this.settings} .live=${this.settings} .pins=${this.pins}
      .sceneName=${this.sceneName} .running=${this.playing} .readTime=${this.readTime}
      .meters=${this.audible ? this.audio?.meterLevels : undefined} .sampleRate=${this.audio?.sampleRate} .readOpened=${this.readOpened} .history=${this.history} .moving=${this.moving} .readOpenApps=${this.readOpenApps} .noHdr=${this.noHdr} ?preview=${!this.standalone}></lisp-listener>`
    if (this.app === 'events') return html`<event-viewer ?preview=${!this.standalone}></event-viewer>`
    if (this.app === 'onair') return html`<on-air .broadcast=${this.broadcast} .audible=${this.audible} ?preview=${!this.standalone}></on-air>`
    if (this.app === 'orbita') return html`<clock-studio .settings=${this.settings} .pins=${this.pins} .audio=${this.audio}
      .enabled=${this.audible} .paused=${!this.playing}></clock-studio>`
    if (this.app === 'gallium' || this.app === 'caldera') return html`<${tag}
      .settings=${this.base ?? this.settings} .live=${this.settings} .running=${this.playing}
      .readTime=${this.readTime} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'headworks') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'boulder') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .sceneName=${this.sceneName} .running=${this.playing} ?preview=${!this.standalone} .readTerrain=${this.readTerrain}
      .readTransit=${this.readTransit} .pins=${this.pins}></${tag}>`
    if (this.app === 'flood') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} .readTime=${this.readTime} .rig=${this.rig} .terrain=${this.terrain} .watchVideo=${this.watchVideo}
      ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'ripplez') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .watchPool=${this.watchPool} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'stacks') return html`<${tag} .scene=${this.owner} .settings=${this.base ?? this.settings} .live=${this.settings} .sceneName=${this.sceneName}
      .running=${this.playing} .rig=${this.rig} .watchVideo=${this.watchVideo} .readTurn=${this.readTurn} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'whitewater') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.standalone && this.playing} .readTime=${this.readTime} .readTransit=${this.readTransit} .pins=${this.pins}></${tag}>`
    if (this.app === 'foam') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.standalone && this.playing} .readTime=${this.readTime} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'wrlds') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} .readTime=${this.readTime} .readSails=${this.readSails} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'waterway') return html`<${tag} .settings=${this.base ?? this.settings} .watchVideo=${this.watchVideo}></${tag}>`
    if (this.app === 'river') return html`<${tag} ?preview=${!this.standalone} .settings=${this.base ?? this.settings} .live=${this.settings}
      .pins=${this.pins}></${tag}>`
    if (this.app === 'icicle') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} .readTime=${this.readTime} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'spheres') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} .rig=${this.rig} .scene=${this.owner} .readSpheres=${this.readSpheres} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'designer') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime}
      .readTransit=${this.readTransit} .pins=${this.pins}></${tag}>`
    if (this.app === 'moonbeamz') return html`<moonbeamz-studio .settings=${this.base ?? this.settings}
      .live=${this.settings} .rig=${this.standalone ? this.rig : undefined} .pins=${this.pins}
      .running=${this.playing} .readTime=${this.readTime} .watchVideo=${this.watchVideo}></moonbeamz-studio>`
    if (this.app === 'scrubz') return html`<scrubz-studio .jog=${this.standalone ? this.audio?.jog : undefined}
      .muted=${!this.audible} .paused=${!this.playing} .preview=${!this.standalone}></scrubz-studio>`
    if (this.app === 'spectra') return html`<${tag} .audio=${this.audio}
      .playing=${this.playing} .audible=${this.audible} .settings=${this.settings}></${tag}>`
    if (this.app === 'field') return html`<${tag} .settings=${this.settings} .base=${this.base ?? this.settings} .pins=${this.pins}
      .scene=${this.owner} .running=${this.playing && this.audible} .readField=${this.audio?.readField}
      .meterLevels=${this.audio?.meterLevels}></${tag}>`
    if (this.app === 'lens') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .readTime=${this.readTime}
      .readTargetDistance=${this.readTargetDistance} .watchVideo=${this.watchVideo}></${tag}>`
    if (this.app === 'textures' || this.app === 'saver' || this.app === 'hall' || this.app === 'resort' || this.app === 'darkroom' || this.app === 'philter' || this.app === 'demo' || this.app === 'julia' || this.app === 'bash') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .readTime=${this.readTime} .watchVideo=${this.watchVideo}></${tag}>`
    if (this.app === 'skybox') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .watchSky=${this.watchSky}></${tag}>`
    if (this.app === 'suno') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .readTime=${this.readTime}></${tag}>`
    if (this.app === 'chant') return html`<chant-studio .settings=${this.settings} .base=${this.base ?? this.settings}
      .pins=${this.pins} .running=${this.playing && this.audible} .readVoice=${this.readVoice}
      .watchVideo=${this.watchVideo} .camera=${this.rig?.camera}></chant-studio>`
    if (this.app === 'panford') return html`<pan-ford-studio .settings=${this.settings} .base=${this.base ?? this.settings}
      .pins=${this.pins} .running=${this.playing && this.audible}
      .watchVideo=${this.watchVideo} .camera=${this.rig?.camera} .meterLevels=${this.audio?.meterLevels}
      .readVoice=${this.readVoice} @instrument-note=${this.play} @clear-tail=${() => this.audio?.clearTail()}
      @begin-voice=${() => { if (this.playing && this.audible) this.audio?.beginVoice('PanFord') }}></pan-ford-studio>`
    if (this.app === 'orrery') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .pins=${this.pins} .running=${this.playing} .readTime=${this.readTime} .rig=${this.rig} .watchVideo=${this.watchVideo}></${tag}>`
    return html`<${tag} .settings=${this.settings} .pins=${this.pins}
      .running=${this.playing && (this.spec.group !== 'Sound' || this.audible)}
      .readTime=${this.readTime} .beatClock=${this.audio?.readStep} .readTick=${this.audio?.readTick}
      .meterLevels=${this.audio?.meterLevels} .base=${this.base ?? this.settings} .scene=${this.owner}
      .readVoice=${this.readVoice} @instrument-note=${this.play}></${tag}>`
  }
}
customElements.define('instrument-view', InstrumentView)
