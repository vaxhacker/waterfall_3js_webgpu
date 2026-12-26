/**
 * The shell: <cascade-lab>, the one element on the page. It owns the Lab, puts
 * every window and button on the screen, and passes on what people do with
 * keys, menus and controls. What a window shows is in its own file.
 */
import './interface/events/event-capture'
import { toolPointer } from './interface/apps/tools/tool-pointer'
import { waitPointer } from './interface/windows/wait-pointer'
import { focusWindow } from './interface/controls/events'
import { appearanceOnly, updateWindowStyle } from './interface/windows/window-theme'
import { forgetArrivals, levelsTaken } from './simulation/sound/mixer/arrival'
import { applyPatch, finitePatch, isolatedAudioEdit, selectors } from './simulation/settings/recipe'
import { riverView } from './simulation/water/river/river-view'
import { performMacros } from './simulation/tours/built-in/macro-sessions'
import { goesAlong } from './simulation/tours/transitions/slides'
import { type Driver, Drivers, type SettingHold } from './simulation/modulation/drivers'

import './interface/scenes/crossfader/crossfader'
import './interface/windows/studio-glass'
import type { VoiceId } from './simulation/sound/voice'
import type { MixAction } from './interface/scenes/crossfader/crossfader'
import { framingKeys } from './simulation/camera/framing'
import './interface/controls/action'
import './interface/shell/launch'
import type { LaunchStatus } from './interface/shell/launch'
import './interface/capture/replay'
import type { InstantReplay } from './interface/capture/replay'
import './interface/performance/benchmark'
import type { ScorePanel } from './interface/performance/benchmark'
import { Vector3 } from 'three'
import './interface/capture/photo/photo'
import type { PhotoStudio } from './interface/capture/photo/photo'
import './interface/capture/recorder'
import './interface/capture/broadcast/on-air-badge'
import './interface/capture/broadcast/on-air-light'
import { Broadcast } from './interface/capture/broadcast/broadcast'
import { CrashCheckpoint } from './interface/shell/crash-checkpoint'
import type { ClipRecorder } from './interface/capture/recorder'
import './interface/camera/probe/probe'
import { loupeDefaults, type LoupeSettings, type SceneLoupe } from './interface/camera/loupe/loupe'
import type { DyeAction } from './interface/water/dye/dye'
import { ProbeController, type ProbeShell } from './interface/camera/probe/probe-controller'
import './interface/modulation/macros/scene-macros'
import './interface/sound/mixer/mixer'
import './interface/sound/mixer/volume-panel'
import './interface/picture/color/color-console'
import type { ColorConsole } from './interface/picture/color/color-console'
import type { VolumePanel } from './interface/sound/mixer/volume-panel'
import { type SceneOwner, sceneToken } from './interface/scenes/loaded-scenes'
import { SceneOwners } from './interface/scenes/scene-owners'
import { Steering } from './interface/camera/steering'
import { MixController, type MixShell } from './interface/scenes/crossfader/mix-controller'
import { spareHeld, TourController, type TourShell } from './interface/tours/tour-controller'
import { EditHistoryController, type Arrival, type EditedScene, type HistoryShell, type Opened, type Reopening } from './interface/history/edit-history-controller'
import { difference } from './simulation/history/edit-history'
import { eventLog, type Level } from './simulation/events/event-log'
import { EventWatch } from './interface/events/event-watch'
import { streamTitles } from './interface/tours/titles/stream-titles'
import { TitlePreview } from './interface/tours/titles/title-preview'
import { TourTitles } from './interface/tours/titles/tour-titles'
import './interface/tours/titles/title-overlay'
import { SettingGlides, type GlideEdit } from './interface/settings/setting-glides'
import './interface/apps/studio-launch'
import './interface/settings/explorer/settings-explorer'
import { AchievementWatch } from './interface/achievements/watch'
import './interface/objects/objects'
import { holdAction } from './interface/controls/hold-action'
import { isToolApp, toolForApp, toolIds, type ToolApp } from './interface/apps/tools/tool-catalog'
import { bindWorks } from './simulation/water/headworks/headworks'
import { keepGrown } from './simulation/plants/moss/moss-growth'
import { unlinkRiver } from './simulation/water/river/river-link'
import { hasMixture } from './simulation/water/liquids/liquid-mix'
import { cameraMoves } from './simulation/camera/camera'
import { airState } from './simulation/core/environment'
import { mapValues } from './simulation/core/typed'
import { carryFeedback, modulate, retune, retuneEdit, type MappingEdit } from './simulation/modulation/modulation'
import { editRoute, setConnection } from './simulation/modulation/routing'
import type { Reading } from './renderer/camera/probe/probe'
import { readShare, readTour } from './simulation/scenes/sharing/share'
import { AgentController, type AgentShell } from './interface/agents/agent-controller'
import { readCredit } from './simulation/scenes/sharing/shared-document'
import './interface/scenes/sharing/link-button'
import { leftBehind, reloadAfterFailure, resumeAfterReload, retried, version, versionLabel } from './interface/shell/release'
import type { Intro } from './simulation/tours/tour-intro'
import {
  tours,
  parseTour,
  sceneIndex,
  type Follow,
  type Tour,
  withFollow,
} from './simulation/tours/tours'
import './interface/tours/tour-library'
import { cueChooser, isListed, tourHold, type TourEditor } from './interface/tours/tours'
import { LitElement, html, nothing } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import { cache } from 'lit/directives/cache.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { Lab } from './lab'
import { shotSettings } from './interface/camera/moves/motion-layout'
import { resetCameraSettings } from './simulation/camera/lens/lens'
import { copySettings, defaults, type Parameter, preset, presets, tools, type Settings, type Tool } from './simulation/settings/settings'
import { brand } from './brand'
import './interface/shell/identity'
import './interface/shell/release-notes'
import { icon, logo } from './interface/controls/icons'
import { action } from './interface/shell/shared'
import { shellStyles } from './interface/shell/style'
import './interface/water/pour/pour'
import './interface/water/skipping/skipping'
import './interface/windows/tip'
import './interface/windows/studio-window'
import { WindowController, type WindowId, type WindowShell } from './interface/windows/window-controller'
import { smallScreen } from './interface/windows/small-screen'
import { JumpController, type JumpShell } from './interface/settings/jumps/jump-controller'
import './interface/modulation/sidechain/sidechain'
import './interface/apps/instrument-view'
import { type Lender, lentTo } from './interface/apps/app-feeds'
import { properties } from './interface/apps/app-properties'
import type { SentSurge } from './interface/water/surges/lip-launcher'
import type { PoolTap } from './interface/water/ripples/pool-basin'
import { prepareBehindOpening } from './interface/scenes/pictures/behind-opening'
import { warmFonts } from './interface/windows/warm-fonts'
import { handheldScreen } from './renderer/shell/first-device'
import './interface/apps/instrument-menu'
import {appDirectory, type AppId} from './interface/apps/app-directory'
import type { SceneVisit } from './interface/encyclopedia/pages/scene-visit'
import { instruments, isOpaque, type InstrumentId } from './interface/apps/instrument-catalog'
import { replants } from './interface/plants/growroom/growroom-settings'
import { repeat } from 'lit/directives/repeat.js'
import type { StudioWindow } from './interface/windows/studio-window'
import { shippedPicture } from './simulation/scenes/shipped-pictures'
import { PictureCache, ScenePictures, type PictureRequest } from './interface/scenes/pictures/scene-pictures'
import './interface/math/math'
import './interface/scenes/browser'
import { randomScene, type Shuffle } from './simulation/scenes/sharing/config'
import './interface/scenes/studio'
import './interface/scenes/sharing/scene-sharing'
import type { SceneSharing, SharingHost } from './interface/scenes/sharing/scene-sharing'
import './interface/capture/image-preview'
import type { ImagePreview } from './interface/capture/image-preview'
import type { SceneStudio, StudioMode } from './interface/scenes/studio'

const hints: Record<Tool, string> = {
  Orbit: 'Drag to orbit · Scroll to zoom · Shift + drag to pan',
  Pour: 'Hold and drag over the pool to pour',
  Splash: 'Click or flick to toss water · B freezes and orbits the spray',
  Skip: 'Click to aim or drag across the pool to skip a stone',
  Drop: 'Click to drop · Flick to throw · Choose the object with the arrow',
}
const help = [
  ['Orbit, zoom, pan', 'Drag · Scroll · Shift + drag'],
  ['Orbit with any tool', 'Alt + drag'],
  ['Select tool · Drop stick', '1 – 5 · 6'],
  ['Fly · Lift · Boost', 'WASD · Q/E · Shift'],
  ['Turn upside down', 'I'],
  ['Randomize · Scene JSON', 'X · J'],
  ['Undo · Redo', 'Ctrl/⌘ Z · Shift Z'],
  ['History', 'Hold Undo'],
  ['Pause or resume', 'Space'],
  ['Step 1/120 second', '.'],
  ['Freeze and orbit droplets', 'B'],
  ['Reset camera and lens', 'R'],
  ['Wide view of the falls', 'Shift + R'],
  ['Previous or next scene', '← → · [  ]'],
  ['Random scene', '0'],
  ['A/B scene crossfader', '/'],
  ['Previous or next tour cue', '← → · PgUp PgDn'],
  ['First or last cue', 'Home · End'],
  ['Hold or resume tour', 'T'],
  ['Leave presentation view', 'Esc'],
  ['Show equations', 'M'],
  ['Explorer · every setting, tags and changes', 'N · Y'],
  ['Open the setting on an Explorer row', 'Shift Enter'],
  ['Scene macros', 'K'],
  ['Channel mixer', 'L'],
  ['Input and sidechain', 'O'],
  ['K0LORS · color EQ, palette, tone and zones', 'G'],
  ['Loupe · click to pin, wheel to zoom', '7'],
  ['Open the focused tool editor', 'Hold · ↓'],
  ['Volume, from the sound button', 'Hold · ↓'],
  ['Probe · pin or drag a ramp', 'P'],
  ['Photo · up to 16K', 'Shift P'],
  ['Quick PNG', 'C'],
  ['Copy PNG', 'Shift C · Ctrl/⌘ C'],
  ['Record / stop video', 'V'],
  ['Browse tours · Instant replay', 'F · U'],
  ['Hide or show controls', 'H'],
  ['Keyboard shortcuts', '?'],
]
/** The page was reloaded or reached with Back or Forward, so its link has been followed before. */
const cameBack = () => performance.getEntriesByType('navigation').some((entry) =>
  entry instanceof PerformanceNavigationTiming && (entry.type === 'reload' || entry.type === 'back_forward'))
type Popup = 'tours' | 'presets' | 'help' | null
/** Whether this chooses something that stays in its scene with all it brings. */
const chooses = (patch: Partial<Settings>) => selectors.some((key) => patch[key] !== undefined && !goesAlong(key))

/** What the scene hands to every open window. */
interface WindowView {
  live: Settings
  base: Settings
  frame: () => Settings
  scene: string | number
  owner: SceneOwner
  sceneName: string | undefined
}

