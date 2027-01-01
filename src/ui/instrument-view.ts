import { html, unsafeStatic } from 'lit/static-html.js'
import type { DebrisMark } from '@waterfallsim/studio/scene/debris'
import type { PropertyDeclarations } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { guard } from 'lit/directives/guard.js'
import { until } from 'lit/directives/until.js'
import type { AppNeed } from '@waterfallsim/studio/ui/app-definition'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { properties } from '@waterfallsim/studio/ui/app-properties'
import { definitions } from '@waterfallsim/studio/ui/apps'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import type { Broadcast } from '@waterfallsim/studio/ui/broadcast'
import type { EditedScene, Sessions } from '@waterfallsim/studio/ui/edit-history-controller'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { SkyFeed } from '@waterfallsim/studio/graphics/sky-monitor'
import type { PoolFeed } from '@waterfallsim/studio/graphics/pool-monitor'
import { EffectRack } from '@waterfallsim/studio/ui/effect-rack'
import { emit } from '@waterfallsim/studio/ui/events'
import { mixKey } from '@waterfallsim/studio/scene/mixer'
import { AudioPanel } from '@waterfallsim/studio/ui/audio-panel'
import { trackName } from '@waterfallsim/studio/scene/insert-design'
import rackStyles from './styles/app-rack.css'
import { PinController } from '@waterfallsim/studio/ui/pins'
import { instruments, type InstrumentId, type InstrumentSpec } from '@waterfallsim/studio/ui/instrument-catalog'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { PrepareTerrain } from '@waterfallsim/studio/placement/world'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { DyeFlow } from '@waterfallsim/studio/scene/dye-flow'
import type { BeamClock } from '@waterfallsim/studio/ui/beam-stage'
import type { Quench } from '@waterfallsim/studio/scene/steam'
import type { MoteClocks } from '@waterfallsim/studio/scene/mote-clocks'
import type { PatternClocks } from '@waterfallsim/studio/scene/pace-clocks'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { DesignTransit } from '@waterfallsim/studio/scene/designer-flow'
import { loadStudios, studiosReady } from '@waterfallsim/studio/ui/studio-loader'
import { loupeDefaults, type LoupeSettings } from '@waterfallsim/studio/ui/loupe'
import type { SphereFeed } from '@waterfallsim/studio/ui/spheres-layout'

/** This is an editor of the selected scene's state. Generators stay on the
 * audio deck and keep running when a window closes or a view is folded. */
