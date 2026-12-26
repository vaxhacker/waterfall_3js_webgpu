/**
 * The inside of an app's window, and of its preview in the Apps menu: finds
 * the app's element and gives it what its definition needs. A sound app also
 * gets its strip and its effects here.
 */
import { html, unsafeStatic } from 'lit/static-html.js'
import type { PropertyDeclarations, PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { until } from 'lit/directives/until.js'
import type { AppDefinition } from './app-definition'
import { type AppNeed, givenTo, type ShellFeeds, type WindowFeeds } from './app-feeds'
import { type Given, properties } from './app-properties'
import type { FallsAudio } from '../../simulation/sound/sound'
import { EffectRack } from '../sound/mixer/effect-rack'
import { AudioPanel } from '../sound/audio-panel'
import { trackName } from '../../simulation/sound/mixer/insert-design'
import rackStyles from './app-rack.css'
import { PinController } from '../settings/pins'
import { type InstrumentId, instruments } from './instrument-catalog'
import { loadStudios, studiosReady } from './studio-loader'
import { loupeDefaults } from '../camera/loupe/loupe'

/** Large elements that are fetched when somebody first wants to see one. The
 * others come along with instrument-studios.ts. */
const late: Partial<Record<InstrumentId, () => Promise<unknown>>> = {
  encascada: () => import('../encyclopedia/pages/encascada-book'),
}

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
  meters: (view) => view.audible ? view.audio?.meterLevels : undefined,
  sampleRate: (view) => view.audio?.sampleRate,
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
    origin: { attribute: false },
    readOpened: { attribute: false },
    history: { attribute: false },
    sessions: { attribute: false },
    moving: {},
    doused: { type: Boolean },
    readTime: { attribute: false },
    readSignalTime: { attribute: false },
    readTurn: { attribute: false },
    readWasteTurn: { attribute: false },
    black: { type: Boolean },
    readTransit: { attribute: false },
    readQuench: { attribute: false },
    readMotes: { attribute: false },
    readPaces: { attribute: false },
    readSpheres: { attribute: false },
    dye: { attribute: false },
    traceRevision: { attribute: false },
    readTerrain: { attribute: false },
    readLand: { attribute: false },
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
  } satisfies PropertyDeclarations & Record<keyof ShellFeeds, unknown> // none may be missing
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
  declare origin?: ShellFeeds['origin']
  declare readOpened?: ShellFeeds['readOpened']
  declare history?: ShellFeeds['history']
  declare sessions?: ShellFeeds['sessions']
  declare moving?: ShellFeeds['moving']
  declare doused?: ShellFeeds['doused']
  declare readTime?: ShellFeeds['readTime']
  declare readSignalTime?: ShellFeeds['readSignalTime']
  declare readTurn?: ShellFeeds['readTurn']
  declare black?: boolean
  declare readWasteTurn?: ShellFeeds['readWasteTurn']
  declare readTransit?: ShellFeeds['readTransit']
  declare readQuench?: ShellFeeds['readQuench']
  declare readMotes?: ShellFeeds['readMotes']
  declare readPaces?: ShellFeeds['readPaces']
  declare readSpheres?: ShellFeeds['readSpheres']
  declare dye?: ShellFeeds['dye']
  declare traceRevision?: ShellFeeds['traceRevision']
  declare readTerrain?: ShellFeeds['readTerrain']
  declare readLand?: ShellFeeds['readLand']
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
    this.loupe = loupeDefaults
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

  private get spec() {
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
    if (!changed.has('app') && !changed.has('standalone')) return
    const needs = givenTo(this.spec, !!this.standalone)
    this.given = readers(needs)
    this.tellsPreview = !this.standalone && needs.some(([, need]) => need === 'preview')
  }

  private instrument() {
    const { element, title } = this.spec
    const load = late[this.app]
    const show = () => this.face(element)
    // Once it is here, leave the loader out. Lending the book the preview
    // renderer must leave its page mounted.
    if (!load || customElements.get(element)) return show()
    return guard([element], () =>
      until(
        load().then(
          show,
          // The browser remembers a module it failed to fetch, so opening the
          // window again can't ask for it a second time.
          () => html`<p role="alert">${title} could not load. Reload the page to try again.</p>`,
        ),
        html`<p role="status">Opening ${title}…</p>`,
      ),
    )
  }
  private face(element: AppDefinition['element']) {
    const tag = unsafeStatic(element)
    return html`<${tag} ?preview=${this.tellsPreview} ${properties(this.given, this)}
      @instrument-note=${this.play} @clear-tail=${this.clearTail} @begin-voice=${this.beginVoice}></${tag}>`
  }
}
customElements.define('instrument-view', InstrumentView)