export class CascadeLab extends LitElement implements HistoryShell, ProbeShell, WindowShell, JumpShell, MixShell, TourShell, AgentShell {
  static override styles = shellStyles
  readonly lab = new Lab()
 private readonly pictures = new ScenePictures(
   new PictureCache(document.querySelector<HTMLMetaElement>('meta[name=cascade-version]')?.content ?? '', shippedPicture),
 )
 private readonly requestPicture = (event: Event) => {
   this.pictures.request((event as CustomEvent<PictureRequest>).detail)
 }
  readonly achievements = new AchievementWatch(this, () => this.lab.ready && !this.lab.sim.paused, () => {
    const { lab } = this
    if (!lab.ready || this.tour || this.tours.track.active || this.tours.presenting) return
    return {
      now: this.editable, loaded: this.loadedScene,
      live: { time: lab.sim.time, input: !!lab.chain.mode, sound: lab.audio.state === 'running', works: lab.sim.works },
    }
  })
  /** The last picture is standing still until the next scene is ready. */
  waiting = false
  private get index() {
    return this.lab.index
  }
  private get score() {
    return this.renderRoot.querySelector<ScorePanel>('score-panel')!
  }
  private get photo() {
    return this.renderRoot.querySelector<PhotoStudio>('photo-studio')!
  }
  /** Photo or a benchmark is using the picture. */
  get pictureTaken() {
    return this.photo.busy || this.score.busy
  }
  private takePhoto = () => {
    if (this.recorder.busy || this.replay.busy) return this.hint('Finish recording or replay before opening Photo.')
    this.popup = null
    this.photo.open(this.lab)
    this.requestUpdate()
  }
  private readonly broadcast = new Broadcast(() => this.lab.audio, () => {
    const { chain } = this.lab
    return chain.mode !== 'Mic' && chain.testing !== 'Mic' && chain.pending !== 'Mic'
  })
  private readonly checkpoint = new CrashCheckpoint()
  private readonly liveSwitch = () => this.lab.crossfader?.switcher
  private readonly fadeProgram = () => {
    this.lab.programFade.toggle(performance.now())
    this.lab.invalidate()
    this.requestUpdate()
  }
  tourStopped() {
    if (!this.broadcast.active) this.checkpoint.clear()
  }
  private readonly keepScene = () => {
    const { broadcast, lab, tour } = this
    if (!broadcast.active && this.checkpoint.streaming) this.checkpoint.clear()
    if (!lab.ready || lab.switching || (broadcast.active ? !broadcast.onAir : !tour)) return
    this.checkpoint.save(this.session, broadcast.onAir, tour?.current)
  }
  private get recorder() {
    return this.renderRoot.querySelector<ClipRecorder>('clip-recorder')!
  }
  private get replay() {
    return this.renderRoot.querySelector<InstantReplay>('instant-replay')!
  }
  private showReplay = () => {
    if (this.recorder.busy) return this.hint('Finish recording before using instant replay.')
    this.popup = null
    this.lab.keys.clear()
    this.replay.open(this.lab, this.canvas)
    this.requestUpdate()
  }
  private record = () => {
    if (this.replay.busy) return this.hint('Turn off instant replay before recording video.')
    this.popup = null
    this.lab.keys.clear()
    this.recorder.open(this.lab, this.canvas)
    this.requestUpdate()
  }
  private get imagePreview() {
    return this.renderRoot.querySelector<ImagePreview>('image-preview')!
  }
  private get studio() {
    return this.renderRoot.querySelector<SceneStudio>('scene-studio')!
  }
  private get sharing() {
    return this.renderRoot.querySelector<SceneSharing>('scene-sharing')!
  }
  private get dialogOpen() {
    return this.imagePreview.opened || this.sharing.showing || !!this.studio.shadowRoot?.querySelector('dialog[open]')
  }
  private readonly sharingHost: SharingHost = {
    scene: () => this.lab.json(),
    openScene: json => this.applyShared(json),
    openTour: tour => this.tours.open({ ...tour, shared: true }),
    worked: () => {
      const { owners: { onScreen }, tour: player } = this
      return onScreen.some(({ edited }) => edited) || (this.mix.blended && !onScreen.every(({ shared }) => shared)) ||
        (!!player && !player.tour.shared && !isListed(player.tour))
    },
    session: () => {
      const state = this.snapshot()
      return () => {
        try {
          this.restoreSession(state)
        } catch (error) {
          this.hint('This scene could not be restored', 'Warning', error)
          return false
        }
        this.hint('Back to what you had')
        return true
      }
    },
  }
  private share() {
    this.popup = null
    this.lab.keys.clear()
    this.sharing.share(this.tour?.tour)
    this.requestUpdate()
  }
  private applyText(json: string, shared: boolean) {
    this.lab.applyScene(json, () => this.tours.reset(), shared ? this.lab.ownLevel : undefined)
    this.owners.single = {}
    this.owners.open()
    forgetArrivals()
    for (const scene of this.owners.onScreen) scene.shared = shared
  }
  applyShared(json: string) {
    this.applyText(json, true)
    this.edits.expect = 'link'
    const mix = this.lab.crossfader
    for (const slot of mix ? [mix.slot('A'), mix.slot('B')] : []) this.owners.loaded.set(slot, slot.settings)
    this.menu(null)
    this.hint('Shared scene loaded')
  }
  private open(mode: StudioMode) {
    this.popup = null
    this.lab.keys.clear()
    void this.studio.open(mode, mode === 'json' ? this.lab.json() : '', (text, shared) => {
      this.applyText(text, shared)
      this.edits.expect = 'import'
      // Text applied by hand is worth a way back, whoever wrote it.
      this.owners.current.edited = true
      this.requestUpdate()
    }, this.owners.fromOthers)
    this.requestUpdate()
  }
  shuffle(e: CustomEvent<Shuffle>) {
    const { edited } = this.owners.current
    this.tours.reset()
    this.edits.expect = 'shuffle'
    this.owners.open()
    this.owners.next()
    // A remix keeps much of the scene it starts from.
    if (e.detail.remix) this.owners.single.edited = edited
    const { index, settings } = randomScene(this.lab.settings, e.detail)
    this.lab.index = index
    this.lab.settings = settings
    this.lab.clear()
    this.requestUpdate()
  }
  private flip() {
    this.setEdited({ ...this.editable, inverted: !this.editable.inverted })
    this.popup = null
    this.updateLayout()
  }
  stick(action: 'Fire' | 'Pool' | 'Lift') {
    const { hearth } = this.lab.sim
    if (action === 'Lift') hearth.lift()
    else hearth.toss(this.lab.live, action)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private release = (event: KeyboardEvent) => this.lab.keys.delete(event.key.toLowerCase())
  private clearKeys = () => this.lab.keys.clear()
  /** The text field last typed in, and when. */
  private typing: { field: Element; at: number } | undefined
  private popup: Popup = null
  magnifying = false
  loupeSettings = { ...loupeDefaults }
  private helpSection: 'Controls' | 'Changes' | 'Credits' = 'Controls'
  math = false
  /** What the open windows were given last, while they are out of sight. */
  private held: WindowView | undefined
  /** The person asked for less motion. */
  readonly calm = matchMedia('(prefers-reduced-motion: reduce)')

  // Topics with a file of their own. They reach each other through the shell.
  readonly owners = new SceneOwners(this.lab, () => this.tours.shared)
  private readonly steering = new Steering(this.lab, this.owners, () => !!this.tour)
  readonly edits = new EditHistoryController(this)
  readonly probe = new ProbeController(this)
  readonly windows = new WindowController(this)
  private readonly jumps = new JumpController(this)
  readonly mix = new MixController(this)
  readonly tours = new TourController(this)
  readonly agent = new AgentController(this)
  private get tour() {
    return this.tours.player
  }
  private readonly events = new EventWatch(this, () => {
    const { lab } = this
    return {
      ready: lab.ready, adapter: lab.adapterLabel, scene: presets[lab.crossfader?.active.index ?? this.index]?.name, tour: this.tour?.tour.name,
      mix: !!lab.crossfader, sound: lab.audio.state, fit: lab.fit?.level, stream: this.broadcast.state,
      streamNote: this.broadcast.message,
    }
  })
  /** The titles of tours over the picture. The stream lays them over its own. */
  private readonly titles = new TourTitles(this, () => {
    const { lab, tour } = this
    return {
      ready: lab.ready, start: tour?.cued ? undefined : tour?.start, intro: tour?.tour.intro,
      moving: lab.switching || this.tours.track.active || this.tours.destination !== null || !!tour?.departing || this.mix.blended,
      paused: lab.sim.paused, calm: this.calm.matches,
    }
  })
  private readonly titlePreview = new TitlePreview(this, this.titles, () => this.canvas)
  private readonly readSignalTime = () => this.lab.sim.signalTime
  private readonly readSimTime = () => this.lab.sim.time
  private readonly readOpened = () => this.owners.opened
  private readonly readTargetDistance = () => this.lab.camera.targetDistance
  private readonly readTransit = () => this.lab.sim.transit
  private readonly readTurn = () => this.lab.sim.surges.turn
  private readonly readTerrain = () => this.lab.sim.terrain
  private readonly readLand = () => this.lab.land
  private readonly readQuench = () => this.lab.sim.quench
  private readonly readMotes = () => this.lab.sim.motes
  private readonly readPaces = () => this.lab.sim.paces
  private readonly readSpheres = () => this.lab.sim
  dyeAction = (event: CustomEvent<DyeAction>) => {
    let done = true
    const { lab } = this
    if (event.detail === 'pick') {
      this.probe.askDye()
      return done
    }
    if (typeof event.detail === 'object') {
      this.probe.askPigment(event.detail.pigment)
      return done
    }
    if (event.detail === 'fill') {
      const live = modulate(this.editable, lab.sim.signalTime, lab.chain)
      done = lab.sim.dye.prime(live,lab.sim.time,lab.sim.terrain,true,lab.sim.transit.coilLead(live))
      this.hint(done
        ? 'Dye filled · Undo clear restores the previous trace'
        : 'Choose a continuous or pulsed feed and a dye lead-in')
    } else if (event.detail === 'clear') {
      lab.sim.dye.wash()
      this.hint('Dye cleared · Undo clear restores the last trace')
    } else if (event.detail === 'undo') {
      done = lab.sim.dye.undoWash()
      this.hint(done ? 'Dye restored' : 'No cleared dye in this scene')
    } else if (lab.sim.dye.dispense(modulate(this.editable, lab.sim.signalTime, lab.chain))) {
      this.hint(lab.sim.paused ? 'Dye placed · Space resumes' : 'Dye released')
    } else {
      done = false
      this.hint('No dye released · check the live dose and frozen fraction')
    }
    lab.invalidate()
    this.requestUpdate()
    return done
  }

  // For the probe, which needs the picture to itself
  get covered() {
    return !!this.popup || this.hiddenUI || this.tours.presenting
  }
  clearPicture() {
    this.stopLoupe()
    this.hiddenUI = false
    if (this.message === hints[this.lab.tool]) this.message = ''
  }
  closePopup() {
    this.popup = null
    this.updateLayout()
  }

  /** The button last pressed with a pointer. Any key turns :focus-visible on
   * in Chrome, so that cannot tell a clicked button from one reached by Tab. */
  private clicked: EventTarget | undefined
  hiddenUI = false
  error = ''
  private message = ''
  private timer = 0
  readonly drivers = new Drivers()
  /** What the hand holds. An A/B mix and a plain morph still go by rules of their own. */
  private get inHand() {
    return this.heldAbove('move')
  }
  private heldAbove(driver: Driver) {
    return this.lab.crossfader || (this.tours.track.active && !this.tour) ? undefined : this.drivers.above(driver)
  }
  readonly glides = new SettingGlides(this, {
    settings: () => this.editable,
    // A macro among them leaves alone what has a move of its own.
    tune: (patch) => {
      const before = this.editable
      this.tune(patch, undefined, this.heldAbove('scene'))
      this.edits.wentOn(before, this.editable)
    },
    // A tour that goes on to its next scene leaves a move alone, like the hand.
    // A morph that waits for its scene to be built has a destination already.
    owners: () => this.tour ? [this.tour] : [this.owners.current, this.tours.track.active, this.tours.destination],
    hold: (held) => this.drivers.take('move', held, this.editable, this.lab.live),
    goOn: (first, keys) => this.edits.goOn(first, keys),
    held: () => this.photo.busy,
  })
  private focusTours() {
    const button = this.renderRoot.querySelector<HTMLElement>('.tour-options')
    if (button) focusWindow(button)
  }
  private tourPicker: { editor: TourEditor; cue: number; scene: number } | undefined
  get editable() {
    return this.lab.crossfader?.active.settings ?? this.lab.settings
  }
  private get loadedScene() {
    // A morph moves every setting by itself. Compare again once it arrives.
    return this.tours.track.active ? this.editable : this.owners.loaded.of(this.owners.current, this.editable)
  }
  private choosePreset(index: number) {
    if (this.tourPicker) {
      const { editor, cue } = this.tourPicker
      this.menu(null)
      if (editor.isConnected && presets[index]) editor.chooseScene(cue, presets[index].name)
      return
    }
    if (this.mix.choose(index)) this.menu(null)
    else this.load(index)
  }
  /** Nobody is watching. Viewers of a stream still are when the tab is hidden. */
  private get away() { return document.hidden && !this.broadcast.active }
  get interrupted() {
    return !!this.popup || this.away || this.dialogOpen
  }
  private randomButton() {
    return html`<button class="square" aria-label="Random scene" aria-keyshortcuts="0" data-tip="Go to a random scene (0)."
      @click=${this.tours.randomScene}>${icon('die', 17)}</button>`
  }
  morphInto(arrival: Opened) {
    this.tours.morphInto(arrival)
  }
  /** What the history compares after every update. */
  get edited(): EditedScene {
    const { lab, tours: { destination } } = this
    return {
      ready: lab.ready, index: lab.crossfader?.active.index ?? lab.index, settings: this.editable, owner: this.owners.current, mix: lab.crossfader,
      moving: this.mix.suspended || this.renderRoot.querySelector<ScorePanel>('score-panel')?.busy ? 'score'
        : this.tour ? 'tour' : this.tours.track.active || destination !== null ? 'morph' : undefined,
      heading: this.tour || destination === null ? undefined : destination,
      heldVolume: lab.audio.ceiling,
    }
  }
  /** Nobody has opened or changed anything since. */
  private untouched({ index, settings, owner }: EditedScene) {
    const now = this.edited
    return now.index === index && now.owner === owner && !now.mix && !now.moving && !difference(settings, now.settings).size
  }
  given(owner: SceneOwner) {
    const loaded = this.tours.track.active ? undefined : this.owners.loaded.known(owner)
    return loaded && this.achievements.givenTo(loaded)
  }
  /** The settings someone changed by hand, as they were before. */
  private byHand(owner: SceneOwner, now: Settings) {
    const loaded = this.owners.loaded.known(owner)
    return loaded && difference(now, { ...loaded, ...this.given(owner) }).after
  }
  countFrom(owner: SceneOwner, start: Settings) {
    const loaded = this.owners.loaded.known(owner)
    if (loaded) this.achievements.returned(loaded, difference(loaded, start).after as Partial<Settings>)
  }
  halt() {
    this.tours.reset()
    this.updateLayout()
  }
  say(message: string) {
    this.hint(message, null)
  }
  /** Put a state from the history on screen. */
  arrive({ index, settings, loaded, start, shared, edited, given, sameVisit }: Arrival) {
    const { lab, achievements, owners } = this
    // A slow change that was taken back must not go on.
    this.glides.stop()
    if (!loaded) {
      // An applied mix can add something shared to a scene, or take it away.
      this.owners.current.shared = shared
      this.owners.limitVolume()
      const base = this.editable
      const next = { ...settings, lfoClock: base.lfoClock }
      const patch = difference(base, next).after as Partial<Settings>
      this.applyEdit(base, next, patch)
      // Taking a camera move back in a pause does not start the one before.
      if (cameraMoves.some((key) => key in patch)) this.steering.rest()
      // A tour has no loaded copy until someone edits its scene.
      if (start && !owners.loaded.known(owners.current)) owners.loaded.set(owners.current, start)
      const known = owners.loaded.known(owners.current)
      const initial = known && start ? difference(known, start).after as Partial<Settings> : undefined
      achievements.returned(known, initial ? { ...initial, ...given } : given, patch)
      return
    }
    const mix = lab.crossfader
    if (!sameVisit) forgetArrivals()
    // As with any other scene, the limit comes from what is playing now.
    if (mix) Object.assign(mix.active, { shared, edited, steered: undefined, token: undefined, before: undefined })
    else this.owners.single = { shared, edited }
    this.owners.limitVolume()
    if (mix) {
      mix.active.index = index
      mix.edit(settings)
      this.owners.loaded.set(mix.active, loaded)
      lab.holdVolume()
      this.mix.sync('active')
      lab.prepareSwitch(lab.settings)
    } else {
      if (!sameVisit) this.owners.open()
      lab.index = index
      lab.settings = settings
      this.owners.loaded.set(this.owners.single, loaded)
      lab.holdVolume()
      lab.clear()
    }
    achievements.returned(owners.loaded.known(owners.current), given)
    this.requestUpdate()
  }
  canvas!: HTMLCanvasElement
  readonly updateLayout = () => {
    this.lab.invalidate()
    this.requestUpdate()
  }
  private readLink = async (change?: Event) => {
    // For a day there were greeting cards. Their links open as the tour they hold.
    if (location.hash.startsWith('#card=')) history.replaceState(history.state, '', location.hash.replace('#card=', '#tour='))
    const hash = location.hash
    if (this.sharing.follow(hash)) return
    if (!/^#(?:scene|p|t|tour)=/.test(hash)) return
    try {
      if (hash.startsWith('#t=') || hash.startsWith('#tour=')) {
        const selected = await readTour(hash)
        if (location.hash !== hash || !this.isConnected) return
        // A link followed later on replaces a scene, so keep the way back.
        if (change) this.sharing.open({ title: selected.name, tour: selected }, true)
        else this.sharingHost.openTour(selected)
        return
      }
      const json = await readShare(hash)
      if (location.hash !== hash || !this.isConnected) return
      if (change) this.sharing.open({ title: readCredit(JSON.parse(json).title, undefined).title ?? '', scene: json }, true)
      else this.applyShared(json)
    } catch (error) {
      if (location.hash === hash) this.hint('This link is invalid or out of date.', 'Warning', error)
    }
  }
  /** The text leaves out how each scene loaded, which is long. It says what was changed by hand. */
  private session = () => JSON.stringify({
    ...this.snapshot(), loaded: undefined, originalGiven: undefined,
    byHand: this.tour || this.tours.track.active ? undefined : this.owners.edited.map(([owner, now]) => this.byHand(owner, now)),
  })
  private snapshot() {
    const { arrived, track: { authored } } = this.tours
    return {
      scene: this.lab.json(),
      ceiling: this.lab.audio.ceiling,
      owners: arrived ? [{ shared: this.tour?.tour.shared, edited: !!authored }] : this.owners.all.map(({ shared, edited }) => ({ shared, edited })),
      originalScene: this.mix.original,
      originalGiven: this.mix.originalGiven,
      mixCollapsed: this.mix.folded,
      hiddenUI: this.hiddenUI,
      macrosOpen: this.windows.isOpen('macros'),
      ...this.tours.snapshot(),
      loaded: arrived ? [authored ?? this.lab.settings] : this.owners.loaded.saved(this.owners.all),
    }
  }
  /** A manual retry or update takes precedence over a crash checkpoint. */
  private resumeScene() {
    const interrupted = this.checkpoint.take()
    try {
      const resume = resumeAfterReload()
      const snapshot = resume ?? (leftBehind ? undefined : interrupted?.scene)
      if (!snapshot) return false
      this.restoreSession(snapshot, !resume)
      if (!resume && interrupted?.streaming) this.broadcast.interrupted()
      else if (!resume) this.hint(this.tour ? 'Tour restored' : 'Scene restored')
      return true
    } catch (error) {
      if (interrupted) this.hint('Unable to restore the interrupted scene', 'Warning', error)
      else this.resumeHint('Unable to restore the previous scene', 'Warning', error)
      return false
    }
  }
  /** Takes the text kept over a reload, or a snapshot from this page. */
  private restoreSession(snapshot: string | object, afterCrash = false) {
    const updated = typeof snapshot === 'string'
    const state = updated ? JSON.parse(snapshot) : snapshot
    this.lab.applyScene(state.scene, updated ? undefined : () => this.tours.reset(), state.ceiling ?? undefined)
    const mix = this.lab.crossfader
    this.owners.single = {}
    this.owners.open()
    // An earlier version kept only the limit. Whose it was is unknown then.
    const unknown = !state.owners && typeof state.ceiling === 'number'
    for (const [i, owner] of this.owners.all.entries()) Object.assign(owner, unknown ? { shared: true } : state.owners?.[i])
    this.owners.limitVolume()
    this.owners.loaded.restore(this.owners.all, state.loaded)
    if (mix) {
      this.mix.original = typeof state.originalScene === 'string' ? state.originalScene : undefined
      this.mix.originalGiven = state.originalGiven
      this.mix.folded = state.mixCollapsed === true
      for (const slot of [mix.slot('A'), mix.slot('B')]) {
        this.owners.loaded.usePresetIfMissing(slot, slot.index, slot.settings)
      }
    } else this.owners.loaded.usePresetIfMissing(this.owners.single, this.index, this.editable)
    // Text of an earlier version does not say what was done by hand. Then nothing was.
    if (updated) for (const [i, [owner, now]] of this.owners.edited.entries()) this.countFrom(owner, { ...now, ...state.byHand?.[i] })
    if (updated) this.hiddenUI = !!state.hiddenUI
    if (state.options) this.tours.options = state.options
    // Updating from older previews keeps the live scene, but never resumes a
    // retired automatic show. Explicitly chosen named tours can continue.
    if (state.tour && !(updated && (state.gallery || state.welcoming || state.tour.name === 'Showcase'))) {
      try {
        const tour = updated ? { ...parseTour(JSON.stringify(state.tour)), shared: unknown || !!state.tour.shared } : state.tour
        this.tours.restore(tour, state)
      } catch (error) {
        // An unavailable cue must not discard the restored scene in favour
        // of a stale URL.
        this.resumeHint('Scene restored. The previous tour is unavailable.', 'Warning', error)
        return
      }
    }
    this.windows.set('macros', state.macrosOpen ?? (!!this.tour?.tour.openMacros && !this.tours.presenting))
    if (!afterCrash) this.resumeHint('Scene restored')
  }
  private resumeHint(message: string, level?: Level, cause?: unknown) {
    this.hint(retried ? message : `Updated · ${message}`, level, cause)
  }
  constructor() {
    super()
    try {
      // The choices of LEGEND, an app of version 1.5. Tours have their titles now.
      localStorage.removeItem('cascade.legend.v1')
    } catch {
      // Private windows refuse.
    }
    this.lab.onNozzle = () => { this.owners.current.edited = true }
    this.lab.chain.held = () => this.inHand
    this.addEventListener('hold-setting', (e) => {
      const { lab, editable } = this
      this.drivers.take('hand', (e as CustomEvent<SettingHold>).detail, editable, modulate(editable, lab.sim.signalTime, lab.chain))
      lab.invalidate()
    })
    this.addEventListener('pointerdown', (e) => {
      this.clicked = e.composedPath().find(node => node instanceof HTMLButtonElement)
    }, { capture: true })
    this.addEventListener('tour-saved', (e) => this.tours.saved((e as CustomEvent<Tour>).detail))
    this.addEventListener('get-chain', (e) => {
      const receive = (e as CustomEvent<(chain: Lab['chain']) => void>).detail
      receive(this.lab.chain)
    })
  }
  protected override firstUpdated() {
    this.addEventListener('scene-picture', this.requestPicture)
    this.addEventListener('read-mark', (e) => {
      const read = (e as CustomEvent<(point: Reading['world']) => void>).detail
      read(this.probe.lastMark)
    })
    this.addEventListener('prepare-zones', (e) => this.lab.prepareZones((e as CustomEvent<string>).detail))
    this.addEventListener('prepare-rocks', () => this.lab.prepareRocks())
    this.addEventListener('prepare-surges', (e) => this.lab.prepareSurges((e as CustomEvent<Partial<Settings>>).detail))
    this.addEventListener('prepare-fire', () => this.lab.prepareFire())
    this.pictures.start(this.lab.drawPicture, this.lab.canDrawPicture)
    this.canvas = this.renderRoot.querySelector('canvas')!
    const resumed = this.resumeScene()
    // Keep the restore notice behind the opening artwork until the first frame.
    const openingNotice = this.message
    if (openingNotice) clearTimeout(this.timer)
    let lastFade = 0
    this.lab.onDrawn = canvas => {
      const fade = Math.max(this.lab.stage.blackout, this.lab.stage.liveBlackout)
      if (fade !== lastFade) {
        const titles = this.renderRoot.querySelector<HTMLElement>('title-overlay')
        if (titles) titles.style.opacity = String(1 - fade)
        lastFade = fade
      }
      if (this.broadcast.active || this.broadcast.previewing) this.broadcast.picture.blackout = fade
      this.broadcast.drawScene(canvas)
    }
    this.broadcast.refresh = () => this.lab.invalidate()
    streamTitles(this.titles, this.broadcast)
    this.broadcast.drawHidden = this.lab.drawHidden
    this.broadcast.addEventListener('change', this.keepScene)
    window.addEventListener('pagehide', this.checkpoint.clear)
    this.broadcast.addEventListener('failed', (e) => this.hint('ON AIR · ' + (e as CustomEvent<string>).detail, 'Warning'))
    // Viewers cannot see the library, so the falls keep running behind it.
    this.lab.obscured = () => this.replay.reviewing ||
      !this.broadcast.showingScene && (this.popup === 'presets' || this.popup === 'tours')
    const adjacent = this.lab.suggestedScene
    this.lab.suggestedScene = () => this.tours.suggest(adjacent)
    this.lab.comingScenes = this.tours.comingStops
    this.lab.awaitsChoice = this.tours.awaitsChoice
    this.lab.beforeRender = this.tours.advance
    this.lab.holdsCamera = this.steering.holds
    this.lab.chain.addEventListener('status', () => {
      this.tour?.disarm()
      if (this.lab.chain.mode === 'Mic') {
        this.lab.audio.mute()
        this.broadcast.mixChanged()
      }
      this.requestUpdate()
      this.lab.invalidate()
    })
    const launch = this.querySelector<LaunchStatus>('launch-status')
    let revealed = 0
    this.lab.onStats = () => {
      if (this.tour && !this.broadcast.active) this.keepScene()
      if (!revealed && this.lab.ready) {
        revealed = performance.now()
        // Phones and tablets keep the opening's memory for the first picture.
        if (handheldScreen()) prepareBehindOpening()
        const shown = launch?.reveal(!this.lab.pacer.software)
        if (openingNotice) void Promise.resolve(shown).then(() => {
          // A newer warning takes precedence. The restore was already logged.
          if (this.isConnected && this.message === openingNotice) this.hint(openingNotice, null)
        })
        if (this.broadcast.failed) this.hint(this.broadcast.message, 'Warning')
        warmFonts()
      }
      this.probe.follow()
      this.achievements.follow(this.lab.glance)
      this.achievements.warm(this.lab.sim.hearth)
      this.requestUpdate()
    }
    this.lab.onWait = (waiting) => {
      this.waiting = waiting
      this.requestUpdate()
    }
    this.lab.onLoading = (step, label) => {
      this.events.starting(label)
      if (launch) {
        launch.step = step
        launch.label = label
      }
    }
    this.lab.onPlay = (play, live, stone) => this.achievements.played(play, live, stone)
    this.lab.onPicture = (live) => this.achievements.pictured(live)
    this.lab.needsLiveReadout = () => this.math
    this.lab.onNotice = (message, problem) => this.hint(message, problem === undefined ? 'Information' : 'Warning', problem)
    this.lab.onCopyBlocked = (file) => void this.imagePreview.open(file)
    this.lab.onRecovery = attempt => {
      this.broadcast.sceneRecovering(attempt > 0)
      this.requestUpdate()
    }
    this.lab.onError = (message, cause) => {
      this.events.failed(message, cause)
      console.error(message)
      this.broadcast.sceneLost()
      this.error = message
      this.stopLoupe()
      if (launch) {
        launch.failure = message
        // A page that never drew has nothing to keep but the scene it was given.
        if (revealed || resumed) {
          // Without a device the scene was never tried, so it is not at fault.
          const steady = !this.lab.hasDevice || (revealed > 0 && performance.now() - revealed > 30000)
          launch.retry = () => reloadAfterFailure(this.session, steady)
        }
      }
      this.requestUpdate()
    }
    this.updateLayout()
    window.addEventListener('hashchange', this.readLink)
    this.agent.offer()
    const startup = async () => {
      if (!resumed) await this.readLink()
      const { hash } = location
      // A link that was followed again wins over the scene this tab had. So does a tour, which starts over.
      const goesOn = !resumed && !leftBehind && !/^#(?:t|tour)=/.test(hash) && (!/^#(?:p|scene)=/.test(hash) || cameBack())
      const opened = this.edited
      // A slow disk must not hold up the falls, or take back what someone did in the meantime.
      // With the sound already on, another scene could be louder all at once.
      void this.edits.recover((kept) => {
        if (!goesOn || kept.link !== hash || location.hash !== hash || this.lab.audio.enabled || !this.untouched(opened)) return
        this.lab.audio.ceiling = kept.ceiling
        this.arrive(kept)
        this.edits.recovered()
      })
      if (this.isConnected) await this.lab.start(this.canvas)
    }
    void startup().catch((error) => this.lab.onError(String(error), error))
    if (!handheldScreen()) prepareBehindOpening()
    window.addEventListener('keydown', this.key)
    window.addEventListener('keyup', this.release)
    window.addEventListener('blur', this.clearKeys)
    window.addEventListener('resize', this.updateLayout)
    document.addEventListener('fullscreenchange', this.updateLayout)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.agent.withdraw()
    this.broadcast.stop()
    this.broadcast.removeEventListener('change', this.keepScene)
    window.removeEventListener('pagehide', this.checkpoint.clear)
    this.tours.reset()
    window.removeEventListener('hashchange', this.readLink)
    this.removeEventListener('scene-picture', this.requestPicture)
    this.pictures.dispose()
    this.lab.dispose()
    clearTimeout(this.timer)
    window.removeEventListener('keydown', this.key)
    window.removeEventListener('keyup', this.release)
    window.removeEventListener('blur', this.clearKeys)
    window.removeEventListener('resize', this.updateLayout)
    document.removeEventListener('fullscreenchange', this.updateLayout)
  }
  /** A line over the picture for a moment. The log keeps it, unless its level is null. */
  hint(message: string, level: Level | null = 'Information', problem?: unknown) {
    if (level) eventLog.add({ level, source: 'Message', message, detail: problem })
    this.message = message
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.message = ''
      this.requestUpdate()
    }, 3200)
    this.requestUpdate()
  }
  dismissHint(message: string) {
    if (!message || this.message !== message) return
    clearTimeout(this.timer)
    this.message = ''
    this.requestUpdate()
  }
  menu(name: Popup, e?: MouseEvent) {
    this.helpSection = 'Controls'
    if (name) this.probe.end()
    if (this.popup === 'tours') this.focusTours()
    const picker = this.tourPicker
    if (this.popup === 'presets') {
      const returned = this.mix.stopChoosing(!picker)
      if (picker) this.tourPicker = undefined
      else if (!returned) this.renderRoot.querySelector<HTMLButtonElement>('.scene')?.focus({ preventScroll: true })
    }
    const sameMenu = this.popup === name
    this.popup = sameMenu ? null : name
    if (this.popup !== 'presets') this.tourPicker = undefined
    if (this.popup === 'presets' || this.popup === 'tours') this.lab.keys.clear()
    this.requestUpdate()
    if (picker && !this.popup) void this.updateComplete.then(() => picker.editor.focusScene())
    if ((!e || e.detail === 0) && this.popup && (name === 'presets' || name === 'tours')) {
      void this.updateComplete.then(() => {
        if (this.popup !== name) return
        if (name === 'tours') this.renderRoot.querySelector<import('./interface/tours/tour-library').TourLibrary>('tour-library')?.focusSearch()
        else this.renderRoot.querySelector('preset-browser')?.shadowRoot?.querySelector('input')?.focus({preventScroll:true})
      })
    }
  }
  hide() {
    this.stopLoupe()
    this.probe.end()
    this.hiddenUI = !this.hiddenUI
    this.popup = null
    this.updateLayout()
  }

