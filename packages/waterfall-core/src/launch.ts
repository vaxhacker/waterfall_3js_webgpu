import { showAudioKernelFailures } from '@waterfallsim/sdk/audio/kernel'
import { appTitles, windowTitles } from '@waterfallsim/studio/app/app-titles'
import { keepPaths, pathPending, savedPath } from '@waterfallsim/studio/app/path-store'
import type { PilotSession } from '@waterfallsim/studio/ui/pathfinder'
import type { StudioHost } from '@waterfallsim/studio/ui/script-studio'
import { atTime, liveOffset, tourTiming } from '@waterfallsim/studio/scene/tour-timing'
import '@waterfallsim/studio/ui/event-capture'
import { Devices, sourceLabel } from '@waterfallsim/studio/controls/devices'
import { inputDispatcher, type InputHost } from '@waterfallsim/studio/controls/input-dispatcher'
import { SenseController } from '@waterfallsim/studio/controls/sense-controller'
import type { BindingHost } from '@waterfallsim/studio/controls/profiles'
import { defaults as factoryRoutes, label as targetName, type Command } from '@waterfallsim/studio/controls/bindings'
import { ProbeSession } from '@waterfallsim/studio/ui/probe-session'
import { toolPointer } from '@waterfallsim/studio/ui/tool-pointer'
import { waitPointer } from '@waterfallsim/studio/ui/wait-pointer'
import { ClickMapping } from '@waterfallsim/studio/ui/click-mapping'
import { focusWindow } from '@waterfallsim/studio/ui/events'
import { analyticsCatalog, popularity, report } from '@waterfallsim/studio/app/analytics'
import { revealInstrument } from '@waterfallsim/studio/ui/instrument-jump'
import { appearanceOnly, updateWindowStyle } from '@waterfallsim/studio/ui/window-theme'
import { carryArrivals, followParkedLevels, levelsTaken } from '@waterfallsim/studio/scene/arrival'
import { applyPatch, finitePatch, isolatedAudioEdit, selectors } from '@waterfallsim/studio/scene/recipe'
import { riverView } from '@waterfallsim/studio/scene/river-view'
import { performMacros, settleTourMacros } from '@waterfallsim/studio/scene/macro-sessions'
import { Drivers, type Driver, type Held, type SettingHold } from '@waterfallsim/studio/scene/drivers'