export class InstrumentView extends AudioPanel {
  static override properties: PropertyDeclarations = {
    deck: { attribute: false },
    scriptHost: { attribute: false },
    loupe: { attribute: false },
    history: { attribute: false }, sessions: { attribute: false }, moving: {},
    owner: {attribute:false}, sceneName: {}, noHdr: {attribute:false}, readOpenApps: {attribute:false}, readOpened: {attribute:false}, standalone: {type:Boolean}, stripElsewhere: {type:Boolean,attribute:'strip-elsewhere'}, app: {},
    base: { attribute: false },
    musicInput: { attribute: false },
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
    pathClock: { attribute: false },
    readTerrain: { attribute: false },
    prepareTerrain: { attribute: false },
    readWasteTurn: { attribute: false },
    readDebris: { attribute: false },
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
    haptics: { attribute: false }, chainOpen: { state: true },
  }
  static override styles = [...super.styles,rackStyles]
  private readonly effects = new EffectRack(this)
  declare scriptHost?: import('@waterfallsim/studio/ui/script-studio').StudioHost
  declare owner?: object
  /** The scene as it was loaded. Only windows that compare with it get it. */
  declare origin?: Settings | undefined
  declare pathClock?: import('@waterfallsim/studio/scene/path-clock').PathClock
  declare sceneName?: string
  declare noHdr?: string | undefined
  declare readOpenApps?: () => ReadonlySet<AppId>
  /** Stands for the scene or tour that was opened last. */
  declare readOpened?: () => object
  declare standalone?: boolean
  /** The host routes this sound itself, so the app's own mixer strip may not
   * carry it. Leave the strip and its effects to the host's mixer. */
  declare stripElsewhere?: boolean
  /** A track can play individual notes or let the instrument play its own part. */
  declare musicInput?: 'notes' | 'free' | 'gate'
  /** The embedding host may disable vibration sends on the inline channel. */
  declare haptics?: boolean
  declare chainOpen?: boolean
  declare app: InstrumentId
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
  declare prepareTerrain?: PrepareTerrain
  declare readTerrain?: () => Terrain
  /** How far toxic waste is in its pulse, from 0 to 1. */
  declare readWasteTurn?: () => number
  declare readDebris?: () => DebrisMark[]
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
    return voice && this.sourceAudio?.readVoice(voice)
  }
  /** An editor can finish a gesture after a bank or channel switch. */
  private currentSource(event: Event) {
    const face = event.currentTarget
    return face instanceof HTMLElement && face.isConnected &&
      face.localName === definitions[this.app].element && 'scene' in face && face.scene === this.owner
  }
  private play(event: CustomEvent<{ note: number; velocity: number }>) {
    const voice = this.spec.voice
    if (this.playing && this.audible && voice && this.currentSource(event))
      this.sourceAudio?.playVoice(voice, event.detail.note, event.detail.velocity)
  }
  private beginVoice(event: Event) {
    const { voice } = this.spec
    if (this.playing && this.audible && voice && this.currentSource(event)) this.sourceAudio?.beginVoice(voice)
  }
  private clearTail(event: Event) {
    if (this.currentSource(event)) this.sourceAudio?.clearTail()
  }
  protected override get audioView() {
    return this.spec.bus
  }
  async showChannel(inMixer = false) {
    const track = this.spec.bus
    if (!this.standalone || this.stripElsewhere || !track) return
    if (inMixer || this.spec.console) {
      emit(this, 'open-mixer', mixKey(track, 'Dry'))
      return
    }
    this.chainOpen = true
    this.effects.openStrip(track)
    await this.updateComplete
    if (!this.isConnected || this.spec.bus !== track || !this.standalone || !this.chainOpen) return
    const heading = this.renderRoot.querySelector<HTMLButtonElement>('.channel-name button')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'start', inline: 'nearest' })
  }

  protected override render() {
    this.presentControls(this.editVisit ?? this.owner)
    if (!studiosReady()) return this.missing
      ? html`<p role="alert">${this.spec.title} could not load. Check the connection, then reload the page.</p>`
      : html`<p role="status">Opening ${this.spec.title}…</p>`
    const track=this.spec.bus
    if (!this.standalone || this.stripElsewhere || !track) return this.instrument()
    if (this.spec.console) return html`<div class="console-face">${this.instrument()}</div>`
    const jump = html`<button type="button" class="channel-jump" @click=${() => this.showChannel()}>
      <span>${trackName(track)}</span>
      <strong>Channel &amp; FX ↓</strong>
    </button>`
    // Only a framed editor has a title button. Keep unframed tools accessible
    // and keep the instrument mounted when its separate rack is hidden.
    const visible = this.chainOpen || this.parentElement?.localName !== 'studio-window'
    return html`<section class="app-chain" aria-label=${trackName(track)+' signal chain'}>
      ${jump}
      ${this.instrument()}
      ${cache(visible ? html`
        ${this.effects.channel(track, {
          haptics: this.haptics, localRoutes: true, scene: this.owner, sampleRate: this.audio?.sampleRate, reader: this.sourceAudio?.meterLevels,
          enabled: this.audible, paused: !this.playing,
        })}
        ${this.effects.render(track, this.audible, this.audio?.sampleRate, !this.playing, this.sourceAudio?.meterLevels)}
      ` : html``)}
    </section>`
  }
  /** Resolve only the inputs the editor declares. A preview can request a
   * still picture even while the same app is running in its own window. */
  private editor(tag: ReturnType<typeof unsafeStatic>, needs: readonly AppNeed[]) {
    const inputs: Record<string, unknown> = {}
    let preview = false
    for (const need of needs) {
      switch (need) {
        case 'jog': inputs.jog = this.standalone ? this.audio?.jog : undefined; break
        case 'muted': inputs.muted = !this.audible; break
        case 'paused': inputs.paused = !this.playing; break
        case 'preview': preview = !this.standalone; break
        case 'live': inputs.live = this.settings; break
        case 'running': inputs.running = this.playing; break
        case 'scene': inputs.scene = this.owner; break
        case 'readTick': inputs.readTick = this.audio?.readTick; break
        case 'readClock': inputs.readClock = this.readBeamClock; break
        case 'camera': inputs.camera = this.rig?.camera; break
        case 'avenueMeter': inputs.avenueMeter = this.audio?.avenueMeter; break
        case 'readField': inputs.readField = this.sourceAudio?.readField; break
        case 'doused': inputs.doused = !!this.doused; break
        case 'windowLive': inputs.live = this.standalone ? this.settings : undefined; break
        case 'windowRig': inputs.rig = this.standalone ? this.rig : undefined; break
        case 'windowRunning': inputs.running = this.standalone && this.playing; break
        default: inputs[need] = this[need]
      }
    }
    // Both a standalone instrument and the selected Mixer strip receive
    // the same transport. Extra inputs stay with the app definition.
    if (this.spec.bus || this.app === 'beatdevil') {
      const audio = this.sourceAudio
      if (this.app === 'panford' || this.app === 'leakypipe' || this.app === 'steel' || this.app === 'sankyoku')
        inputs.musicInput = this.musicInput
      return html`<${tag} .settings=${this.settings} .base=${this.base ?? this.settings} .pins=${this.pins}
        .scene=${this.owner} .running=${this.playing && this.audible} .readTime=${this.readTime}
        .beatClock=${audio?.readStep} .readTick=${audio?.readTick} .meterLevels=${audio?.meterLevels}
        .readVoice=${this.readVoice} @instrument-note=${this.play} @begin-voice=${this.beginVoice}
        @clear-tail=${this.clearTail} ?preview=${preview} ${properties(inputs)}></${tag}>`
    }
    return html`<${tag} .settings=${this.base ?? this.settings} .editVisit=${this.owner} .pins=${this.pins}
      ?preview=${preview} ${properties(inputs)}></${tag}>`
  }

  private instrument() {
    const definition = definitions[this.app]
    const tag = unsafeStatic(definition.element)
    if (this.app === 'loupe') return html`<loupe-controls .options=${this.loupe ?? loupeDefaults}></loupe-controls>`
    if (this.spec.group === 'Tools') return html`<${tag} .editVisit=${this.owner}
      .settings=${this.settings} .pins=${this.pins} .rig=${this.rig}></${tag}>`
    if (this.app === 'sensor') return html`<sensor-studio .owner=${this.owner} ?preview=${!this.standalone}
      .settings=${this.settings} .authored=${this.base ?? this.settings} .paused=${!this.playing}
      .playing=${this.audible} .pins=${this.pins}></sensor-studio>`
    if (this.app === 'encascada') {
      // The encyclopedia is the one large app that doesn't need to start
      // with the simulator. Share the same module between the tile and window.
      const show = () => html`<encascada-book .renderer=${this.renderer} ?preview=${!this.standalone}></encascada-book>`
      // Lending the preview renderer to a library must leave the page mounted.
      if (customElements.get('encascada-book')) return show()
      return guard([], () => until(
        import('@waterfallsim/studio/ui/encascada/encascada-book').then(
          show,
          // The browser remembers a module it failed to fetch, so opening the
          // window again can't ask for it a second time.
          () => html`<p role="alert">Encascada could not load. Reload the page to try again.</p>`,
        ),
        html`<p role="status">Opening Encascada…</p>`,
      ))
    }
    if (this.app === 'history') return html`<history-browser .history=${this.history} .sessions=${this.sessions} ?preview=${!this.standalone}></history-browser>`
    if (this.app === 'ditto') return html`<ditto-editor .scene=${this.sceneName ?? ''} ?preview=${!this.standalone}></ditto-editor>`
    if (this.app === 'waterfallscript') return html`<script-listener .session=${this.scriptHost?.session} .hostApp=${this.scriptHost} .visit=${this.owner} .settings=${this.base ?? this.settings} .live=${this.settings} .pins=${this.pins}
      .sceneName=${this.sceneName} .running=${this.playing} .readTime=${this.readTime}
      .meters=${this.audible ? this.audio?.meterLevels : undefined} .sampleRate=${this.audio?.sampleRate} .readOpened=${this.readOpened} .history=${this.history} .moving=${this.moving} .readOpenApps=${this.readOpenApps} .noHdr=${this.noHdr} ?preview=${!this.standalone}></script-listener>`
    if (this.app === 'onair') return html`<on-air .broadcast=${this.broadcast} .audible=${this.audible} ?preview=${!this.standalone}></on-air>`
    if (this.app === 'orbita') return html`<clock-studio .editVisit=${this.owner} .base=${this.base} .settings=${this.settings} .pins=${this.pins} .audio=${this.sourceAudio}
      .enabled=${this.audible} .paused=${!this.playing}></clock-studio>`
    if (this.app === 'spectra') return html`<${tag} .audio=${this.audio}
      .playing=${this.playing} .audible=${this.audible} .settings=${this.settings}></${tag}>`
    if (this.app === 'interface') return html`<${tag} .editVisit=${this.owner} .settings=${this.settings} .base=${this.base ?? this.settings} .pins=${this.pins}></${tag}>`
    return this.editor(tag, definition.needs)
  }
}
customElements.define('instrument-view', InstrumentView)