  // What an app in its window is given and asks for
  private get seenOwner() {
    return this.held?.owner ?? this.owners.current
  }
  private readonly beginLensPick = this.probe.askLens
  private readonly showInstrument = ({ detail }: CustomEvent<InstrumentId>) => this.jumps.toApp(detail)
  private readonly instrumentFromSearch = this.jumps.toOwner
  private readonly openMixer = this.jumps.toMixer
  private readonly openColor = this.jumps.toColor
  private readonly openMacros = this.jumps.toMacros

  /** What an app can ask for, see app-feeds.ts. Only the windows that need a
   * feed read it, with every picture, so nothing here may start anything. */
  private readonly feeds: Lender = {
    // The scene on screen, or the last one that a hidden window has shown
    owner: () => this.seenOwner,
    sceneToken: () => sceneToken(this.seenOwner),
    origin: () => this.loadedScene,
    readOpened: () => this.readOpened,
    history: () => this.edits.history,
    sessions: () => this.edits.sessions,
    // Undo takes back the edit then, and not the tour that it was made in.
    moving: () => (this.edits.undoesEdit ? undefined : this.edited.moving),
    doused: () => this.lab.sim.quench.out,

    // Clocks
    readTime: () => this.readSimTime,
    readWasteTurn: () => this.lab.readWasteTurn,
    black: () => this.lab.programFade.black,
    readSignalTime: () => this.readSignalTime,
    readTurn: () => this.readTurn,

    // The water and what stands in it
    readTransit: () => this.readTransit,
    readQuench: () => this.readQuench,
    readMotes: () => this.readMotes,
    readPaces: () => this.readPaces,
    readSpheres: () => this.readSpheres,
    dye: () => this.lab.sim.dye,
    traceRevision: (live) => {
      const { dye, paused } = this.lab.sim
      const still = paused || live.dyeHold || !live.dyeEnabled || !live.riverEnabled || live.freeze >= 100
      return still ? dye.revision : Number(dye.canUndoWash)
    },
    readTerrain: () => this.readTerrain,
    readLand: () => this.readLand,
    terrain: () => this.lab.sim.terrain,

    // Camera and pictures. Without graphics there is nothing to watch.
    rig: () => this.lab.camera,
    readTargetDistance: () => this.readTargetDistance,
    watchVideo: () => (this.error ? undefined : this.lab.watchVideo),
    watchSky: () => (this.error ? undefined : this.lab.watchSky),
    watchPool: () => (this.error ? undefined : this.lab.watchPool),
    readBeamClock: () => this.lab.readBeamClock,
    readSails: () => this.lab.readSails,
    renderer: () => (this.lab.ready && !this.held && !this.replay.reviewing ? this.lab.preview : undefined),
    loupe: () => this.loupeSettings,

    // The app around the scene
    broadcast: () => this.broadcast,
    readOpenApps: () => this.readOpenApps,
    noHdr: () => (this.lab.hdrAvailable ? undefined : this.lab.hdrMessage),
  }
  private readonly windowFeeds = mapValues(instruments, (app) => lentTo(app, true, this.feeds))
  private readonly previewFeeds = mapValues(instruments, (app) => lentTo(app, false, this.feeds))