import { focusPatch } from '@waterfallsim/studio/scene/close-focus'
import { ShotPath } from '@waterfallsim/studio/scene/shot'
import { positionShot } from '@waterfallsim/studio/scene/tour-scrub'
import { Crossfader, opposite, type SceneSlot, type Side } from '@waterfallsim/studio/scene/crossfader'
import '@waterfallsim/studio/ui/crossfader'
import { refreshMix } from '@waterfallsim/studio/ui/mix-part'
import '@waterfallsim/studio/ui/studio-glass'
import type { VoiceId } from '@waterfallsim/studio/scene/voice'
import type { MixAction, SceneCrossfader } from '@waterfallsim/studio/ui/crossfader'
import { framingKeys } from '@waterfallsim/studio/scene/framing'
import '@waterfallsim/studio/ui/action'
import '@waterfallsim/studio/ui/launch'
import type { LaunchStatus } from '@waterfallsim/studio/ui/launch'
import '@waterfallsim/studio/ui/replay'
import type { InstantReplay } from '@waterfallsim/studio/ui/replay'
import '@waterfallsim/studio/ui/benchmark'
import type { cinematicShots } from '@waterfallsim/studio/scene/cinematic-shots'
import type { ScorePanel } from '@waterfallsim/studio/ui/benchmark'
import { Vector3 } from 'three'
import '@waterfallsim/studio/ui/photo'
import type { PhotoStudio } from '@waterfallsim/studio/ui/photo'
import '@waterfallsim/studio/ui/recorder'
import '@waterfallsim/studio/ui/audio-export-dialog'
import type { AudioExportDialog } from '@waterfallsim/studio/ui/audio-export-dialog'
import '@waterfallsim/studio/ui/on-air-badge'
import '@waterfallsim/studio/ui/on-air-light'
import { Broadcast } from '@waterfallsim/studio/ui/broadcast'
import { CrashCheckpoint } from '@waterfallsim/studio/ui/crash-checkpoint'
import type { ClipRecorder } from '@waterfallsim/studio/ui/recorder'
import '@waterfallsim/studio/ui/probe'
import { loupeDefaults, type LoupeSettings, type SceneLoupe } from '@waterfallsim/studio/ui/loupe'
import type { DyeAction } from '@waterfallsim/studio/ui/dye'
import { dyePatch, pigmentRamp, type Pigment } from '@waterfallsim/studio/scene/dye'
import type { SceneProbe } from '@waterfallsim/studio/ui/probe'
import type { ProbeRequest } from '@waterfallsim/studio/scene/eyedropper'
import '@waterfallsim/studio/ui/scene-macros'
import '@waterfallsim/studio/ui/volume-panel'
import '@waterfallsim/studio/ui/manual-indicator'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import type { ManualIndicator } from '@waterfallsim/studio/ui/manual-indicator'
import '@waterfallsim/studio/ui/color-console'
import type { ColorConsole, ColorPick, ProbeTransfer } from '@waterfallsim/studio/ui/color-console'
import { SoundMixer } from '@waterfallsim/studio/ui/mixer'
import { recentSettings } from '@waterfallsim/studio/ui/recent-settings'
import { FolderWindows, type OpenFolder } from '@waterfallsim/studio/ui/folder-windows'
import type { SettingsExplorer } from '@waterfallsim/studio/ui/settings-explorer'
import type { VolumePanel } from '@waterfallsim/studio/ui/volume-panel'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { unassignedMacro } from '@waterfallsim/studio/scene/macros'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { LoadedScenes, sceneToken, type SceneOwner } from '@waterfallsim/studio/ui/loaded-scenes'
import { EditHistoryController, type Arrival, type EditedScene, type HistoryShell, type Opened, type Reopening } from '@waterfallsim/studio/ui/edit-history-controller'
import { difference } from '@waterfallsim/studio/scene/edit-history'
import { eventLog, type Level } from '@waterfallsim/studio/scene/event-log'
import { EventWatch } from '@waterfallsim/studio/ui/event-watch'
import { streamTitles } from '@waterfallsim/studio/ui/titles/stream-titles'
import { TitlePreview } from '@waterfallsim/studio/ui/titles/title-preview'
import { TourTitles } from '@waterfallsim/studio/ui/titles/tour-titles'
import '@waterfallsim/studio/ui/title-overlay'
import { duringVisit, JumpLine } from '@waterfallsim/studio/ui/jump-line'
import { lift } from '@waterfallsim/studio/ui/lift'
import { revealSetting, type Landing } from '@waterfallsim/studio/ui/reveal'
import { appFor, type InstrumentJump } from '@waterfallsim/studio/ui/setting-place'
import { heldInExplorer, settingEntry, takenOver } from '@waterfallsim/studio/ui/setting-entry'
import { masterFade, SettingGlides, type GlideEdit, type Glides } from '@waterfallsim/studio/ui/setting-glides'
import { explain, ringJump, spotlight } from '@waterfallsim/studio/ui/setting-spotlight'
import '@waterfallsim/studio/ui/studio-launch'
import '@waterfallsim/studio/ui/settings-explorer'
import { FlightTrials } from '@waterfallsim/studio/achievements/flight'
import { controllerFrame } from '@waterfallsim/studio/achievements/controller'
import { padSource } from '@waterfallsim/sdk/input/names'
import { AchievementWatch } from '@waterfallsim/studio/achievements/watch'
import type { AchievementsBrowser } from '@waterfallsim/studio/ui/achievements-browser'
import '@waterfallsim/studio/ui/achievement-toasts'
import '@waterfallsim/studio/ui/achievement-sticky'
import '@waterfallsim/studio/ui/objects'
import { holdAction } from '@waterfallsim/studio/ui/hold-action'
import { isToolApp, toolForApp, toolIds, type ToolApp } from '@waterfallsim/studio/ui/tool-catalog'
import { bindWorks } from '@waterfallsim/studio/scene/headworks'
import { keepGrown } from '@waterfallsim/studio/scene/moss-growth'
import { unlinkRiver } from '@waterfallsim/studio/scene/river-link'
import { hasMixture } from '@waterfallsim/studio/scene/liquid-mix'
import { assignable, carryFeedback, modulate, ownPace, retune, retuneEdit, sameControls, type MappingEdit } from '@waterfallsim/studio/scene/modulation'
import { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
import type { Reading } from '@waterfallsim/studio/graphics/probe'
import { landscapes } from '@waterfallsim/studio/graphics/cache'
import { readShare, readTour } from '@waterfallsim/studio/scene/share'
import { offerTools } from '@waterfallsim/studio/automation/register'
import { simulatorCommands } from '@waterfallsim/studio/automation/tools'
import { createWaterfallScript } from '@waterfallsim/studio/script'
import type { WaterfallScriptAPI, WaterfallScriptHost } from '@waterfallsim/sdk/script'
import type { AgentHost, View } from '@waterfallsim/studio/automation/host'
import { plainText } from '@waterfallsim/studio/scene/plain-text'
import { readCredit } from '@waterfallsim/studio/scene/shared-document'
import '@waterfallsim/studio/ui/link-button'
import { leftBehind, reloadAfterFailure, resumeAfterReload, retried } from '@waterfallsim/studio/ui/release'
import { joinTours, randomTour } from '@waterfallsim/studio/scene/next-tour'
import { RandomScenes } from '@waterfallsim/studio/scene/random-scene'
import type { Intro } from '@waterfallsim/studio/scene/tour-intro'
import {
  sameStops,
  sameTour,
  TourPlayer,
  tourConfig,
  tours,
  parseTour,
  sceneIndex,
  cueSettings,
  type Cue,
  type Tour,
} from '@waterfallsim/studio/scene/tours'
import { listenerEdit, listenerKey, personalKeys, type ListenerPatch } from '@waterfallsim/studio/scene/listener-controls'
import { carried, defaultSlides, editUnderway, goesAlong, isBlend, SlideTrack, type SlideOptions } from '@waterfallsim/studio/scene/slides'
import { present } from '@waterfallsim/studio/ui/present'
import '@waterfallsim/studio/ui/tour-library'
import { savedTours, isListed, keepFollow, withKeptFollow, type PlayTourAt, type TourEditor } from '@waterfallsim/studio/ui/tours'
import { LitElement, html, nothing, type TemplateResult } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import { cache } from 'lit/directives/cache.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { Lab } from '@waterfallsim/studio/runtime'
import { shotSettings } from '@waterfallsim/studio/ui/motion-layout'
import { resetCameraSettings } from '@waterfallsim/studio/scene/lens'
import { cameraMoves } from '@waterfallsim/studio/scene/camera'
import { controls, copySettings, defaults, type Parameter, preset, presets, settingNames, type Settings, type Tool } from '@waterfallsim/studio/scene/settings'
import { helpOverlay, type HelpSection } from '@waterfallsim/studio/ui/help-overlay'
import { ToolbarWorkspace } from '@waterfallsim/studio/ui/toolbar-workspace'
import { ToolbarConfig, barNames, type BarId } from '@waterfallsim/studio/ui/toolbar-config'
import { shortcutSlots, type ShortcutProfile } from '@waterfallsim/studio/ui/app-shortcuts'
import { hints, toolDock } from '@waterfallsim/studio/ui/tool-dock'
import { sceneChooser, toolbarBrand } from '@waterfallsim/studio/ui/scene-chooser'
import '@waterfallsim/studio/ui/identity'
import '@waterfallsim/studio/ui/release-notes'
import { icon } from '@waterfallsim/studio/ui/icons'
import { action } from '@waterfallsim/studio/ui/shared'
import { shellStyles } from '@waterfallsim/studio/ui/style'
import '@waterfallsim/studio/ui/pour'
import '@waterfallsim/studio/ui/skipping'
import '@waterfallsim/studio/ui/tip'
import '@waterfallsim/studio/ui/studio-window'
import { Desktop, type DesktopHost } from '@waterfallsim/studio/ui/desktop'
import type { SensorStudio } from '@waterfallsim/studio/ui/sensor-studio'
import '@waterfallsim/studio/ui/sidechain'
import type { InputDestination, SideChain } from '@waterfallsim/studio/ui/sidechain'
import { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import type { SentSurge } from '@waterfallsim/studio/ui/lip-launcher'
import type { PoolTap } from '@waterfallsim/studio/ui/pool-basin'
import { prepareBehindOpening } from '@waterfallsim/studio/ui/behind-opening'
import { warmFonts } from '@waterfallsim/studio/ui/warm-fonts'
import { handheldScreen } from '@waterfallsim/studio/graphics/first-device'
import type { InstrumentMenu } from '@waterfallsim/studio/ui/instrument-menu'
import '@waterfallsim/studio/ui/instrument-menu'
import type { AppPreset, AppPresetLibrary, Snapshot } from '@waterfallsim/studio/ui/app-presets'
import { framing } from '@waterfallsim/studio/ui/shot-scope'
import { appDirectory, compileAppMenu, listedApps, type AppId, type AppMenu } from '@waterfallsim/studio/ui/app-directory'
import { AppHost, type EditorId, type WindowView } from '@waterfallsim/studio/ui/app-host'
import type { SceneVisit } from '@waterfallsim/studio/ui/encascada/scene-visit'
import { instrumentFor, instruments, isInstrument, isOpaque, type InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
import { replants } from '@waterfallsim/studio/ui/growroom-settings'
import { repeat } from 'lit/directives/repeat.js'
import type { StudioWindow } from '@waterfallsim/studio/ui/studio-window'
import { WindowController, type StudioId, type WindowId } from '@waterfallsim/studio/ui/window-controller'
import { shippedPicture } from '@waterfallsim/studio/scene/shipped-pictures'
import { PictureCache, ScenePictures, type PictureRequest } from '@waterfallsim/studio/ui/scene-pictures'
import '@waterfallsim/studio/ui/math'
import '@waterfallsim/studio/ui/browser'
import { randomScene, type Shuffle } from '@waterfallsim/studio/scene/config'
import '@waterfallsim/studio/ui/studio'
import '@waterfallsim/studio/ui/scene-sharing'
import type { SceneSharing, SharingHost, CommunityVisit } from '@waterfallsim/studio/ui/scene-sharing'
import '@waterfallsim/studio/ui/image-preview'
import type { ImagePreview } from '@waterfallsim/studio/ui/image-preview'
import type { SceneStudio, StudioMode } from '@waterfallsim/studio/ui/studio'

showAudioKernelFailures(document)

type InputJump = InputDestination | { picture: number | null } | { matrix: true }
const keptMixHint = 'Mix kept · Select A/B to adjust it'
const small = () => matchMedia('(max-width:810px), (max-height:550px)').matches
/** The page was reloaded or reached with Back or Forward, so its link has been followed before. */
const cameBack = () => performance.getEntriesByType('navigation').some((entry) =>
  entry instanceof PerformanceNavigationTiming && (entry.type === 'reload' || entry.type === 'back_forward'))
type Popup = 'tours' | 'presets' | 'help' | null
type QueuedScene = { index: number; background: boolean }
/** What is built once for a whole scene. */
const rock = (Object.keys(controls) as Parameter[]).filter((key) => !assignable(key) && !framingKeys.some((framing) => framing === key))
/** Whether this chooses something that stays in its scene with all it brings. */
const chooses = (patch: Partial<Settings>) => selectors.some((key) => patch[key] !== undefined && !goesAlong(key))

export class CascadeLab extends LitElement implements HistoryShell, DesktopHost, WaterfallScriptHost {
  static override styles = shellStyles
  protected get product(): ResolvedSimulator { return standalone }
  private readonly toolbars = new ToolbarWorkspace(this, {
    launch: id => this.openApp(new CustomEvent('open-app', { detail: id })),
    chooseShortcut: index => this.renderRoot.querySelector<InstrumentMenu>('instrument-menu')?.editShortcut(index),
    resetLauncher: () => {
      this.renderRoot.querySelector<InstrumentMenu>('instrument-menu')?.resetPosition()
      this.menu(null)
    },
  }, new ToolbarConfig(() => localStorage, (this.product.slug ?? 'waterfallsim') + '.workspace.v1', this.product))

  protected createLab() {
    return new Lab()
  }
  private readonly lab = this.createLab()
  private readonly appHost = new AppHost(this.lab)
  readonly desktop = new Desktop(this, () => this.renderRoot.querySelector<HTMLElement>('instrument-menu')?.focus())
  private readonly controlScene = new ControlScene(this)
 private readonly pictures = new ScenePictures(
   new PictureCache(document.querySelector<HTMLMetaElement>('meta[name=cascade-version]')?.content ?? '', shippedPicture),
 )
 private readonly requestPicture = (event: Event) => {
   this.pictures.request((event as CustomEvent<PictureRequest>).detail)
 }
  private readonly achievements = new AchievementWatch(this, () => this.lab.ready && !this.lab.sim.paused, () => {
    const { lab } = this
    if (!lab.ready || this.tour || this.track.active || this.presenting) return
    return {
      now: this.editable, loaded: this.loadedScene,
      live: { time: lab.sim.time, apps: lab.sim.paused ? 0 : this.readOpenApps().size, input: !!lab.chain.mode, source: lab.chain.mode,
        level: lab.sim.paused || lab.chain.suspended ? 0 : lab.chain.level,
        sound: lab.audio.state === 'running', works: lab.sim.works },
    }
  })
  /** A slow scene may still have a usable toolbar and a moving picture. */
  private waiting = false
  private loadingView = false
  private get blockingWait() {
    return this.waiting && ((!this.lab.ready && !this.loadingView) || this.photo.busy || this.score.busy)
  }
  private get index() {
    return this.lab.index
  }
  private get score() {
    return this.renderRoot.querySelector<ScorePanel>('score-panel')!
  }
  private get photo() {
    return this.renderRoot.querySelector<PhotoStudio>('photo-studio')!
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
  private readonly keepScene = () => {
    const { broadcast, lab, tour } = this
    if (!broadcast.active && this.checkpoint.streaming) this.checkpoint.clear()
    if (!lab.ready || lab.switching || (broadcast.active ? !broadcast.onAir : !tour)) return
    this.checkpoint.save(this.session, broadcast.onAir, tour?.current)
  }
  private get audioExport() {
    return this.renderRoot.querySelector<AudioExportDialog>('audio-export-dialog')!
  }
  private exportAudio = () => {
    this.popup = null
    this.clearKeys()
    this.audioExport.show()
    this.requestUpdate()
  }
  private startExportAudio = async () => {
    const audio = this.lab.audio
    if (audio.state !== 'running' && audio.state !== 'starting') await this.sound()
    this.requestUpdate()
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
    this.clearKeys()
    this.replay.open(this.lab, this.canvas)
    this.requestUpdate()
  }
  private record = () => {
    if (this.replay.busy) return this.hint('Turn off instant replay before recording video.')
    this.popup = null
    this.clearKeys()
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
    return this.audioExport?.opened || this.imagePreview.opened || this.sharing.showing || !!this.studio.shadowRoot?.querySelector('dialog[open]')
  }
  private readonly sharingHost: SharingHost = {
    browseCommunity: visit => {
      if (!visit) {
        if (this.communityDraft) this.menu(null)
        return
      }
      if (this.popup !== 'presets') this.menu('presets')
      this.communityDraft = { ...visit, scene: this.sharingHost.scene() }
      this.requestUpdate()
    },
    scene: () => this.lab.json(),
    openScene: json => this.applyShared(json),
    openTour: tour => this.openTour({ ...tour, shared: true }),
    worked: () => {
      const { onScreen, tour: player } = this
      return onScreen.some(({ edited }) => edited) || (this.blended && !onScreen.every(({ shared }) => shared)) ||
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
    if (this.communityDraft) this.menu(null)
    this.popup = null
    this.clearKeys()
    this.sharing.share(this.tour?.tour)
    this.requestUpdate()
  }
  private applyText(json: string, shared: boolean, background = false) {
    this.lab.applyScene(json, () => this.resetTrack(), shared ? this.lab.ownLevel : undefined, !background)
    this.inputScene = {}
    this.opened = {}
    for (const scene of this.onScreen) scene.shared = shared
  }
  private applyShared(json: string, background = false) {
    this.applyText(json, true, background)
    this.achievements.restored(json, this.editable)
    this.edits.expect = 'link'
    const mix = this.lab.crossfader
    for (const slot of mix ? [mix.slot('A'), mix.slot('B')] : []) this.loadedScenes.set(slot, slot.settings)
    if (background) return this.requestUpdate()
    this.menu(null)
    this.hint('Shared scene loaded')
  }
  private open(mode: StudioMode) {
    this.popup = null
    this.clearKeys()
    void this.studio.open(mode, mode === 'json' ? this.lab.json() : '', (text, shared) => {
      this.applyText(text, shared)
      this.edits.expect = 'import'
      // Text applied by hand is worth a way back, whoever wrote it.
      this.sceneOwner.edited = true
      this.requestUpdate()
    }, this.fromOthers)
    this.requestUpdate()
  }
  private shuffle(e: CustomEvent<Shuffle>, background = false) {
    const { edited } = this.sceneOwner
    this.resetTrack()
    this.edits.expect = 'shuffle'
    this.opened = {}
    this.newScene()
    // A remix keeps much of the scene it starts from.
    if (e.detail.remix) this.inputScene.edited = edited
    const { index, settings } = randomScene(this.lab.settings, e.detail)
    this.lab.index = index
    if (!e.detail.remix) this.lab.cutTo(settings)
    else this.lab.settings = settings
    this.lab.clear(undefined, undefined, !background)
    this.requestUpdate()
  }
  /** In-page commands and WebMCP use the same scene methods. Background
   * requests leave the person's keyboard and menus alone. Keep the origin
   * on the call, including when a transition defers it. */
  private static readonly agentFor = (shell: CascadeLab, background = false): AgentHost => ({
    background,
    get blocked() {
      if (shell.error) return 'The simulator stopped after a graphics failure. The page has to be reloaded.'
      if (!shell.lab.ready) return 'The simulator is not running yet. Try again in a few seconds.'
      return shell.photo.busy || shell.score.busy ? 'Photo or a benchmark is using the picture. Try again when it is closed.' : undefined
    },
    get scene() { return presets[shell.lab.crossfader?.active.index ?? shell.index]?.name ?? '' },
    get loading() { return !shell.lab.ready || shell.lab.switching || shell.waiting || shell.destination !== null || !!shell.tour?.entering },
    get waitingForMix() {
      const mix = shell.lab.crossfader
      // The landscape can be ready while the fader is still crossing from A to B.
      return !!mix && mix.dial !== mix.position
    },
    get paused() { return shell.lab.sim.paused },
    get sound() { return shell.lab.audio.enabled ? shell.lab.audio.state : 'off' },
    get tour() {
      const { tour } = shell
      return tour ? { name: plainText(tour.tour.name, 120), scene: tour.position + 1, scenes: tour.tour.cues.length, held: tour.held } : undefined
    },
    get settings() { return shell.editable },
    get live() { return shell.lab.glance },
    get apps() { return shell.readOpenApps() },
    get bindings() { return shell.bindingHost },
    get orbiting() { return shell.lab.camera.auto },
    get gliding() { return shell.glides.targets },
    get input() { return shell.lab.chain.mode },
    get playing() { return shell.tour?.tour },
    get mix() {
      const mix = shell.lab.crossfader
      const name = (side: Side) => presets[mix?.slot(side).index ?? -1]?.name ?? ''
      return mix && { a: name('A'), b: name('B'), position: Math.round(100 * mix.dial), moving: mix.moving, ...(mix.coverage ? { style: mix.coverage } : {}) }
    },
    get weaker() {
      const mix = shell.lab.crossfader
      return mix && mix.dial > 0 && mix.dial < 1 ? mix.slot(mix.side === 'A' ? 'B' : 'A').settings : undefined
    },
    get history() { return shell.edits.history },
    get unrecorded() { return !!shell.edited.moving },
    get events() { return eventLog.events },
    get view() { return shell.view },
    moveCamera(change) { shell.moveCamera(change) },
    change(patch) {
      // Two calls in the same second are still two steps.
      shell.edits.apart()
      shell.glides.stop(Object.keys(patch))
      shell.change(new CustomEvent('tune', { detail: patch }), patch)
    },
    glide: (glides, now) => shell.startGlide(glides, now),
    loadScene: index => shell.load(index, 'open', background),
    json: () => shell.lab.json(),
    openScene: json => shell.applyShared(json, background),
    // A new tour keeps its own follow action, even if a saved one has its name.
    playTour: tour => tours.includes(tour) ? shell.playLibraryTour(tour, background) : shell.playTour(tour, false, background),
    followTour(follow) {
      // For this time only. The person's own choice for the tour stays.
      shell.tour?.setFollow(follow)
      shell.lookAgain()
    },
    morphTo: (index, options) => shell.morphTo(index, options, background),
    browse(to) {
      if (to === 'random') shell.randomScene(background)
      else shell.stepScene(to === 'next' ? 1 : -1, background)
    },
    shuffle: options => shell.shuffle(new CustomEvent('shuffle', { detail: { ...options, currentIndex: shell.index } }), background),
    restart(what) {
      if (what === 'patterns') shell.resetPatterns()
      else shell.restartRecipe()
    },
    tapPool(x, z) {
      const { sim, live } = shell.lab
      const ring = sim.touchPool(x, z, live)
      if (ring) shell.lab.invalidate()
      return ring
    },
    surge: (across, size) => shell.sendSurge(new CustomEvent('send-surge', { detail: { across, size } })),
    dye: action => shell.dyeAction(new CustomEvent('dye-action', { detail: action }), background),
    stick(action) {
      shell.stick(action)
      return shell.lab.sim.hearth.state
    },
    get screen() {
      return { controls: !shell.hiddenUI, math: shell.math, macros: shell.macrosOpen, loupe: shell.magnifying, tool: shell.lab.tool }
    },
    get morphingInto() { return shell.destination === null || shell.tour ? undefined : presets[shell.destination]?.name },
    setScreen(action) {
      if (action === 'hide_controls' || action === 'show_controls') {
        if (shell.hiddenUI !== (action === 'hide_controls')) shell.hide()
      } else if (action === 'open_math' || action === 'close_math') {
        if (shell.math !== (action === 'open_math')) void shell.showMath()
      } else if (action === 'open_macros' || action === 'close_macros') {
        if (shell.macrosOpen !== (action === 'open_macros')) shell.toggleMacros()
      } else if (action === 'river_view') shell.goUpstream()
      else if (action === 'wide_view') shell.home(true)
      else shell.exitPresentation()
    },
    get tool() { return shell.lab.tool },
    set tool(tool: Tool) { shell.tool(tool, background ? 'background' : 'shortcut') },
    get loupe() { return shell.magnifying ? shell.loupeSettings : undefined },
    async setLoupe(options, x, y) {
      if (!options) return shell.stopLoupe()
      if (!shell.magnifying) shell.toggleLoupe()
      if (!shell.magnifying) return
      shell.changeLoupe(new CustomEvent('loupe-change', { detail: options }))
      await shell.updateComplete
      if (x !== undefined && y !== undefined) shell.renderRoot.querySelector<SceneLoupe>('scene-loupe')?.aimAt(x, y)
    },
    look(x, y, signal) {
      return shell.probeSession.look(x, y, shell.probing, signal)
    },
    get clock() {
      const { sim, audio, camera } = shell.lab
      return {
        time: sim.time, signalTime: sim.signalTime, particles: sim.bodies.length, skips: sim.skips,
        audioTick: audio.readTick(), targetDistance: camera.targetDistance,
      }
    },
    controlTour(action, scene) {
      if (action === 'stop') shell.stopTour(background)
      else if (action === 'go_to') shell.jumpToCue(scene ?? 0, undefined, background)
      else if (action === 'next' || action === 'previous') shell.stepCue(action === 'next' ? 1 : -1, background)
      else if (shell.tour && shell.tour.held !== (action === 'hold')) shell.holdTour(background)
    },
    setApp(id, open) {
      // An open app can still be folded, hidden or behind another one.
      (open ? shell.openApp : shell.closeApp)(new CustomEvent('app', { detail: id }))
    },
    startMix: index => shell.openMix(index, background),
    moveMix(position) {
      const { crossfader: mix, stage } = shell.lab
      // The page would stand still to build the other scene itself.
      if (stage.waitingForPartner) {
        mix?.follow(position)
        return shell.requestUpdate()
      }
      mix?.seek(position)
      shell.syncMix()
    },
    sweepMix(seconds) {
      const mix = shell.lab.crossfader
      if (!mix) return
      // Every step of a slow change would stop the sweep.
      shell.glides.stop()
      if (mix.sweepOnce(seconds, shell.lab.stage.waitingForPartner)) shell.syncMix()
    },
    finishMix(action) {
      shell.finishMix(action, background)
    },
    goToStep: id => shell.edits.go(id, background),
    async act(action, x, z) {
      const { lab } = shell
      const { sim } = lab
      if (action === 'splash') shell.splashAt(x, z)
      else if (action === 'skip') shell.testSkip()
      else if (action === 'drop') {
        sim.float(new Vector3(x ?? 0, 0, z ?? 3), lab.live)
        lab.invalidate()
      } else if (action === 'pause' || action === 'resume') {
        if (sim.paused !== (action === 'pause')) shell.pause()
      } else if (action === 'step') {
        lab.step()
        lab.invalidate()
      } else if (action === 'sound_on' || action === 'sound_off') {
        // Until the first click Chrome keeps a new sound waiting, without an answer.
        if (action === 'sound_on' && !navigator.userActivation?.hasBeenActive) return
        if (lab.audio.enabled !== (action === 'sound_on')) await shell.sound()
      } else if (action === 'orbit_on' || action === 'orbit_off') {
        if (lab.camera.auto !== (action === 'orbit_on')) shell.bullet(background)
      } else if (action === 'reset_view') shell.home()
      else if (action === 'undo' || action === 'redo') return shell.edits[action](false, undefined, background)
      else shell.hearthAction(new CustomEvent('hearth-action', { detail: action }))
    },
  })
  private readonly agentHost = CascadeLab.agentFor(this)
  private readonly webMcpHost = CascadeLab.agentFor(this, true)
  private readonly agentTools = new AbortController()
  private readonly scriptCommands = simulatorCommands(this.agentHost, this.agentTools.signal)
  private get view(): View {
    const { target } = this.lab.camera, { yaw, pitch, radius } = this.lab.camera.whereabouts(this.lab.glance)
    const degrees = (angle: number) => Number((angle * 180 / Math.PI).toFixed(2))
    const metres = (value: number) => Number(value.toFixed(3))
    return {
      azimuth: degrees(yaw), elevation: degrees(pitch), distance: metres(radius),
      target: [metres(target.x), metres(target.y), metres(target.z)],
    }
  }
  /** Taking the camera by hand ends its automatic path, as a drag does. */
  private moveCamera({ azimuth, elevation, distance, target }: Partial<View>) {
    const { camera } = this.lab
    // Capture the actual position along the path before switching to Manual.
    const now = camera.whereabouts(this.lab.glance)
    if (this.editable.path !== 'Manual') this.change(new CustomEvent('tune', { detail: { path: 'Manual' } }))
    camera.auto = false
    camera.arrival = Math.max(camera.arrival, this.editable.settle)
    camera.yaw = azimuth === undefined ? now.yaw : azimuth * Math.PI / 180
    camera.pitch = elevation === undefined ? now.pitch : elevation * Math.PI / 180
    camera.radius = distance ?? Math.min(37, now.radius)
    if (target) camera.target.set(...target)
    this.lab.invalidate()
  }
  private flip() {
    this.setEdited({ ...this.editable, inverted: !this.editable.inverted })
    this.popup = null
    this.updateLayout()
  }
  private stick(action: 'Fire' | 'Pool' | 'Lift') {
    const { hearth } = this.lab.sim
    if (action === 'Lift') hearth.lift()
    else hearth.toss(this.lab.live, action)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private readonly devices = new Devices(action => this.perform(action))
  private readonly sense = new SenseController()
  private readonly senseTool = (tool: Tool) => this.tool(tool)
  private clearKeys = () => {
    // A hidden tab can stop producing frames before the next readControls.
    this.devices.owner?.suspend()
    this.sense.reset(this.lab, this.devices)
    this.devices.clear()
    this.lab.keys.clear()
    this.syncControls()
  }
  private readonly bindingHost: BindingHost = {
    read: () => this.devices.state(),
    save: profile => {
      this.devices.install(profile)
      this.bindingsChanged()
      if (!this.devices.saved) this.hint('Bindings changed for this session only.')
    },
    show: async view => {
      let error: string | undefined = `Could not open ${appTitles.bindings}.`
      await this.runJump('bindings', async current => {
        const root = await this.readyEditor('bindings', current)
        const app = root?.querySelector<import('@waterfallsim/studio/ui/bindings-studio').BindingsStudio>('bindings-studio')
        if (current() && app?.isConnected && !document.hidden) error = app.reveal(view)
      })
      if (error) this.hint(error)
      else if (view.test !== undefined) this.bindingsChanged()
      return error
    },
  }
  // Clear held movement and offsets before the next tool reads the scene,
  // even when the editor is closed.
  private bindingsChanged() {
    this.lab.keys.clear()
    this.syncControls()
    this.requestUpdate()
  }
  private syncControls() {
    const { controlFrame } = this.lab
    const active = controlFrame.active
    if (!controlFrame.update(this.sense.offsets(this.devices))) return
    this.lab.invalidate()
    if (active !== controlFrame.active) this.requestUpdate()
  }
  private lastInput = 0
  private pilotControls?: PilotSession
  private pilotOwner?: SceneOwner
  private pilot = (event: CustomEvent<PilotSession>) => {
    if (!this.lab.ready || this.tour || this.track.active || this.lab.crossfader || this.pilotControls) return
    if (this.destination !== null || !this.lab.cameraReady || event.detail.scene !== presets[this.index]?.name) {
      event.detail.blocked = 'Wait for the new scene to appear, then try again.'
      return
    }
    const release = this.devices.acquire({ ...event.detail, app: appDirectory.pathfinder.title,
      active: () => this.currentPilot === event.detail,
      update: (dt, pads, enabled, zone) => {
        event.detail.update(dt, pads, enabled, zone)
        if (this.sense.active(this.devices)) {
          if (event.detail.acceptsMotion?.() === false) this.sense.reset(this.lab, this.devices)
          else this.sense.advance(this.lab, this.devices, dt, this.lastInput, this.recorder.capturing, this.senseTool)
          this.syncControls()
        }
      },
    })
    if (!release) return
    this.lab.keys.clear()
    this.syncControls()
    this.lab.paths.release(this.inputScene)
    this.lab.pilot = event.detail.flight
    this.pilotControls = event.detail
    this.pilotOwner = this.inputScene
    event.detail.panel = event.currentTarget as StudioWindow
    event.detail.trials = new FlightTrials(this.achievements.progress)
    this.lab.invalidate()
    event.detail.leave = () => {
      if (this.pilotOwner === this.inputScene && (this.tour?.entering || this.destination !== null))
        this.lab.paths.leavePilot(this.inputScene, event.detail.flight)
      delete this.lab.pilot
      delete this.pilotControls
      release()
      delete this.pilotOwner
      this.clearKeys()
      this.lab.invalidate()
    }
  }
  // Hidden app windows retain their last rendered props. The shell knows
  // about a new visit immediately, before any more keys or frames arrive.
  private get currentPilot() {
    const pilot = this.pilotControls
    if (pilot && (this.pilotOwner !== this.inputScene || pilot.scene !== presets[this.index]?.name ||
        this.tour || this.track.active || this.lab.crossfader || !this.lab.ready)) {
      pilot.exit()
      return undefined
    }
    return pilot
  }
  // A recording or armed replay needs steering. Only the setup and
  // review dialogs own the controls.
  private get modalInput() {
    return this.photo.busy || this.score.busy || this.dialogOpen ||
      !!this.recorder.shadowRoot?.querySelector('dialog[open]') || !!this.replay.shadowRoot?.querySelector('dialog[open]')
  }
  private readonly inputs: InputHost = {
    devices: this.devices,
    clear: this.clearKeys,
    blocked: () => !this.lab.ready || document.hidden || !document.hasFocus() || !!this.popup ||
      !!this.renderRoot.querySelector('instrument-menu[expanded]') || this.modalInput,
    busy: () => this.lab.controlFrame.active || !!this.lab.keys.size || this.sense.active(this.devices),
    advance: dt => this.advanceControls(dt),
    modal: () => this.modalInput || !!this.renderRoot.querySelector('instrument-menu[expanded]'),
    popup: () => this.popup,
    copy: () => {
      if (!this.lab.ready) return false
      void this.lab.snapshot(true)
      return true
    },
    history: (event, target) => this.historyKey(event, target),
    escape: () => this.escape(),
    help: () => {
      this.hiddenUI = false
      this.menu('help')
    },
    probe: () => this.probing ? { canvas: this.canvas, panel: this.probe, key: e => this.probe?.key(e, this.canvas) } : undefined,
    cues: () => this.tour?.tour.cues.length,
    hold: () => this.holdTour(),
    jump: index => this.jumpToCue(index),
    step: direction => this.stepCue(direction),
    browse: direction => {
      if (this.lab.crossfader) return false
      this.load(this.index + direction, 'browse')
      return true
    },
  }
  private connectInputs() { inputDispatcher.connect(this.inputs) }
  private disconnectInputs() { inputDispatcher.disconnect(this.inputs) }
  private readControls = (now: number) => {
    const dt = Math.min(.1, Math.max(0, (now - this.lastInput) / 1000))
    this.lastInput = now
    inputDispatcher.frame(this.inputs, dt)
  }
  private advanceControls(dt: number) {
    const { devices, lab } = this
    const detail = devices.advance(dt, this.editable, lab.keys)
    if (this.sense.active(devices))
      this.sense.advance(lab, devices, dt, this.lastInput, this.recorder.capturing, this.senseTool)
    controllerFrame(this.achievements.progress, devices, lab.keys, detail)
    this.syncControls()
    if (detail) this.change(new CustomEvent('tune', { detail }))
  }
  private popup: Popup = null
  private communityDraft: (CommunityVisit & { scene: string }) | undefined
  private magnifying = false
  private loupeSettings = { ...loupeDefaults }
  private helpSection: HelpSection = 'Controls'
  private math = false
  // Follow the picture until the listener explicitly selects a mixer bank.
  // Keep that physical scene selected across a fader pass or A/B label swap.
  private mixerSlot: SceneSlot | undefined
  private readonly folderWindows = new FolderWindows(this, {
    claimFocus: () => this.windows.claimFocus(),
    bindings: () => this.devices,
    show: async path => {
      const panel = await this.showStudio('explorer')
      if (!panel || !this.explorerOpen || this.foreground !== 'explorer') return
      const explorer = this.renderRoot.querySelector<SettingsExplorer>('settings-explorer')
      await explorer?.showFolder(path)
    },
    tune: event => this.change(event),
    map: event => this.mapLFO(event),
    amount: event => this.routeAmount(event),
  })
  private inputScene: SceneOwner = {}
  /** Stands for what was opened last: one scene, or a tour with all its stops.
   * It stays through edits, an A/B mix and the end of a tour, until something
   * else is opened. Then a new one takes its place, and an old one never returns. */
  private opened: object = {}
  private readonly readOpened = () => this.opened
  /** What the open windows were given last, while they are out of sight. */
  private held: WindowView | undefined
  /** The mix that a performance score set aside. */
  private scoredMix: Crossfader | undefined
  private readonly loadedScenes = new LoadedScenes(() => this.lab.hdrAvailable)
  private readonly edits = new EditHistoryController(this)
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
      moving: lab.switching || this.track.active || this.destination !== null || !!tour?.departing || this.blended,
      paused: lab.sim.paused, calm: this.calm.matches,
    }
  })
  private readonly titlePreview = new TitlePreview(this, this.titles, () => this.canvas)
  private colorPicking: ColorPick | 'dye' | { pigment: Pigment } | {lens: 'focus'|'macro'} | undefined
  // Every K0LORS panel has its own selected band, tint, stop and material.
  private pickSource: { editor: ColorConsole; owner: SceneOwner } | undefined
  private pickDestination = ''
  private lastRamp: readonly string[] | undefined
  private lastColor: string | undefined
  // Lit reads the open windows here. WindowController owns their transitions.
  foreground: WindowId = 'macros'
  apps: ReadonlySet<InstrumentId> = new Set()
  macrosOpen = false
  mixerOpen = false
  inputOpen = false
  explorerOpen = false
  colorOpen = false
  timelineOpen = false
  private ruler: { tour: Tour; timing: ReturnType<typeof tourTiming> } | undefined
  private readonly scriptSession: StudioHost['session'] = {}
  private readonly scriptTours = () => [...tours.map(t => withKeptFollow(t)), ...savedTours()]
  private readonly scriptClock: StudioHost['clock'] = () => {
    const player = this.tour, tour = player?.tour
    if (tour && this.ruler?.tour !== tour) this.ruler = { tour, timing: tourTiming(tour) }
    const item = player && this.ruler?.timing.intervals[player.position]
    const offset = item && player ? liveOffset(player, item) : 0
    return { tour, owner: player ? this.inputScene : undefined, cue: player && !player.entering ? player.position : -1,
      time: item ? item.start + offset : 0 }
  }
  private readonly scriptPlayback: StudioHost['playback'] = ({ action, tour, seconds }) => {
    if (tour && action === 'edit-tour') this.editTour(structuredClone(tour))
    else if (tour) this.playTour(tour)
    else if (action === 'stop') this.stopTour()
    else if (action === 'next' || action === 'previous') this.stepCue(action === 'next' ? 1 : -1)
    else if (this.tour && seconds !== undefined) {
      const ruler = tourTiming(this.tour.tour)
      const time = Math.min(ruler.total, seconds), item = atTime(ruler, time)
      // A playhead jump normally starts playback. WaterfallScript can seek between pause and resume.
      const paused = this.tour.manual
      this.jumpToCue(item.index, time - item.start)
      if (paused && !this.tour.held) this.holdTour()
    } else if (this.tour && this.tour.held !== (action === 'pause')) this.holdTour()
  }
  readonly waterfallScript: WaterfallScriptAPI = createWaterfallScript(this.agentHost, {
    signal: this.agentTools.signal,
    playback: this.scriptPlayback,
    view: () => ({
      clock: this.scriptClock(), tours: this.scriptTours,
      moving: this.edits.undoesEdit ? undefined : this.edited.moving,
      noHdr: this.lab.hdrAvailable ? undefined : this.lab.hdrMessage,
    }),
  })
  private readonly probeSession = new ProbeSession(this.lab, () => this.requestUpdate())
  private previousTool?: Lab['tool']
  private probeReturn: HTMLElement | undefined
  private get probe() {
    return this.renderRoot.querySelector<SceneProbe>('scene-probe')
  }
  private aimFocus = () => this.canvas.focus({ preventScroll: true })
  private unpin = () => {
    this.probeSession.clear()
    this.lab.probe = this.probe?.reset()
    this.aimFocus()
    this.requestUpdate()
  }
  private probing = false
  private toggleProbe = () => {
    const desk = typeof this.colorPicking === 'string' && this.colorPicking !== 'dye'
      ? this.pickSource?.editor : undefined
    this.pickSource = undefined
    const previous = this.probeReturn
    this.probeReturn = undefined
    this.probeSession.clear()
    this.colorPicking = undefined
    this.probing = !this.probing
    if (this.probing) {
      this.stopLoupe()
      this.lab.letGo()
      let focused = document.activeElement
      while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement
      this.probeReturn = focused instanceof HTMLElement && focused !== document.body ? focused : this.canvas
      this.hiddenUI = false
      if (this.message === this.toolHint(this.lab.tool)) this.message = ''
      this.previousTool = this.lab.tool
      this.lab.tool = 'Orbit'
      this.aimFocus()
    } else if (this.previousTool && this.lab.tool === 'Orbit') {
      this.lab.tool=this.previousTool
    }
    this.lab.probe = this.probing ? { x: 0.5, y: 0.5 } : undefined
    this.popup = null
    this.updateLayout()
    void this.updateComplete.then(() => {
      if (this.probing || this.popup || this.hiddenUI || this.presenting) return
      if (desk?.isConnected) desk.focusPick()
      else (previous?.isConnected && previous.getClientRects().length ? previous : this.canvas).focus({ preventScroll: true })
    })
  }
  private dyeAction = (event: CustomEvent<DyeAction>, background = false) => {
    let done = true
    const { lab } = this
    if (event.detail === 'pick' || typeof event.detail === 'object') {
      if (this.probing) this.unpin()
      else this.toggleProbe()
      this.colorPicking = event.detail === 'pick' ? 'dye' : event.detail
      this.pickDestination = event.detail === 'pick'
        ? 'Dye · tap the upper river or aim with arrows and press Enter'
        : `Dye · tap for pigment ${event.detail.pigment} or drag to sample A, B and C`
      this.requestUpdate()
      return done
    }
    if (event.detail === 'fill') {
      const live = modulate(this.editable, lab.sim.signalTime, lab.chain)
      done = lab.sim.dye.prime(live,lab.sim.time,lab.sim.terrain,true,lab.sim.transit.coilLead(live))
      if (!background) this.hint(done
        ? 'Dye filled · Undo clear restores the previous trace'
        : 'Choose a continuous or pulsed feed and a dye lead-in')
    } else if (event.detail === 'clear') {
      lab.sim.dye.wash()
      if (!background) this.hint('Dye cleared · Undo clear restores the last trace')
    } else if (event.detail === 'undo') {
      done = lab.sim.dye.undoWash()
      if (!background) this.hint(done ? 'Dye restored' : 'No cleared dye in this scene')
    } else if (lab.sim.dye.dispense(modulate(this.editable, lab.sim.signalTime, lab.chain))) {
      if (!background) this.hint(lab.sim.paused ? 'Dye placed' + this.devices.prompt('pause', 'resumes') : 'Dye released')
    } else {
      done = false
      if (!background) this.hint('No dye released · check the live dose and frozen fraction')
    }
    if (background && !done) return false
    lab.invalidate()
    this.requestUpdate()
    return done
  }
  private placeDye(point: Reading['dye']) {
    if (!point) {
      this.pickDestination = 'Pick the upper river · Escape cancels'
      this.unpin()
      return
    }
    // A pinned Probe can place a single dose before the panel has been
    // opened. An active feed or a dedicated source pick keeps its mode.
    const detail: Partial<Settings> = { ...point, dyeEnabled: true }
    if (!this.editable.dyeEnabled && this.colorPicking !== 'dye') detail.dyeFeed = 'Manual'
    if (this.probing) this.toggleProbe()
    this.change(new CustomEvent('tune', { detail }))
    const { lab } = this
    const live = modulate(this.editable, lab.sim.signalTime, lab.chain)
    const placed = lab.sim.dye.dispense({ ...live, ...point })
    this.hint(placed ? lab.sim.paused ? 'Dye placed' + this.devices.prompt('pause', 'resumes') : 'Source placed · Dye released' : 'Source placed')
    lab.invalidate()
  }

  private beginLensPick = (event:CustomEvent<'focus'|'macro'>) => {
    if(this.probing) this.unpin()
    else this.toggleProbe()
    this.colorPicking={lens:event.detail}
    this.pickDestination=event.detail==='focus'?'Focus · Pick a surface':'Macro · Pick a surface for 1∶8'
    this.requestUpdate()
  }
  private aimLens(lens:'focus'|'macro',reading:Reading) {
    const detail = lens==='macro' ? reading.closeup :
      reading.focalPlane === undefined ? undefined : focusPatch(this.editable,reading.focalPlane)
    if(!detail) {
      this.pickDestination = 'Pick a nearer surface · Escape cancels'
      this.unpin()
      return
    }
    this.toggleProbe()
    this.change(new CustomEvent('tune',{detail}))
    this.hint(lens==='macro' ? 'Macro · 1∶8' : 'Focus · '+reading.focalPlane?.toFixed(2)+' m')
  }
  private beginColorPick = (event: CustomEvent<ColorPick>) => {
    if (this.probing) this.unpin()
    else this.toggleProbe()
    this.colorPicking = event.detail
    const editor = event.currentTarget as ColorConsole
    this.pickSource = { editor, owner: this.sceneOwner }
    this.pickDestination = editor.pickHint
    this.requestUpdate()
  }
  private async sendColorSample(transfer: ProbeTransfer) {
    const source = this.pickSource
    if (this.probing) this.toggleProbe()
    // A scene change or a scrolled-away embed may have retired the picker.
    if (!source?.editor.isConnected || source.owner !== this.sceneOwner) return
    this.lastColor = transfer.hex
    this.lastRamp = transfer.ramp
    const { editor } = source
    const zone = transfer.target === 'zone' && editor.sampleZone
    await editor.receiveProbe(zone ? { ...transfer, zone } : transfer)
    await editor.updateComplete
    if (editor.isConnected) editor.focusPick()
  }
  private pointProbe = (e: PointerEvent) => {
    if (this.probing && !this.hiddenUI && !this.probeSession.pinning) this.probe?.pointer(e)
  }
  private inspectPoint = (e: CustomEvent<ProbeRequest | undefined>) => {
    this.probeSession.inspect(e.detail)
  }
  private hiddenUI = false
  private error = ''
  private message = ''
  private timer = 0
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  private options: SlideOptions = this.calm.matches
    ? { ...defaultSlides, mode: 'Cut' }
    : defaultSlides
  private readonly track = new SlideTrack((from, to) => {
    this.lab.stage.retarget(to)
    this.lab.audio.retarget(from, to)
  })
  private readonly drivers = new Drivers()
  /** What the hand holds on the deck being edited. */
  private get inHand() {
    return this.heldAbove('move')
  }
  private heldAbove(driver: Driver, surface?: Settings) {
    const mix = this.lab.crossfader
    if (!mix) {
      if (this.track.active && !this.tour) return
      // Only the surviving deck's hands follow it out of A/B. A tour and
      // its glides can carry a performance across several visits.
      return this.drivers.above(driver, !this.tour && driver === 'move' ? sceneToken(this.inputScene) : undefined)
    }
    let slot = mix.active
    if (surface && !sameControls(surface, slot.settings)) {
      slot = mix.slot(opposite(mix.side))
      if (!sameControls(surface, slot.settings)) return
    }
    return this.drivers.above(driver, sceneToken(slot))
  }
  private readonly glides = new SettingGlides(this, {
    settings: () => this.editable,
    // A macro among them leaves alone what has a move of its own.
    tune: (detail) => {
      const before = this.editable
      this.change(new CustomEvent('tune', { detail }), undefined, this.heldAbove('scene'))
      this.edits.wentOn(before, this.editable)
    },
    // A tour that goes on to its next scene leaves a move alone, like the hand.
    // A morph that waits for its scene to be built has a destination already.
    owners: () => this.tour ? [this.tour] : [this.sceneOwner, this.track.active, this.destination],
    hold: (held) => this.drivers.take('move', held, this.editable, this.lab.glance, sceneToken(this.sceneOwner)),
    goOn: (first, keys) => this.edits.goOn(first, keys),
    held: () => this.photo.busy,
  })
  private tour: TourPlayer | null = null
  private pendingMacroPlay = false
  private readonly shotPath = new ShotPath()
  private upcoming: { cue: Cue; settings: Settings; sound: boolean } | undefined
  private presenting = false
  private cueTour = (e: CustomEvent<Tour>) => {
    const selected = e.detail
    // Looking at another tour never ends the one that plays.
    if (this.tour && !this.tour.cued) return
    this.landing = undefined
    if (this.tour && sameTour(this.tour.tour, selected)) return
    this.settle(() => {
      this.resetTrack()
      this.tour = new TourPlayer(structuredClone(selected), true)
      this.tour.cued = true
      this.opened = {}
      this.enterTour()
    })
  }
  private startFromLibrary = (e: CustomEvent<Tour>) => {
    const player = this.tour
    if (!player || player.ended || !sameTour(player.tour, e.detail)) return this.playTour(e.detail)
    // The first stop is already on screen. Resume it without reconstructing
    // the simulation, restarting held notes or losing an orbit adjustment.
    if (player.held) player.toggleHold()
    this.landing = undefined
    if (!player.tour.shared) popularity('tour_start', player.tour.name)
    this.achievements.progress.collect('tour', player.tour.name)
    this.lab.sim.paused = false
    this.showTourMacros(player.tour)
    this.menu(null)
    this.updateLayout()
    this.canvas.focus({ preventScroll: true })
  }
  private showTourMacros(tour: Tour) {
    this.pendingMacroPlay = false
    if (!tour.openMacros) return
    this.windows.setVisible('macros', true, 'front')
    this.hiddenUI = false
  }
  /** Whether anything someone else made is on screen or on its way there. */
  private get fromOthers() {
    return !!this.tour?.tour.shared || !!this.arrival?.shared || this.onScreen.some(({ shared }) => shared)
  }
  /** The one place that sets and lifts the volume limit. Call it when a tour
   * starts or ends and when another scene takes the screen. */
  private limitVolume() {
    const { lab } = this
    if (this.fromOthers) lab.audio.ceiling = lab.ownLevel
    else lab.freeVolume()
  }
  /** Another scene takes the screen, from the tour that plays if there is one. */
  private newScene() {
    const previous = this.inputScene.token
    this.inputScene = { shared: this.tour?.tour.shared }
    if (this.tour && previous) this.drivers.carryHands(previous, sceneToken(this.inputScene))
    this.newRock = false
    this.limitVolume()
  }
  /** Let a transition on screen land first, so that nothing snaps. */
  private settle(then: () => void) {
    if (!this.track.active || this.lab.sim.paused || !this.lab.ready) return then()
    this.landing = then
    this.track.hurry()
  }
  private landing: (() => void) | undefined
  /** Flow into the tour from the scene on screen, which runs on until the
   * first one is built. A tour picked while paused cuts, as Next does. */
  private enterTour(restored = false, background = false) {
    const { lab, tour: player } = this
    if (!player) return
    this.limitVolume()
    if (!restored && (!lab.ready || lab.sim.paused || (player.tour.fadeIn && !player.cued))) this.jumpToCue(0, undefined, background)
    else {
      if (!restored) lab.resetSpeakerTape()
      player.enter(joinTours(lab.settings, this.planned(player.current), this.calm.matches))
      // After an update, the scene on screen is still to be built. It goes first.
      if (lab.ready) this.waitingForMorph = this.waitFor(this.planned(player.current), player.exit)
    }
    this.updateLayout()
  }
  private playTour(tour: Tour, presenting = false, background = false) {
    if (!background) this.menu(null)
    // Play starts the water again, so a tour flows in then too.
    this.lab.sim.paused = false
    this.settle(() => this.openTour(tour, presenting, true, background))
  }
  /** A tour from a link opens at its first scene. The others flow in. */
  private openTour(tour: Tour, presenting = false, flowing = false, background = false) {
    this.resetTrack()
    this.glides.leaveScene()
    if (presenting && this.probing) this.toggleProbe()
    if (presenting) this.stopLoupe()
    this.presenting = presenting
    this.tour = new TourPlayer(tour, presenting)
    this.opened = {}
    if (!tour.shared) popularity('tour_start', tour.name)
    this.achievements.progress.collect('tour', tour.name)
    if (!presenting && !background) this.showTourMacros(tour)
    if (flowing) this.enterTour(false, background)
    else this.jumpToCue(0, undefined, background)
    this.lab.sim.paused = false
    if (!background) this.menu(null)
    this.updateLayout()
    if (background) return
    this.canvas.focus({ preventScroll: true })
    if (!presenting) this.hint(tour.name, null)
  }
  /** Let a tour wait for the one on screen to end. Only one waits. */
  private playNext(tour: Tour) {
    const { calm, lab, tour: player } = this
    if (!player) return
    const first = cueSettings(tour.cues[0]!, lab.settings)
    const begin = () => {
      this.opened = {}
      this.randomTours = [tour.name, ...this.randomTours.slice(0, 19)]
      if (!this.hiddenUI) this.hint(tour.name, null)
    }
    player.follow = { tour, begin, get exit() { return joinTours(lab.settings, first, calm.matches, player.tour) } }
    this.requestUpdate()
  }
  /** The last ones that came at random, newest first. */
  private randomTours: string[] = []
  /** Get the tour ready that follows at random. */
  private lookAhead(player: TourPlayer) {
    const { tour } = player, { after } = tour
    if (!after || player.follow || player.followed === tour) return
    player.followed = tour
    // Random goes on from there, with the same morph.
    this.playNext({ ...randomTour([tour.name, ...this.randomTours]), loop: false, after })
  }
  /** Someone changed the follow action of a tour. */
  private followTour(tour: Tour) {
    const player = this.tour
    const live = !!player && sameStops(player.tour, tour)
    if (live) player.setFollow(tour)
    // Whoever changes a tour that came at random means this one time.
    if (!live || !player.atRandom) keepFollow(tour)
    this.lookAgain()
  }
  private tourSaved(tour: Tour) {
    this.achievements.toured(tour)
    this.lookAgain()
  }
  /** What follows can be another tour now, or the same one with changes. */
  private lookAgain() {
    if (this.tour) this.tour.follow = this.tour.followed = undefined
    this.dropUpcoming()
  }
  private focusTours() {
    const button = this.renderRoot.querySelector<HTMLElement>('.tour-options')
    if (button) focusWindow(button)
  }
  /** Forget the scene being prepared, if the tour now ends here. */
  private dropUpcoming() {
    if (!this.tour?.next) {
      this.upcoming = undefined
      this.lab.stage.cancel()
    }
    this.requestUpdate()
  }
  private exitPresentation = () => {
    this.presenting = false
    this.updateLayout()
  }
  /** The next stop, with the quality, output size and volume that are in use. */
  private planned(next: Cue) {
    const { lab, upcoming: plan } = this
    const { settings: { quality, hdr, size, audioLevel }, audio: { enabled: sound } } = lab
    if (plan?.cue !== next || plan.sound !== sound ||
        plan.settings.quality !== quality || plan.settings.hdr !== hdr || plan.settings.size !== size)
      this.upcoming = { cue: next, settings: this.tourSound(next), sound }
    else if ((sound || next.keepVolume) && plan.settings.audioLevel !== audioLevel) {
      // The world that is ready can stay. Only its volume is new.
      plan.settings = { ...plan.settings, audioLevel }
      lab.stage.retarget(plan.settings)
    }
    return this.upcoming!.settings
  }
  private tourSound(cue: Cue) {
    return this.keepVolume(cueSettings(cue, this.lab.settings))
  }
  private keepVolume(settings: Settings) {
    // Respect the listener's master fader when scene mixes change.
    if (!this.lab.audio.enabled) return settings
    settings.audioLevel = this.lab.settings.audioLevel
    return settings
  }
  private jumpToCue = (position: number, offset?: number, background = false) => {
    const player = this.tour
    if (!player || !(offset === undefined ? player.seek(position) : player.playAt(position, offset))) return
    this.track.reset()
    this.edits.endLiveLevels()
    this.brought = {}
    this.upcoming = undefined
    this.stopWaiting()
    this.landing = undefined
    this.ahead = 0
    this.shown = undefined
    present(this.canvas)
    this.newScene()
    this.lab.index = sceneIndex(player.current.scene)
    // A cut to a stop takes along what someone holds, like one that the tour makes.
    const authored = this.tourSound(player.current)
    const held = carried(this.drivers.above('tour')?.keys() ?? [], this.lab.settings, authored)
    const target = held ? { ...authored, ...held } : authored
    if (held) {
      this.noteEdit(authored, target)
      this.loadedScenes.set(this.inputScene, authored)
    }
    this.lab.cutTo(target)
    this.lab.clear(undefined, undefined, !background)
    if (offset !== undefined) {
      const cue = player.current
      positionShot(this.lab.stage, this.shotPath, cue, target, offset)
      const next = player.next
      if (next && offset >= cue.hold) {
        // Compile the destination while both cameras load. Only the join
        // needs to wait for them, at the exact offset the editor requested.
        this.pendingShot = { cue, target, offset }
        void landscapes.shaders(this.planned(next))
      }
    }
    this.requestUpdate()
  }
  private stepCue = (direction: -1 | 1, background = false) => {
    const player = this.tour
    if (!player) return
    const { position, tour } = player
    const back = direction === -1 && this.ahead > 0
    if (!this.lab.sim.paused && (back || (direction === 1 && player.next))) {
      this.lab.resetSpeakerTape()
      if (back) this.skip(-1)
      else if (player.departing || this.track.active) {
        // A cold destination already owns the worker before its first
        // frame. Keep that request and the displayed cue together.
        if (player.later(2 + this.ahead)) this.skip(1)
        this.track.hurry()
      } else this.leaveFor(position + 1)
      this.requestUpdate()
      return
    }
    // While paused, a press cuts. Count the presses that were still waiting.
    const { length } = tour.cues
    // On the way to the next stop, Previous returns to the one before it.
    const dest = position + this.ahead + (back || (direction === -1 && player.departing) ? 0 : direction)
    if (!player.follow || dest < (player.wrapping ? 2 * length : length))
      return this.jumpToCue(tour.loop || player.wrapping ? (dest + length) % length : dest, undefined, background)
    player.seek(length - 1)
    player.depart()
    this.jumpToCue(0, undefined, background)
  }
  /** Presses of Next still to honor once the running transition lands, and
   * whether the landscape they lead to has been requested. */
  private ahead = 0
  private requested = false
  /** The stop on screen while the player already stands on a skipped one. */
  private shown: { position: number; elapsed: number } | undefined
  private skip(by: 1 | -1) {
    this.ahead += by
    this.requested = false
  }
  /** Travel from the scene on screen to a later cue, passing over any between. */
  private leaveFor(position: number, pressed = true) {
    const player = this.tour
    if (!player) return
    const { follow, tour: { cues: { length }, loop } } = player
    const target = follow ? Math.min(position, length) : loop ? position % length : Math.min(position, length - 1)
    if (target === player.position && !player.departing) return
    const before = (target + length - 1) % length
    if (before !== player.position) {
      this.shown ??= { position: player.position, elapsed: player.elapsedHold }
      player.seek(before)
    }
    player.depart()
    // The world on screen keeps running while its successor is built.
    this.lab.paths.cancelJoin()
    this.pendingShot = undefined
    this.owed = 0
    this.pressed = pressed
    this.waitingForMorph = this.waitFor(this.planned(player.next!), player.exit)
  }
  private holdTour = (background = false) => {
    if (this.tour?.ended) return this.playTour(this.tour.tour, false, background)
    this.tour?.toggleHold()
    this.requestUpdate()
  }
  private destination: number | null = null
  /** A step of the history that the morph is going to, in place of a preset. */
  private arrival: Opened | undefined
  /** What a morph by hand goes to, and the scene on screen when it was chosen. */
  private heading: { to: Settings; from: Settings } | undefined
  /** The scene that a morph by hand goes to. The volume, the quality and the
   * output size last through it if someone changes them while it still waits. */
  private get chosen() {
    const { heading, lab: { settings, stage } } = this
    if (!heading) return undefined
    const changed = personalKeys.filter((key) => settings[key] !== heading.from[key])
    if (!changed.length) return heading.to
    const to = editUnderway(heading.to, Object.fromEntries(changed.map((key) => [key, settings[key]])))
    // The world that is ready can stay if only its volume is new.
    if (changed.every((key) => key === 'audioLevel')) stage.retarget(to)
    this.heading = { to, from: settings }
    return to
  }
  private mixCollapsed = false
  private mixSide: Side | undefined
  private mixPicker: Side | undefined
  /** What in Explorer asked for another scene. */
  private mixAsked: HTMLElement | undefined
  private tourPicker: { editor: TourEditor; cue: number; scene: number } | undefined
  private originalScene: string | undefined
  /** What recipes had set in it before the mix. */
  private originalGiven: Partial<Settings> | undefined
  private get fader() {
    return this.renderRoot.querySelector<SceneCrossfader>('scene-crossfader')
  }
  private get editable() {
    return this.lab.crossfader?.active.settings ?? this.lab.settings
  }
  /** Stands for the scene being edited until another one loads. */
  private get sceneOwner() {
    return this.lab.crossfader?.active ?? this.inputScene
  }
  private get onScreen(): SceneOwner[] {
    const mix = this.lab.crossfader
    return mix ? [mix.slot('A'), mix.slot('B')] : [this.inputScene]
  }
  /** The A/B mix shows something of both its scenes. */
  private get blended() {
    const mix = this.lab.crossfader
    return !!mix && (mix.layered || (mix.position > 0 && mix.position < 1))
  }
  private get loadedScene() {
    // A morph moves every setting by itself. Compare again once it arrives.
    return this.track.active ? this.editable : this.loadedScenes.of(this.sceneOwner, this.editable)
  }
  private openMix(target?: number, background = false) {
    const { lab } = this
    if (!lab.ready) return
    // Replacing a mix resets the panel. Preserve it if the person was using it.
    const collapsed = background && (!lab.crossfader || this.mixCollapsed)
    if (!lab.crossfader || target !== undefined) {
      this.keepMix()
      // A slider can still be held. Its edit belongs to the scene before the mix.
      this.edits.look()
      this.originalScene = lab.json()
      this.originalGiven = this.given(this.inputScene)
      lab.crossfader = new Crossfader({ index: this.index, settings: lab.settings }, target, this.options)
      this.keepVolume(lab.crossfader.slot('B').settings)
      this.loadedScenes.carry(this.inputScene, lab.crossfader.slot('A'))
    } else if (!this.mixCollapsed) return this.finishMix('keep', background)
    this.mixCollapsed = collapsed
    if (!background) {
      this.dismissHint(keptMixHint)
      this.stopLoupe()
      this.clearKeys()
      this.menu(null)
    }
    this.syncMix()
    if (!background) void this.updateComplete.then(() => this.fader?.updateComplete).then(() => this.fader?.focusSlider())
  }
  private readonly fadeProgram = () => {
    this.lab.toggleProgramFade(performance.now())
    this.requestUpdate()
  }
  private readBeat = () => {
    // A layer can keep the camera on A while B plays the louder beat.
    const beat = this.lab.audio.readBeat()
    if (beat) return beat
    const { sim, live } = this.lab
    return { tick: (sim.signalTime * live.audioTempo) / 15, tempo: live.audioTempo }
  }
  private finishMix(action: MixAction, background = false) {
    const { lab, originalScene, originalGiven } = this
    const mix = lab.crossfader
    if (!mix) return
    const original = this.inputScene
    if (action === 'keep') {
      mix.stop()
      if (mix.position > 0 && mix.position < 1) this.achievements.did('mix')
      this.mixCollapsed = true
      refreshMix()
      if (!background) this.hint(keptMixHint)
    } else if (action === 'cancel' && originalScene) {
      const loaded = this.loadedScenes.known(original)
      // The cancel snapshot can predate a release. Validate it before
      // removing either deck, just as we would for an imported scene.
      this.edits.paused = true
      try {
        const { quality, size, hdr } = this.editable
        const audioLevel = lab.audio.enabled ? lab.ownLevel : mix.listenerLevel
        lab.applyScene(originalScene, () => this.resetTrack(), original.shared ? lab.ownLevel : undefined, !background)
        this.inputScene = original
        // Cancel restores the scene, including its instruments. The
        // display and any deliberate volume change belong to the listener.
        this.applyListener({ quality, size, hdr, ...(audioLevel !== undefined && { audioLevel }) })
        // The original may differ from both decks after a swap or a
        // replacement. Only use its preset once the snapshot has validated.
        this.loadedScenes.usePresetIfMissing(original, lab.index, lab.settings)
      } catch (error) {
        this.hint('The original scene could not be restored. Your mix is still open.', 'Warning', error)
        return
      } finally {
        this.edits.paused = false
      }
      this.edits.mixCancelled()
      // What recipes did to its deck is gone with the mix.
      const deck = [mix.slot('A'), mix.slot('B')].find((slot) => this.loadedScenes.known(slot) === loaded)
      const back = deck ? difference(deck.settings, lab.settings).after as Partial<Settings> : lab.settings
      if (loaded) this.achievements.returned(loaded, originalGiven, back)
      // After an update nobody knows any more how it loaded.
      else this.countFrom(original, lab.settings)
    } else {
      this.edits.paused = action === 'cancel'
      const { active } = mix, { before } = active
      const hurried = action === 'apply' && mix.hurry(lab.stage.waitingForPartner)
      if (hurried) ({ index: lab.index, settings: lab.settings } = mix.frame())
      if (action === 'apply') this.keepMix()
      else this.resetTrack()
      // The deck that goes on has not been on screen yet, so it opens like any other scene.
      if (hurried && (before || mix.active !== active)) lab.clear(undefined, undefined, !background)
      if (action === 'cancel') {
        this.loadedScenes.carry(mix.slot('A'), original)
        this.inputScene = original
        this.limitVolume()
        lab.index = mix.slot('A').index
        lab.cutTo(mix.slot('A').settings)
        lab.clear(undefined, undefined, !background)
        this.edits.paused = false
        this.edits.mixCancelled()
      }
      lab.invalidate()
    }
    this.requestUpdate()
    if (!background) this.renderRoot.querySelector<HTMLButtonElement>('.mix-launch')?.focus({ preventScroll: true })
  }
  /** The mix ends and its blend goes on as a scene of its own. Not for a morph
   * or a tour: those start from the picture that is on screen. */
  private keepMix() {
    const { blended, lab } = this, covered = !!lab.crossfader?.layered || !!lab.crossfader?.switcher
    this.resetTrack()
    if (blended && !covered) lab.settle()
  }
  private chooseEndpoint = (e: CustomEvent<Side>) => {
    this.mixPicker = e.detail
    // The fader takes the keyboard after a choice there. Explorer gets it back.
    const [scene] = e.composedPath()
    this.mixAsked = scene instanceof HTMLElement && e.currentTarget !== this.fader ? scene : undefined
    this.menu('presets')
    if (!small())
      void this.updateComplete.then(() =>
        this.renderRoot
          .querySelector('preset-browser')
          ?.shadowRoot?.querySelector('input')
          ?.focus(),
      )
  }
  private choosePreset(index: number) {
    if (this.tourPicker) {
      const { editor, cue } = this.tourPicker
      this.menu(null)
      if (editor.isConnected && presets[index]) editor.chooseScene(cue, presets[index].name)
      return
    }
    const mix = this.lab.crossfader
    popularity('scene_select', index)
    if (!mix || !this.mixPicker) return this.load(index)
    const side = this.mixPicker
    // A deck on screen plays on until the next land and its stone are there.
    // One out of sight changes at once, and the stage waits before it shows it.
    const level = mix.slot(side).settings.audioLevel
    const selected = this.mixerSlot === mix.slot(side)
    mix.choose(side, index, mix.shows(side))
    if (selected) this.mixerSlot = mix.slot(side)
    if (this.lab.audio.enabled) mix.slot(side).settings.audioLevel = level
    this.askFor(mix)
    if (!mix.slot(side).waiting) {
      mix.slot(side).before = undefined
      this.showDeck(mix, side)
    } else {
      refreshMix()
      this.requestUpdate()
    }
    this.menu(null)
  }
  /** What the chosen scenes still lack, asked again after every edit of them. */
  private askFor(mix: Crossfader) {
    for (const side of ['A', 'B'] as const) {
      const slot = mix.slot(side)
      if (slot.before) slot.waiting = landscapes.requestBeside(slot.settings, mix.shown(opposite(side)).settings)
    }
  }
  private showDeck(mix: Crossfader, side: Side) {
    this.limitVolume()
    this.syncMix(side === mix.side ? 'active' : 'other')
  }
  private mixChanged = ({ detail }: CustomEvent<'active' | 'kept' | undefined>) => {
    if (detail !== 'kept') return this.syncMix(detail)
    // The blend on screen still has its land. The scene made of it may need another.
    const { lab } = this, { settings } = lab
    this.syncMix()
    lab.follow(settings)
  }
  private syncMix(replace?: 'active' | 'other') {
    const { lab } = this
    const mix = lab.crossfader
    if (!mix) return
    mix.readBeat = this.readBeat
    lab.holdVolume()
    let frame = mix.frame()
    if (replace === 'active' || lab.index !== frame.index) lab.resetSpeakerTape()
    if (lab.ready && lab.switching && !lab.stage.scrubbing) {
      // The picture waits for a saved mix. It waits for this change of it now.
      ;({ index: lab.index, settings: lab.settings } = frame)
      if (replace === 'active') lab.clear()
      else lab.prepareSwitch(lab.settings)
      return refreshMix()
    }
    const end = replace ? undefined : lab.holdsFader(frame)
    if (end !== undefined) {
      mix.postpone(end)
      frame = mix.frame()
    }
    lab.fade(frame, replace)
    if (replace) lab.audio.clearTail((replace === 'active') === mix.reverse ? 'to' : 'from')
    lab.invalidate()
    // During a throw repaint only the mixer. The shell still refreshes its
    // stats and theme, and Explorer changes sides at the midpoint.
    refreshMix()
    if (this.mixSide !== mix.side || replace) this.requestUpdate()
    this.mixSide = mix.side
  }
  /** Nobody is watching. Viewers of a stream still are when the tab is hidden. */
  private get away() { return document.hidden && !this.broadcast.active }
  /** Step through the scenes, from the one a morph is heading for. */
  private stepScene(direction: -1 | 1, background = false) {
    if (this.destination === null || this.tour || this.lab.sim.paused) return this.load(this.index + direction, 'browse', background)
    const { length } = presets
    const target = ((this.afterMorph?.index ?? this.destination) + direction + length) % length
    popularity('scene_browse', target)
    if (!this.track.active) return this.morphTo(target, this.manualOptions, background)
    this.afterMorph = { index: target, background }
    this.track.hurry()
    landscapes.request(preset(target, this.lab.settings))
    this.requestUpdate()
  }
  private readonly randomScenes = new RandomScenes()
  /** Whoever presses the die is waiting, so this is a short morph. */
  private readonly randomScene = (background = false) => this.settle(() => {
    const { lab } = this
    if (!lab.ready) return
    const index = this.randomScenes.take(lab.index)
    popularity('scene_random', index)
    const settings = this.keepVolume(preset(index, lab.settings))
    this.morphInto({ index, settings, loaded: settings, shared: false, edited: false, given: undefined, sameVisit: false },
      { ...joinTours(lab.settings, settings, this.calm.matches), out: 0.6, in: 0.9 }, background)
  })
  private randomButton() {
    return html`<button class="square" aria-label="Random scene" aria-keyshortcuts=${this.devices.shortcut('random') || nothing}
      data-tip=${this.devices.hint('random', 'Go to a random scene') + '.'}
      @click=${() => this.randomScene()}>${icon('die', 17)}</button>`
  }
  private afterMorph: QueuedScene | undefined
  private manualOptions: SlideOptions | undefined
  private waitingForMorph: (() => boolean) | undefined
  private pendingShot: { cue: Cue; target: Settings; offset: number } | undefined
  /** Time of the tour that has passed for its transition while that still waits. */
  private owed = 0
  /** Ask for all that the next scene is drawn with. This waits for it, and is
   * nothing if it is there. The scene on screen plays on meanwhile. */
  private waitFor(arrival: Settings, { mode, waterReveal }: SlideOptions) {
    const { lab } = this, waiting = () => lab.stage.awaits(arrival, mode, lab.settings, waterReveal)
    return waiting() ? waiting : undefined
  }
  /** How a morph by hand goes over. */
  private get morphOptions(): SlideOptions {
    const chosen = this.manualOptions ?? this.options
    const options: SlideOptions = {
      ...chosen,
      hold: 0,
      mode: this.manualOptions?.mode ?? (isBlend(chosen.mode) ? chosen.mode : 'Cascade morph'),
    }
    if (options.out + options.in === 0) options.in = options.out = 0.75
    return options
  }
  /** Next was pressed, and its scene has not begun to come. */
  private pressed = false
  /** The die, a morph, Next or a tour was pressed. A hold that ends by itself is nobody's press. */
  private readonly awaitsChoice = () =>
    !!this.waitingForMorph && !this.lab.sim.paused && (this.destination !== null || this.pressed || (!!this.tour?.entering && !this.tour.atRandom))
  private stopWaiting() {
    this.pendingShot = undefined
    this.waitingForMorph = undefined
    this.owed = 0
    this.pressed = false
  }
  private selectMorph(index: number, options?: SlideOptions) {
    popularity('scene_select', index)
    this.morphTo(index, options)
  }
  private morphTo(index: number, options?: SlideOptions, background = false) {
    this.opened = {}
    this.startMorph(index, this.keepVolume(preset(index, this.lab.settings)), options, background)
  }
  morphInto(arrival: Opened, options?: SlideOptions, background = false) {
    if (!arrival.sameVisit) this.opened = {}
    this.startMorph(arrival.index, arrival.settings, options, background)
    this.arrival = arrival
    this.limitVolume()
  }
  private startMorph(index: number, settings: Settings, options?: SlideOptions, background = false) {
    this.resetTrack()
    this.lab.resetSpeakerTape()
    this.glides.leaveScene()
    this.manualOptions = options
    this.heading = { to: settings, from: this.lab.settings }
    this.waitingForMorph = this.waitFor(settings, this.morphOptions)
    this.destination = index
    this.pilotControls?.exit()
    this.lab.sim.paused = false
    if (!background) this.menu(null)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private resetTrack() {
    this.lab.paths.cancelJoin()
    // A tour, a morph or a mix that ends here is a step before what comes next.
    const ends = !!this.edited.moving || !!this.lab.crossfader
    this.lab.audio.cancelTransition()
    if (this.lab.stage.blackout) {
      this.lab.stage.blackout = 0
      this.lab.invalidate()
    }
    const { lab: { crossfader: mix } } = this
    // The TOASTER shows two whole scenes, and the one in front goes on as it was.
    const blended = this.blended && !mix?.switcher
    // Stopping between two scenes keeps the blend, with what is shared in it.
    const shared = (mix ? blended : this.track.active) && this.fromOthers
    if (mix) {
      // The side being edited goes on alone, with the scene that plays there.
      const scene: SceneOwner = {}
      this.loadedScenes.carry(mix.shown(mix.side), scene)
      if (blended) scene.edited = true
      this.inputScene = scene
      this.lab.stage.cancel()
      mix.stop()
      this.lab.crossfader = undefined
      this.originalScene = undefined
      this.mixPicker = this.mixSide = undefined
      this.mixCollapsed = false
    }
    // A move that someone started is stronger than the tour, and outlasts it.
    const moves = !!this.tour && this.glides.lasting
    if (this.tour) {
      if (this.macrosPlay) {
        const base = this.lab.settings
        this.lab.settings = this.settled(base)
        this.drivers.stopped(base, this.lab.settings)
        this.lab.invalidate()
      }
      this.tour = null
      if (!this.broadcast.active) this.checkpoint.clear()
      this.pendingMacroPlay = false
      if (this.presenting) this.exitPresentation()
    }
    this.manualOptions = undefined
    this.heading = undefined
    this.skipped = 0
    this.stopWaiting()
    this.afterMorph = undefined
    this.landing = undefined
    this.ahead = 0
    this.shown = undefined
    this.destination = null
    this.arrival = undefined
    this.upcoming = undefined
    // Stopping between two scenes keeps the blend. It is a scene of its own.
    if (this.track.active) {
      const blend = this.lab.settle()
      // Undo goes on from here, and says itself how the scene started.
      if (this.edits.paused) this.loadedScenes.forget(this.inputScene)
      else this.loadedScenes.set(this.inputScene, blend)
    }
    if (shared) this.inputScene.shared = true
    this.limitVolume()
    if (this.track.active || this.lab.stage.preparing) {
      this.lab.stage.cancel()
      present(this.canvas)
    }
    this.edits.endLiveLevels()
    this.track.reset()
    this.brought = {}
    if (moves) this.glides.stay()
    if (ends) this.edits.look()
  }
  given(owner: SceneOwner) {
    const loaded = this.track.active ? undefined : this.loadedScenes.known(owner)
    return loaded && this.achievements.givenTo(loaded)
  }
  /** Whether the tour moves the macros of the scene on screen. */
  private get macrosPlay() {
    // Past the middle of a fade the next scene is already on screen.
    return !!(this.track.arriving ? this.tour?.tour : this.tour?.staged)?.openMacros
  }
  /** The scene as stopping the tour leaves it. */
  private settled(settings: Settings, first = false) {
    if (!this.macrosPlay) return settings
    let held = this.drivers.above('tour')
    if (first && held) held = new Map([...held].map(([key, { before }]) => [key, { valueIn: before, before }]))
    return settleTourMacros(settings, this.lab.sim.signalTime, this.lab.chain, held)
  }
  /** An indirect edit leaves a held control's saved value alone. Only a
   * tour settling a fader commits its contribution at the press. */
  private spareHeld(stronger: ReadonlyMap<Parameter, Held> | undefined, base: Settings, next: Settings, patch: Partial<Settings>) {
    for (const key of stronger?.keys() ?? [])
      if (patch[key] === undefined && next[key] !== base[key]) next[key] = base[key]
  }
  /** What the history compares after every update. */
  get edited(): EditedScene {
    const { lab, destination } = this
    return {
      ready: lab.ready, index: lab.crossfader?.active.index ?? lab.index, settings: this.editable, owner: this.sceneOwner, mix: lab.crossfader,
      moving: this.scoredMix || this.renderRoot.querySelector<ScorePanel>('score-panel')?.busy ? 'score'
        : this.tour ? 'tour' : this.track.active || destination !== null ? 'morph' : undefined,
      heading: this.tour || destination === null ? undefined : destination,
      heldVolume: lab.audio.ceiling,
    }
  }
  /** Nobody has opened or changed anything since. */
  private untouched({ index, settings, owner }: EditedScene) {
    const now = this.edited
    return now.index === index && now.owner === owner && !now.mix && !now.moving && !difference(settings, now.settings).size
  }
  halt() {
    this.resetTrack()
    this.updateLayout()
  }
  say(message: string) {
    this.hint(message, null)
  }
  /** Put a state from the history on screen. */
  arrive({ index, settings, loaded, start, shared, edited, given, sameVisit, otherLevel }: Arrival, bank?: SceneSlot, background = false) {
    const { lab, achievements } = this
    const mix = lab.crossfader
    if (bank && (!mix || (bank !== mix.slot('A') && bank !== mix.slot('B')))) return
    const deck = bank ?? mix?.active
    const owner = deck ?? this.inputScene
    if (!loaded) {
      // An applied mix can add something shared to a scene, or take it away.
      owner.shared = shared
      this.limitVolume()
      const base = bank?.settings ?? this.editable
      const next = { ...settings, lfoClock: base.lfoClock }
      const patch = difference(base, next).after as Partial<Settings>
      // A tour does not note how its scenes were before anyone changed them.
      if (start && !this.loadedScenes.known(owner)) this.loadedScenes.set(owner, start)
      // A paired master step can be empty here if only the other deck
      // changed. Neither case should interrupt a pass or an unrelated fade.
      const empty = !Object.keys(patch).length
      if (empty || listenerEdit(patch)) {
        if (patch.audioLevel !== undefined || otherLevel !== undefined) this.glides.stop(['audioLevel'])
        if (bank && mix && bank !== mix.active && (otherLevel !== undefined || patch.audioLevel !== undefined)) {
          this.applyListener({ ...patch, audioLevel: otherLevel ?? mix.active.settings.audioLevel }, patch.audioLevel ?? base.audioLevel)
        } else if (!empty || otherLevel !== undefined) this.applyListener(patch, otherLevel)
      } else {
        if (!bank || bank === mix?.active) this.glides.stop()
        this.editVolume(base, next, false)
        if (bank && mix) this.setMixer(mix, bank, next)
        else this.applyEdit(base, next, patch)
      }
      // Taking a camera move back in a pause does not start the one before.
      if (!this.tour && cameraMoves.some((key) => key in patch)) owner.steered = false
      const known = this.loadedScenes.known(owner)
      achievements.returned(known, known && start ? { ...difference(known, start).after as Partial<Settings>, ...given } : given, patch)
      return
    }
    if (!bank || bank === mix?.active) this.glides.stop()
    const previous = sameVisit && sceneToken(owner)
    // As with any other scene, the limit comes from what is playing now.
    if (deck) Object.assign(deck, { shared, edited, steered: undefined, token: undefined, before: undefined, waiting: undefined })
    else this.inputScene = { shared, edited }
    if (previous) carryArrivals(previous, sceneToken(deck ?? this.inputScene))
    this.limitVolume()
    if (mix && deck) {
      deck.index = index
      if (bank) {
        deck.settings = settings
        mix.display(settings)
      } else mix.edit(settings)
      this.loadedScenes.set(deck, loaded)
      lab.holdVolume()
      this.syncMix(deck === mix.active ? 'active' : 'other')
      lab.prepareSwitch(lab.settings)
    } else {
      if (!sameVisit) this.opened = {}
      lab.index = index
      if (sameVisit) lab.settings = settings
      else lab.cutTo(settings)
      this.loadedScenes.set(this.inputScene, loaded)
      lab.holdVolume()
      lab.clear(undefined, undefined, !background)
    }
    achievements.returned(this.loadedScenes.known(deck ?? this.inputScene), given)
    this.requestUpdate()
  }
  private stopTour = (background = false) => {
    // Match and video transitions keep the two scenes independent. Stop on the
    // dominant deck, like the audio mixer, keeping B's running camera and water.
    const next = this.tour?.next
    const mode = this.tour?.exit.mode
    if (next && (mode === 'Video transition' || mode === 'Match') && (this.lab.stage.progress ?? 0) > .5) {
      const foreground = this.lab.stage.keepForeground()
      if (foreground) {
        this.lab.settings = foreground
        this.lab.index = sceneIndex(next.scene)
        this.newScene()
      }
    }
    this.resetTrack()
    if (!background) this.menu(null)
    this.updateLayout()
    if (!background) this.canvas.focus({ preventScroll: true })
  }
  private lastDisplay = 0
  private readonly releasePath = () => {
    const { paths, camera, pilot } = this.lab
    if (pilot || this.lab.crossfader) return
    if (paths.owns(this.inputScene) && paths.current) camera.takeOver(paths.current.eye)
    // Steering during a pending read also claims this visit. Its late
    // result must not win the camera back from the user.
    paths.release(this.inputScene, this.track.arriving)
    paths.watch?.()
    this.lab.invalidate()
  }
  private get nextPathScene() {
    return this.tour?.next?.scene ?? (this.destination !== null ? presets[this.destination]?.name : undefined)
  }
  private readonly awaitingCamera = () => {
    const { lab } = this
    if (lab.crossfader || lab.pilot || lab.stage.scored) return false
    const scene = presets[this.index]?.name, next = this.nextPathScene
    keepPaths(scene, next)
    // Request both concurrently with terrain. Keep the last picture up
    // for a cold first frame or seek. A normal hold can preload in flight.
    const current = scene && pathPending(scene)
    const incoming = next && pathPending(next)
    return !!((current && !lab.paths.released(this.inputScene)) || (this.pendingShot && incoming))
  }
  private readonly directCamera = (dt: number) => {
    const { lab } = this
    const { paths, stage } = lab
    const previous = paths.current, touring = paths.touring, before = previous?.time
    const automatic = !lab.crossfader && !lab.pilot && !stage.scored
    if (automatic && !paths.owns(this.inputScene)) {
      paths.update(this.inputScene, savedPath(presets[this.index]?.name), 0, this.tour?.elapsedHold)
      // Present the first standalone frame at its recorded origin.
      if (!this.tour) dt = 0
    }
    const destination = this.nextPathScene
    const loading = automatic && destination && pathPending(destination)
    if (!loading || this.track.active || (this.tour && !this.tour.departing && this.tour.holdRemaining > dt))
      this.advanceTour(dt, !!loading)
    paths.touring = !!this.tour
    stage.incomingPose = undefined
    if (!automatic) {
      if (previous) paths.release(this.inputScene)
    } else {
      const { tour, track } = this
      if (track.active || tour?.departing || this.destination !== null) {
        // Completion can queue a different destination in this same frame.
        const next = this.nextPathScene
        if (!next || !pathPending(next)) stage.incomingPose = paths.transition(savedPath(next), track.arriving)
      } else {
        const path = savedPath(presets[this.index]?.name)
        paths.update(this.inputScene, path, lab.sim.paused || this.away || touring !== !!tour ? 0 : dt, tour?.elapsedHold)
      }
    }
    if (previous !== paths.current || before !== paths.current?.time) lab.invalidate()
    this.lastDisplay += dt
    if (previous !== paths.current || touring !== paths.touring || (paths.current && this.lastDisplay >= .08)) {
      paths.watch?.()
      this.lastDisplay = 0
    }
  }
  private advanceShot({ shot, hold, scene }: Cue, start: number, end: number) {
    if (shot && hold > 0 && !savedPath(scene))
      this.shotPath.advance(this.lab.camera, this.lab.settings, shot, start / hold, end / hold)
  }
  private advanceTour = (dt: number, cameraPending = false) => {
    // Finish the seek even while paused. The waiting frame already owns
    // the exit offset, so no paused time belongs to the transition.
    const shot = this.pendingShot
    const frame = this.stepTour(shot ? 0 : dt, !!shot, cameraPending)
    if (frame && shot && this.pendingShot === shot) {
      this.pendingShot = undefined
      positionShot(this.lab.stage, this.shotPath, shot.cue, shot.target, shot.offset, frame)
      this.lab.invalidate()
    }
    // Also sample after a paused seek. Output, recording and Program share this pass.
    this.lab.stage.blackout = this.tour?.blackout ?? 0
    return frame
  }
  private stepTour = (dt: number, seeking: boolean, cameraPending: boolean) => {
    const mix = this.lab.crossfader
    if (mix) {
      if (!this.lab.stage.waitingForPartner && mix.resumeSweep()) this.syncMix()
      if (!this.lab.stage.scrubbing) {
        mix.display(this.lab.settings)
        this.syncMix()
        return
      }
      for (const side of mix.arrive()) {
        this.askFor(mix)
        this.showDeck(mix, side)
      }
      if (
        mix.moving &&
        !this.lab.stage.waitingForPartner &&
        !this.popup &&
        !this.away &&
        !this.dialogOpen &&
        mix.advance(Math.min(dt, 0.2))
      )
        this.syncMix()
      return
    }
    if (this.tour) this.lookAhead(this.tour)
    if (
      (!this.tour && this.destination === null) ||
      this.popup ||
      (!seeking && this.lab.sim.paused) ||
      this.away || this.dialogOpen
    ) {
      this.tour?.disarm()
      return
    }
    const manual = this.destination !== null
    // Keep the outgoing world running while a cold destination loads.
    if (this.waitingForMorph?.()) return
    this.waitingForMorph = undefined
    const next = this.tour?.next
    const elapsed = Math.min(dt, 0.2)
    const chain = this.lab.chain
    const attack = chain.mode && chain.mode !== 'Water' ? chain.accent : undefined
    if (this.tour && !this.tour.held && !this.tour.departing) {
      const start = this.tour.elapsedHold
      this.advanceShot(this.tour.current, start, start + elapsed)
    }
    const playing = this.tour?.tour
    const transitionTime = this.tour ? this.tour.tick(elapsed, attack, seeking) : elapsed
    if (this.tour && playing !== this.tour.tour) {
      // The tour that waited takes over.
      if (playing && !playing.loop && !playing.shared) popularity('tour_complete', playing.name)
      if (!playing?.loop) this.achievements.did('tour-end')
    }
    if (transitionTime === undefined) {
      if (this.tour && next)
        this.lab.stage.prepare(
          this.planned(next),
          isBlend(this.tour.exit.mode),
          this.tour.holdRemaining,
          elapsed,
          this.tour.exit.mode === 'Video transition' ? undefined : this.lab.settings,
          this.tour.exit.waterReveal,
        )
      return
    }
    if (this.tour && !next) {
      if (!this.tour.tour.shared) popularity('tour_complete', this.tour.tour.name)
      this.achievements.did('tour-end')
      if (!this.tour.ended) this.resetTrack()
      this.requestUpdate()
      return
    }
    const options: SlideOptions = manual ? this.morphOptions : this.tour ? { ...this.tour.exit, hold: 0 } : this.options
    const arrival = this.track.active ? undefined : next ? this.planned(next) : this.chosen
    // The page stands still if it has to build new rock itself. A fade shows
    // the rock that is there until the worker is done. A blend waits. What is
    // held as it begins can need other land in the next scene.
    const held = this.tour && !this.track.active && arrival && isBlend(options.mode) ? this.drivers.above('tour') : undefined
    if ((this.newRock || held) && this.tour) {
      const { lab, track } = this
      const blend = track.active ? track.blend : arrival && isBlend(options.mode) &&
        { from: lab.settings, to: held ? { ...arrival, ...carried(held.keys(), lab.settings, arrival) } : arrival }
      if (blend) {
        // Rock does not go along. A glide of it would hold up the tour for as long as it lasts.
        if (this.newRock) this.glides.stop(rock)
        this.waitingForMorph = lab.stage.lacking(lab.settings, blend.from, blend.to)
        if (this.waitingForMorph) {
          this.owed += transitionTime
          return
        }
      }
      this.newRock = false
    }
    // However it was chosen, the scene on screen plays on until the next one can be drawn.
    if (arrival) {
      const { lab } = this
      // A beat can end a hold before the normal preload window.
      if (cameraPending) {
        this.owed += transitionTime
        return
      }
      // A jump into the middle of a transition is a cut. It waits as a pick does.
      const waiting = seeking ? landscapes.shaders(arrival) && (() => !!landscapes.shaders(arrival)) : this.waitFor(arrival, options)
      if (waiting) {
        this.waitingForMorph = waiting
        this.owed += transitionTime
        return
      }
      if (!seeking && lab.stage.refused) return this.passOver()
    }
    // An immediate exit has no dwell in which to build its destination.
    // Use the preceding transition, including the wrap of a looping tour.
    if (this.tour && !this.track.active && next?.hold === 0 && !this.ahead) {
      const after = this.tour.later(2)
      if (after) landscapes.prefetch(this.tourSound(after))
    }
    const owed = this.tour ? this.owed : 0
    this.owed = 0
    this.pressed = false
    const frame = this.track.advance(
      transitionTime + owed,
      this.index,
      this.lab.settings,
      options,
      this.destination ?? (next ? sceneIndex(next.scene) : undefined),
      arrival,
      this.tour ? [...this.drivers.above('tour')?.keys() ?? []] : undefined,
    )
    if (!frame) return
    if (frame.swap) this.lab.resetSpeakerTape()
    this.lab.index = frame.index
    this.lab.audio.transition(this.lab.settings, frame)
    this.lab.settings = frame.settings
    // The next stop may have been prepared before the sound came on.
    this.lab.holdVolume()
    this.lab.stage.transition(frame)
    if (frame.swap && frame.authored && !isBlend(frame.mode)) this.lab.arrive(frame.authored)
    const passed = !frame.complete && this.ahead && this.tour?.later(1 + this.ahead)
    if (passed) {
      this.track.hurry()
      // Build the scene the presses lead to while this one lands. A phone
      // caches one landscape, so wait until this transition has used its own.
      if (!this.requested && (isBlend(frame.mode) || frame.incoming)) {
        this.requested = true
        landscapes.request(this.tourSound(passed))
      }
    }
    let onward: QueuedScene | undefined
    if (frame.complete) {
      this.skipped = 0
      this.newScene()
      if (frame.authored) {
        this.inputScene.edited = true
        this.loadedScenes.set(this.inputScene, frame.authored)
        // Some of what a preset set lasts through the blend, and is no work by hand here either.
        const { brought, lab: { settings } } = this
        const lasts = Object.entries(brought).filter(([key, value]) => settings[key as keyof Settings] === value)
        this.achievements.returned(this.loadedScenes.known(this.inputScene), lasts.length ? Object.fromEntries(lasts) : undefined)
        // A lake cliff arrived with the rock of the scene as it was made.
        this.lab.settle()
      }
      this.brought = {}
      this.destination = null
      this.heading = undefined
      this.upcoming = undefined
      if (this.arrival) {
        const { loaded, shared, edited, given } = this.arrival
        Object.assign(this.inputScene, { shared, edited })
        this.loadedScenes.set(this.inputScene, loaded)
        this.achievements.returned(this.loadedScenes.known(this.inputScene), given)
        this.arrival = undefined
        this.edits.arrived()
      }
      if (this.tour) {
        if (frame.mode.endsWith('morph') && this.lab.paths.joiningPaths && this.tour.current.scene !== this.tour.next?.scene)
          this.achievements.progress.reach('pilotMorph', 1)
        this.tour.advance()
        this.shown = undefined
        // The first fraction of this hold can fall inside the callback
        // that completed the previous transition.
        this.advanceShot(this.tour.current, 0, this.tour.elapsedHold)
        this.lab.paths.arrive(this.inputScene, savedPath(this.tour.current.scene), this.tour.elapsedHold)
        if (this.ahead) this.leaveFor(this.tour.position + this.ahead)
        this.ahead = 0
      } else {
        this.lab.paths.arrive(this.inputScene, savedPath(presets[this.index]?.name))
        onward = this.afterMorph
      }
      this.afterMorph = undefined
    }
    if (frame.swap) this.lab.invalidate()
    present(this.canvas, frame)
    const { landing } = this
    if (frame.complete && landing) {
      this.landing = undefined
      landing()
    } else if (onward && onward.index !== frame.index) this.morphTo(onward.index, this.manualOptions, onward.background)
    this.requestUpdate()
    return frame
  }
  private readonly stops = new WeakMap<Cue, Settings>()
  /** The stops after the next one. Each is worked out only once. */
  private readonly comingStops = () => [2, 3, 4].flatMap((steps) => this.tour?.later(steps) ?? []).map((cue) => {
    const settings = this.stops.get(cue) ?? cueSettings(cue, this.lab.settings)
    this.stops.set(cue, settings)
    return settings
  })
  /** Stops of a tour that were passed over since a scene came. */
  private skipped = 0
  /** An effect of the next scene does not compile. Drawing it would end the
   * graphics, so the scene on screen stays. A tour goes on to the scene after. */
  private passOver(): undefined {
    const { tour } = this
    // Once around without a scene that comes, the fault is in all of them.
    if (tour && !tour.entering && tour.later(2) && ++this.skipped < tour.tour.cues.length) {
      this.lab.stage.cancel()
      this.leaveFor(tour.position + 2, false)
      this.hint('A scene of this tour could not be prepared. It goes on to the next one.', 'Warning')
      return
    }
    this.resetTrack()
    this.updateLayout()
    this.hint('The next scene could not be prepared. This one stays.', 'Warning')
  }
  private canvas!: HTMLCanvasElement
  private readonly updateLayout = () => {
    this.lab.invalidate()
    this.requestUpdate()
  }
  private navigation = 0
  private readLink = async (change?: Event) => {
    // Two visits can have the very same URL. Even a hash we don't handle
    // ends the previous read. A local open can replace it without a hash change.
    const visit = ++this.navigation, opened = this.opened
    // For a day there were greeting cards. Their links open as the tour they hold.
    if (location.hash.startsWith('#card=')) history.replaceState(history.state, '', location.hash.replace('#card=', '#tour='))
    const hash = location.hash
    const current = () => this.isConnected && visit === this.navigation && opened === this.opened && location.hash === hash
    if (this.sharing.follow(hash)) return
    if (hash.startsWith('#community=')) return this.hint('This Community link is invalid or unavailable.', 'Warning')
    if (!/^#(?:scene|p|t|tour)=/.test(hash)) return
    try {
      if (hash.startsWith('#t=') || hash.startsWith('#tour=')) {
        const selected = await readTour(hash)
        if (!current()) return
        // A link followed later on replaces a scene, so keep the way back.
        if (change) this.sharing.open({ title: selected.name, tour: selected }, true)
        else this.sharingHost.openTour(selected)
        return
      }
      const json = await readShare(hash)
      if (!current()) return
      if (change) this.sharing.open({ title: readCredit(JSON.parse(json).title, undefined).title ?? '', scene: json }, true)
      else this.applyShared(json)
    } catch (error) {
      if (current()) this.hint('This link is invalid or out of date.', 'Warning', error)
    }
  }
  /** The text leaves out how each scene loaded, which is long. It says what was changed by hand. */
  private session = () => JSON.stringify({
    ...this.snapshot(), loaded: undefined, originalGiven: undefined,
    byHand: this.tour || this.track.active ? undefined : this.scenes.map(([owner, now]) => this.byHand(owner, now)),
  })
  /** The scene, or both sides of a mix, as edited now. */
  private get scenes(): [owner: SceneOwner, now: Settings][] {
    const mix = this.lab.crossfader
    return mix ? [mix.slot('A'), mix.slot('B')].map((slot) => [slot, slot.settings]) : [[this.inputScene, this.lab.settings]]
  }
  /** The settings someone changed by hand, as they were before. */
  private byHand(owner: SceneOwner, now: Settings) {
    const loaded = this.loadedScenes.known(owner)
    return loaded && difference(now, { ...loaded, ...this.given(owner) }).after
  }
  /** Only what differs from this start is work by hand. */
  private countFrom(owner: SceneOwner, start: Settings) {
    const loaded = this.loadedScenes.known(owner)
    if (loaded) this.achievements.returned(loaded, difference(loaded, start).after as Partial<Settings>)
  }
  /** What Reset all compares with, for the scene and both sides of a mix. */
  private get sceneOwners() {
    const mix = this.lab.crossfader
    return [this.inputScene, ...(mix ? [mix.slot('A'), mix.slot('B')] : [])]
  }
  private snapshot() {
    const { tour } = this
    // Past the middle of a fade the next stop is already on screen.
    const arrived = !!tour?.next && this.track.arriving
    const { authored } = this.track
    return {
      scene: this.lab.json(),
      ceiling: this.lab.audio.ceiling,
      owners: arrived ? [{ shared: tour.tour.shared, edited: !!authored }] : this.sceneOwners.map(({ shared, edited }) => ({ shared, edited })),
      originalScene: this.originalScene,
      listenerLevel: this.lab.crossfader?.listenerLevel,
      originalGiven: this.originalGiven,
      mixCollapsed: this.mixCollapsed,
      macrosOpen: this.macrosOpen,
      tour: tour?.tour,
      // The scene on screen comes before all of its stops.
      entering: !!tour?.entering && !arrived,
      position: tour && (arrived ? tour.coming : this.shown?.position ?? tour.position),
      elapsed: arrived ? 0 : this.shown?.elapsed ?? tour?.elapsedHold,
      manual: tour?.manual,
      held: arrived ? undefined : tour?.held,
      fadeState: arrived && tour.wrapping ? 'opened' : tour?.fadeState,
      cued: tour?.cued,
      randomTours: this.randomTours,
      atRandom: tour?.atRandom,
      presenting: this.presenting,
      hiddenUI: this.hiddenUI,
      options: this.options,
      loaded: arrived ? [authored ?? this.lab.settings] : this.loadedScenes.saved(this.sceneOwners),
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
    this.lab.applyScene(state.scene, updated ? undefined : () => this.resetTrack(), state.ceiling ?? undefined)
    const mix = this.lab.crossfader
    this.inputScene = {}
    this.opened = {}
    // An earlier version kept only the limit. Whose it was is unknown then.
    const unknown = !state.owners && typeof state.ceiling === 'number'
    for (const [i, owner] of this.sceneOwners.entries()) Object.assign(owner, unknown ? { shared: true } : state.owners?.[i])
    this.limitVolume()
    this.loadedScenes.restore(this.sceneOwners, state.loaded)
    if (mix) {
      this.originalScene = typeof state.originalScene === 'string' ? state.originalScene : undefined
      this.originalGiven = state.originalGiven
      if (Number.isFinite(state.listenerLevel) && state.listenerLevel >= 0 && state.listenerLevel <= 100)
        mix.listenerLevel = state.listenerLevel
      this.mixCollapsed = state.mixCollapsed === true
      for (const slot of [mix.slot('A'), mix.slot('B')]) {
        this.loadedScenes.usePresetIfMissing(slot, slot.index, slot.settings)
      }
    } else this.loadedScenes.usePresetIfMissing(this.inputScene, this.index, this.editable)
    // Text of an earlier version does not say what was done by hand. Then nothing was.
    if (updated) for (const [i, [owner, now]] of this.scenes.entries()) this.countFrom(owner, { ...now, ...state.byHand?.[i] })
    if (state.options) this.options = state.options
    if (updated) this.hiddenUI = !!state.hiddenUI
    // Updating from older previews keeps the live scene, but never resumes a
    // retired automatic show. Explicitly chosen named tours can continue.
    if (state.tour && !(updated && (state.gallery || state.welcoming || state.tour.name === 'Showcase'))) {
      try {
        const tour = updated ? { ...parseTour(JSON.stringify(state.tour)), shared: unknown || !!state.tour.shared } : state.tour
        const player = new TourPlayer(tour, !!state.manual)
        if (!state.entering && (!player.seek(state.position ?? 0, state.elapsed) || sceneIndex(player.current.scene) !== this.index))
          throw Error('Unavailable cue')
        player.restoreFadeState(state.fadeState)
        if (typeof state.held === 'boolean' && player.held !== state.held) player.toggleHold()
        player.cued = !!state.cued
        // It goes on where it was. One that still waits to start has its title.
        if (!player.cued) player.start = undefined
        this.tour = player
        this.presenting = !!state.presenting
        if (state.entering) this.enterTour(true)
        player.atRandom = !!state.atRandom
        this.randomTours = state.randomTours ?? []
        // Version 1.4 had a button for a random tour.
        if (state.next === true) player.setFollow({ loop: false, after: {} })
      } catch (error) {
        // An unavailable cue must not discard the restored scene in favour
        // of a stale URL.
        this.resumeHint('Scene restored. The previous tour is unavailable.', 'Warning', error)
        return
      }
    }
    this.windows.setVisible('macros', state.macrosOpen ?? (!!this.tour?.tour.openMacros && !this.presenting))
    // An interrupted stream is announced once the first picture is visible.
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
    this.lab.onNozzle = () => { this.sceneOwner.edited = true }
    this.lab.chain.held = surface => this.heldAbove('move', surface)
    this.lab.chain.addEventListener('disconnecting', () => this.achievements.disconnecting())
    this.lab.chain.onStoneTrigger = stone => this.achievements.stoneTrigger(stone)
    // Six seconds of measurement finish this one. More would only fill the counter past its goal.
    this.addEventListener('master-reading-held', e => this.achievements.progress.reach('meterHold', Math.min(6, (e as CustomEvent<number>).detail)))
    this.addEventListener('scene-export', e => this.achievements.exported((e as CustomEvent<string>).detail))
    this.addEventListener('scene-file-applied', e => this.achievements.restored((e as CustomEvent<string>).detail, this.editable))
    this.addEventListener('hold-setting', this.holdSetting)
    this.devices.restore()
    this.addEventListener('choose-speaker', event => {
      const request = (event as CustomEvent<{ useDefault: boolean; done: (status: string) => void }>).detail
      void this.lab.audio.chooseSpeaker(request.useDefault).then(request.done)
    })
    this.addEventListener('get-bindings', event => {
      const receive = (event as CustomEvent<(devices: Devices) => void>).detail
      receive(this.devices)
    })
    // A route editor in any window should name the connected input's lanes.
    for (const type of ['open-explorer', 'open-section']) this.addEventListener(type, e => void this.openExplorer(e as CustomEvent<Field>))
    this.addEventListener('explain-setting', e => this.guide((e as CustomEvent<string>).detail))
    this.addEventListener('open-mix', e => void this.openSecondScene((e as CustomEvent<Field>).detail))
    this.addEventListener('open-input', e => void this.openInput((e as CustomEvent<InputJump>).detail))
    this.addEventListener('tour-saved', (e) => this.tourSaved((e as CustomEvent<Tour>).detail))
    this.addEventListener('read-destination', e => {
      const receive = (e as CustomEvent<(read: (key: Parameter) => number) => void>).detail
      receive(key => this.lab.crossfader ? modulate(this.editable,this.lab.sim.signalTime,this.lab.chain)[key] : this.lab.glance[key])
    })
    // A mixer can show the other bank while Sens0R follows the picture.
    // Validate both the rendered deck and its visit before opening an editor.
    this.addEventListener('check-sidechain-bank', event => {
      const bank = this.mixerBank(event)
      if (bank === undefined || bank === this.lab.crossfader?.active) return
      event.preventDefault()
      this.hint('Sens0R follows the picture. Bring this scene forward to edit its sidechains.')
    })
    this.addEventListener('get-chain', (e) => {
      const receive = (e as CustomEvent<(chain: Lab['chain']) => void>).detail
      receive(this.lab.chain)
    })
  }
  protected override firstUpdated() {
    analyticsCatalog(presets, appDirectory, tours)
    this.addEventListener('scene-picture', this.requestPicture)
    this.addEventListener('read-mark', (e) => {
      const read = (e as CustomEvent<(point: Reading['world']) => void>).detail
      read(this.probeSession.lastMark)
    })
    this.addEventListener('prepare-zones', (e) => this.lab.prepareZones((e as CustomEvent<string>).detail))
    this.addEventListener('prepare-rocks', () => this.lab.prepareRocks())
    this.addEventListener('prepare-spheres', () => this.lab.prepareSpheres())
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
    this.lab.suggestedScene = () => {
      if (this.lab.crossfader || this.track.active) return
      const next = this.randomScenes.after(this.lab.index)
      if (!this.tour) return next === undefined ? adjacent() : preset(next, this.lab.settings)
      // Cache the opening during the final hold. Replaying a one-shot show
      // should stay as responsive as advancing through its middle.
      const cue = this.tour.next ?? this.tour.tour.cues[0]
      return cue && cueSettings(cue, this.lab.settings)
    }
    this.lab.comingScenes = this.comingStops
    this.lab.awaitingCamera = this.awaitingCamera
    this.lab.beforeRender = this.directCamera
    this.lab.releasePath = this.releasePath
    this.lab.readControls = this.readControls
    this.lab.holdsCamera = this.holdsCamera
    this.lab.awaitsChoice = this.awaitsChoice
    this.lab.onProbeReset = (reason) => this.probeSession.reset(reason, this.probing, () => this.probe?.reset())
    this.lab.onReading = (r) => {
      const box = this.probe
      const action = this.probeSession.accept(r, this.colorPicking === 'dye' || !!(this.colorPicking && box))
      if (action === 'sample') {
        if (this.colorPicking === 'dye') return this.placeDye(r.dye)
        if (this.colorPicking && box) {
          if (typeof this.colorPicking === 'object') {
            if ('lens' in this.colorPicking) return this.aimLens(this.colorPicking.lens,r)
            const { pigment } = this.colorPicking
            const { hex, ramp } = box.transfer(r, 'stop')
            const detail = ramp ? pigmentRamp(ramp) : dyePatch(pigment, hex)
            this.toggleProbe()
            this.change(new CustomEvent('tune', { detail }))
            this.hint(ramp ? 'Dye pigments sampled' : `Pigment ${pigment} · ${hex}`)
            return
          }
          void this.sendColorSample(box.transfer(r, this.colorPicking))
          return
        }
      }
      if (action === 'display' && box) box.reading = r
    }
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
        report('ready', revealed)
        // Phones and tablets keep the opening's memory for the first picture.
        if (handheldScreen()) prepareBehindOpening()
        const shown = launch?.reveal(!this.lab.pacer.software && !this.lab.quickRendering)
        if (openingNotice) void Promise.resolve(shown).then(() => {
          // A newer warning takes precedence. The restore was already logged.
          if (this.isConnected && this.message === openingNotice) this.hint(openingNotice, null)
        })
        if (this.broadcast.failed) this.hint(this.broadcast.message, 'Warning')
        warmFonts()
      }
      if (this.probeSession.pinned && !this.probeSession.pinnedHere) this.unpin()
      this.achievements.follow(this.lab.glance)
      this.achievements.warm(this.lab.sim.hearth)
      this.requestUpdate()
    }
    this.lab.onWait = (waiting) => {
      this.waiting = waiting
      this.requestUpdate()
    }
    this.lab.onLoadingView = (visible, finished) => {
      // A superseded opening has no full picture behind it yet.
      if (!revealed && !finished) launch?.toggleAttribute('live', visible)
      this.loadingView = visible
      this.requestUpdate()
    }
    this.lab.onLoading = (step, label) => {
      this.events.starting(label)
      if (launch) {
        launch.step = step
        launch.label = label
      }
    }
    this.lab.onPlay = (play, live, stone) => {
      report('play')
      this.achievements.played(play, live, stone)
    }
    this.lab.onPicture = (live) => {
      report('picture')
      this.achievements.pictured(live)
    }
    this.lab.needsLiveReadout = () => this.math
    this.lab.onNotice = (message, problem) => this.hint(message, problem === undefined ? 'Information' : 'Warning', problem)
    this.lab.onCopyBlocked = (file) => void this.imagePreview.open(file)
    this.lab.onRecovery = attempt => {
      report(attempt ? 'gpu_restart' : 'gpu_restored', performance.now())
      this.broadcast.sceneRecovering(attempt > 0)
      this.requestUpdate()
    }
    this.lab.onError = (message, cause) => {
      report(revealed ? 'fatal' : navigator.gpu ? 'startup_failed' : 'no_webgpu', performance.now())
      this.events.failed(message, cause)
      console.error(message)
      this.broadcast.sceneLost()
      this.error = message
      this.stopLoupe()
      if (launch) {
        launch.unavailable = !revealed && cause instanceof Error && cause.name === 'WebGPUUnavailable'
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
    void offerTools(this.webMcpHost, this.agentTools.signal)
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
      if (this.isConnected && !resumed && !hash && !location.hash && this.product.initialApp && !this.readOpenApps().size)
        this.openApp(new CustomEvent('open-app', { detail: this.product.initialApp }))
    }
    void startup().catch((error) => this.lab.onError(String(error), error))
    if (!handheldScreen()) prepareBehindOpening()
    this.connectInputs()
    window.addEventListener('resize', this.updateLayout)
    document.addEventListener('fullscreenchange', this.updateLayout)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.sense.reset(this.lab, this.devices)
    void this.devices.triggers.disconnect()
    this.agentTools.abort()
    this.broadcast.stop()
    this.broadcast.removeEventListener('change', this.keepScene)
    window.removeEventListener('pagehide', this.checkpoint.clear)
    this.resetTrack()
    this.navigation++
    window.removeEventListener('hashchange', this.readLink)
    this.removeEventListener('scene-picture', this.requestPicture)
    this.pictures.dispose()
    this.lab.dispose()
    clearTimeout(this.timer)
    this.disconnectInputs()
    window.removeEventListener('resize', this.updateLayout)
    document.removeEventListener('fullscreenchange', this.updateLayout)
  }
  /** A line over the picture for a moment. The log keeps it, unless its level is null. */
  private hint(message: string, level: Level | null = 'Information', problem?: unknown) {
    if (level) eventLog.add({ level, source: 'Message', message, detail: problem })
    this.message = message
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.message = ''
      this.requestUpdate()
    }, 3200)
    this.requestUpdate()
  }
  private dismissHint(message: string) {
    if (!message || this.message !== message) return
    clearTimeout(this.timer)
    this.message = ''
    this.requestUpdate()
  }
  private menu(name: Popup, e?: MouseEvent) {
    if (this.communityDraft) this.sharing.clearCommunityLink()
    this.communityDraft = undefined
    this.helpSection = 'Controls'
    if (name && this.probing) this.toggleProbe()
    if (this.popup === 'tours') this.focusTours()
    const picker = this.tourPicker
    if (this.popup === 'presets') {
      if (picker) this.tourPicker = undefined
      else if (this.mixAsked) {
        const asked = this.mixAsked
        // It can take the keyboard only once the library has closed.
        this.requestUpdate()
        void this.updateComplete.then(() => asked.focus({ preventScroll: true }))
      } else if (this.mixPicker) void this.fader?.focusSlider()
      else this.renderRoot.querySelector<HTMLButtonElement>('.scene')?.focus({ preventScroll: true })
      this.mixPicker = this.mixAsked = undefined
    }
    const sameMenu = this.popup === name
    this.popup = sameMenu ? null : name
    if (this.popup !== 'presets') this.tourPicker = undefined
    if (this.popup === 'presets' || this.popup === 'tours') this.clearKeys()
    this.requestUpdate()
    if (picker && !this.popup) void this.updateComplete.then(() => picker.editor.focusScene())
    if ((!e || e.detail === 0) && this.popup && (name === 'presets' || name === 'tours')) {
      void this.updateComplete.then(() => {
        if (this.popup !== name) return
        if (name === 'tours') this.renderRoot.querySelector<import('@waterfallsim/studio/ui/tour-library').TourLibrary>('tour-library')?.focusSearch()
        else this.renderRoot.querySelector('preset-browser')?.shadowRoot?.querySelector('input')?.focus({preventScroll:true})
      })
    }
  }
  private hide() {
    this.stopLoupe()
    if (this.probing) this.toggleProbe()
    this.hiddenUI = !this.hiddenUI
    this.popup = null
    this.updateLayout()
  }
  private raiseStudio = (event: Event) => {
    this.desktop.raise()
    this.folderWindows.raise()
    const id = (event.currentTarget as HTMLElement).id
    this.windows.raise(id)
  }
  private get appInputs() {
    const shell = this
    return {
      index: this.index, error: !!this.error,
      get base() { return shell.editable },
      get history() { return shell.edits.history },
      get loupe() { return shell.loupeSettings },
    }
  }
  private readonly previewInstrument = (id: AppId, patch?: Partial<Settings>) => {
    if (id === 'widget') return this.score.widgetPreview()
    const inputs = this.appInputs
    return this.appHost.render(id, patch ? { ...inputs, sample: applyPatch(inputs.base, patch) } : inputs)
  }

  private appMenu(live: Settings) {
    return html`<instrument-menu ${this.toolbars.layout.bind} @arrange-controls=${this.toolbars.layout.open}
      @contextmenu=${this.toolbars.layout.context} @keydown=${inputDispatcher.focused(this.toolbars.layout.key)}
      ?rendering=${(this.loadingView || this.waiting) && !this.blockingWait}
      .catalog=${this.product.catalog} .shortcutProfile=${this.product}
      .docked=${this.toolbars.config.docked} @toggle-app-dock=${(e: CustomEvent<boolean>) => this.toolbars.setDocked(e.detail)}
      .artwork=${this.desktop.artwork} .extensions=${this.desktop.apps}
      @open-extension=${(event: CustomEvent<string>) => this.desktop.open(event.detail)}
      .open=${this.apps} .timelineOpen=${this.timelineOpen} .colorOpen=${this.colorOpen}
      .mixerOpen=${this.mixerOpen} .inputOpen=${this.inputOpen} .widgetOpen=${!!this.renderRoot.querySelector<ScorePanel>('score-panel')?.monitor}
      .settings=${live} .audio=${this.lab.audio.state === 'running' && !this.lab.sim.paused ? this.lab.audio : undefined}
      .scope=${this.lab.ready ? this.lab.readColorScope : undefined} .preview=${this.previewInstrument}
      @manage-presets=${(event: CustomEvent<AppId>) => this.managePresets(event.detail)}
      @recall-app=${(event: CustomEvent<AppPreset>) => this.recallPreset(event.detail)}
      @open-instrument=${this.openApp}></instrument-menu>`
  }
  private async managePresets(app: AppId) {
    const module = await import('@waterfallsim/studio/ui/app-preset-manager').catch(() => undefined)
    if (!module) return this.hint('Could not load app presets. Try again.')
    if (this.renderRoot.querySelector('app-preset-manager')) return
    const dialog = new module.AppPresetManager()
    this.renderRoot.append(dialog)
    await dialog.show(app, library => this.capturePreset(library), preset => this.recallPreset(preset))
  }
  private capturePreset(library: AppPresetLibrary): Snapshot {
    const { kind, app } = library
    if (kind === 'loupe') return { loupe: { ...this.loupeSettings } }
    const base = this.editable
    return library.capture(app === 'orbit' ? { ...base, ...framing(base, this.lab.camera) } : base)
  }
  private recallPreset(preset: AppPreset) {
    const { app, loupe } = preset
    if (!loupe) {
      this.edits.apart()
      this.change(new CustomEvent('tune', { detail: preset.recall(this.editable, sceneToken(this.sceneOwner), this.lab.sim.time) }))
    }
    this.openApp(new CustomEvent('open-app', { detail: app }))
    if (loupe) this.changeLoupe(new CustomEvent('loupe-change', { detail: loupe }))
  }
  private readonly openApp = ({ detail: id }: CustomEvent<AppId>) => {
    if (id === 'widget') {
      this.menu(null)
      this.hiddenUI = false
      if (!this.score.monitor) popularity('app_launch', id)
      this.score.showWidget()
    } else if (id === 'timeline') void this.editTour()
    else if (id === 'color' || id === 'mixer' || id === 'input') void this.openStudio(id)
    else if (isToolApp(id)) this.editTool(id)
    else void this.openInstrument(id)
  }
  private readonly readOpenApps = (): ReadonlySet<AppId> => {
    const open = this.windows.listed
    if (this.score?.monitor) open.add('widget')
    return open
  }
  /** Close an app from another one, which keeps the keyboard. */
  private readonly closeApp = ({ detail: id }: CustomEvent<AppId>) => {
    if (!this.readOpenApps().has(id)) return
    if (id === 'widget') this.score.hideWidget()
    else this.toggleStudio(id, false)
  }
  /** Jumps in the order they were asked for. */
  private readonly jumps = new JumpLine(() => ringJump(false))
  private guidance = ''
  private guide(message: string) {
    this.guidance = message
    this.hint(message)
    explain(message)
  }
  private runJump(place: string, go: (current: () => boolean) => Promise<void>) {
    // A second jump may need no explanation. Retire the last one without
    // clearing an unrelated notice that has arrived in the meantime.
    this.dismissHint(this.guidance)
    this.guidance = ''
    const fromExplorer = this.explorerOpen && this.foreground === 'explorer'
    this.fromExplorer = fromExplorer
    const unchanged = this.windows.watchFocus()
    return this.jumps.run(place, async (current) => {
      if (!unchanged()) return ringJump(false)
      ringJump(fromExplorer)
      await go(current)
      // The editor may have arrived since and made the window taller.
      if (current()) this.clearExplorer(this.renderRoot.querySelector<StudioWindow>('studio-window#' + place))
    })
  }
  /** The last jump started in Explorer, which stays in view. */
  private fromExplorer = false
  private clearExplorer(panel: StudioWindow | null | undefined) {
    if (panel && panel.id !== this.foreground) return
    const explorer = this.fromExplorer && this.explorerOpen && !small() ? this.renderRoot.querySelector('#explorer') : undefined
    if (explorer && panel !== explorer) panel?.beside(explorer)
  }
  private showAchievement(id: string) {
    return this.runJump('achievements', async current => {
      const root = await this.readyEditor('achievements', current)
      await root?.querySelector<AchievementsBrowser>('achievements-browser')?.reveal(id)
    })
  }
  private openInstrument(id: InstrumentId, field?: Field) {
    return this.runJump(id, async current => {
      const visit = await this.openInstrumentView(id, current)
      if (!visit || !field) return
      const found = await duringVisit(visit, () =>
        revealInstrument(visit.view, id, field, () => this.editable, visit.current))
      if (visit.current() && found !== undefined) this.landed(field, found)
    })
  }
  private async openInstrumentView(id: InstrumentId, current: () => boolean) {
    if (this.colorPicking || (this.probing && small())) this.toggleProbe()
    const visit = await this.windows.show(id, current)
    if (!visit?.current()) return
    this.clearExplorer(visit.panel)
    const view = visit.panel.querySelector<LitElement>('instrument-view')
    if (view) return { view, panel: visit.panel, current: visit.current }
  }
  /** Commands queued while the editor loads belong to this visit alone. */
  private async readyEditor(id: InstrumentId, current: () => boolean) {
    const visit = await this.openInstrumentView(id, current)
    if (!visit) return
    await visit.view.updateComplete
    if (visit.current() && visit.view.isConnected) return visit.view.shadowRoot
  }
  /** Use the same scene load as the library. Include any selected sun height
   * in the scene Explorer remembers. On a phone, fold the book to show it. */
  private visitScene = (event: CustomEvent<SceneVisit>) => {
    const { index, elevation } = event.detail
    if (!presets[index]) return
    popularity('scene_select', index)
    this.load(index)
    if (elevation !== undefined) {
      this.change(new CustomEvent('tune', { detail: { elevation } }))
      // The book set the sun, not the person.
      this.sceneOwner.edited = false
    } else {
      // The rest of a line at the prompt changes it before the next update.
      this.loadedScenes.of(this.sceneOwner, this.editable)
    }
    const book = this.renderRoot.querySelector<StudioWindow>('#encascada')
    if (book && small()) book.folded = true
  }
  /** Blending is a choice about the scene. Without a mix, show its button. */
  private openSecondScene(field: Field) {
    return this.runJump('scene-crossfader', async (current) => {
      if (!this.lab.crossfader) return this.offerMix()
      if (this.mixCollapsed) this.openMix()
      await this.updateComplete
      const found = await this.fader?.reveal(field)
      if (current()) this.landed(field, found)
    })
  }
  private offerMix() {
    const button = this.renderRoot.querySelector<HTMLElement>('.mix-launch')
    const bar = button?.closest<HTMLElement>('.top')
    if (bar) lift(bar)
    if (button) spotlight(button)
    if (button) focusWindow(button)
    this.guide('Start an A/B mix to set this.')
  }
  /** A jump that ends at an open window without its control says so. */
  private missed(field: Field) {
    this.guide(`${settingLabel(field)} has no control on show in this window right now.`)
  }
  /** So does one that ends on a stand-in, or on a control that is idle. */
  private landed(field: Field, found: Landing | undefined) {
    if (!found) this.missed(field)
    else if (typeof found === 'string') this.guide(found)
  }
  /** Every setting has a place in Explorer. While an app holds the choice that
   * gives this one back, that app is the way in. */
  private openExplorer(event: CustomEvent<Field>) {
    if (takenOver(event.detail, this.editable)) return this.instrumentFromSearch(event)
    // Another choice can keep it idle. Go to that one, and say what to do.
    const { focus, hint } = settingEntry(event.detail, this.editable)
    return this.jumpInto('explorer', focus, async (panel, field) =>
      await panel?.querySelector<SettingsExplorer>('settings-explorer')?.reveal(field) ? hint ?? true : false)
  }
  private instrumentFromSearch(event: CustomEvent<Field>) {
    const id = takenOver(event.detail, this.editable) ?? appFor(event.detail, this.editable)
    if (id) void this.openInstrument(id, event.detail)
    else if (heldInExplorer(event.detail, this.editable)) void this.openExplorer(event)
  }
  private readonly windows = new WindowController(this, {
    opened: (id, first) => {
      if (id === 'explorer' && small()) this.math = false
      this.hiddenUI = false
      this.menu(null)
      if (first) popularity('app_launch', id)
      this.achievements.progress.collect('app', id)
      if (id === 'videorack') this.lab.prepareZones('rackWire')
      if (id === 'flood' || id === 'headworks') this.lab.prepareFlood()
      if (id === 'spheres') this.lab.prepareSpheres()
      if (id === 'openwide') this.lab.prepareBuildings()
    },
    closed: id => this.jumps.leave(id),
    visible: () => !this.hiddenUI && !this.presenting,
    focusTool: id => {
      if (!isToolApp(id)) return false
      if (id === 'loupe' && this.magnifying) this.focusLoupe()
      else this.renderRoot.querySelector<HTMLButtonElement>(id === 'speed' ? '.speed button' : `[data-editor="${id}"]`)
        ?.focus({ preventScroll: true })
      return true
    },
    focusCanvas: () => this.canvas.focus({ preventScroll: true }),
  })
  private get closable() {
    return this.windows.closable
  }
  private uncover() {
    if (!small() || !this.explorerOpen) return
    this.windows.setVisible('explorer', false)
    this.requestUpdate()
  }
  private toggleStudio(id: WindowId, focus = true) {
    if (this.colorPicking || (this.probing && small())) this.toggleProbe()
    this.windows.toggle(id, focus)
    if (!this.mixerOpen && !this.apps.has('waterfallscript')) this.mixerSlot = undefined
  }
  private toggleMacros = () => this.toggleStudio('macros')
  private toggleInput = () => this.toggleStudio('input')
  private toggleExplorer = () => this.toggleStudio('explorer')
  private async openInput(destination: InputJump) {
    if (typeof destination === 'string' && instrumentFor(destination, this.editable) === 'sensor')
      return this.openInstrument('sensor', destination)
    if (destination && typeof destination === 'object') return this.runJump('sensor', async current => {
      const root = await this.readyEditor('sensor', current)
      const sensor = root?.querySelector<SensorStudio>('sensor-studio')
      if ('picture' in destination) await sensor?.openPicture(destination.picture)
      else await sensor?.openTarget('target' in destination ? destination.target : undefined)
    })
    return this.runJump('input', async (current) => {
      const visit = await this.visitStudio('input', current)
      if (!visit?.current()) return
      this.clearExplorer(visit.panel)
      const found = await duringVisit(visit, () =>
        visit.panel.querySelector<SideChain>('side-chain')?.reveal(destination))
      if (typeof destination === 'string' && visit.current()) this.landed(destination, found)
    })
  }
  private restoreScoredMix = () => {
    const { lab } = this
    // The score restores both sides as new ones. They keep their edits,
    // so they also need the values those edits started from.
    if (this.scoredMix && lab.crossfader) {
      for (const side of ['A', 'B'] as const) {
        const previous = this.scoredMix.slot(side), restored = lab.crossfader.slot(side)
        this.loadedScenes.carry(previous, restored)
        if (this.mixerSlot === previous) this.mixerSlot = restored
      }
    }
    this.scoredMix = undefined
  }
  private get mixerSide() {
    const mix = this.lab.crossfader
    return mix && (this.mixerSlot === mix.slot('A') ? 'A' : this.mixerSlot === mix.slot('B') ? 'B' : mix.side)
  }
  private holdSetting = (e: Event) => {
    const { lab } = this, bank = this.mixerBank(e, true)
    const detail = (e as CustomEvent<SettingHold>).detail
    // A retired control can still release its own hold.
    if (bank === null && detail.hold.value !== undefined) return
    const editable = bank?.settings ?? this.editable
    const live = detail.hold.value === undefined ? editable
      : bank ? this.mixerSample(bank) : modulate(editable, lab.sim.signalTime, lab.chain)
    this.drivers.take('hand', detail, editable, live, sceneToken(bank ?? this.sceneOwner))
    if (bank === undefined && detail.hold.value === undefined && detail.hold.moved) lab.finishDrag(detail.key)
    this.renderRoot?.querySelector<ManualIndicator>('manual-indicator')?.track?.(detail)
    lab.invalidate()
  }
  // A single WaterfallScript answer can have both a mixer on B and a dial on A.
  // Follow the deck shown when the control rendered, even after Swap. A
  // retired deck or visit (null) must never fall through to the picture.
  private mixerBank(event: Event, holding = false) {
    const editor = event.composedPath().find((el): el is SoundMixer | InstrumentView =>
      el instanceof SoundMixer || (el instanceof InstrumentView && !!el.standalone && instruments[el.app]?.group === 'Sound'))
    if (!editor) return
    const { crossfader: mix } = this.lab, { deck } = editor
    if (!mix && !deck) return
    if (!mix || !deck || (deck !== mix.slot('A') && deck !== mix.slot('B'))) return null
    if (editor instanceof SoundMixer)
      return editor.mix === mix && editor.scene === sceneToken(deck) ? deck : null
    // Standalone sound apps follow the picture for edits and history, but
    // take a moving control at the phase heard on this deck.
    if (deck !== mix.active || editor.editVisit !== sceneToken(deck)) return null
    return holding ? deck : undefined
  }
  private editMixerSide = ({ detail }: CustomEvent<Side>) => {
    this.mixerSlot = this.lab.crossfader?.slot(detail)
    this.requestUpdate()
  }
  private mixerTime(slot: SceneSlot) {
    const { stage, sim, crossfader } = this.lab
    return slot === crossfader?.active ? sim.signalTime : stage.arriving?.sim.signalTime ?? sim.signalTime
  }
  private mixerSample(slot: SceneSlot) {
    return modulate(slot.settings, this.mixerTime(slot), this.lab.chain, ownPace)
  }
  private tuneMixer(slot: SceneSlot, values: Partial<Settings>) {
    const { lab } = this, mix = lab.crossfader
    if (!mix || (slot !== mix.slot('A') && slot !== mix.slot('B'))) return
    const before = slot.settings
    const patch = finitePatch(values)
    const visit = sceneToken(slot)
    levelsTaken(patch, visit)
    const held = this.drivers.above('move', visit)
    const next = applyPatch(before, patch, held)
    this.editVolume(before, next, false)
    this.spareHeld(held, before, next, patch)
    this.setMixer(mix, slot, next)
    this.achievements.tuned(patch, before, this.loadedScenes.known(slot), slot.settings)
  }
  /** A Mixer edit and its Undo keep Auto running. The video's active
   * deck can be the other half of a paired master-level change. */
  private setMixer(mix: Crossfader, slot: SceneSlot, next: Settings) {
    const { lab } = this
    const before = slot.settings
    const after = retuneEdit(before, next, this.mixerTime(slot), lab.chain)
    this.noteEdit(before, after, slot)
    slot.settings = after
    mix.display(after)
    this.syncMix()
    lab.invalidate()
    this.requestUpdate()
  }
  private toggleMixer = () => this.toggleStudio('mixer')
  private toggleColor = () => this.toggleStudio('color')
  private visitStudio(id: StudioId, current?: () => boolean) {
    if ((this.probing && small()) || (this.colorPicking && !this[`${id}Open`])) this.toggleProbe()
    return this.windows.show(id, current)
  }
  private async showStudio(id: StudioId, current?: () => boolean) {
    return (await this.visitStudio(id, current))?.panel ?? null
  }
  /** Like the other apps, it opens beside an Explorer in front. */
  private openStudio(id: StudioId, then?: (panel: StudioWindow | null) => void) {
    // An open window can still be behind the scene library or Help.
    this.menu(null)
    this.hiddenUI = false
    return this.runJump(id, async current => {
      const panel = await this.showStudio(id, current)
      if (panel && current()) then?.(panel)
    })
  }
  private editTour(tour?: Tour) {
    return this.openStudio('timeline', (panel) => {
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
  private playFromMarker = ({ detail }: CustomEvent<PlayTourAt>) => {
    const { tour, index, offset } = detail
    if (!Number.isInteger(index) || !tour.cues[index] || !Number.isFinite(offset)) return
    // The editor starts playback here. Scrubbing and seeking within a tour
    // should not bring the panel back after someone has closed it.
    const starting = this.tour?.tour !== tour || this.tour.cued || this.pendingMacroPlay
    // With its stops edited, or under a new name, it is still the tour that was opened.
    const playing = this.tour?.tour
    const same = playing && (playing.name === tour.name || sameStops({ ...tour, name: playing.name }, playing))
    if (!same) this.opened = {}
    this.resetTrack()
    this.presenting = false
    this.tour = new TourPlayer(tour)
    if (index || offset) this.tour.start = undefined
    if (starting && !detail.paused) this.showTourMacros(tour)
    else if (starting) this.pendingMacroPlay = !!tour.openMacros
    this.jumpToCue(index, offset)
    this.lab.sim.paused = !!detail.paused
    this.updateLayout()
  }
  private draftPlayback = ({ detail }: CustomEvent<'pause' | 'resume'>) => {
    if (!this.tour) return
    if (detail === 'resume' && this.tour.held) this.tour.toggleHold()
    if (this.lab.sim.paused !== (detail === 'pause')) this.pause()
    this.lab.invalidate()
    this.requestUpdate()
  }
  private jumpInto(id: StudioId, field: Field | null, reveal: (panel: StudioWindow | null, field: Field) => Promise<Landing> | undefined) {
    return this.runJump(id, async (current) => {
      const visit = await this.visitStudio(id, current)
      if (!field || !visit?.current()) return
      this.clearExplorer(visit.panel)
      const found = await duringVisit(visit, () => reveal(visit.panel, field))
      if (visit.current()) this.landed(field, found)
    })
  }
  private openColor = (event: CustomEvent<Field | null>) =>
    this.jumpInto('color', event.detail, (panel, field) => panel?.querySelector<ColorConsole>('color-console')?.reveal(field))
  private openMixer = (event: CustomEvent<Field | null>) => {
    // The mixer can be inspecting the other A/B bank. Follow the instrument
    // without switching the playing deck or changing the crossfade.
    if (event.target instanceof InstrumentView) {
      this.mixerSlot = this.lab.crossfader?.active
      this.requestUpdate()
    }
    this.jumpInto('mixer', event.detail, (panel, field) => panel?.querySelector<SoundMixer>('sound-mixer')?.reveal(field))
  }
  private openMacros = (event: CustomEvent<Field | null>) => this.jumpInto('macros', event.detail, async (panel, field) => {
    const rack = panel?.querySelector<LitElement>('scene-macros')
    return rack ? await revealSetting(rack, field) || (unassignedMacro(this.editable, field) && `This scene does not use ${settingLabel(field)}.`) : false
  })
  private async showMath(e?: MouseEvent) {
    this.math = !this.math
    if (this.math) this.uncover()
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
  private testSkip = () => {
    const s = this.lab.live
    const angle = (s.skipAim * Math.PI) / 180
    this.lab.sim.skip(new Vector3(0, 0, s.skipReach), new Vector3(Math.sin(angle), 0, -Math.cos(angle)), s)
    if (this.lab.sim.paused) this.lab.step()
    this.lab.invalidate()
  }
  // Buttons inside the folders of Explorer.
  private restartRecipe = () => {
    const owner = this.sceneOwner
    // Restarting halfway through a morph keeps the blend, and the blend is
    // what later edits compare with.
    const blend = this.track.active
    const { px24 } = this.editable
    this.setEdited({ ...this.editable, lfoClock: defaults.lfoClock,
      px24: px24 ? { ...px24, start: 0, offset: 0 } : null }, {}, true)
    if (!blend) this.loadedScenes.carry(owner, this.sceneOwner)
  }
  private resetPatterns = () => {
    this.lab.sim.patterns.reset()
    this.lab.invalidate()
  }
  private goUpstream = () => {
    const { camera } = this.lab.camera
    // The part of the picture that no open window covers, with room for the falls on their right. On a phone they cover all of it.
    let left = -.92, right = .92
    if (!small()) for (const panel of this.renderRoot.querySelectorAll('studio-window:not([folded], [hidden])')) {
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
  // The windows of settings hold the tour as it was written, not as the list has it.
  private startTour = ({ detail }: CustomEvent<Tour>) => this.playLibraryTour(detail)
  private playLibraryTour(tour: Tour, background = false) {
    this.playTour(withKeptFollow(tourConfig.named(tour.name) ?? tour), false, background)
  }
  private showInstrument = ({ detail }: CustomEvent<InstrumentJump>) =>
    typeof detail === 'string' ? this.openInstrument(detail) : this.openInstrument(detail.app, detail.field)
  private testSplash = () => this.splashAt()
  private splashAt(x = -0.5, z = 3.35) {
    this.lab.sim.splash(new Vector3(x, 0, z), this.lab.live)
    if (this.lab.sim.paused) this.lab.step()
    this.lab.invalidate()
  }
  private tapPool = ({ detail }: CustomEvent<PoolTap>) => {
    const { sim } = this.lab
    // A paused scene shows the new ring where it lands and stays paused.
    if (sim.touchPool(detail.x, detail.z, this.lab.live)) this.lab.invalidate()
  }
  private sendSurge = ({ detail }: CustomEvent<SentSurge>) => {
    this.lab.sim.sendSurge(detail.across, detail.size, this.editable)
    this.lab.invalidate()
  }
  private readonly clickMapping = new ClickMapping(this, () => this.sceneOwner, () => this.editable,
    patch => this.change(new CustomEvent('tune',{detail:patch})), () => this.lab.chain.mode,
    () => this.achievements.did('map-dial'))
  private routeAmount = (event: CustomEvent<MappingEdit>, bank?: SceneSlot | null) => {
    if (bank === null) return
    const detail = editRoute(bank?.settings ?? this.editable, event.detail)
    if (bank) return this.tuneMixer(bank, detail)
    this.change(new CustomEvent('tune', { detail }))
  }
  private mapLFO = (event: CustomEvent<{ key: Parameter; bit: number }>, bank?: SceneSlot | null) => {
    if (bank === null) return
    const { key, bit } = event.detail
    // SC is a navigation request. Only Sens0R commits a sidechain edit.
    if (bit === 16) {
      if (bank && bank !== this.lab.crossfader?.active)
        return this.hint('Sens0R follows the picture. Bring this scene forward to edit its sidechains.')
      return void this.openInput({ target: key })
    }
    const base = bank?.settings ?? this.editable
    const on = !((base.routes[key] ?? 0) & bit)
    const { routes } = setConnection(base, key, bit, on)
    if (on) this.achievements.did('route')
    if (bank) return this.tuneMixer(bank, { routes })
    this.setEdited(retune(this.editable, { ...this.editable, routes }, this.lab.sim.signalTime, this.lab.chain))
  }
  /** Only a listener adjustment or its history can move the shared limit.
   * Older macro banks can still set an authored master. Show it while muted
   * and cap it during playback, including when recalling the whole bank. */
  private editVolume(before: Settings, after: Settings, listener: boolean) {
    const { audio } = this.lab
    if (audio.ceiling === undefined || before.audioLevel === after.audioLevel) return
    if (listener) audio.ceiling = after.audioLevel
    else if (audio.enabled) after.audioLevel = Math.min(audio.ceiling, after.audioLevel)
  }
  private noteEdit(before: Settings, after: Settings, scene: SceneOwner = this.sceneOwner) {
    // Two edits can precede the next paint, including a manual fade to zero.
    followParkedLevels(sceneToken(scene), after)
    // The listener's own volume is no work on a scene, and every edit brings a new clock.
    if (!scene.edited)
      scene.edited = (Object.keys(after) as (keyof Settings)[]).some((key) => key !== 'audioLevel' && key !== 'lfoClock' && after[key] !== before[key])
  }
  /** A camera move that someone chooses during a pause plays. Turning one off sets nothing in motion. */
  private steer(before: Settings, after: Settings, restart: boolean) {
    const scene = this.sceneOwner
    if (restart) scene.steered = false
    else if (cameraMoves.some((key) => after[key] !== before[key] && after[key] && after[key] !== 'Manual')) scene.steered = true
  }
  /** Of the changes, `set` is what someone chose. The rest came with it. */
  private setEdited(settings: Settings, set: Partial<Settings> = {}, restart = false) {
    this.noteEdit(this.editable, settings)
    if (!this.tour) this.steer(this.editable, settings, restart)
    if (restart && !this.lab.crossfader) {
      this.glides.stop()
      this.inputScene = { ...this.inputScene }
    }
    // Camera commands and speed presets copy the controls without retuning
    // them. The completed feedback samples still belong to this scene.
    if (!restart && settings.lfoClock === this.editable.lfoClock) carryFeedback(this.editable, settings)
    const before = this.lab.settings
    if (this.lab.crossfader) {
      this.lab.crossfader.edit(settings)
      this.askFor(this.lab.crossfader)
      this.syncMix(restart ? 'active' : undefined)
      if (!restart) this.lab.follow(before)
    } else {
      if (this.tour && !restart) this.takeFromTour(settings, set)
      else {
        if (restart || !this.sparesChoice(before, settings)) this.resetTrack()
        this.lab.settings = settings
      }
      if (restart) this.lab.clear()
      else this.lab.follow(before)
    }
    this.lab.invalidate()
    this.requestUpdate()
  }
  /** An edit ends a morph. But as long as the chosen scene is only waited for,
   * the volume or the quality can change and it still comes. */
  private sparesChoice(before: Settings, after: Settings) {
    if (!this.heading || this.track.active) return false
    return settingNames.every((key) => key === 'lfoClock' || after[key] === before[key] || listenerKey(key))
  }
  /** The tour plays on without what was changed here. Its next scene takes
   * that back. */
  private takeFromTour(settings: Settings, set: Partial<Settings>) {
    const { lab, track } = this
    const { settings: before } = lab
    // The step this makes keeps the blend, with what is shared in it.
    if (track.active && this.fromOthers) this.sceneOwner.shared = true
    this.edits.duringTour(before, settings, (s, first) => this.settled(s, first))
    if (cameraMoves.some((key) => settings[key] !== before[key])) this.inputScene.steered = true
    lab.settings = settings
    if (track.active) {
      const change: Record<string, unknown> = {}
      for (const key of settingNames) if (settings[key] !== before[key]) change[key] = settings[key]
      // What came with a choice goes where that goes: a theme has its colors and
      // a macro its settings, but a liquid leaves its viscosity in this scene.
      const along = applyPatch(before, Object.fromEntries(Object.entries(set).filter(([key]) => goesAlong(key))))
      lab.settings = track.take(change, (key) => along[key] !== before[key]) ?? carryFeedback(settings, editUnderway(before, settings))
    }
    this.newRock ||= lab.stage.renderer?.matches(lab.settings) === false || (!!track.blend && lab.stage.outgrown(track.blend.to))
  }
  /** What presets have set while the tour goes over to its next scene. */
  private brought: Partial<Settings> = {}
  /** Rock was changed that a blend may still have to wait for. */
  private newRock = false
  /** A pause holds the camera once it has come to its shot, and a tour holds it
   * at once. A move that someone chooses during the pause plays. */
  private readonly holdsCamera = () => {
    const { sim, camera } = this.lab, scene = this.sceneOwner
    if (!sim.paused) {
      if (!this.tour) scene.steered = false
      return false
    }
    if (scene.steered || this.tour) return !scene.steered
    const { settle, diveEnabled } = this.lab.glance
    return camera.arrival > settle && (!diveEnabled || camera.dive.progress === 1)
  }
  /** In a pause the camera glides to its shot and stands. */
  private readonly resetShot = () => {
    const detail = shotSettings(preset(this.lab.crossfader?.active.index ?? this.index))
    this.change(new CustomEvent('tune', { detail }), {})
    if (!this.tour) this.sceneOwner.steered = false
  }
  private readonly playAgain = ({ detail }: CustomEvent) => {
    const { camera } = this.lab
    if (detail === 'dive') {
      camera.dive.reset()
      if (this.tour) this.sceneOwner.steered = true
    } else camera.arrival = 0
    this.lab.invalidate()
  }
  /** A panel sends a liquid or a camera path together with what belongs to it,
   * so none of that was set by itself. An agent and WaterfallScript name what they set. */
  private change = (e: CustomEvent<Partial<Settings>>, set = chooses(e.detail) ? {} : e.detail, held = this.inHand) => {
    const { mossGrowth, time, works } = this.lab.sim
    const chosen = finitePatch(e.detail)
    if (!Object.keys(chosen).length) return
    const personal = listenerEdit(chosen)
    const patch = personal ? chosen :
      keepGrown(this.editable, unlinkRiver(this.editable, chosen, works), mossGrowth.cover(this.editable, time))
    if (patch.fire !== undefined) this.lab.sim.quench.relight()
    if (patch.hdr && !this.lab.hdrAvailable) {
      this.hint(this.lab.hdrMessage)
      return
    }
    recentSettings.record(e)
    levelsTaken(patch, sceneToken(this.sceneOwner))
    const base = this.editable
    if (personal) {
      const apply = () => this.applyListener(patch)
      if (patch.audioLevel !== undefined) this.edits.master(patch.audioLevel, apply)
      else apply()
      this.achievements.tuned(patch, base, this.track.active ? base : this.loadedScenes.known(this.sceneOwner), this.editable)
      return
    }
    // The tour plays these faders with LFOs. They stop for one that is taken.
    const performed = this.macrosPlay ? performMacros(base, patch, this.lab.sim.signalTime, this.lab.chain, held) : undefined
    const next = performed ?? applyPatch(base, patch, held)
    this.editVolume(base, next, false)
    if (performed) {
      this.setEdited(next, set)
      this.drivers.stopped(base, next)
      return
    }
    this.spareHeld(held, base, next, patch)
    this.applyEdit(base, next, patch, set)
    const { active } = this.track
    const loaded = active ? base : this.loadedScenes.known(this.sceneOwner)
    // During a tour the edit has just made two steps. Only the second has what a preset set.
    const given = this.achievements.tuned(patch, base, loaded, next)
    if (!this.tour || this.lab.crossfader) return
    this.edits.gave(given)
    if (active) this.brought = { ...this.brought, ...given }
  }
  /** One history step for the immediate and gradual parts of a WaterfallScript or WebMCP edit. */
  private startGlide(glides: Glides, now?: Partial<Settings>) {
    this.edits.apart()
    if (now && !Object.keys(now).length) now = undefined
    // A scene edit takes over a morph on its first step. A master fade
    // can run alongside it, just like moving the volume by hand.
    const master = masterFade(glides) && (!now || listenerEdit(now))
    if (!master && this.edited.moving === 'morph') this.halt()
    if (now) {
      const keys = Object.keys(now)
      this.glides.stop(keys)
      this.edits.goOn(true, keys)
      this.change(new CustomEvent('tune', { detail: now }), now)
    }
    this.glides.start(glides, !!now)
  }
  private changeNamed = (e: CustomEvent<Partial<Settings>>) => this.change(e, e.detail)
  /** A line at the prompt names what it sets. A control in its answer is one of a panel. */
  private changeByScript = (e: CustomEvent<Partial<Settings>>) => {
    const [from] = e.composedPath()
    if (from instanceof Element && from.localName === 'script-listener') this.changeNamed(e)
    else this.change(e)
  }
  /** A listener command never owns the transport. Keep the snapshots used
   * by saved files, automation and UI in sync without entering setEdited. */
  private applyListener(patch: ListenerPatch, otherLevel?: number) {
    const { lab } = this, base = this.editable
    const still = lab.sim.paused && !lab.crossfader && !this.track.active && !this.tour &&
      lab.settings === base && isolatedAudioEdit(base, patch)
    const { audioLevel } = patch
    if (audioLevel !== undefined) {
      if (lab.audio.ceiling !== undefined) lab.audio.ceiling = audioLevel
      lab.audio.setMaster(audioLevel, otherLevel)
    } else if (otherLevel !== undefined) lab.audio.setMaster(base.audioLevel, otherLevel)
    if (lab.crossfader) {
      lab.crossfader.listen(patch, otherLevel)
      this.syncMix()
    } else {
      const shown = this.track.take(patch, () => false)
      lab.restyle(shown ?? carryFeedback(base, Object.assign(copySettings(base), patch)))
    }
    if (!still) lab.invalidate()
    this.requestUpdate()
  }
  restoreLevel(audioLevel: number) {
    this.glides.stop(['audioLevel'])
    this.applyListener({ audioLevel })
  }
  /** Show an edit of the scene. The patch says what to frame, plant or play again. */
  private applyEdit(base: Settings, next: Settings, patch: Partial<Settings>, set?: Partial<Settings>) {
    this.lab.camera.editHandoff(patch)
    // A paused shot can be very expensive to render again at export size.
    // Retain the regular edit path during a tour, A/B, or an active morph.
    // A second hand can hold an arm still while its saved pivot changes.
    const linkedEdit = base.octopus !== next.octopus || base.octopus.targets.some(({ key }) => next[key] !== base[key])
    if (this.lab.sim.paused && !this.lab.crossfader && !this.track.active && !this.tour &&
        this.lab.settings === base &&
        !linkedEdit && (appearanceOnly(patch) || isolatedAudioEdit(base, patch))) {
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
    // setEdited has already asked the worker to follow an ordinary edit.
    if (!this.lab.crossfader && (replants(patch) || patch.region || patch.riverEnabled !== undefined))
      this.lab.prepareSwitch(this.editable)
    if (patch.path) {
      // The same path chosen again starts from its beginning.
      if (!this.tour && patch.path !== 'Manual') this.sceneOwner.steered = true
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
  private load(index: number, kind: 'open' | 'browse' = 'open', background = false) {
    const start = performance.now(), source = this.popup === 'presets' ? 'picker' : kind
    this.resetTrack()
    this.edits.expect = kind
    this.opened = {}
    this.newScene()
    this.lab.index = (index + presets.length) % presets.length
    this.lab.cutTo(this.keepVolume(preset(this.index, this.lab.settings)))
    this.lab.clear(undefined, { start, source }, !background)
    this.achievements.switched(this.index)
    if (kind === 'browse') popularity('scene_browse', this.index)
    this.achievements.visited(presets[this.index]?.name, this.lab.settings)
    if (!background) this.menu(null)
    this.requestUpdate()
  }
  private aimThroughToolbar(e: PointerEvent) {
    this.renderRoot.querySelector<SceneLoupe>('scene-loupe')?.followSky(e)
  }
  private loupeObstacles = () =>
    this.renderRoot.querySelectorAll('.top, .info, .dock, .corner, .app-dock, .top [data-moved], .readouts[data-moved], studio-window:not([hidden])')
  private changeLoupe = (e: CustomEvent<Partial<LoupeSettings>>) => {
    this.loupeSettings = { ...this.loupeSettings, ...e.detail }
    this.requestUpdate()
  }
  private stopLoupe() {
    if (!this.magnifying) return
    this.magnifying = false
    this.loupeSettings = { ...this.loupeSettings, mode: 'Live', pinned: false }
    this.requestUpdate()
  }
  private focusLoupe() {
    void this.updateComplete.then(() => this.renderRoot.querySelector<SceneLoupe>('scene-loupe')?.focusAim())
  }
  private toggleLoupe() {
    if (this.magnifying) {
      this.stopLoupe()
      this.renderRoot.querySelector<HTMLButtonElement>('[data-editor="loupe"]')?.focus({ preventScroll: true })
      return
    }
    if (this.presenting || (this.lab.crossfader && !this.mixCollapsed) || !this.lab.ready) return
    if (this.probing) this.toggleProbe()
    this.uncover()
    this.hiddenUI = false
    this.clearKeys()
    this.message = ''
    this.magnifying = true
    this.menu(null)
    this.focusLoupe()
  }
  private editTool(id: ToolApp) {
    const tool = toolForApp(id)
    if (tool) return this.tool(tool, 'hold')
    if (id === 'loupe' && !this.magnifying) this.toggleLoupe()
    void this.openInstrument(id)
  }
  private tool(tool: Tool, gesture: 'tap' | 'hold' | 'shortcut' | 'background' = 'shortcut') {
    if (gesture === 'background' && this.lab.tool === tool) return
    this.stopLoupe()
    if (this.probing) this.toggleProbe()
    this.lab.tool = tool
    if (gesture === 'background') return this.requestUpdate()
    this.uncover()
    if (gesture === 'hold') {
      this.message = ''
      void this.openInstrument(toolIds[tool])
      return
    }
    this.popup = null
    if (gesture === 'tap' || this.lab.live.pourLocked || (tool === 'Drop' && this.lab.live.ball === 'Stick')) {
      this.message = ''
      this.requestUpdate()
    } else this.hint(this.toolHint(tool), null)
  }
  private toolHint(tool: Tool) {
    return hints[tool] + (tool === 'Splash' ? this.devices.prompt('bullet', 'freezes and orbits the spray') : '')
  }
  private hearthAction(event: CustomEvent<'douse' | 'relight'>) {
    const { sim, live } = this.lab
    if (event.detail === 'douse') sim.quench.douse(live)
    else sim.quench.relight()
    this.lab.invalidate()
    this.requestUpdate()
  }
  private pause() {
    const sim = this.lab.sim
    sim.paused = !sim.paused
    if (!this.tour && !this.track.active) this.achievements.pauseChanged(sim.paused, this.index)
    if (!this.tour) this.sceneOwner.steered = false
    if (!sim.paused && this.pendingMacroPlay && this.tour) this.showTourMacros(this.tour.tour)
    if (sim.paused && this.magnifying) this.lab.invalidate()
    this.lab.camera.auto = false
    this.requestUpdate()
  }
  private bullet(background = false) {
    this.lab.bullet()
    if (background) return this.requestUpdate()
    this.hint(
      this.lab.camera.auto
        ? 'Frozen orbit' + this.devices.prompt('bullet', 'to stop') + this.devices.prompt('home', 'to recenter')
        : 'Orbit stopped' + this.devices.prompt('pause', 'to resume'),
    )
  }
  private home(wide = false) {
    this.releasePath()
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
  private replayIndicator = () => this.requestUpdate()
  /** Tap to mute, hold to set the level. Each place it appears opens the one panel. */
  private soundButton(label: string) {
    const { broadcast } = this
    const separate = broadcast.active && broadcast.streamLevel !== undefined && this.lab.audio.enabled
    const name = separate ? broadcast.speakersMuted ? 'Unmute speakers' : 'Mute speakers' : label
    const button = createRef<HTMLButtonElement>()
    const open = (pointer?: PointerEvent) => {
      if (button.value) this.renderRoot.querySelector<VolumePanel>('volume-panel')?.open(button.value, pointer)
    }
    const replay = this.lab.audio.jog?.delayed && broadcast.speakersOn
    const help = replay ? 'Replaying tape. Hold or press ↓ and tap the time to return live.' :
      separate ? 'Hold or press ↓ for both volumes, concert A tuning and audio rewind.' :
        'Hold or press ↓ for volume, concert A tuning and audio rewind.'
    return html`<button class="square volume" aria-label=${name} ?data-tape=${replay}
      data-tip=${`${name} · ${replay ? 'Replaying tape · Hold to return live' : 'Hold for volume, tuning and rewind'}`}
      aria-description=${help}
      aria-haspopup="dialog" aria-expanded="false"
      ${ref(button)} ${holdAction(open)} @click=${this.speakers}>${icon(broadcast.speakersOn ? 'sound' : 'mute', 19)}</button>`
  }
  private speakers = () => {
    if (this.broadcast.toggleSpeakers()) this.requestUpdate()
    else void this.sound()
  }
  private sound = async () => {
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
      if (audio.enabled) {
        report('sound')
        this.achievements.did('sound')
      }
      if (!this.lab.audio.enabled && this.lab.chain.mode === 'Mix') this.lab.chain.disconnect()
      this.requestUpdate()
    } catch (error) {
      this.hint('Audio is unavailable in this browser.', 'Warning', error)
    }
  }
  /** An instrument's own switch. It may turn the sound on, unlike its settings. */
  private wakeVoice = async ({ detail }: CustomEvent<VoiceId | undefined>, slot = this.lab.crossfader?.active) => {
    const { audio, sim } = this.lab
    if (sim.paused) this.pause()
    // While it starts or waits for an output, the speaker's own press would mute it again.
    if (audio.state !== 'running' && audio.state !== 'starting' && !audio.lost) await this.sound()
    if (detail) audio.beginVoice(detail, slot)
  }
  private escape() {
    if (this.popup === 'help' && this.helpSection !== 'Controls') this.readHelp('Controls')
    else if (this.popup) this.menu(null)
    else if (this.probeSession.pinned) this.unpin()
    else if (this.probing) this.toggleProbe()
    else if (!this.hiddenUI && !this.presenting && this.apps.has('loupe') && this.foreground === 'loupe') this.toggleStudio('loupe')
    else if (this.magnifying) this.toggleLoupe()
    else if (this.hiddenUI) this.hide()
    else if (this.presenting) this.exitPresentation()
    else if (this.desktop.active) this.desktop.close(this.desktop.active)
    else if (this.folderWindows.raised) return
    else if (this.closable) this.toggleStudio(this.closable)
    else if (this.fader) {
      if (!this.fader.closeOptions()) this.finishMix('cancel')
    } else if (this.math) void this.showMath()
  }
  private perform(action: Command) {
    switch (action) {
      case 'Orbit': case 'Pour': case 'Splash': case 'Skip': case 'Drop': return this.tool(action)
      case 'stick':
        if (this.editable.ball !== 'Stick') this.change(new CustomEvent('tune', { detail: { ball: 'Stick' } }))
        return this.tool('Drop')
      case 'loupe': return this.toggleLoupe()
      case 'record': return this.record()
      case 'photo': return this.takePhoto()
      case 'probe': return this.toggleProbe()
      case 'mix': return this.openMix()
      case 'replay': return this.showReplay()
      case 'tours': if (!this.hiddenUI) this.menu('tours'); return
      case 'flip': return this.flip()
      case 'shuffle': return this.open('shuffle')
      case 'json': return this.open('json')
      case 'pause': return this.pause()
      case 'bullet': return this.bullet()
      case 'home': case 'wide': return this.home(action === 'wide')
      case 'hide': return this.hide()
      case 'explorer': if (!this.presenting) this.toggleExplorer(); return
      case 'color': if (!this.presenting) this.toggleColor(); return
      case 'input': if (!this.presenting) this.toggleInput(); return
      case 'mixer': if (!this.presenting) this.toggleMixer(); return
      case 'macros': if (!this.presenting) this.toggleMacros(); return
      case 'bindings': if (!this.presenting) void this.openInstrument('bindings'); return
      case 'math': return this.showMath()
      case 'png': case 'copy': if (this.lab.ready) void this.lab.snapshot(action === 'copy'); return
      case 'step':
        this.lab.step()
        this.requestUpdate()
        return
      case 'random': return this.randomScene()
      case 'previous': case 'next': return this.stepScene(action === 'previous' ? -1 : 1)
    }
  }
  private historyKey(e: KeyboardEvent, target: EventTarget | undefined) {
    const key = e.key.toLowerCase()
    if (key !== 'z' && (key !== 'y' || e.shiftKey)) return
    // A text field has its own undo while someone types. A dialog covers the scene.
    if (target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'color'].includes(target.type)) ||
        (target instanceof HTMLElement && target.isContentEditable) || this.popup || this.dialogOpen || this.replay.reviewing) return
    e.preventDefault()
    const bank = this.mixerBank(e)
    if (bank === null) return
    if (key === 'y' || e.shiftKey) this.edits.redo(e.repeat, bank)
    else this.edits.undo(e.repeat, bank)
  }
  private sceneButtons() {
    return html`${action('shuffle', this.devices.hint('shuffle', 'Randomize'), () => this.open('shuffle'))}
    ${action('json', this.devices.hint('json', 'View / copy scene JSON'), () => this.open('json'))}
    ${action('flip', this.devices.hint('flip', 'Turn world upside down'), () => this.flip())}`
  }
  private photoButton() {
    const d = this.devices
    return action('camera', d.hint('photo', 'Photo'), this.takePhoto, 19,
      'Freeze this shot and render up to 16K' + d.prompt('png', 'for a quick PNG') + d.prompt('copy', 'to copy'))
  }
  private top(live: Settings, openApps: () => ReadonlySet<AppId>) {
    const full = !!document.fullscreenElement
    const enabled = this.lab.audio.enabled
    const soundLabel = enabled ? 'Mute waterfall'
      : this.lab.chain.mode === 'Mic' ? 'Disconnect mic and enable waterfall audio' : 'Enable waterfall audio'
    const tour = this.tour
    return html`<header class=${this.presenting ? 'top presenting' : 'top'}
      @pointermove=${this.magnifying ? this.aimThroughToolbar : nothing}>
      ${toolbarBrand(() => this.menu('help'), this.product.title, this.product.wordmark ?? this.product.title)}
      ${sceneChooser({
        grip: this.presenting ? nothing : this.toolbars.grip('scene'),
        icons: this.presenting ? undefined : this.toolbars.icons.scene,
        pins: this.presenting ? nothing : this.toolbars.pins('scene', openApps),
        devices: this.devices,
        tour, live, index: this.index, popup: this.popup, presenting: this.presenting,
        mixing: !!this.lab.crossfader, mixCollapsed: this.mixCollapsed, ready: this.lab.ready,
        loading: this.waiting && this.lab.switching,
        macrosOpen: this.macrosOpen, toggleMacros: this.toggleMacros, openMix: () => this.openMix(),
        random: this.presenting ? nothing : this.randomButton(),
        stepScene: direction => this.stepScene(direction), stepCue: this.stepCue, jumpToCue: this.jumpToCue,
        menu: (name, event) => this.menu(name, event),
        holdTour: () => this.holdTour(), followTour: next => this.followTour(next), stopTour: () => this.stopTour(),
      })}
      ${tour && this.presenting ? html`<div class="next-tour"><span role="status">${this.message}</span></div>` : nothing}
      ${this.lab.programFade.black && !this.apps.has('videofx') ?
        html`<button class="bring-back" @click=${this.fadeProgram}>Fade back up</button>` : nothing}
      <div class="glass utilities" ${this.presenting ? nothing : this.toolbars.icons.utilities.bind}>
        <div class="studio-actions">${this.presenting ? nothing : this.historyButton('undo', 17)}${this.sceneButtons()}${action('share', 'Share or open', () => this.share())}<span class="line"></span></div>
        ${this.soundButton(soundLabel)}
        ${this.presenting ? nothing : html`<studio-launch kind="explorer" .binding=${this.devices.shortcut('explorer')} .expanded=${this.explorerOpen}
          @toggle-window=${this.toggleExplorer}></studio-launch>`}
        ${this.presenting ? nothing : this.appMenu(live)}
        ${this.presenting ? nothing : html`<on-air-light .broadcast=${this.broadcast}
          @open-stream=${() => void this.openInstrument('onair')}></on-air-light>`}
        <span class="copy-image">${action('copyImage', this.devices.hint('copy', 'Copy PNG'), () => this.lab.snapshot(true))}</span>
        <span class="save-image">${this.photoButton()}</span>
        ${action(full ? 'collapse' : 'expand', full ? 'Exit fullscreen' : 'Fullscreen', () => void this.fullscreen())}
        ${
          this.presenting
            ? html`<button
                class="square exit"
                title="Exit presentation (Esc)"
                aria-label="Exit presentation"
                @click=${this.exitPresentation}
              >
                ${icon('close', 17)}
              </button>`
            : nothing
        }
        ${this.presenting ? nothing : this.toolbars.controls('utilities', openApps)}
      </div>
      ${this.presenting ? nothing : this.toolbars.panels()}
    </header>`
  }
  private dock(live: Settings, openApps: () => ReadonlySet<AppId>) {
    const { tool, sim, settings, recovering } = this.lab
    return toolDock({
      grip: this.toolbars.controls('tools', openApps), icons: this.toolbars.icons.tools,
      devices: this.devices, hint: t => this.toolHint(t),
      tool, sim, live, recovering, fire: !!settings.fire, message: this.message,
      magnifying: this.magnifying, probing: this.probing,
      history: html`${this.historyButton('undo', 19)}${this.historyButton('redo', 19)}`,
      use: (tool, gesture) => this.tool(tool, gesture),
      stick: action => this.stick(action),
      stopPour: () => this.change(new CustomEvent('tune', { detail: { pourLocked: false } })),
      editLoupe: () => this.editTool('loupe'), toggleLoupe: () => this.toggleLoupe(),
      pause: () => this.pause(), step: () => this.lab.step(), speed: () => this.openInstrument('speed'),
    })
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
      ${holdAction(() => void this.openInstrument('history'))} @click=${() => edits[name]()}>${icon(name, size)}</button>`
  }
  private readHelp(section: HelpSection) {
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
    const { routes } = this.devices
    const freeze = this.devices.shortcut('bullet')
    const changed = Object.keys({ ...factoryRoutes, ...routes }).filter(id =>
      id.startsWith('key:') && JSON.stringify(routes[id]) !== JSON.stringify(factoryRoutes[id]))
    return helpOverlay({
      bullet: freeze, custom: html`
        <p>Drag the Apps orb to a corner or back to Utilities. In Apps, choose Arrange to position controls or Dock to pin shortcuts.
          Drag a bar by the dots or tap them to customize its buttons. Drop apps on any bar.
          In Apps → Arrange, use Toolbar layout to save or recall positions across scenes.</p>
        <button class="credits-link" @click=${this.toolbars.reset}>Reset toolbar positions and icon order</button><br>
        <button class="credits-link" @click=${() => { this.menu(null); void this.openInstrument('bindings') }}>Edit keyboard and gamepad bindings</button>
        ${changed.length ? html`<p>Custom keys</p>
          ${changed.map(id => html`<div>${routes[id]?.map(link => targetName(link.target)).join(' · ') ?? 'Unbound'}<kbd>${sourceLabel(id)}</kbd></div>`)}
          <p>Factory shortcuts</p>` : nothing}`,
      section: this.helpSection, read: page => this.readHelp(page), close: () => this.menu(null),
      recenter: () => this.home(), freeze: () => this.bullet(),
      options: html`
          ${this.randomButton()}
          ${this.sceneButtons()}
          ${action('share', 'Share or open', () => this.share())}
          ${this.photoButton()}
          ${this.soundButton('Toggle audio')}
          ${action('expand', 'Toggle fullscreen', () => void this.fullscreen())}
          ${action('hide', 'Hide controls', () => this.hide())}
      `,
    })
  }
  /** Both an embedded editor and a standalone editor send their events to
   * exactly one containing window. Keep the editor as a direct slotted child. */
  private appWindow(id: EditorId | 'explorer' | 'macros', content: TemplateResult, hidden: boolean) {
    const { lab } = this
    const side = id === 'mixer' && this.mixerSide
    const heading = id === 'explorer' ? 'Explorer' : id === 'macros' ? 'Scene macros'
      : windowTitles[id] ?? appDirectory[id].title
    const mix = id === 'input' && lab.crossfader
    const tune = id === 'waterfallscript' ? this.changeByScript : this.change
    const editsBank = lab.crossfader && (id === 'waterfallscript' || id === 'mixer' || (isInstrument(id) && instruments[id].group === 'Sound'))
    const subtitle = mix ? 'Editing ' + mix.side + ' · Mix ' + Math.round(100 * mix.position) + '% B'
      : side && lab.crossfader ? side + ' · ' + presets[lab.crossfader.slot(side).index]?.name
      : id === 'explorer' && lab.crossfader ? 'Editing ' + lab.crossfader.side
      : id === 'timeline' ? undefined : presets[this.index]?.name
    return html`<studio-window id=${id} class=${isInstrument(id) ? 'instrument' : nothing}
      ?tool=${isToolApp(id)} ?opaque=${isInstrument(id) && isOpaque(id)}
      .heading=${heading} .subtitle=${subtitle}
      @pointerdown=${this.raiseStudio} @focusin=${this.raiseStudio} ?front=${!this.desktop.active && !this.folderWindows.raised && this.foreground === id}
      @dismiss=${() => this.toggleStudio(id)} ?hidden=${hidden}
      @pilot-enter=${this.pilot}
      @pilot-stop=${this.releasePath}
      @bindings-change=${({ detail }: CustomEvent<string | null>) => {
        if (detail && padSource(detail)) this.achievements.progress.reach('padBind', 1)
        this.requestUpdate()
      }}
      @tape-delay=${this.replayIndicator}
      @hearth-action=${this.hearthAction}
      @open-mixer=${this.openMixer}
      @open-color=${this.openColor}
      @open-macros=${this.openMacros}
      @open-apps=${this.instrumentFromSearch}
      @pool-tap=${this.tapPool}
      @send-surge=${this.sendSurge}
      @visit-scene=${this.visitScene}
      @glide-settings=${(e: CustomEvent<GlideEdit>) => this.startGlide(e.detail.glides, e.detail.now)}
      @stop-glides=${(e: CustomEvent<string[] | undefined>) => this.glides.stop(e.detail ?? undefined)}
      @open-cinematic=${() => this.score.openCinematic()}
      @edit-mix-side=${this.editMixerSide}
      @open-instrument=${(e: CustomEvent<InstrumentJump>) => {
        const bank = this.mixerBank(e)
        if (bank === null) return
        if (bank && bank !== lab.crossfader?.active)
          return this.hint('Instrument windows follow the picture. Use this channel’s signal chain to edit its sound.')
        this.showInstrument(e)
      }}
      @wake-voice=${(e: CustomEvent<VoiceId | undefined>) => {
        const bank = this.mixerBank(e)
        if (bank !== null) return this.wakeVoice(e, bank)
      }}
      @program-fade=${this.fadeProgram}
      @open-app=${this.openApp}
      @close-app=${this.closeApp}
      @history-go=${(e: CustomEvent<number>) => this.edits.go(e.detail)}
      @history-morph=${(e: CustomEvent<number>) => this.edits.morph(e.detail)}
      @history-reopen=${({ detail: { history, step, blend } }: CustomEvent<Reopening>) => this.edits.reopen(history, step, blend)}
      @export-debug=${() => this.score.trace()}
      @history-clear=${() => this.edits.clear()}
      @history-move=${(e: CustomEvent<number>) => (e.detail < 0 ? this.edits.undo() : this.edits.redo())}
      @loupe-change=${this.changeLoupe}
      @reset-orbit=${() => this.home()}
      @test-splash=${this.testSplash}
      @test-skip=${this.testSkip}
      @upstream=${this.goUpstream}
      @dye-action=${this.dyeAction}
      @replay=${this.playAgain}
      @surface-camera=${() => {
        this.lab.camera.descent = 0
        this.lab.invalidate()
      }}
      @reset-shot=${this.resetShot}
      @pick-lens=${this.beginLensPick}
      @reset-view=${(e:CustomEvent<boolean>) => this.home(e.detail)}
      @get-audio=${(e: CustomEvent<(c: Lab['audio']) => void>) => e.detail(lab.audio)}
      @get-broadcast=${(e: CustomEvent<(air: Broadcast) => void>) => e.detail(this.broadcast)}
      @tune=${editsBank ? (e: CustomEvent<Partial<Settings>>) => {
        // The pinned Master belongs to the listener whichever bank is open.
        const bank = this.mixerBank(e)
        if (bank === null) return
        if (bank && !listenerEdit(e.detail)) this.tuneMixer(bank, e.detail)
        else tune(e)
      } : tune}
      @map-lfo=${(e: CustomEvent<{ key: Parameter; bit: number }>) => this.mapLFO(e, this.mixerBank(e))}
      @route-amount=${(e: CustomEvent<MappingEdit>) => this.routeAmount(e, this.mixerBank(e))}>
      ${id === 'color' ? html`<kolors-mark slot="wordmark"></kolors-mark>` : nothing}
      ${content}
    </studio-window>`
  }

  protected override render() {
    const { lab } = this
    const sim = lab.sim
    // Share one snapshot for this render only. With no pins or dock
    // the shell never needs to enumerate windows for the toolbars.
    let listed: ReadonlySet<AppId> | undefined
    const openApps = () => listed ??= this.readOpenApps()
    // Open windows spread their settings and get a whole scene, copied for the first of them.
    const live = lab.glance
    let whole: Settings | undefined
    // Look at every scene as it arrives, also while Explorer is closed.
    const loaded = this.loadedScene
    // The probe needs the unfiltered scene wherever it hides the controls.
    const clearView = this.probing && (!!this.colorPicking || small())
    // Only full-screen pickers, Help and Show now hide the other windows. A
    // title needs the readouts at the side out of its way as well.
    const aside = this.titlePreview.on
    const cover = aside || this.popup === 'presets' || this.popup === 'tours' || this.popup === 'help'
    // Open windows stay as they were left, with their page, search and place.
    const away = cover || this.hiddenUI || this.presenting
    // A/B panels edit the selected side. Share its sampled settings only
    // within this render. Liquid editors need the pre-mixture values too.
    const { controlScene, editable, sceneOwner } = this
    const visit = sceneToken(sceneOwner)
    controlScene.load(visit)
    // A shared display change can replace both frames while Mixer is closed.
    followParkedLevels(visit, editable)
    if (lab.crossfader) {
      const other = lab.crossfader.slot(lab.crossfader.side === 'A' ? 'B' : 'A')
      followParkedLevels(sceneToken(other), other.settings)
    }
    let sampled: Settings | undefined
    const editFrame = () => {
      if (sampled) return sampled
      const state = modulate(editable, sim.signalTime, lab.chain)
      // Windows spread these settings, so hand them every key.
      sampled = state.worksEnabled ? bindWorks(state === editable ? copySettings(state) : state, sim.works) : state
      return controlScene.sample(sampled, editable)
    }
    const separate = lab.crossfader || hasMixture(lab.settings) || hasMixture(live)
    const now: WindowView = { get live() { whole ??= controlScene.sample(lab.live, editable); return whole }, base: editable, frame: editFrame,
      scene: lab.crossfader ? lab.crossfader.side + ':' + lab.crossfader.active.index : this.index,
      owner: sceneOwner, sceneName: presets[lab.crossfader?.active.index ?? this.index]?.name }
    // A window that nobody can see keeps what it had. A morph brings new
    // settings with every picture, and each would draw every hidden window.
    if (away) this.held ??= now
    else this.held = undefined
    // Invalidate input on a cut. Keep the visible owner, name and saved
    // settings together until the windows come back on screen.
    const seen = this.held ?? now
    const mix = lab.crossfader
    // Both audio decks keep their own LFO pace while the picture blends
    // their speeds. Share each reading across the Mixer, sound apps and WaterfallScript.
    let firstFrame: Settings | undefined, secondFrame: Settings | undefined
    const sample = (slot: SceneSlot) => controlScene.sample(this.mixerSample(slot), slot.settings)
    const mixerFrame = (slot: SceneSlot) => {
      if (slot !== mix?.active) {
        secondFrame ??= sample(slot)
        return secondFrame
      }
      if (away) return seen.frame()
      firstFrame ??= sample(slot)
      return firstFrame
    }
    const inputs = this.appInputs
    const shell = this
    const frame = {
      seen, visit, away, cover, loaded, live, separate: !!separate, mixerSide: this.mixerSide, mixerFrame,
      get reviewing() { return !!shell.replay?.reviewing },
      inputScene: this.inputScene, tour: this.tour, sample: this.lastColor, ramp: this.lastRamp,
      concealed: away || !!this.colorPicking || (this.probing && small()),
      get sessions() { return shell.edits.sessions },
      get moving() { return shell.edits.undoesEdit ? undefined : shell.edited.moving },
      get broadcast() { return shell.broadcast },
      readOpenApps: this.readOpenApps, readOpened: this.readOpened,
      pickColor: this.beginColorPick, sound: this.sound, startTour: this.startTour,
      presentTour: (e: CustomEvent<Tour>) => this.playTour(e.detail, true),
      playFromMarker: this.playFromMarker, draftPlayback: this.draftPlayback,
      draftScene: this.draftScene, showIntro: this.showIntro,
    }
    function editor(id: EditorId) {
      return shell.appHost.render(id, inputs, frame, id === 'waterfallscript' ? host : undefined)
    }
    const host: StudioHost = {
      session: this.scriptSession,
      automation: this.scriptCommands,
      bindings: this.bindingHost,
      render: editor,
      tours: this.scriptTours,
      clock: this.scriptClock,
      playback: this.scriptPlayback,
    }
    updateWindowStyle(this.style, live, this.renderRoot)
    this.style.setProperty('--busy', this.waiting ? waitPointer(live) : '')
    return html`
      <control-tip .settings=${live}></control-tip>
      <score-panel
        .history=${this.edits.history}
        .concealed=${this.hiddenUI || this.presenting || !!this.popup}
        .replaying=${this.replay?.armed ?? false}
        .lab=${lab}
        @tune=${this.change}
        @cinematic-shot=${({ detail: shot }: CustomEvent<typeof cinematicShots[number]>) => {
          const index = presets.findIndex(p => p.name === shot.scene)
          if (index < 0 || lab.recordSize) return
          this.load(index)
          this.change(new CustomEvent('tune', { detail: shot.patch }))
        }}
        @begin-score=${() => {
          if (lab.crossfader) {
            // Suspend the mix while retaining its cancel snapshot and tray state.
            this.scoredMix = lab.crossfader
            lab.stage.cancel()
            lab.crossfader = undefined
          } else this.resetTrack()
          this.popup = null
          this.clearKeys()
          this.stopLoupe()
          if (this.probing) this.toggleProbe()
        }}
        @end-score=${this.restoreScoredMix}
      ></score-panel>
      <photo-studio @photo-developed=${(e: CustomEvent<number>) => {
        this.achievements.did('photo')
        this.achievements.pictured(this.lab.live)
        this.achievements.progress.reach('photoWidth', e.detail)
      }}></photo-studio>
      <audio-export-dialog .source=${lab.audio.exportSource} .wake=${this.startExportAudio}></audio-export-dialog>
      <clip-recorder @clip-ready=${(e: CustomEvent<number>) => {
        this.achievements.did('clip')
        this.achievements.progress.reach('clipSeconds', e.detail)
      }}></clip-recorder>
      <instant-replay
        ?concealed=${this.hiddenUI || this.presenting || !!this.popup}
        @armed-change=${() => this.requestUpdate()}
      ></instant-replay>
      <on-air-badge .broadcast=${this.broadcast} ?hidden=${!this.hiddenUI && !this.presenting}></on-air-badge>
      <image-preview></image-preview>
      <scene-studio
        .settings=${this.lab.settings}
        .index=${this.lab.index}
        .copyFrame=${() => this.lab.snapshot(true)}
        @shuffle=${this.shuffle}
      ></scene-studio>
      <scene-sharing ?hidden=${this.popup === 'presets'} .host=${this.sharingHost}></scene-sharing>
      <canvas
        tabindex="0"
        aria-label=${this.probing
          ? 'Scene probe. Arrows aim by one pixel, Shift by ten. Enter samples. Shift Enter starts a ramp. Plus or minus adjusts area. Z changes source. Escape cancels.'
          : 'Interactive waterfall. Press question mark for controls.'}
        class=${this.probing ? 'probing' : ''}
        style=${styleMap(this.probing ? {} : toolPointer(lab.tool, live.ball === 'Stick'))}
        @pointerdown=${(e: PointerEvent) => {
          // The gesture that dismisses Apps must not pour or throw an object.
          if (!lab.ready || this.renderRoot.querySelector('instrument-menu[expanded]')) return
          this.menu(null)
          if (this.probing) return this.pointProbe(e)
          if (e.shiftKey && live.bubbleRadius > 0) {
            const rect = this.canvas.getBoundingClientRect()
            this.change(
              new CustomEvent('tune', {
                detail: {
                  bubbleX: (100 * (e.clientX - rect.left)) / rect.width,
                  bubbleY: (100 * (e.clientY - rect.top)) / rect.height,
                },
              }),
            )
            return
          }
          lab.down(e)
        }}
        @pointermove=${this.probing ? this.pointProbe : lab.move}
        @pointerleave=${this.pointProbe}
        @lostpointercapture=${this.pointProbe}
        @pointerup=${this.probing ? this.pointProbe : lab.up}
        @pointercancel=${this.probing ? this.pointProbe : lab.up}
        @wheel=${(e: WheelEvent) => {
          lab.wheel(e)
        }}
        @contextmenu=${(e: Event) => e.preventDefault()}
      ></canvas>
      <title-overlay .titles=${this.titles} ?bare=${this.hiddenUI || this.presenting}></title-overlay>
      <studio-glass .watch=${lab.ready && !this.error && !clearView ? lab.watchGlass : undefined}></studio-glass>
      <manual-indicator ?hidden=${this.hiddenUI || this.presenting}></manual-indicator>
      <volume-panel @open-scrubz=${() => void this.openInstrument('scrubz')} @tape-delay=${this.replayIndicator}
        .jog=${lab.audio.jog} .paused=${sim.paused} .broadcast=${this.broadcast} .value=${this.editable.audioLevel} .muted=${!lab.audio.enabled} @tune=${this.change}></volume-panel>
      ${this.magnifying && !this.hiddenUI ? html`<scene-loupe .options=${this.loupeSettings}
        .watchVideo=${lab.watchVideo} .editing=${!!this.popup} .windows=${this.apps} .obstacles=${this.loupeObstacles}
        @loupe-change=${this.changeLoupe}
        @loupe-error=${() => { this.stopLoupe(); this.hint('Magnifying glass unavailable on this display', 'Warning') }}
      ></scene-loupe>` : nothing}
      ${this.probing && !this.hiddenUI ? html`<scene-probe
        ?sampling=${!!this.colorPicking} ?dosing=${this.colorPicking === 'dye' || (typeof this.colorPicking === 'object' && 'pigment' in this.colorPicking)}
        ?focusing=${typeof this.colorPicking === 'object' && 'lens' in this.colorPicking} ?compact=${small()} @cancel-pick=${this.toggleProbe}
        .destination=${this.pickDestination} @aim-focus=${this.aimFocus} @inspect-point=${this.inspectPoint}
        @sample-ready=${(e: CustomEvent<{hex:string,ramp?:string[]}>)=>{
          this.lastColor = e.detail.hex
          this.lastRamp = e.detail.ramp
          this.requestUpdate()
        }}
        .pinned=${this.probeSession.pinnedHere}
        .reading=${this.probeSession.reading} .base=${this.editable} .endpoint=${lab.crossfader?.side}
        .settings=${lab.crossfader ? editFrame() : now.live}
        .playing=${lab.audio.state === 'running'} .paused=${sim.paused} .listen=${lab.audio.monitor}
        @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}
        @unpin=${this.unpin}></scene-probe>` : nothing}
      ${lab.chain.mode ? html`<button class="glass disconnect" aria-label="Disconnect sidechain" @click=${() => lab.chain.disconnect()}>● ${lab.chain.mode} · Disconnect</button>` : nothing}
      ${this.clickMapping.render()}
      <release-notice
        .broadcast=${this.broadcast}
        .snapshot=${this.session}
        .busy=${() =>
          !lab.ready || this.track.active || this.destination !== null || !!this.tour?.departing ||
          !!lab.chain.mode || !!this.popup || this.score.busy || this.photo.busy ||
          this.recorder.busy || this.replay.busy || this.sharing.holding || this.dialogOpen}
      ></release-notice>
      ${cache(this.timelineOpen && !this.hiddenUI && !this.presenting
        ? this.appWindow('timeline', editor('timeline'), cover) : nothing)}
      ${cache(this.explorerOpen && !this.hiddenUI && !this.presenting ? this.appWindow('explorer', html`
          <settings-explorer @open-folder-panel=${(e: CustomEvent<OpenFolder>) => {
            if (!e.detail.keep && this.explorerOpen) this.toggleStudio('explorer', false)
            this.folderWindows.open(e.detail, this.loadedScene)
          }} .base=${this.editable} .origin=${loaded} .passing=${this.track.passing} .mix=${lab.crossfader} .ready=${lab.ready}
            @show-toaster=${async (e: CustomEvent<boolean>) => {
              if (this.mixCollapsed) this.openMix()
              await this.updateComplete
              this.fader?.showToaster(e.detail)
            }}
            @start-mix=${() => this.openMix()} @crossfade=${this.mixChanged} @choose-endpoint=${this.chooseEndpoint}
            .settings=${separate ? editFrame() : now.live} .scene=${presets[lab.crossfader?.active.index ?? this.index]?.name}
            .floodMonitor=${sim} .paused=${sim.paused}
            @restart-recipe=${this.restartRecipe} @reset-patterns=${this.resetPatterns}
            @play-tour=${this.startTour}></settings-explorer>`, cover) : nothing)}
      ${this.folderWindows.active ? this.folderWindows.render(this.editable, separate ? editFrame() : now.live, loaded, away || clearView) : nothing}
      <achievement-sticky ?reading=${this.apps.has('achievements')}
        ?hidden=${away || !lab.ready || clearView || !!this.popup || this.photo?.busy ||
          this.recorder?.busy || this.replay?.reviewing || this.score?.busy || this.dialogOpen}
        @read-achievement=${(event: CustomEvent<string>) => void this.showAchievement(event.detail)}></achievement-sticky>
      <achievement-toasts label="Achievements" .limit=${small() ? 1 : 3}
        .held=${away || !lab.ready || clearView || this.photo?.busy || this.recorder?.busy ||
          this.replay?.reviewing || this.score?.busy || this.dialogOpen}
        @open-toast=${(event: CustomEvent<string>) => void this.showAchievement(event.detail)}></achievement-toasts>
      <slot name="launch" class=${this.error || !lab.ready ? 'loading' : nothing}></slot>
      ${
        this.hiddenUI
            ? html`<button class="glass show-ui square" aria-label="Show controls" @click=${this.hide}>
                ${icon('eye')}
              </button>
              ${this.message ? html`<div class="glass capture-status" role="status">${this.message}</div>` : nothing}`
            : html`
                ${this.top(live, openApps)}
                ${
                  this.popup === 'tours'
                    ? html`<tour-library
                        .renderer=${lab.ready ? lab.preview : undefined}
                        .activeTour=${this.tour?.tour}
                        @edit-tour=${(e: CustomEvent<Tour>) => this.editTour(e.detail)}
                        @follow-tour=${({ detail }: CustomEvent<Tour>) => this.followTour(detail)}
                        @cue-tour=${this.cueTour}
                        @play-tour=${this.startFromLibrary}
                        @present-tour=${(e: CustomEvent<Tour>) => this.playTour(e.detail, true)}
                        @dismiss=${() => this.menu(null)}
                      ></tour-library>`
                    : nothing
                }
                ${
                  this.popup === 'presets'
                    ? this.communityDraft ? html`<community-panel browser .scene=${this.communityDraft.scene}
                        .linked=${this.communityDraft.linked} .publishFirst=${this.communityDraft.publishFirst}
                        @show-builtins=${() => { this.sharing.clearCommunityLink(); this.communityDraft = undefined; this.requestUpdate() }}
                        @keep-mine=${() => this.menu(null)}
                        @use-community=${({ detail }: CustomEvent<{ id: string; title: string; scene: string }>) => {
                          this.sharing.useCommunity(detail)
                          this.menu(null)
                        }}></community-panel>` : html`<preset-browser
                        @browse-community=${() => this.sharing.community()}
                        .preview=${lab.ready ? lab.preview : undefined}
                        .preparePick=${lab.ready && !this.tourPicker && !this.mixPicker ? lab.preparePick : undefined}
                        @dismiss=${() => this.menu(null)}
                        .index=${this.tourPicker?.scene ??
                          (lab.crossfader && this.mixPicker ? lab.crossfader.slot(this.mixPicker).index : this.index)}
                        .endpoint=${this.tourPicker ? this.tourPicker.cue + 1 : this.mixPicker}
                        @choose=${(e: CustomEvent<number>) => this.choosePreset(e.detail)}
                        @mix-with=${(e: CustomEvent<number>) => this.openMix(e.detail)}
                        .options=${this.options}
                        @quick-morph=${(e: CustomEvent<import('@waterfallsim/studio/ui/quick-morph').MorphRequest>) => this.selectMorph(e.detail.index, e.detail.options)}
                        @morph=${(e: CustomEvent<number>) => this.selectMorph(e.detail)}
                      ></preset-browser>`
                    : nothing
                }
              `
      }
                ${this.colorOpen ? this.appWindow('color', editor('color'), away || !!this.colorPicking) : nothing}
                ${cache(this.inputOpen && !this.hiddenUI && !this.presenting
                  ? this.appWindow('input', editor('input'), away) : nothing)}
                ${this.mixerOpen ? this.appWindow('mixer', editor('mixer'), away) : nothing}
                ${
                  this.macrosOpen ? this.appWindow('macros', html`
                    <scene-macros floating .compactSliders=${true} .scene=${seen.sceneName} .editVisit=${visit} .wearing=${this.track.wearing}
                      .tourName=${this.tour?.tour.openMacros ? this.tour.tour.name : undefined}
                      .base=${seen.base}
                      .settings=${separate ? seen.frame() : seen.live}
                      ></scene-macros>`, away) : nothing
                }
                ${repeat(this.apps, id => id, id => this.appWindow(id, editor(id), away))}
                ${this.desktop.windows(away || this.hiddenUI || this.presenting)}
      ${
        this.hiddenUI ? nothing : html`
                <aside class="info">
                  ${this.math ? html`<live-math ?hidden=${aside} .targetDistance=${lab.camera.targetDistance} .audioTick=${lab.audio.readTick()} .signalTime=${sim.signalTime} .paused=${sim.paused} .base=${this.track.active ? undefined : this.editable} @tune=${this.change} .settings=${now.live} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount} .time=${sim.time} .swell=${sim.swell.apart(live, sim.time)} .paces=${sim.paces.apart(live, sim.time)} .flights=${sim.transit.flights(live, sim.time)} .particles=${sim.bodies.length} .skips=${sim.skips}></live-math>` : nothing}
                  <div class="readouts" ${this.toolbars.icons.readouts.bind}>
                    <button
                      class="glass math-button"
                      aria-label="Live math"
                      aria-keyshortcuts=${this.devices.shortcut('math') || nothing}
                      title=${this.devices.hint('math', 'Inspect live equations and tune the waves while the scene runs')}
                      aria-expanded=${this.math}
                      @click=${this.showMath}
                    >
                      ${icon('math')} <span>Live math</span> ${icon(this.math ? 'down' : 'up', 14)}
                    </button>
                    <button
                      class="glass square"
                      title=${this.devices.hint('probe', 'Probe') + ' · Click to pin or drag a ramp. Arrows aim, Enter pins, Shift Enter starts a ramp. + and − set area, Z switches Display and Scene. Surface labels are estimates.'}
                      aria-label="Probe" aria-keyshortcuts=${this.devices.shortcut('probe') || nothing}
                      aria-pressed=${this.probing}
                      @click=${this.toggleProbe}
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
                      symbol="audioExport"
                      variant="glass"
                      label="Export audio"
                      hint="Record the stereo master as raw WAV, PCM WAV or MP3"
                      @click=${this.exportAudio}
                    ></flow-action>
                    <flow-action
                      symbol="video"
                      variant="glass"
                      label="Record video"
                      hint=${this.devices.hint('record', 'Record video')}
                      @click=${this.record}
                    ></flow-action>
                    <flow-action
                      symbol="replay"
                      variant="glass"
                      label="Instant replay"
                      hint=${this.devices.hint('replay', 'Enable rolling capture or review the last six seconds')}
                      .pressed=${this.replay?.armed ?? false}
                      @click=${this.showReplay}
                    ></flow-action>
                    ${this.toolbars.controls('readouts', openApps)}
                  </div>
                  <div class=${lab.budget.active ? 'stats limited' : 'stats'}>
                    <i></i><span>${this.error ? 'Preview' : lab.ready ? 'WebGPU' : lab.recovering ? 'Restoring graphics…' : 'Starting'}</span>
                    ${lab.ready ? html`<span>${sim.paused && !lab.camera.auto ? 'Paused' : lab.fps + ' FPS'}</span><span>${this.canvas.width} × ${this.canvas.height}</span>` : nothing}
                  </div>
                </aside>
                ${
                  lab.crossfader && !this.mixCollapsed
                    ? html`<scene-crossfader
                        .black=${lab.programFade.black} .watchVideo=${this.error ? undefined : lab.watchVideo}
                        @program-fade=${this.fadeProgram} @video-effects=${() => void this.openInstrument('videofx')}
                        .mix=${lab.crossfader} .live=${lab.crossfader.coverage ? now.live : undefined}
                        @tune=${this.change} @map-lfo=${this.mapLFO} @route-amount=${this.routeAmount}
                        .notice=${this.message}
                        @mix-height=${(e:CustomEvent<number>) => this.style.setProperty('--mix-height', e.detail+'px')}
                        @crossfade=${this.mixChanged}
                        @choose-endpoint=${this.chooseEndpoint}
                        @finish-mix=${(e: CustomEvent<MixAction>) => this.finishMix(e.detail)}
                      ></scene-crossfader>`
                    : this.dock(live, openApps)
                }
                ${this.presenting ? nothing : this.toolbars.appDock(openApps, this.product)}
                <div class="glass corner" ${this.toolbars.icons.corner.bind}>
                  <button
                    class="square"
                    title=${lab.hdrMessage}
                    aria-description=${lab.hdrMessage}
                    aria-pressed=${lab.hdrActive}
                    aria-label="Toggle HDR"
                    @click=${() => this.change(new CustomEvent('tune', { detail: { hdr: !lab.hdrActive } }))}
                  >
                    ${lab.hdrAvailable ? 'HDR' : 'SDR'}
                  </button>
                  ${action('focus', this.devices.hint('home', 'Reset camera'), () => this.home())}
                  ${action('keys', 'Keyboard shortcuts (?)', () => this.menu('help'))}
                  ${action('hide', this.devices.hint('hide', 'Hide interface'), () => this.hide())}
                  ${this.toolbars.controls('corner', openApps)}
                </div>
                ${this.popup === 'help' ? this.shortcuts() : nothing}
              `
      }
    `
  }
}

export interface SimulatorOptions extends ShortcutProfile {
  /** Four ordered columns of registered apps. Omit for the entire Studio menu. */
  readonly menu?: AppMenu
  /** Initial workspace only. A saved arrangement or shortcut list wins. */
  readonly docked?: boolean
  readonly pins?: Partial<Record<Exclude<BarId, 'apps'>, readonly AppId[]>>
  /** Numeric dial edits on a fresh visit, before the first camera frame. */
  readonly settings?: Readonly<Partial<Record<Parameter, number>>>
  readonly title?: string
  readonly wordmark?: string
  readonly initialApp?: AppId | false
  /** The page cover, graphics bootstrap and gesture recorder share this tag. */
  readonly target?: 'cascade-lab'
  /** Zero-based index in the installed catalog, for a fresh visit. */
  readonly scene?: number
  readonly paused?: boolean
}

interface ResolvedSimulator extends SimulatorOptions {
  readonly catalog?: ReturnType<typeof compileAppMenu>
}
const standalone: ResolvedSimulator = Object.freeze({})

function resolveSimulator(options: SimulatorOptions): ResolvedSimulator {
  if (options.slug !== undefined && (typeof options.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.slug)))
    throw new TypeError('Invalid simulator product slug')
  if (options.docked !== undefined && typeof options.docked !== 'boolean')
    throw new TypeError('WaterfallSim docked must be a boolean')
  const shortcuts = options.shortcuts === undefined ? undefined : listedApps(options.shortcuts)
  if (shortcuts && shortcuts.length > shortcutSlots) throw new RangeError('The app dock has eight slots')
  const pins: Partial<Record<Exclude<BarId, 'apps'>, readonly AppId[]>> = {}
  if (options.pins !== undefined) {
    if (!options.pins || typeof options.pins !== 'object' || Array.isArray(options.pins))
      throw new TypeError('Expected app pins by toolbar')
    for (const [bar, ids] of Object.entries(options.pins)) {
      if (bar === 'apps' || !Object.hasOwn(barNames, bar)) throw new RangeError('Unknown pin toolbar: ' + bar)
      pins[bar as keyof typeof pins] = Object.freeze(listedApps(ids))
    }
  }
  if (options.settings !== undefined) {
    if (!options.settings || typeof options.settings !== 'object' || Array.isArray(options.settings))
      throw new TypeError('Expected simulator dial values')
    for (const [name, value] of Object.entries(options.settings)) {
      if (!Object.hasOwn(controls, name)) throw new RangeError('Unknown simulator dial: ' + name)
      const [, min, max] = controls[name as Parameter]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
        throw new RangeError('Simulator dial ' + name + ' must be between ' + min + ' and ' + max)
    }
  }
  return Object.freeze({
    ...options,
    ...(options.menu !== undefined && { catalog: compileAppMenu(options.menu) }),
    ...(shortcuts && { shortcuts: Object.freeze(shortcuts) }),
    pins: Object.freeze(pins),
    settings: Object.freeze({ ...options.settings }),
  })
}

/** Register the page shell once. Importing the SDK leaves the choice of when to start to the host. */
export function launch(options: SimulatorOptions = {}) {
  const { target = 'cascade-lab', scene = 0, paused = false, initialApp = false } = options
  if (initialApp !== false && !Object.hasOwn(appDirectory, initialApp))
    throw new RangeError('Unknown simulator app: ' + initialApp)
  if (target !== 'cascade-lab') throw new TypeError('WaterfallSim requires a cascade-lab element')
  if (!Number.isInteger(scene) || scene < 0 || scene >= presets.length)
    throw new RangeError('Unknown initial WaterfallSim scene')
  if (typeof paused !== 'boolean') throw new TypeError('WaterfallSim paused must be a boolean')

  // Resolve every product choice before upgrading any existing page shell.
  const product = resolveSimulator(options)
  class Simulator extends CascadeLab {
    protected override get product() { return product }
    protected override createLab() {
      // Links use the original neutral starting state. Session recovery in
      // firstUpdated can still replace the complete scene before Lab.start.
      return location.hash ? new Lab() : new Lab(scene, paused, product.settings)
    }
  }
  customElements.define(target, Simulator)
}
