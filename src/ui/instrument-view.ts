/**
 * The inside of an app's window, and of its preview in the Apps menu: finds
 * the app's element and gives it what its definition needs. A sound app also
 * gets its strip and its effects here.
 */
import { html, literal, unsafeStatic } from 'lit/static-html.js'
import type { PropertyDeclarations, PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { until } from 'lit/directives/until.js'
import type { AppDefinition } from './app-definition'
import { type AppNeed, givenTo, type ShellFeeds, type WindowFeeds } from './app-feeds'
import { type Given, properties } from './app-properties'
import { type DefinedApp, definitionOf } from './apps'
import type { FallsAudio } from '../sim/sound'
import { EffectRack } from './effect-rack'
import { AudioPanel } from './audio-panel'
import { trackName } from '../sim/insert-design'
import rackStyles from './styles/app-rack.css'
import { PinController } from './pins'
import { instruments, type InstrumentId, type InstrumentSpec } from './instrument-catalog'
import { loadStudios, studiosReady } from './studio-loader'
import { loupeDefaults } from './loupe'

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

type OwnNeed = Exclude<keyof WindowFeeds, 'preview'> // that one is an attribute

/** What a window knows by itself. Any other need it passes on as it came. */
const own: {
  readonly [Need in OwnNeed]: (view: InstrumentView) => WindowFeeds[Need] | undefined
} = {
  // The scene. On the view itself `settings` are the live ones.
  settings: (view) => view.base ?? view.settings,
  live: (view) => view.settings,
  pins: (view) => view.pins,
  sceneName: (view) => view.sceneName ?? '',

  // What is going on
  running: (view) => view.playing,
  paused: (view) => !view.playing,
  audible: (view) => view.audible,
  sounding: (view) => view.playing && view.audible,

  // The sound
  audio: (view) => view.audio,
  meterLevels: (view) => view.audio?.meterLevels,
  readVoice: (view) => view.readVoice,
  beatClock: (view) => view.audio?.readStep,
  readTick: (view) => view.audio?.readTick,
  readField: (view) => view.audio?.readField,
}
const isOwn = (need: AppNeed): need is OwnNeed => need in own

/** How to read each need from the view, for the properties of the element. */
function readers(needs: ReturnType<typeof givenTo>): Given<InstrumentView>[] {
  return needs.flatMap(([property, need]) => {
    if (need === 'preview') return []
    return { property, read: isOwn(need) ? own[need] : (view: InstrumentView) => view[need] }
  })
}

/** This is an editor of the selected scene's state. Generators stay on the
 * audio deck and keep running when a window closes or a view is folded. */
export class InstrumentView extends AudioPanel implements Partial<ShellFeeds> {
  static override properties: PropertyDeclarations = {
    app: {},
    standalone: { type: Boolean },
    missing: { state: true },
    sceneName: {},
    base: { attribute: false },
    audio: { attribute: false },
    playing: { type: Boolean },
    audible: { type: Boolean },

    owner: { attribute: false },
    sceneToken: { attribute: false },
    history: { attribute: false },
    doused: { type: Boolean },
    readTime: { attribute: false },
    readSignalTime: { attribute: false },
    readTurn: { attribute: false },
    readTransit: { attribute: false },
    readQuench: { attribute: false },
    readSpheres: { attribute: false },
    dye: { attribute: false },
    traceRevision: { attribute: false },
    readTerrain: { attribute: false },
    terrain: { attribute: false },
    rig: { attribute: false },
    readTargetDistance: { attribute: false },
    watchVideo: { attribute: false },
    watchSky: { attribute: false },
    watchPool: { attribute: false },
    readBeamClock: { attribute: false },
    readSails: { attribute: false },
    renderer: { attribute: false },
    loupe: { attribute: false },
    broadcast: { attribute: false },
    readOpenApps: { attribute: false },
    noHdr: { attribute: false },
  }
  static override styles = [...super.styles,rackStyles]
  private readonly effects = new EffectRack(this)
  declare app: InstrumentId
  declare standalone?: boolean // in a window of its own, with its strip and effects

  // Every window has these. `settings` are the live ones, `base` the scene's own.
  declare sceneName?: string
  declare audio: FallsAudio
  declare playing: boolean // time runs
  declare audible: boolean // the sound is on

  // Lent by main.ts to the apps that need them, see ShellFeeds
  declare owner?: ShellFeeds['owner']
  declare sceneToken?: ShellFeeds['sceneToken']
  declare history?: ShellFeeds['history']
  declare doused?: ShellFeeds['doused']
  declare readTime?: ShellFeeds['readTime']
  declare readSignalTime?: ShellFeeds['readSignalTime']
  declare readTurn?: ShellFeeds['readTurn']
  declare readTransit?: ShellFeeds['readTransit']
  declare readQuench?: ShellFeeds['readQuench']
  declare readSpheres?: ShellFeeds['readSpheres']
  declare dye?: ShellFeeds['dye']
  declare traceRevision?: ShellFeeds['traceRevision']
  declare readTerrain?: ShellFeeds['readTerrain']
  declare terrain?: ShellFeeds['terrain']
  declare rig?: ShellFeeds['rig']
  declare readTargetDistance?: ShellFeeds['readTargetDistance']
  declare watchVideo?: ShellFeeds['watchVideo']
  declare watchSky?: ShellFeeds['watchSky']
  declare watchPool?: ShellFeeds['watchPool']
  declare readBeamClock?: ShellFeeds['readBeamClock']
  declare readSails?: ShellFeeds['readSails']
  declare renderer?: ShellFeeds['renderer']
  declare loupe?: ShellFeeds['loupe']
  declare broadcast?: ShellFeeds['broadcast']
  declare readOpenApps?: ShellFeeds['readOpenApps']
  declare noHdr?: ShellFeeds['noHdr']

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
  readonly readVoice = () => {
    const voice = this.spec.monitor ?? this.spec.voice
    return voice && this.audio?.readVoice(voice)
  }
  private play(event: CustomEvent<{ note: number; velocity: number }>) {
    const voice = this.spec.voice
    if (this.playing && this.audible && voice)
      this.audio?.playVoice(voice, event.detail.note, event.detail.velocity)
  }
  private clearTail() {
    this.audio?.clearTail()
  }
  private beginVoice() {
    const { voice } = this.spec
    if (this.playing && this.audible && voice) this.audio?.beginVoice(voice)
  }
  protected override get audioView() {
    return this.spec.bus
  }
  protected override render() {
    if (!studiosReady()) return this.missing
      ? html`<p role="alert">${this.spec.title} could not load. Check the connection, then reload the page.</p>`
      : html`<p role="status">Opening ${this.spec.title}…</p>`
    const track=this.spec.bus
    if(!this.standalone || !track || this.spec.console) return this.instrument()
    return html`<section class="app-chain" aria-label=${trackName(track)+' signal chain'}>
      ${this.instrument()}
      ${this.effects.channel(track, {
        scene: this.sceneName, sampleRate: this.audio?.sampleRate, reader: this.audio?.meterLevels,
        enabled: this.audible, paused: !this.playing,
      })}
      ${this.effects.render(track, this.audible, this.audio?.sampleRate, !this.playing, this.audio?.meterLevels)}
    </section>`
  }
  // What the element of this app gets. The list stays the same while it is open.
  private given: readonly Given<InstrumentView>[] = []
  private tellsPreview = false // its element wants to know that it is one

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    const app = definitionOf(this.app)
    if (!app || !(changed.has('app') || changed.has('standalone'))) return
    const needs = givenTo(app, !!this.standalone)
    this.given = readers(needs)
    this.tellsPreview = !this.standalone && needs.some(([, need]) => need === 'preview')
  }

  private defined({ element }: AppDefinition) {
    const tag = unsafeStatic(element)
    return html`<${tag} ?preview=${this.tellsPreview} ${properties(this.given, this)}
      @instrument-note=${this.play} @clear-tail=${this.clearTail} @begin-voice=${this.beginVoice}></${tag}>`
  }
  private instrument() {
    const definition = definitionOf(this.app)
    if (definition) return this.defined(definition)
    const tag = elements[this.app as Exclude<InstrumentId, DefinedApp>]
    if (this.app === 'loupe') return html`<loupe-controls .options=${this.loupe ?? loupeDefaults}></loupe-controls>`
    if (this.spec.group === 'Tools') return html`<${tag} .settings=${this.settings} .pins=${this.pins} .rig=${this.rig}></${tag}>`
    if (this.app === 'lfo' || this.app === 'droplets' || this.app === 'altar' || this.app === 'growroom' || this.app === 'liquid' || this.app === 'walker') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime} .pins=${this.pins}></${tag}>`
    if (this.app === 'sensor') return html`<sensor-studio .owner=${this.owner} ?preview=${!this.standalone}
      .settings=${this.settings} .authored=${this.base ?? this.settings} .paused=${!this.playing}
      .playing=${this.audible} .pins=${this.pins}></sensor-studio>`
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
      .readQuench=${this.readQuench} ?preview=${!this.standalone} .pins=${this.pins}></dryft-studio>`
    if (this.app === 'forecast') return html`<local-forecast .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime}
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
    if (this.app === 'history') return html`<history-browser .history=${this.history} ?preview=${!this.standalone}></history-browser>`
    if (this.app === 'ditto') return html`<ditto-editor .scene=${this.sceneName ?? ''} ?preview=${!this.standalone}></ditto-editor>`
    if (this.app === 'lisp') return html`<lisp-listener .settings=${this.base ?? this.settings} .scene=${this.owner} .history=${this.history} .readOpenApps=${this.readOpenApps} .noHdr=${this.noHdr} ?preview=${!this.standalone}></lisp-listener>`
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
    if (this.app === 'river') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .pins=${this.pins}></${tag}>`
    if (this.app === 'icicle') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} .readTime=${this.readTime} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'spheres') return html`<${tag} .settings=${this.base ?? this.settings} .live=${this.settings}
      .running=${this.playing} .readSpheres=${this.readSpheres} ?preview=${!this.standalone} .pins=${this.pins}></${tag}>`
    if (this.app === 'designer') return html`<${tag} .settings=${this.base ?? this.settings}
      .live=${this.settings} .running=${this.playing} .readTime=${this.readTime}
      .readTransit=${this.readTransit} .pins=${this.pins}></${tag}>`
    if (this.app === 'moonbeamz') return html`<moonbeamz-studio .settings=${this.base ?? this.settings}
      .live=${this.settings} .rig=${this.standalone ? this.rig : undefined} .pins=${this.pins}
      .running=${this.playing} .readTime=${this.readTime} .watchVideo=${this.watchVideo}></moonbeamz-studio>`
    if (this.app === 'spectra') return html`<${tag} .audio=${this.audio}
      .playing=${this.playing} .audible=${this.audible} .settings=${this.settings}></${tag}>`
    if (this.app === 'field') return html`<${tag} .settings=${this.settings} .pins=${this.pins}
      .running=${this.playing && this.audible} .readField=${this.audio?.readField}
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
      .meterLevels=${this.audio?.meterLevels} .base=${this.base ?? this.settings}
      .readVoice=${this.readVoice} @instrument-note=${this.play}></${tag}>`
  }
}
customElements.define('instrument-view', InstrumentView)