  /** The live values for a window. Next to a second scene, or with a blend of
   * liquids, they are the ones from before the two are made into one. */
  private windowValues(id: InstrumentId, { live, frame }: WindowView, separate: boolean) {
    const { unmixed, aged } = instruments[id]
    const { sim } = this.lab
    if (separate && aged && !this.held) return airState(frame(), sim.time, sim.airMotion)
    return separate || unmixed === 'always' ? frame() : live
  }

  private readonly previewInstrument = (id: AppId) => {
    const lab=this.lab
    if (id === 'timeline') return html`<tour-editor preview></tour-editor>`
    if(id === 'widget') return this.score.widgetPreview()
    if(id === 'color') return html`<color-console .base=${this.editable} .sceneKey=${this.index}
      .settings=${lab.live} .reader=${lab.ready ? lab.readColorScope : undefined}></color-console>`
    if (id === 'mixer') return html`<sound-mixer preview .base=${this.editable} .settings=${lab.live} .audioState=${lab.audio.state}
      .reader=${lab.audio.enabled ? lab.audio.meterLevels : undefined}
      .paused=${lab.sim.paused} .sampleRate=${lab.audio.sampleRate}></sound-mixer>`
    if (id === 'input') return html`<side-chain .preview=${lab.chain} .settings=${lab.live}
      .paused=${lab.sim.paused} .playing=${lab.audio.enabled}></side-chain>`
    // The material preview applies the blend once, after modulation.
    const source = instruments[id].unmixed ? modulate(this.editable, lab.sim.signalTime, lab.chain) : lab.live
    return html`<instrument-view .app=${id}
      .settings=${source} .base=${this.editable} .sceneName=${presets[lab.crossfader?.active.index ?? this.index]?.name}
      .audio=${lab.audio} .playing=${!lab.sim.paused} .audible=${lab.audio.state === 'running'}
      ${properties(this.previewFeeds[id], lab.live)}></instrument-view>`
  }

  private appMenu(live: Settings) {
    return html`<instrument-menu .open=${this.windows.apps} .timelineOpen=${this.windows.isOpen('timeline')} .colorOpen=${this.windows.isOpen('color')}
      .mixerOpen=${this.windows.isOpen('mixer')} .inputOpen=${this.windows.isOpen('input')}
      .widgetOpen=${!!this.renderRoot.querySelector<ScorePanel>('score-panel')?.monitor}
      .settings=${live} .audio=${this.lab.audio.state === 'running' && !this.lab.sim.paused ? this.lab.audio : undefined}
      .scope=${this.lab.ready ? this.lab.readColorScope : undefined} .preview=${this.previewInstrument}
      @open-instrument=${this.openApp}></instrument-menu>`
  }
  readonly openApp = ({ detail: id }: CustomEvent<AppId>) => {
    if (id === 'widget') {
      this.showControls()
      this.score.showWidget()
    } else if (id === 'timeline') void this.editTour()
    else if (id === 'color' || id === 'mixer' || id === 'input') void this.jumps.toWindow(id)
    else if (isToolApp(id)) this.editTool(id)
    else void this.jumps.toApp(id)
  }
  readonly readOpenApps = (): ReadonlySet<AppId> => {
    const open = this.windows.listed
    if (this.score.monitor) open.add('widget')
    return open
  }
  /** Close an app from another one, which keeps the keyboard. */
  readonly closeApp = ({ detail: id }: CustomEvent<AppId>) => {
    if (!this.readOpenApps().has(id)) return
    if (id === 'widget') this.score.hideWidget()
    else this.windows.toggle(id, false)
  }

  // For the windows
  showControls() {
    this.menu(null)
    this.hiddenUI = false
  }
  opened(id: WindowId) {
    this.achievements.progress.collect('app', id)
    if (id === 'explorer' && smallScreen()) this.math = false
    if (id === 'flood' || id === 'headworks') this.lab.prepareFlood()
    if (id === 'openwide') this.lab.prepareBuildings()
  }
  closed(id: WindowId) {
    this.jumps.leave(id)
  }
  focusTool(id: ToolApp) {
    if (id === 'loupe' && this.magnifying) return this.focusLoupe()
    const button = id === 'speed' ? '.speed button' : `[data-editor="${id}"]`
    this.renderRoot.querySelector<HTMLButtonElement>(button)?.focus({ preventScroll: true })
  }

  /** Use the same scene load as the library. Include any selected sun height
   * in the scene Explorer remembers. On a phone, fold the book to show it. */
  private visitScene = (event: CustomEvent<SceneVisit>) => {
    const { index, elevation } = event.detail
    if (!presets[index]) return
    this.load(index)
    if (elevation !== undefined) {
      this.tune({ elevation })
      // The book set the sun, not the person.
      this.owners.current.edited = false
    } else {
      // The rest of a line at the prompt changes it before the next update.
      this.owners.loaded.of(this.owners.current, this.editable)
    }
    const book = this.renderRoot.querySelector<StudioWindow>('#encascada')
    if (book && smallScreen()) book.folded = true
  }
  private editTour(tour?: Tour) {
    return this.jumps.toWindow('timeline', (panel) => {
      if (tour) panel?.querySelector<TourEditor>('tour-editor')?.open(tour)
    })
  }
  private showIntro = ({ detail, currentTarget }: CustomEvent<Intro>) => {
    const editor = currentTarget as TourEditor
    this.titlePreview.show(detail, () => editor.focusIntro())
  }
  private draftScene = (event: CustomEvent<{ index: number; scene: string }>) => {
    const editor = event.currentTarget as TourEditor
    const { index, scene } = event.detail
    this.tourPicker = { editor, cue: index, scene: sceneIndex(scene) }
    this.menu('presets')
  }
  async showColor() {
    const panel = await this.windows.show('color')
    return panel?.querySelector<ColorConsole>('color-console')
  }
  async showMath(e?: MouseEvent) {
    this.math = !this.math
    if (this.math) this.windows.uncover()
    this.updateLayout()
    if (e?.detail) return
    await this.updateComplete
    const button = this.math
      ? this.renderRoot
          .querySelector('live-math')
          ?.shadowRoot?.querySelector<HTMLButtonElement>('[aria-selected=true]')
      : this.renderRoot.querySelector<HTMLButtonElement>('.math-button')
    button?.focus({ preventScroll: true })
  }
  testSkip = () => {
    const s = this.lab.live
    const angle = (s.skipAim * Math.PI) / 180
    this.lab.sim.skip(new Vector3(0, 0, s.skipReach), new Vector3(Math.sin(angle), 0, -Math.cos(angle)), s)
    if (this.lab.sim.paused) this.lab.step()
    this.lab.invalidate()
  }
  // Buttons inside the folders of Explorer.
  restartRecipe = () => {
    const owner = this.owners.current
    // Restarting halfway through a morph keeps the blend, and the blend is
    // what later edits compare with.
    const blend = this.tours.track.active
    this.setEdited({ ...this.editable, lfoClock: defaults.lfoClock }, {}, true)
    if (!blend) this.owners.loaded.carry(owner, this.owners.current)
  }
  resetPatterns = () => {
    this.lab.sim.patterns.clear()
    this.lab.invalidate()
  }
  goUpstream = () => {
    const { camera } = this.lab.camera
    // The part of the picture that no open window covers, with room for the falls on their right. On a phone they cover all of it.
    let left = -.92, right = .92
    if (!smallScreen()) for (const panel of this.renderRoot.querySelectorAll('studio-window:not([folded], [hidden])')) {
      const box = panel.getBoundingClientRect(), from = 2 * box.left / innerWidth - 1.08, to = 2 * box.right / innerWidth - .96
      if (from + to < 0) left = Math.max(left, to)
      else right = Math.min(right, from)
    }
    this.setEdited(applyPatch(this.editable, riverView(this.editable, {
      aspect: camera.aspect, fov: camera.fov, offset: camera.projectionMatrix.elements[8] ?? 0,
    }, left, right)))
    this.lab.camera.frame(this.editable)
    this.lab.camera.arrival = this.editable.settle
    this.updateLayout()
  }
  private testSplash = () => this.splashAt()
  splashAt(x = -0.5, z = 3.35) {
    this.lab.sim.splash(new Vector3(x, 0, z), this.lab.live)
    if (this.lab.sim.paused) this.lab.step()
    this.lab.invalidate()
  }
  private tapPool = ({ detail }: CustomEvent<PoolTap>) => {
    const { sim } = this.lab
    // A paused scene shows the new ring where it lands and stays paused.
    if (sim.touchPool(detail.x, detail.z, this.lab.live)) this.lab.invalidate()
  }
  sendSurge = ({ detail }: CustomEvent<SentSurge>) => {
    this.lab.sim.sendSurge(detail.across, detail.size, this.editable)
    this.lab.invalidate()
  }
  private routeAmount = (event: CustomEvent<MappingEdit>) => {
    this.tune(editRoute(this.editable, event.detail))
  }
  private mapLFO = (event: CustomEvent<{ key: Parameter; bit: number }>) => {
    const { key, bit } = event.detail
    // SC is a navigation request. Only Sens0R commits a sidechain edit.
    if (bit === 16) return void this.jumps.toInput(new CustomEvent('open-input', { detail: { target: key } }))
    const on = !((this.editable.routes[key] ?? 0) & bit)
    const { routes } = setConnection(this.editable, key, bit, on)
    if (on) this.achievements.did('route')
    this.setEdited(retune(this.editable, { ...this.editable, routes }, this.lab.sim.signalTime, this.lab.chain))
  }
  noteEdit(before: Settings, after: Settings) {
    const { lab: { audio }, owners: { current: scene } } = this
    if (audio.ceiling !== undefined && before.audioLevel !== after.audioLevel) audio.ceiling = after.audioLevel
    // The listener's own volume is no work on a scene, and every edit brings a new clock.
    if (!scene.edited)
      scene.edited = (Object.keys(after) as (keyof Settings)[]).some((key) => key !== 'audioLevel' && key !== 'lfoClock' && after[key] !== before[key])
  }
  /** Of the changes, `set` is what someone chose. The rest came with it. */
  private setEdited(settings: Settings, set: Partial<Settings> = {}, restart = false) {
    const { lab, mix, owners, tours } = this
    this.noteEdit(this.editable, settings)
    if (restart) this.steering.rest()
    else if (!this.tour) this.steering.edited(this.editable, settings)
    if (restart && !lab.crossfader) {
      this.glides.stop()
      owners.single = { ...owners.single }
    }
    // Camera commands and speed presets copy the controls without retuning
    // them. The completed feedback samples still belong to this scene.
    if (!restart && settings.lfoClock === this.editable.lfoClock) carryFeedback(this.editable, settings)
    const before = lab.settings
    if (lab.crossfader) {
      lab.crossfader.edit(settings)
      mix.askFor(lab.crossfader)
      mix.sync(restart ? 'active' : undefined)
    } else if (this.tour && !restart) tours.edit(settings, set)
    else {
      if (restart || !tours.sparesChoice(before, settings)) tours.reset()
      lab.settings = settings
    }
    if (!restart) lab.follow(before)
    else if (!lab.crossfader) lab.clear()
    lab.invalidate()
    this.requestUpdate()
  }
  private change = (e: CustomEvent<Partial<Settings>>) => this.tune(e.detail)
  private changeNamed = (e: CustomEvent<Partial<Settings>>) => this.tune(e.detail, e.detail)
  /** Someone moved a control of the scene being edited. A panel sends a liquid
   * or a camera path together with what belongs to it, so none of that was set
   * by itself. An agent and Lisp name what they set. */
  tune(wanted: Partial<Settings>, set = chooses(wanted) ? {} : wanted, held = this.inHand) {
    const { mossGrowth, time, works } = this.lab.sim
    const patch = keepGrown(this.editable, unlinkRiver(this.editable, finitePatch(wanted), works), mossGrowth.cover(this.editable, time))
    if (patch.fire !== undefined) this.lab.sim.quench.relight()
    if (patch.hdr && !this.lab.hdrAvailable) {
      this.hint(this.lab.hdrMessage)
      return
    }
    levelsTaken(patch)
    const base = this.editable
    // The tour plays these faders with LFOs. They stop for one that is taken.
    const performed = this.tours.macrosPlay ? performMacros(base, patch, this.lab.sim.signalTime, this.lab.chain) : undefined
    const next = performed ?? applyPatch(base, patch)
    spareHeld(held, base, next, patch)
    if (performed) return this.setEdited(next, set)
    this.applyEdit(base, next, patch, set)
    const loaded = this.tours.track.active ? base : this.owners.loaded.known(this.owners.current)
    const given = this.achievements.tuned(patch, base, loaded, next)
    if (!this.tour || this.lab.crossfader) return
    // The edit creates two history entries. Only the second includes the preset.
    this.edits.gave(given)
    this.tours.rememberPreset(given)
  }
  /** A line at the prompt names what it sets. A control in its answer is one of a panel. */
  private changeByLisp = (e: CustomEvent<Partial<Settings>>) => {
    const [from] = e.composedPath()
    if (from instanceof Element && from.localName === 'lisp-listener') this.changeNamed(e)
    else this.change(e)
  }
  /** Show an edit of the scene. The patch says what to frame, plant or play again. */
  private applyEdit(base: Settings, next: Settings, patch: Partial<Settings>, set?: Partial<Settings>) {
    // A paused shot can be very expensive to render again at export size.
    // Retain the regular edit path during a tour, A/B, or an active morph.
    if (this.lab.sim.paused && !this.lab.crossfader && !this.tours.track.active && !this.tour &&
        this.lab.settings === base &&
        (appearanceOnly(patch) || isolatedAudioEdit(base, patch))) {
      this.noteEdit(base, next)
      this.lab.restyle(carryFeedback(base, next))
      this.requestUpdate()
      return
    }
    if (next.intro !== base.intro || next.settle !== base.settle || patch.intro !== undefined || patch.settle !== undefined)
      this.lab.camera.arrival = 0
    this.setEdited(retuneEdit(base, next, this.lab.sim.signalTime, this.lab.chain), set)
    // The picture still has the scene before. This one is framed when it comes.
    if (this.lab.crossfader?.active.before) return
    // The worker builds the new landscape and the page stays awake. The picture
    // holds for a new bank or place, and otherwise follows the hand.
    if (!this.lab.crossfader) {
      if (replants(patch) || patch.region || patch.riverEnabled !== undefined) this.lab.prepareSwitch(this.editable)
      else this.lab.follow(base)
    }
    if (patch.path) {
      // The same path chosen again starts from its beginning.
      if (!this.tour && patch.path !== 'Manual') this.steering.start()
      this.lab.camera.auto = false
      this.lab.camera.clock = 0
    }
    if (
      framingKeys.some((k) => patch[k] !== undefined) ||
      patch.region ||
      patch.path === 'Upstream' ||
      (patch.riverEnabled !== undefined && this.editable.path === 'Upstream')
    )
      this.lab.camera.frame(this.editable, base.diveEnabled)
  }
  /** In a pause the camera glides to its shot and stands. */
  private readonly resetShot = () => {
    this.tune(shotSettings(preset(this.lab.crossfader?.active.index ?? this.index)), {})
    this.steering.rest()
  }
  private readonly playAgain = ({ detail }: CustomEvent) => {
    const { camera } = this.lab
    if (detail === 'dive') {
      camera.dive.reset()
      if (this.tour) this.steering.start()
    } else camera.arrival = 0
    this.lab.invalidate()
  }
  load(index: number, kind: 'open' | 'browse' = 'open') {
    this.tours.reset()
    this.edits.expect = kind
    this.owners.open()
    this.owners.next()
    this.lab.index = (index + presets.length) % presets.length
    this.lab.settings = preset(this.index, this.lab.settings)
    this.lab.clear()
    this.achievements.visited(presets[this.index]?.name, this.lab.settings)
    this.menu(null)
    this.requestUpdate()
  }
  private aimThroughToolbar(e: PointerEvent) {
    this.renderRoot.querySelector<SceneLoupe>('scene-loupe')?.followSky(e)
  }
  private loupeObstacles = () =>
    this.renderRoot.querySelectorAll('.top, .info, .dock, .corner, studio-window:not([hidden])')
  changeLoupe = (e: CustomEvent<Partial<LoupeSettings>>) => {
    this.loupeSettings = { ...this.loupeSettings, ...e.detail }
    this.requestUpdate()
  }
  stopLoupe() {
    if (!this.magnifying) return
    this.magnifying = false
    this.loupeSettings = { ...this.loupeSettings, mode: 'Live', pinned: false }
    this.requestUpdate()
  }
  private focusLoupe() {
    void this.updateComplete.then(() => this.renderRoot.querySelector<SceneLoupe>('scene-loupe')?.focusAim())
  }
  toggleLoupe() {
    if (this.magnifying) {
      this.stopLoupe()
      this.renderRoot.querySelector<HTMLButtonElement>('[aria-keyshortcuts="7"]')?.focus({ preventScroll: true })
      return
    }
    if (this.tours.presenting || (this.lab.crossfader && !this.mix.folded) || !this.lab.ready) return
    this.probe.end()
    this.windows.uncover()
    this.hiddenUI = false
    this.lab.keys.clear()
    this.message = ''
    this.magnifying = true
    this.menu(null)
    this.focusLoupe()
  }
  private editTool(id: ToolApp) {
    const tool = toolForApp(id)
    if (tool) return this.tool(tool, 'hold')
    if (id === 'loupe' && !this.magnifying) this.toggleLoupe()
    void this.jumps.toApp(id)
  }
  tool(tool: Tool, gesture: 'tap' | 'hold' | 'shortcut' = 'shortcut') {
    this.stopLoupe()
    this.probe.end()
    this.lab.tool = tool
    this.windows.uncover()
    if (gesture === 'hold') {
      this.message = ''
      void this.jumps.toApp(toolIds[tool])
      return
    }
    this.popup = null
    if (gesture === 'tap' || this.lab.live.pourLocked || (tool === 'Drop' && this.lab.live.ball === 'Stick')) {
      this.message = ''
      this.requestUpdate()
    } else this.hint(hints[tool], null)
  }
  hearthAction(event: CustomEvent<'douse' | 'relight'>) {
    const { sim, live } = this.lab
    if (event.detail === 'douse') sim.quench.douse(live)
    else sim.quench.relight()
    this.lab.invalidate()
    this.requestUpdate()
  }
  pause() {
    const sim = this.lab.sim
    sim.paused = !sim.paused
    this.steering.rest()
    if (!sim.paused) this.tours.resumed()
    if (sim.paused && this.magnifying) this.lab.invalidate()
    this.lab.camera.auto = false
    this.requestUpdate()
  }
  bullet() {
    this.lab.bullet()
    this.hint(
      this.lab.camera.auto ? 'Frozen orbit · B to stop · R to recenter' : 'Orbit stopped · Space to resume',
    )
  }
  home(wide = false) {
    const index = this.lab.crossfader?.active.index ?? this.index
    const framing = wide ? defaults : preset(index)
    this.setEdited(resetCameraSettings(this.editable, framing))
    this.lab.camera.frame(this.editable)
    this.updateLayout()
  }
  private async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await this.requestFullscreen()
    } catch (error) {
      this.hint('Fullscreen is unavailable in this browser.', 'Warning', error)
    }
  }
  /** Tap to mute, hold to set the level. Each place it appears opens the one panel. */
  private soundButton(label: string) {
    const { broadcast } = this
    const separate = broadcast.active && broadcast.streamLevel !== undefined && this.lab.audio.enabled
    const name = separate ? broadcast.speakersMuted ? 'Unmute speakers' : 'Mute speakers' : label
    const button = createRef<HTMLButtonElement>()
    const open = () => {
      if (button.value) this.renderRoot.querySelector<VolumePanel>('volume-panel')?.open(button.value)
    }
    return html`<button class="square volume" aria-label=${name} data-tip=${`${name} · Hold for volume`}
      aria-description=${separate ? 'Only the speakers change. Hold or press ↓ for both volumes.' : 'Hold or press ↓ to set the volume.'}
      aria-haspopup="dialog" aria-expanded="false"
      ${ref(button)} ${holdAction(open)} @click=${this.speakers}>${icon(broadcast.speakersOn ? 'sound' : 'mute', 19)}</button>`
  }
  private speakers = () => {
    if (this.broadcast.toggleSpeakers()) this.requestUpdate()
    else void this.sound()
  }
  sound = async () => {
    try {
      if (!this.lab.audio.enabled) {
        const chain = this.lab.chain
        if (chain.mode === 'Mic') chain.disconnect()
        else if (chain.testing === 'Mic' || chain.pending === 'Mic') chain.cancel()
      }
      const audio = this.lab.audio
      // While muted a scene shows the volume it was saved with. Turning the
      // sound on keeps the quieter of that and the listener's own.
      if (!audio.enabled && audio.ceiling !== undefined) audio.ceiling = Math.min(audio.ceiling, this.editable.audioLevel)
      if (audio.enabled && !audio.lost && audio.state !== 'running' && audio.state !== 'starting') await audio.resume()
      else await audio.toggle()
      this.broadcast.mixChanged()
      this.lab.holdVolume()
      if (audio.enabled) this.achievements.did('sound')
      if (!this.lab.audio.enabled && this.lab.chain.mode === 'Mix') this.lab.chain.disconnect()
      this.requestUpdate()
    } catch (error) {
      this.hint('Audio is unavailable in this browser.', 'Warning', error)
    }
  }
  /** An instrument's own switch. It may turn the sound on, unlike its settings. */
  private wakeVoice = async ({ detail }: CustomEvent<VoiceId | undefined>) => {
    const { audio, sim, crossfader } = this.lab
    const slot = crossfader?.active
    if (sim.paused) this.pause()
    // While it starts or waits for an output, the speaker's own press would mute it again.
    if (audio.state !== 'running' && audio.state !== 'starting' && !audio.lost) await this.sound()
    if (detail) audio.beginVoice(detail, slot)
  }
  private key = (e: KeyboardEvent) => {
    // Tab chooses the button that Space presses, even the one clicked last.
    if (e.key === 'Tab') this.clicked = undefined
    if (e.defaultPrevented || e.altKey || e.isComposing || this.imagePreview.opened || this.photo.busy || this.score.busy) return
    const path = e.composedPath()
    const [field] = path
    if (field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && field.type === 'text')) {
      // Enter finishes a name, and its field may then close.
      this.typing = e.key === 'Enter' ? undefined : { field, at: e.timeStamp }
    } else if (this.typing && !this.typing.field.isConnected && e.timeStamp - this.typing.at < 1000 && e.key.length === 1) {
      // A tour that moved on took the field away in the middle of a word.
      // The rest of the word is not a row of shortcuts.
      this.typing.at = e.timeStamp
      return
    }
    const target = path.find(node => node instanceof HTMLSelectElement) ?? path[0]
    const command = e.ctrlKey || e.metaKey
    const copy = e.key.toLowerCase() === 'c' && (command ? !e.shiftKey : e.shiftKey)
    if (copy && this.lab.ready) {
      // Preserve native copy in fields, editors and any selected text. Ctrl+Shift+C
      // remains available to browser developer tools.
      if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement ||
          (target instanceof HTMLInputElement && target.type !== 'range') ||
          (target instanceof HTMLElement && target.isContentEditable) ||
          (command && document.getSelection()?.isCollapsed === false)) return
      e.preventDefault()
      if (!e.repeat) void this.lab.snapshot(true)
      return
    }
    if (command) return this.historyKey(e, target)
    if (this.probe.on && !this.popup && target === this.canvas) {
      this.probe.box?.key(e, this.canvas)
      if (e.defaultPrevented) return
      if (e.key.startsWith('Arrow') || e.key === 'Home') {
        // A held pointer or pin can own the canvas without accepting
        // keyboard motion. Don't navigate away from the user's sample.
        e.preventDefault()
        return
      }
    }
    if (!this.popup && !(target instanceof HTMLInputElement) &&
        !(target instanceof HTMLSelectElement) && !(target instanceof HTMLTextAreaElement) &&
        !(target instanceof HTMLElement && target.isContentEditable) &&
        !path.some((el) => el instanceof HTMLElement &&
          (el === this.studio || el === this.recorder || el === this.replay ||
           el.matches('studio-window, scene-probe, [role="slider"], [role="listbox"], [role="tablist"], [role="spinbutton"]')))) {
      const key = e.key.toLowerCase()
      if (!this.tour && !this.lab.crossfader && (key === 'arrowleft' || key === 'arrowright')) {
        e.preventDefault()
        if (!e.repeat) this.load(this.index + (key === 'arrowleft' ? -1 : 1), 'browse')
        return
      }
      const commands: Record<string, () => void> = {
        arrowleft: () => this.tours.step(-1),
        arrowright: () => this.tours.step(1),
        pageup: () => this.tours.step(-1),
        pagedown: () => this.tours.step(1),
        home: () => this.tours.jumpTo(0),
        end: () => this.tours.jumpTo(this.tour!.tour.cues.length - 1),
        t: this.tours.hold,
      }
      const command = this.tour && Object.hasOwn(commands, key) ? commands[key] : undefined
      if (command) {
        e.preventDefault()
        if (!e.repeat) command()
        return
      }
    }
    if ((this.popup === 'presets' || this.popup === 'tours') && e.key === 'Escape') {
      e.preventDefault()
      this.menu(null)
      return
    }
    if (this.popup === 'presets' || this.popup === 'tours') return
    // Escape on an open native picker belongs to the browser. A subsequent
    // Escape in the closed picker should release the pin, just like the canvas.
    const { box } = this.probe
    if (e.key==='Escape' && this.probe.on && target instanceof HTMLSelectElement && box && path.includes(box)) {
      if (!target.matches(':open')) {
        e.preventDefault()
        this.probe.back()
      }
      return
    }
    if (
      e.composedPath().includes(this.studio) ||
      e.composedPath().includes(this.recorder) ||
      e.composedPath().includes(this.replay) ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement && (target.type !== 'range' || e.key.startsWith('Arrow')))
    )
      return
    if (e.key === 'Escape') {
      if (this.popup === 'help' && this.helpSection !== 'Controls') {
        this.readHelp('Controls')
        return
      }
      if (this.probe.on) this.probe.back()
      else if (!this.popup && !this.hiddenUI && !this.tours.presenting && this.windows.isOpen('loupe') && this.windows.front === 'loupe') this.windows.toggle('loupe')
      else if (this.magnifying && !this.popup) this.toggleLoupe()
      else if (this.hiddenUI) this.hide()
      else if (this.tours.presenting && !this.popup) this.tours.exitPresentation()
      else if (!this.popup && this.windows.closable) this.windows.toggle(this.windows.closable)
      else if (!this.popup && this.mix.fader) {
        if (!this.mix.fader.closeOptions()) this.mix.finish('cancel')
      } else if (!this.popup && this.math) void this.showMath()
      else this.menu(null)
      return
    }
    if (this.popup === 'help' && e.key !== '?') return
    if (e.key === '7') {
      if (!e.repeat) this.toggleLoupe()
      return
    }
    if (e.key === '6') {
      if (!e.repeat) {
        if (this.editable.ball !== 'Stick') this.tune({ ball: 'Stick' })
        this.tool('Drop')
      }
      return
    }
    const tool = tools[Number(e.key) - 1]
    if (tool) {
      this.tool(tool)
      return
    }
    const key = e.key.toLowerCase()
    if (key === 'v' && !e.repeat) {
      this.record()
      return
    }
    if (key === 'p' && !e.repeat) {
      if (e.shiftKey) this.takePhoto()
      else this.probe.toggle()
      return
    }
    if (['w', 'a', 's', 'd', 'q', 'e'].includes(key)) {
      this.lab.keys.add(key)
      if (e.shiftKey) this.lab.keys.add('shift')
      e.preventDefault()
      return
    }
    switch (key) {
      case '/':
        if (!e.repeat) this.mix.open()
        break
      case 'u':
        if (!e.repeat) this.showReplay()
        break
      case 'f':
        if (!e.repeat && !this.hiddenUI) this.menu('tours')
        break
      case 'i':
        if (!e.repeat) this.flip()
        break
      case 'x':
        if (!e.repeat) this.open('shuffle')
        break
      case 'j':
        if (!e.repeat) this.open('json')
        break
      case ' ':
        if (target instanceof HTMLButtonElement && target !== this.clicked) return
        if (!e.repeat) this.pause()
        break
      case 'b':
        if (!e.repeat) this.bullet()
        break
      case 'r':
        if (!e.repeat) this.home(e.shiftKey)
        break
      case 'h':
        if (!e.repeat) this.hide()
        break
      case 'n':
      case 'y':
        if (!e.repeat && !this.tours.presenting) this.windows.toggle('explorer')
        break
      case 'g':
        if (!e.repeat && !this.tours.presenting) this.windows.toggle('color')
        break
      case 'o':
        if (!e.repeat && !this.tours.presenting) this.windows.toggle('input')
        break
      case 'l':
        if (!e.repeat && !this.tours.presenting) this.windows.toggle('mixer')
        break
      case 'k':
        if (!e.repeat && !this.tours.presenting) this.windows.toggle('macros')
        break
      case 'm':
        if (!e.repeat) this.showMath()
        break
      case 'c':
        if (!e.repeat && !e.shiftKey) void this.lab.snapshot()
        break
      case '.':
        this.lab.step()
        this.requestUpdate()
        break
      case '0':
        if (!e.repeat) this.tours.randomScene()
        break
      case '[':
        if (!e.repeat) this.tours.stepScene(-1)
        break
      case ']':
        if (!e.repeat) this.tours.stepScene(1)
        break
      case '?':
        if (e.repeat) break
        this.hiddenUI = false
        this.menu('help')
        break
      default:
        return
    }
    e.preventDefault()
  }
  private historyKey(e: KeyboardEvent, target: EventTarget | undefined) {
    const key = e.key.toLowerCase()
    if (key !== 'z' && (key !== 'y' || e.shiftKey)) return
    // A text field has its own undo while someone types. A dialog covers the scene.
    if (target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'color'].includes(target.type)) ||
        (target instanceof HTMLElement && target.isContentEditable) || this.popup || this.dialogOpen || this.replay.reviewing) return
    e.preventDefault()
    if (key === 'y' || e.shiftKey) this.edits.redo(e.repeat)
    else this.edits.undo(e.repeat)
  }
  private sceneButtons() {
    return html`${action('shuffle', 'Randomize (X)', () => this.open('shuffle'))}
    ${action('json', 'View / copy scene JSON (J)', () => this.open('json'))}
    ${action('flip', 'Turn world upside down (I)', () => this.flip())}`
  }
  private top(live: Settings) {
    const full = !!document.fullscreenElement
    const enabled = this.lab.audio.enabled
    const soundLabel = enabled ? 'Mute waterfall'
      : this.lab.chain.mode === 'Mic' ? 'Disconnect mic and enable waterfall audio' : 'Enable waterfall audio'
    const tour = this.tour
    const showTours = this.popup === 'tours'
    return html`<header class=${this.tours.presenting ? 'top presenting' : 'top'}
      @pointermove=${this.magnifying ? this.aimThroughToolbar : nothing}>
      <a
        class="brand"
        href=${brand.repository}
        target="_blank"
        rel="noopener noreferrer"
        title="View source on GitHub"
        aria-label=${`${brand.name} source on GitHub`}
        >${logo}${brand.wordmark}</a
      >
      <button class="mobile-help" aria-label="Open controls" @click=${() => this.menu('help')}>
        ${logo}
      </button>
      <div class="preset">
        <div class="glass chooser">
          ${
            tour
              ? html`
                  <button
                    class="square"
                    aria-label="Previous cue"
                    title="Previous cue (←)"
                    ?disabled=${!tour.position && !tour.tour.loop && !tour.departing}
                    @click=${() => this.tours.step(-1)}
                  >
                    ${icon('left', 17)}
                  </button>
                  ${cueChooser(tour, this.tours.jumpTo)}
                  <button
                    class="square"
                    aria-label="Next cue"
                    title="Next cue (→) · Press again to move on sooner"
                    ?disabled=${!tour.next}
                    @click=${() => this.tours.step(1)}
                  >
                    ${icon('right', 17)}
                  </button>
                `
              : html`${action('left', 'Previous preset', () => this.tours.stepScene(-1), 17)}
                  <button
                    class="scene"
                    aria-expanded=${this.popup === 'presets'}
                    @click=${(e: MouseEvent) => this.menu('presets', e)}
                  >
                    ${icon('gallery', 16)} <span>${presets[this.index]!.name}</span
                    ><small>${String(this.index + 1).padStart(2, '0')} / ${presets.length}</small
                    >${icon(this.popup === 'presets' ? 'up' : 'down', 15)}
                  </button>
                  ${action('right', 'Next preset', () => this.tours.stepScene(1), 17)}`
          }
          ${this.tours.presenting ? nothing : this.randomButton()}
          ${
            !tour
              ? html`<button
                  class="mix-launch"
                  aria-label="Scene crossfader"
                  aria-pressed=${!!this.lab.crossfader}
                  aria-expanded=${!!this.lab.crossfader && !this.mix.folded}
                  aria-keyshortcuts="/"
                  title="Blend two live scenes with a crossfader (/)"
                  ?disabled=${!this.lab.ready}
                  @click=${() => this.mix.open()}
                >
                  A/B<span> mix</span>
                </button>`
              : nothing
          }
          ${this.tours.presenting ? nothing : html`<studio-launch kind="macros" .settings=${live} .expanded=${this.windows.isOpen('macros')}
            @toggle-window=${() => this.windows.toggle('macros')}></studio-launch>`}
          <div class="tour-actions">
            ${tour ? tourHold(tour, this.tours.hold) : nothing}
            ${tour ? html`<follow-action compact .tour=${tour.tour}
              @follow-change=${({ detail }: CustomEvent<Follow>) => this.tours.follow(withFollow(tour.tour, detail))}></follow-action>` : nothing}
            ${tour ? html`<button class="stop" aria-label="Stop tour"
              title=${`Stop ${tour.tour.name} · ${tour.position + 1} / ${tour.tour.cues.length}`}
              @click=${this.tours.stop}><span class="stop-mark"></span></button>` : nothing}
            <button
              class="tour-options"
              aria-label="Choose a tour"
              title=${tour ? `${tour.tour.name} · Browse or edit tours (F)` : "Browse tours (F)"}
              aria-expanded=${showTours}
              @click=${(e: MouseEvent) => this.menu('tours', e)}
            >
              ${tour ? nothing : icon('slideshow', 16)}<span>Tours</span>
              ${!tour ? html`<small>${tours.length}</small>` : nothing}${icon(showTours ? 'up' : 'down', 14)}
            </button>
          </div>
        </div>
      </div>
      ${tour && this.tours.presenting ? html`<div class="next-tour"><span role="status">${this.message}</span></div>` : nothing}
      <div class="glass utilities">
        <div class="studio-actions">${this.tours.presenting ? nothing : this.historyButton('undo', 17)}${this.sceneButtons()}${action('share', 'Share or open', () => this.share())}<span class="line"></span></div>
        ${this.soundButton(soundLabel)}
        ${this.tours.presenting ? nothing : html`<studio-launch kind="explorer" .expanded=${this.windows.isOpen('explorer')}
          @toggle-window=${() => this.windows.toggle('explorer')}></studio-launch>`}
        ${this.tours.presenting ? nothing : this.appMenu(live)}
        ${this.tours.presenting ? nothing : html`<on-air-light .broadcast=${this.broadcast}
          @open-stream=${() => void this.jumps.toApp('onair')}></on-air-light>`}
        <span class="copy-image">${action('copyImage', 'Copy PNG (Shift+C)', () => this.lab.snapshot(true))}</span>
        <span class="save-image">${action('camera', 'Photo (Shift+P)', this.takePhoto)}</span>
        ${action(full ? 'collapse' : 'expand', full ? 'Exit fullscreen' : 'Fullscreen', () => void this.fullscreen())}
        ${
          this.tours.presenting
            ? html`<button
                class="square exit"
                title="Exit presentation (Esc)"
                aria-label="Exit presentation"
                @click=${this.tours.exitPresentation}
              >
                ${icon('close', 17)}
              </button>`
            : nothing
        }
      </div>
    </header>`
  }
  private dock(live: Settings) {
    const { sim, tool } = this.lab
    const text =
      (this.lab.recovering ? 'Restoring graphics…' : this.message) ||
      (this.magnifying ? '' : sim.paused
        ? this.probe.on ? 'Time frozen · Z changes source · + or − sets area' : 'Time frozen · Drag to orbit · B for cinematic orbit'
        : tool === 'Skip' && sim.skips
          ? `${sim.skips} skips`
          : '')
    return html`<div class="glass dock" role="toolbar" aria-label="Interaction tools">
      ${
        !this.magnifying && tool === 'Drop' && live.ball === 'Stick' && !this.message
          ? html`<div class="hint wood">
              <span>${sim.paused ? 'Paused' : sim.hearth.state} · ${Math.round(100 * sim.hearth.heat)}%</span>
              ${this.lab.settings.fire ? html`<button @click=${() => this.stick('Fire')}>Toss into fire</button>` : nothing}
              <button @click=${() => this.stick('Lift')}>
                ${sim.hearth.state === 'Heating' ? 'Pull out' : 'Pick up'}
              </button>
              <button @click=${() => this.stick('Pool')}>
                ${sim.hearth.heat > 0 ? 'Quench' : 'Toss into pool'}
              </button>
            </div>`
          : live.pourLocked && !this.message
            ? html`<div class="hint wood">
                <span>${live.nozzle} flowing</span
                ><button
                  @click=${() => this.tune({ pourLocked: false })}
                >
                  Stop pour
                </button>
              </div>`
            : text
              ? html`<div class="hint" role="status">${text}</div>`
              : nothing
      }
      ${tools.map((t, i) => {
        const editor = toolIds[t]
        return html`<div class="tool-pair">
          <button
            class="tool"
            title=${`${t === 'Drop' ? live.ball + ' · ' : ''}${hints[t]} (${i + 1}) · Hold or press ↓ to edit`}
            aria-pressed=${!this.magnifying && !this.probe.on && tool === t}
            data-editor=${editor}
            aria-description=${`Click to use ${t}. Hold or press ↓ to open its editor.`}
            aria-keyshortcuts=${String(i + 1)}
            ${holdAction(() => this.tool(t, 'hold'))}
            @click=${() => this.tool(t, 'tap')}
          >
            ${icon(t === 'Drop' && live.ball === 'Stick' ? 'Stick' : t, 22)}${t}
          </button>
        </div>`
      })}
      <div class="tool-pair">
        <button class="tool" aria-label="Loupe · Magnifying glass" aria-keyshortcuts="7" data-editor="loupe"
          aria-pressed=${this.magnifying}
          ${holdAction(() => this.editTool('loupe'))}
          @click=${() => this.toggleLoupe()}
          title="Loupe (7) · Hold or press ↓ to edit. Click the image to pin, drag to move, wheel to zoom.">
          ${icon('loupe', 22)}Loupe
        </button>
      </div>
      <div class="line"></div>
      <div class="history">${this.historyButton('undo', 19)}${this.historyButton('redo', 19)}</div>
      <div class="transport">
        <button
          class="pause"
          aria-label=${sim.paused ? 'Resume' : 'Pause'}
          title="Play / pause (Space)"
          @click=${this.pause}
        >
          ${icon(sim.paused ? 'play' : 'pause', 21)}
        </button>
        ${sim.paused ? action('step', 'Advance one step (.)', () => this.lab.step(), 17) : nothing}
        <div class="speed">
          <button
            title="Time scale" aria-label="Time scale"
            @click=${() => this.jumps.toApp('speed')}
          >
            ${live.timeScale.toFixed(2)}× ${icon('clock', 15)}
          </button>
        </div>
      </div>
    </div>`
  }
  private historyButton(name: 'undo' | 'redo', size: number) {
    const { edits } = this
    const label = name === 'undo' ? 'Undo' : 'Redo'
    const possible = name === 'undo' ? edits.canUndo : edits.canRedo
    const what = edits.next[name]
    return html`<button
      class="square ${name}" aria-label=${label} aria-disabled=${!possible}
      aria-keyshortcuts=${name === 'undo' ? 'Control+Z Meta+Z' : 'Control+Shift+Z Meta+Shift+Z'}
      data-tip=${`${label}${what ? ` ${what}` : ''} · Hold for History`}
      aria-description="Hold or press ↓ to open the history."
      ${holdAction(() => void this.jumps.toApp('history'))} @click=${() => edits[name]()}>${icon(name, size)}</button>`
  }
  private readHelp(section: 'Controls' | 'Changes' | 'Credits') {
    const back = this.helpSection
    this.helpSection = section
    this.requestUpdate()
    void this.updateComplete.then(() => {
      const page = this.renderRoot.querySelector<HTMLElement>('.help')
      if (!page) return
      page.scrollTop = 0
      page.querySelector<HTMLButtonElement>(`[data-help="${back}"]`)?.focus({ preventScroll: true })
    })
  }
  private shortcuts() {
    return html`<div class="scrim" @click=${() => this.menu(null)}>
      <section
        class="glass help"
        role="dialog"
        aria-modal="true"
        aria-label=${this.helpSection}
        @click=${(e: Event) => e.stopPropagation()}
      >
        <header>
          <h2>${this.helpSection === 'Controls' ? html`${icon('keys')}Controls` : this.helpSection}</h2>
          <span class="release-id"><span title=${versionLabel} aria-label="Release version">${versionLabel}</span>
            ${version ? html`<copy-value compact label="Copy version number" .item=${version}></copy-value>` : nothing}</span>
          ${action('close', 'Close', () => this.menu(null))}
        </header>
        <nav aria-label="Help pages">
          ${this.helpSection === 'Controls' ? (['Changes','Credits'] as const).map(page =>
            html`<button type="button" class="credits-link" data-help=${page}
              @click=${() => this.readHelp(page)}>${page}</button>`)
            : html`<button type="button" class="credits-link" data-help="Controls"
              @click=${() => this.readHelp('Controls')}>← Controls</button>`}
        </nav>
        ${this.helpSection === 'Changes' ? html`<release-notes></release-notes>`
          : this.helpSection === 'Credits' ? html`<company-credits></company-credits>` : html`<p>
          Select Splash, flick across the pool, then press B mid-flight. Zoom through the suspended droplets
          or advance time one step at a time.
        </p>
        ${help.map(([label, key]) => html`<div>${label}<kbd>${key}</kbd></div>`)}
        <footer>
          <button
            @click=${() => {
              this.home()
              this.menu(null)
            }}
          >
            ${icon('focus', 17)} Recenter
          </button>
          <button
            @click=${() => {
              this.bullet()
              this.menu(null)
            }}
          >
            ${icon('atom', 17)} Frozen orbit
          </button>
        </footer>
        <a
          class="source"
          target="_blank"
          rel="noopener noreferrer"
          href=${brand.repository}
          >Source on GitHub <span aria-hidden="true">↗</span></a
        >
        <a
          class="source license"
          target="_blank"
          rel="license noopener noreferrer"
          href=${brand.repository + '/blob/main/LICENSE'}
          >AGPL v3</a
        >
        <div class="mobile-options">
          ${this.randomButton()}
          ${this.sceneButtons()}
          ${action('share', 'Share or open', () => this.share())}
          ${action('camera', 'Photo (Shift+P)', this.takePhoto)}
          ${this.soundButton('Toggle audio')}
          ${action('expand', 'Toggle fullscreen', () => void this.fullscreen())}
          ${action('hide', 'Hide controls', () => this.hide())}
        </div>`}
      </section>
    </div>`
  }
  protected override render() {
    const { lab } = this
    const sim = lab.sim
    // Open windows spread their settings and get a whole scene, copied for the first of them.
    const live = lab.glance
    let whole: Settings | undefined
    // Look at every scene as it arrives, also while Explorer is closed.
    const loaded = this.loadedScene
    // The probe needs the unfiltered scene wherever it hides the controls.
    const picking = this.probe.purpose?.kind
    const clearView = this.probe.on && (!!picking || smallScreen())
    // Only full-screen pickers, Help and Show now hide the other windows. A
    // title needs the readouts at the side out of its way as well.
    const aside = this.titlePreview.on
    const cover = aside || this.popup === 'presets' || this.popup === 'tours' || this.popup === 'help'
    // Open windows stay as they were left, with their page, search and place.
    const away = cover || this.hiddenUI || this.tours.presenting
    // A/B panels edit the selected side. Share its sampled settings only
    // within this render. Liquid editors need the pre-mixture values too.
    let sampled: Settings | undefined
    const editFrame = () => {
      if (sampled) return sampled
      const state = modulate(this.editable, sim.signalTime, lab.chain)
      // Windows spread these settings, so hand them every key.
      sampled = state.worksEnabled ? bindWorks(state === this.editable ? copySettings(state) : state, sim.works) : state
      return sampled
    }
    const separate = lab.crossfader || hasMixture(lab.settings) || hasMixture(live)
    const now: WindowView = { get live() { whole ??= lab.live; return whole }, base: this.editable, frame: editFrame,
      scene: lab.crossfader ? lab.crossfader.side + ':' + lab.crossfader.active.index : this.index,
      owner: this.owners.current, sceneName: presets[lab.crossfader?.active.index ?? this.index]?.name }
    // A window that nobody can see keeps what it had. A morph brings new
    // settings with every picture, and each would draw every hidden window.
    if (away) this.held ??= now
    else this.held = undefined
    const seen = this.held ?? now
    updateWindowStyle(this.style, live, this.renderRoot)
    this.style.setProperty('--busy', this.waiting ? waitPointer(live) : '')
    return html`
      <control-tip .settings=${live}></control-tip>
      <score-panel
        .concealed=${this.hiddenUI || this.tours.presenting || !!this.popup}
        .replaying=${this.replay?.armed ?? false}
        .lab=${lab}
        @begin-score=${() => {
          if (lab.crossfader) this.mix.suspend()
          else this.tours.reset()
          this.popup = null
          lab.keys.clear()
          this.stopLoupe()
          this.probe.end()
        }}
        @end-score=${() => {
          this.mix.resume()
        }}
      ></score-panel>
      <photo-studio @photo-developed=${(e: CustomEvent<number>) => {
        this.achievements.did('photo')
        this.achievements.pictured(this.lab.live)
        this.achievements.progress.reach('photoWidth', e.detail)
      }}></photo-studio>
      <clip-recorder @clip-ready=${(e: CustomEvent<number>) => {
        this.achievements.did('clip')
        this.achievements.progress.reach('clipSeconds', e.detail)
      }}></clip-recorder>
      <instant-replay
        ?concealed=${this.hiddenUI || this.tours.presenting || !!this.popup}
        @armed-change=${() => this.requestUpdate()}
      ></instant-replay>
      <on-air-badge .broadcast=${this.broadcast} ?hidden=${!this.hiddenUI && !this.tours.presenting}></on-air-badge>
      <image-preview></image-preview>
      <scene-studio
        .settings=${this.lab.settings}
        .index=${this.lab.index}
        .copyFrame=${() => this.lab.snapshot(true)}
        @shuffle=${this.shuffle}
      ></scene-studio>
      <scene-sharing .host=${this.sharingHost}></scene-sharing>
      <canvas
        tabindex="0"
        aria-label=${this.probe.on
          ? 'Scene probe. Arrows aim by one pixel, Shift by ten. Enter samples. Shift Enter starts a ramp. Plus or minus adjusts area. Z changes source. Escape cancels.'
          : 'Interactive waterfall. Press question mark for controls.'}
        class=${this.probe.on ? 'probing' : ''}
        style=${styleMap(this.probe.on ? {} : toolPointer(lab.tool, live.ball === 'Stick'))}
        @pointerdown=${(e: PointerEvent) => {
          // The gesture that dismisses Apps must not pour or throw an object.
          if (!lab.ready || this.renderRoot.querySelector('instrument-menu[expanded]')) return
          this.menu(null)
          if (this.probe.on) return this.probe.point(e)
          if (e.shiftKey && live.bubbleRadius > 0) {
            const rect = this.canvas.getBoundingClientRect()
            this.tune({
              bubbleX: (100 * (e.clientX - rect.left)) / rect.width,
              bubbleY: (100 * (e.clientY - rect.top)) / rect.height,
            })
            return
          }
          lab.down(e)
        }}
        @pointermove=${this.probe.on ? this.probe.point : lab.move}
        @pointerleave=${this.probe.point}
        @lostpointercapture=${this.probe.point}
        @pointerup=${this.probe.on ? this.probe.point : lab.up}
        @pointercancel=${this.probe.on ? this.probe.point : lab.up}
        @wheel=${(e: WheelEvent) => {
          lab.wheel(e)
        }}
        @contextmenu=${(e: Event) => e.preventDefault()}
      ></canvas>
      <title-overlay .titles=${this.titles} ?bare=${this.hiddenUI || this.tours.presenting}></title-overlay>
      <studio-glass .watch=${lab.ready && !this.error && !clearView ? lab.watchGlass : undefined}></studio-glass>
      <volume-panel .broadcast=${this.broadcast} .value=${this.editable.audioLevel} .muted=${!lab.audio.enabled} @tune=${this.change}></volume-panel>
      ${this.magnifying && !this.hiddenUI ? html`<scene-loupe .options=${this.loupeSettings}
        .watchVideo=${lab.watchVideo} .editing=${!!this.popup} .windows=${this.windows.apps} .obstacles=${this.loupeObstacles}
        @loupe-change=${this.changeLoupe}
        @loupe-error=${() => { this.stopLoupe(); this.hint('Magnifying glass unavailable on this display', 'Warning') }}
      ></scene-loupe>` : nothing}
      ${this.probe.on && !this.hiddenUI ? html`<scene-probe
        ?sampling=${!!picking} ?dosing=${picking === 'dye' || picking === 'pigment'}
        ?focusing=${picking === 'lens'} ?compact=${smallScreen()} @cancel-pick=${this.probe.toggle}
        .destination=${this.probe.prompt} @aim-focus=${this.probe.aim} @inspect-point=${this.probe.inspect}
        @sample-ready=${this.probe.keep}
        .pinned=${this.probe.holding}
        .reading=${this.probe.reading} .base=${this.editable} .endpoint=${lab.crossfader?.side}
        .settings=${lab.crossfader ? editFrame() : now.live}
        .playing=${lab.audio.state === 'running'} .paused=${sim.paused} .listen=${lab.audio.monitor}
        @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}
        @unpin=${this.probe.unpin}></scene-probe>` : nothing}
      ${lab.chain.mode ? html`<button class="glass disconnect" aria-label="Disconnect sidechain" @click=${() => lab.chain.disconnect()}>● ${lab.chain.mode} · Disconnect</button>` : nothing}
      <release-notice
        .broadcast=${this.broadcast}
        .snapshot=${this.session}
        .busy=${() =>
          !lab.ready || this.tours.track.active || this.tours.destination !== null || !!this.tour?.departing ||
          !!lab.chain.mode || !!this.popup || this.score.busy || this.photo.busy ||
          this.recorder.busy || this.replay.busy || this.sharing.holding || this.dialogOpen}
      ></release-notice>
      ${cache(this.windows.isOpen('timeline') && !this.hiddenUI && !this.tours.presenting ? html`
        <studio-window id="timeline" .heading=${appDirectory.timeline.title}
          @pointerdown=${this.windows.raise} @focusin=${this.windows.raise} ?front=${this.windows.front === 'timeline'}
          @dismiss=${() => this.windows.toggle('timeline')} ?hidden=${cover}
          @present-tour=${(event: CustomEvent<Tour>) => this.tours.play(event.detail, true)}>
          <tour-editor .liveSwitch=${lab.crossfader ? this.liveSwitch : undefined} .scrub=${lab.scrubTour} .settings=${lab.settings} .index=${this.index} .player=${this.tour} .touring=${this.tour?.tour} .paused=${sim.paused} .cued=${!!this.tour?.cued}
            @play-tour-at=${this.tours.playFromMarker} @tour-playback=${this.tours.draftPlayback}
            @choose-tour-scene=${this.draftScene}
            @show-intro=${this.showIntro}
            .playing=${!sim.paused && !cover && (!this.tour?.held || this.tour.departing)}></tour-editor>
        </studio-window>` : nothing)}
      ${cache(this.windows.isOpen('explorer') && !this.hiddenUI && !this.tours.presenting ? html`<studio-window id="explorer" heading="Explorer"
          @pointerdown=${this.windows.raise} @focusin=${this.windows.raise} ?front=${this.windows.front === 'explorer'}
          .subtitle=${lab.crossfader ? `Editing ${lab.crossfader.side}` : presets[this.index]?.name}
          @dismiss=${() => this.windows.toggle('explorer')} ?hidden=${cover}>
          <settings-explorer .base=${this.editable} .origin=${loaded} .passing=${this.tours.track.passing} .mix=${lab.crossfader} .ready=${lab.ready}
            @show-toaster=${async (e: CustomEvent<boolean>) => {
              const fader = await this.mix.unfold()
              fader?.showToaster(e.detail)
            }}
            @start-mix=${() => this.mix.open()} @crossfade=${this.mix.changed} @choose-endpoint=${this.mix.chooseEndpoint}
            .settings=${separate ? editFrame() : now.live} .scene=${presets[lab.crossfader?.active.index ?? this.index]?.name}
            .floodMonitor=${sim} .paused=${sim.paused}
            @open-color=${this.jumps.toColor} @open-apps=${this.jumps.toOwner}
            @open-instrument=${this.showInstrument}
            @open-macros=${this.jumps.toMacros} @open-mixer=${this.jumps.toMixer}
            @restart-recipe=${this.restartRecipe}
            @test-splash=${this.testSplash} @test-skip=${this.testSkip}
            @reset-patterns=${this.resetPatterns} @hearth-action=${this.hearthAction}
            @play-tour=${this.tours.start} @upstream=${this.goUpstream}
            @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}>
          </settings-explorer>
        </studio-window>` : nothing)}
      <slot name="launch" class=${this.error || !lab.ready ? 'loading' : nothing}></slot>
      ${
        this.hiddenUI
            ? html`<button class="glass show-ui square" aria-label="Show controls" @click=${this.hide}>
                ${icon('eye')}
              </button>
              ${this.message ? html`<div class="glass capture-status" role="status">${this.message}</div>` : nothing}`
            : html`
                ${this.top(live)}
                ${
                  this.popup === 'tours'
                    ? html`<tour-library
                        .renderer=${lab.ready ? lab.preview : undefined}
                        .activeTour=${this.tour?.tour}
                        @edit-tour=${(e: CustomEvent<Tour>) => this.editTour(e.detail)}
                        @follow-tour=${({ detail }: CustomEvent<Tour>) => this.tours.follow(detail)}
                        @cue-tour=${this.tours.cue}
                        @play-tour=${this.tours.startFromLibrary}
                        @present-tour=${(e: CustomEvent<Tour>) => this.tours.play(e.detail, true)}
                        @dismiss=${() => this.menu(null)}
                      ></tour-library>`
                    : nothing
                }
                ${
                  this.popup === 'presets'
                    ? html`<preset-browser
                        .preview=${lab.ready ? lab.preview : undefined}
                        @dismiss=${() => this.menu(null)}
                        .index=${this.tourPicker?.scene ??
                          (lab.crossfader && this.mix.picking ? lab.crossfader.slot(this.mix.picking).index : this.index)}
                        .endpoint=${this.tourPicker ? this.tourPicker.cue + 1 : this.mix.picking}
                        @choose=${(e: CustomEvent<number>) => this.choosePreset(e.detail)}
                        @mix-with=${(e: CustomEvent<number>) => this.mix.open(e.detail)}
                        .options=${this.tours.options}
                        @quick-morph=${(e: CustomEvent<import('./interface/tours/transitions/quick-morph').MorphRequest>) => this.tours.morphTo(e.detail.index, e.detail.options)}
                        @morph=${(e: CustomEvent<number>) => this.tours.morphTo(e.detail)}
                      ></preset-browser>`
                    : nothing
                }
              `
      }
                ${
                  this.windows.isOpen('color') ? html`<studio-window id="color" .heading=${appDirectory.color.title}
                      @pointerdown=${this.windows.raise} @focusin=${this.windows.raise}
                      ?front=${this.windows.front === 'color'}
                      .subtitle=${presets[this.index]?.name} @dismiss=${() => this.windows.toggle('color')}
                      ?hidden=${away || !!picking}>
                    <kolors-mark slot="wordmark"></kolors-mark>
                    <color-console .base=${seen.base} .sceneKey=${seen.scene}
                      .settings=${lab.crossfader ? seen.frame() : seen.live}
                      .reader=${lab.readColorScope} .inkReader=${lab.readInk} .inspectGrade=${lab.previewGrade}
                      .concealed=${away || !!picking || (this.probe.on && smallScreen())} .sample=${this.probe.lastColor} .ramp=${this.probe.lastRamp}
                      @pick-color=${this.probe.askColor}
                      @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}>
                    </color-console>
                  </studio-window>` : nothing
                }
                ${cache(this.windows.isOpen('input') && !this.hiddenUI && !this.tours.presenting ? html`<studio-window id="input" heading="Input"
                    @pointerdown=${this.windows.raise} @focusin=${this.windows.raise} ?front=${this.windows.front === 'input'}
                    .subtitle=${lab.crossfader ? 'Editing ' + lab.crossfader.side + ' · Mix ' + Math.round(100 * lab.crossfader.position) + '% B'
                      : presets[this.index]?.name}
                    @dismiss=${() => this.windows.toggle('input')} ?hidden=${away}>
                    <side-chain .owner=${lab.crossfader?.active ?? this.owners.single}
                      .paused=${sim.paused} .playing=${lab.audio.enabled}
                      .settings=${lab.crossfader ? seen.frame() : seen.live}
                      @play-tour=${this.tours.start}
                      @open-color=${this.jumps.toColor} @open-apps=${this.jumps.toOwner}
                      @open-macros=${this.jumps.toMacros}
                      @open-mixer=${this.jumps.toMixer} @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}>
                    </side-chain>
                  </studio-window>` : nothing)}
                ${
                  this.windows.isOpen('mixer') ? html`<studio-window id="mixer" heading="Channel mixer"
                      @pointerdown=${this.windows.raise} @focusin=${this.windows.raise}
                      ?front=${this.windows.front === 'mixer'}
                      .subtitle=${presets[this.index]?.name} @dismiss=${() => this.windows.toggle('mixer')}
                      ?hidden=${away}>
                    <sound-mixer
                      .base=${seen.base} .scene=${seen.scene}
                      @open-instrument=${this.showInstrument}
                      @rhythm-clock=${(e: CustomEvent<(read: () => number) => void>) =>
                        e.detail(() => lab.audio.readTick() ?? lab.sim.signalTime * lab.live.audioTempo / 15)}
                      @get-audio=${(e: CustomEvent<(c: Lab['audio']) => void>) => e.detail(lab.audio)}
                      .audioState=${lab.audio.state} .paused=${sim.paused}
                      .watchVideo=${this.error ? undefined : lab.watchVideo} .rig=${lab.camera}
                      @wake-voice=${this.wakeVoice}
                      .reader=${lab.audio.enabled && !away ? lab.audio.meterLevels : undefined}
                      .sampleRate=${lab.audio.sampleRate}
                      .settings=${lab.crossfader ? seen.frame() : seen.live}
                      @toggle-audio=${this.sound} @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}>
                    </sound-mixer>
                  </studio-window>` : nothing
                }
                ${
                  this.windows.isOpen('macros') ? html`<studio-window id="macros" heading="Scene macros"
                      @pointerdown=${this.windows.raise} @focusin=${this.windows.raise}
                      ?front=${this.windows.front === 'macros'}
                      .subtitle=${presets[this.index]?.name} @dismiss=${() => this.windows.toggle('macros')}
                      ?hidden=${away}>
                    <scene-macros floating .compactSliders=${true} .scene=${presets[this.index]?.name} .wearing=${this.tours.track.wearing}
                      .tourName=${this.tour?.tour.openMacros ? this.tour.tour.name : undefined}
                      .base=${seen.base}
                      .settings=${separate ? seen.frame() : seen.live}
                      @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}></scene-macros>
                  </studio-window>` : nothing
                }
                ${repeat(this.windows.apps, id => id, id => html`<studio-window
                    id=${id} class="instrument" ?tool=${isToolApp(id)} ?opaque=${isOpaque(id)} .heading=${instruments[id].title} .subtitle=${presets[this.index]?.name}
                    @pointerdown=${this.windows.raise} @focusin=${this.windows.raise} ?front=${this.windows.front === id}
                    @dismiss=${() => this.windows.toggle(id)} ?hidden=${away}>
                    <instrument-view standalone .app=${id}
                      .settings=${this.windowValues(id, seen, !!separate)} .base=${seen.base} .sceneName=${seen.sceneName}
                      .audio=${lab.audio} .playing=${!sim.paused} .audible=${lab.audio.state === 'running'}
                      ${properties(this.windowFeeds[id], live)}

                      @tune=${id === 'lisp' ? this.changeByLisp : this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}
                      @program-fade=${this.fadeProgram}
                      @glide-settings=${(e: CustomEvent<GlideEdit>) => this.agent.glide(e.detail.glides, e.detail.now)}
                      @stop-glides=${(e: CustomEvent<string[] | undefined>) => this.glides.stop(e.detail ?? undefined)}
                      @history-go=${(e: CustomEvent<number>) => this.edits.go(e.detail)}
                      @history-morph=${(e: CustomEvent<number>) => this.edits.morph(e.detail)}
                      @history-reopen=${({ detail: { history, step, blend } }: CustomEvent<Reopening>) => this.edits.reopen(history, step, blend)}
                      @history-clear=${() => this.edits.clear()}
                      @history-move=${(e: CustomEvent<number>) => (e.detail < 0 ? this.edits.undo() : this.edits.redo())}

                      @open-instrument=${this.showInstrument} @open-app=${this.openApp} @close-app=${this.closeApp}
                      @open-mixer=${this.openMixer} @open-color=${this.openColor}
                      @open-macros=${this.openMacros} @open-apps=${this.instrumentFromSearch}
                      @visit-scene=${this.visitScene}

                      @hearth-action=${this.hearthAction} @dye-action=${this.dyeAction} @upstream=${this.goUpstream}
                      @pool-tap=${this.tapPool} @send-surge=${this.sendSurge}
                      @test-splash=${this.testSplash} @test-skip=${this.testSkip}
                      @wake-voice=${this.wakeVoice}
                      @get-audio=${(e: CustomEvent<(c: Lab['audio']) => void>) => e.detail(lab.audio)}

                      @loupe-change=${this.changeLoupe} @pick-lens=${this.beginLensPick}
                      @reset-view=${(e:CustomEvent<boolean>) => this.home(e.detail)} @reset-orbit=${() => this.home()}
                      @reset-shot=${this.resetShot} @replay=${this.playAgain}>
                    </instrument-view>
                  </studio-window>`)}
      ${
        this.hiddenUI ? nothing : html`
                <aside class="info">
                  ${this.math ? html`<live-math ?hidden=${aside} .targetDistance=${lab.camera.targetDistance} .audioTick=${lab.audio.readTick()} .signalTime=${sim.signalTime} .paused=${sim.paused} .base=${this.tours.track.active ? undefined : this.editable} @tune=${this.change} .settings=${now.live} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount} .time=${sim.time} .swell=${sim.swell.apart(live, sim.time)} .paces=${sim.paces.apart(live, sim.time)} .flights=${sim.transit.flights(live, sim.time)} .particles=${sim.bodies.length} .skips=${sim.skips}></live-math>` : nothing}
                  <div class="readouts">
                    <button
                      class="glass math-button"
                      aria-label="Live math"
                      aria-expanded=${this.math}
                      @click=${this.showMath}
                    >
                      ${icon('math')} <span>Live math</span> ${icon(this.math ? 'down' : 'up', 14)}
                    </button>
                    <button
                      class="glass square"
                      title="Probe (P) · Click to pin or drag a ramp. Arrows aim, Enter pins, Shift Enter starts a ramp. + and − set area, Z switches Display and Scene. Surface labels are estimates."
                      aria-label="Probe" aria-keyshortcuts="P"
                      aria-pressed=${this.probe.on}
                      @click=${this.probe.toggle}
                    >
                      ${icon('probe', 17)}
                    </button>
                    <flow-action
                      symbol="meter"
                      variant="glass"
                      label="Performance"
                      hint="Device limits, timing and Waterfall Sim score"
                      @click=${() => {
                        this.menu(null)
                        this.score.open()
                      }}
                    ></flow-action>
                    <flow-action
                      symbol="video"
                      variant="glass"
                      label="Record video"
                      hint="Record video (V)"
                      @click=${this.record}
                    ></flow-action>
                    <flow-action
                      symbol="replay"
                      variant="glass"
                      label="Instant replay"
                      hint="Enable rolling capture or review the last six seconds (U)"
                      .pressed=${this.replay?.armed ?? false}
                      @click=${this.showReplay}
                    ></flow-action>
                  </div>
                  <div class=${lab.budget.active ? 'stats limited' : 'stats'}>
                    <i></i><span>${this.error ? 'Preview' : lab.ready ? 'WebGPU' : lab.recovering ? 'Restoring graphics…' : 'Starting'}</span>
                    ${lab.ready ? html`<span>${sim.paused && !lab.camera.auto ? 'Paused' : lab.fps + ' FPS'}</span><span>${this.canvas.width} × ${this.canvas.height}</span>` : nothing}
                  </div>
                </aside>
                ${
                  lab.crossfader && !this.mix.folded
                    ? html`<scene-crossfader
                        .black=${lab.programFade.black} .watchVideo=${this.error ? undefined : lab.watchVideo}
                        @program-fade=${this.fadeProgram} @video-effects=${() => void this.jumps.toApp('videofx')}
                        .mix=${lab.crossfader} .live=${lab.crossfader.coverage ? now.live : undefined}
                        @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}
                        .notice=${this.message}
                        @mix-height=${(e:CustomEvent<number>) => this.style.setProperty('--mix-height', e.detail+'px')}
                        @crossfade=${this.mix.changed}
                        @choose-endpoint=${this.mix.chooseEndpoint}
                        @finish-mix=${(e: CustomEvent<MixAction>) => this.mix.finish(e.detail)}
                      ></scene-crossfader>`
                    : this.dock(live)
                }
                <div class="glass corner">
                  <button
                    class="square"
                    title=${lab.hdrMessage}
                    aria-description=${lab.hdrMessage}
                    aria-pressed=${lab.hdrActive}
                    aria-label="Toggle HDR"
                    @click=${() => this.tune({ hdr: !lab.hdrActive })}
                  >
                    ${lab.hdrAvailable ? 'HDR' : 'SDR'}
                  </button>
                  ${action('focus', 'Reset camera (R)', () => this.home())}
                  ${action('keys', 'Keyboard shortcuts (?)', () => this.menu('help'))}
                  ${action('hide', 'Hide interface (H)', () => this.hide())}
                </div>
                ${this.popup === 'help' ? this.shortcuts() : nothing}
              `
      }
    `
  }
}
customElements.define('cascade-lab', CascadeLab)
