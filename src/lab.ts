import { ControlFrame } from '@waterfallsim/studio/controls/control-frame'
import { PathClock } from '@waterfallsim/studio/scene/path-clock'
import { navigate } from '@waterfallsim/studio/controls/navigation'
import { GeometryBudget, loadGeometry, originalScale, saveGeometry, type GeometryOptions } from '@waterfallsim/studio/scene/geometry-detail'
import type { GlassFeed, GlassMonitor } from '@waterfallsim/studio/graphics/glass-monitor'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import { PlaybackSample, report } from '@waterfallsim/studio/app/analytics'
import { handheldScreen, softwareAdapter, takeGraphics, takePipelines } from '@waterfallsim/studio/graphics/first-device'
import { appleMobile, mobileStart, type MobileStart } from '@waterfallsim/studio/graphics/mobile-start'
import { GraphicsWatch } from '@waterfallsim/studio/graphics/graphics-watch'
import { logger } from '@waterfallsim/studio/scene/event-log'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { Crossfader, opposite } from '@waterfallsim/studio/scene/crossfader'
import { FramePacer } from '@waterfallsim/studio/scene/frame-pacing'
import { FrameLog, type FrameSample } from '@waterfallsim/studio/scene/benchmark'
import { fieldKey, loadScans } from '@waterfallsim/studio/graphics/field'
import { Miniatures } from '@waterfallsim/studio/graphics/landscape-worker'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'
import { landscapes } from '@waterfallsim/studio/graphics/cache'
import { LoadingView } from '@waterfallsim/studio/graphics/loading-view'
import { placeRocks } from '@waterfallsim/studio/graphics/placed-rocks'
import type { PrepareTerrain } from '@waterfallsim/studio/placement/world'
import { seatRocks } from '@waterfallsim/studio/scene/rock-seat'
import { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { GradePreview } from '@waterfallsim/studio/scene/zones'
import { PictureReader } from '@waterfallsim/studio/graphics/picture-reader'
import { sceneMask } from '@waterfallsim/studio/scene/scene-signals'
import { pictureMask } from '@waterfallsim/studio/scene/scene-sensors'
import type { ScopeReader } from '@waterfallsim/studio/graphics/color-scope'
import { LoupeMonitor } from '@waterfallsim/studio/graphics/loupe'
import { PineMonitor } from '@waterfallsim/studio/graphics/pine-monitor'
import { PalmMonitor } from '@waterfallsim/studio/graphics/palm-monitor'
import { MossMonitor } from '@waterfallsim/studio/graphics/moss-monitor'
import { MoonfallMonitor } from '@waterfallsim/studio/graphics/moonfall-monitor'
import type { MudMonitor } from '@waterfallsim/studio/graphics/mud-monitor'
import type { OutfallMonitor } from '@waterfallsim/studio/graphics/outfall-monitor'
import { DeerMonitor } from '@waterfallsim/studio/graphics/deer-monitor'
import type { FaceMonitor } from '@waterfallsim/studio/graphics/face-monitor'
import { TreeMonitor } from '@waterfallsim/studio/graphics/christmas/monitor'
import { PoppyMonitor } from '@waterfallsim/studio/graphics/poppy-monitor'
import { ShroomMonitor } from '@waterfallsim/studio/graphics/shroom-monitor'
import { TankMonitor } from '@waterfallsim/studio/graphics/tank-monitor'
import { RedwoodMonitor } from '@waterfallsim/studio/graphics/redwood-monitor'
import { SceneMonitor } from '@waterfallsim/studio/graphics/scene-monitor'
import { type VideoFeed, VideoMonitor, VideoRecorderFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { SkyFeed, SkyMonitor } from '@waterfallsim/studio/graphics/sky-monitor'
import type { PoolFeed, PoolMonitor } from '@waterfallsim/studio/graphics/pool-monitor'
import type { Reading } from '@waterfallsim/studio/graphics/probe'
import type { ProbeRequest } from '@waterfallsim/studio/scene/eyedropper'
import { STEP, type Body } from '@waterfallsim/studio/scene/dynamics'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import { PageRest } from '@waterfallsim/studio/app/page-rest'
import type { Play } from '@waterfallsim/studio/achievements/watch'
import { pickHearth } from '@waterfallsim/studio/scene/steam'
import { SlideTrack, type SlideOptions, type SlideFrame } from '@waterfallsim/studio/scene/slides'
import { SlideDrag } from '@waterfallsim/studio/scene/slide-drag'
import { present } from '@waterfallsim/studio/ui/present'
import { PreviewPacer } from '@waterfallsim/studio/ui/preview-pacer'
import { advanceLive, carryFeedback, liveSettings, ownPace, renderSettings } from '@waterfallsim/studio/scene/modulation'
import { sceneJSON, restoreScene } from '@waterfallsim/studio/scene/config'
import { photoPlan, type Exposure, type PhotoOptions, type ProgressListener } from '@waterfallsim/studio/scene/photo'
import type { PhotoProof } from '@waterfallsim/studio/scene/photo-proof'
import { renderPhoto } from '@waterfallsim/studio/graphics/photo'
import { FrameCapture, type FrozenFrame } from '@waterfallsim/studio/ui/snapshot'
import { Vector3 } from 'three'
import { materialSide } from '@waterfallsim/studio/scene/texture-budget'
import { loadRock, streamedMaps } from '@waterfallsim/studio/graphics/materials'
import { SpatialDisplay } from '@waterfallsim/studio/graphics/reconstruction'
import { Renderer } from '@waterfallsim/studio/graphics/renderer'
import { ResolutionGovernor } from '@waterfallsim/studio/scene/performance'
import { Stage } from '@waterfallsim/studio/graphics/stage'
import { ProgramFade } from '@waterfallsim/studio/scene/program-fade'
import { TourScrub } from '@waterfallsim/studio/graphics/tour-scrub'
import type { TourPosition } from '@waterfallsim/studio/scene/tour-scrub'
import { SceneStills, warmSkipPreview } from '@waterfallsim/studio/graphics/scene-stills'
import { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { atDrive } from '@waterfallsim/studio/scene/output-levels'
import { AutoFit, readFitHint, saveFitHint } from '@waterfallsim/studio/scene/auto-fit'
import { DeviceBudget, deviceLimitsKey, frameSize, laptopStart, loadHalfReflections, loadLimits, saveHalfReflections, unrestricted, type DeviceLimits } from '@waterfallsim/studio/scene/device-budget'
import { copySettings, draftFrame, keepBlend, materializeFrame, presets, preset, scenesToPrepare, type Parameter, type Settings, type Tool } from '@waterfallsim/studio/scene/settings'
import { stillTime } from '@waterfallsim/studio/scene/still-time'

const log = logger('Sound')
const pictures = logger('Graphics')
const photoChanged = 'The scene changed before the photo was drawn. Take it again.'

// All milestones are elapsed from the same selection. Terrain and pipelines
// overlap, so adding their durations would count part of the wait twice.
interface Selection {
  start: number
  source: 'picker' | 'browse' | 'open'
}
interface SceneLoad extends Selection {
  scene: string
  terrain: 'resident' | 'cached' | 'requested'
  terrainReadyMs?: number
  effectsReadyMs?: number
  waitingAtOneSecond?: string[]
  preparedMs?: number
  submittedMs?: number
}

/** Ground that someone is editing, on its way to the picture. */
interface Following {
  edited: Settings
  /** Drawn until then. */
  shown: Settings
  /** The worker builds this one. */
  asked?: Settings | undefined
  waiting?: (() => boolean) | undefined
  /** It was asked for and did not come. */
  missed?: boolean
  /** Built, and on its way to the graphics card. */
  coming?: Settings | undefined
  /** The scene before plays on until the ground is there, so it comes in one piece. */
  cut?: boolean
}
const sameLand = (a: Settings, b: Settings) => a === b || fieldKey(a) === fieldKey(b)

export class Lab {
  private spatial?: SpatialDisplay
  get dimensions() {
    if (!this.canvas) return 'Starting'
    const size = this.spatial?.size
    const source = size ? `${size.width}×${size.height} → ` : ''
    return source + this.canvas.width + ' × ' + this.canvas.height
  }
  readonly stats = new FrameLog()
  readonly budget = new DeviceBudget()
  readonly stage = new Stage(this.budget)
  readonly programFade = new ProgramFade()
  limitsSaved = true
  reflectionsSaved = true
  readonly geometry = new GeometryBudget()
  geometrySaved = true
  detailComparison?: { before: boolean; lightOnly: boolean } | undefined
  get comparingBefore() { return !!this.detailComparison?.before }
  get sheetSize() { return this.renderer?.sheetSize }
  get surfaceStatus() {
    return this.maps && streamedMaps(this.maps)?.surfaceStatus
  }
  setGeometry(value: GeometryOptions) {
    if (this.recordSize) return
    this.geometry.configure(value)
    if (this.maps) streamedMaps(this.maps)?.surface(value.enabled ? value.cinematic : undefined)
    this.geometrySaved = saveGeometry(value)
    this.invalidate()
    this.onStats()
  }
  liteStart = false
  fit: AutoFit | undefined
  private measuredScene = -1
  private gpuIdle = false
  private stopLiteStart() {
    if (!this.liteStart) return
    this.liteStart = false
    const url = new URL(location.href)
    url.searchParams.delete('lite')
    try { history.replaceState(history.state,'',url) } catch { /* Offline file. */ }
  }
  private budgetFor(value:DeviceLimits) {
    this.budget.limits = value
    this.budget.rays.reset()
    const {target, fps} = this.budget.limits
    this.governor.configure(target, fps)
    this.invalidate()
    this.onStats()
  }
  setLimits(value: DeviceLimits) {
    if (this.recordSize) return
    this.fit=undefined
    this.stopLiteStart()
    try {
      localStorage.setItem(deviceLimitsKey, JSON.stringify(value))
      this.limitsSaved=true
    } catch {this.limitsSaved=false}
    this.budgetFor(value)
  }
  setHalfReflections(half: boolean) {
    if (this.recordSize) return
    this.budget.halfReflections = half
    this.reflectionsSaved = saveHalfReflections(half)
    this.invalidate()
    this.onStats()
  }
  recheck() {
    if(this.recordSize) return
    this.stopLiteStart()
    this.fit = new AutoFit(this.pacer.software, undefined, this.handheld, this.adapterLabel, this.compact)
    try {
      localStorage.removeItem(deviceLimitsKey)
      this.limitsSaved=true
    } catch {this.limitsSaved=false}
    this.budgetFor(this.fit.limits)
  }
  private get measuringFrame() {
    return this.ready && !document.hidden && !this.rest.resting && !this.recordSize && !this.capture &&
      !this.sim.paused && !this.previewStage && !this.stage.blending
  }
  private checkPerformance(now:number,eligible:boolean) {
    this.governor.enter(this.index)
    const fit = this.fit
    if(!fit) return
    if (this.measuredScene!==this.index || !eligible) {
      this.measuredScene=this.index
      fit.suspend()
      return
    }
    const update=fit.sample(now,this.pacer.gpuMs,this.governor.scale,this.gpuIdle,this.besideEffect)
    if(update==='resize') this.budgetFor(fit.limits)
    if(update==='remember') {
      this.limitsSaved=saveFitHint(fit.level) && this.limitsSaved
      this.onStats()
    }
  }
  get camera() {
    return this.stage.camera
  }
  get sim() {
    return this.stage.sim
  }
  private get renderer() {
    return this.stage.renderer
  }
  /** The ground with the rock of a slope, and without the boulders someone put on it. Deer and trees keep to it. */
  get land() { return this.ready ? this.renderer?.ground : undefined }
  /** Let an app try an edit on the same terrain the renderer will use.
   * Keep the current frame running while the landscape worker builds it. */
  readonly prepareTerrain: PrepareTerrain = async (s, current) => {
    const settings = this.budget.render(s)
    if (!landscapes.terrain(settings)) {
      const waiting = landscapes.request(settings)
      while (current() && waiting?.()) await new Promise<void>(done => requestAnimationFrame(() => done()))
    }
    if (!current()) return
    const terrain = landscapes.terrain(settings) ?? landscapes.read(settings).terrain
    const rocks = seatRocks(settings)
    return rocks.length ? placeRocks(rocks, terrain).terrain : terrain
  }
  readonly audio: FallsAudio = new FallsAudio((base, other, beside) => {
    const stage = other ? this.stage.arriving : this.stage
    if (!stage) return
    const { sim, camera } = stage
    const settings = renderSettings(other ? base : this.controlFrame.sample(this.rock.view(base)), sim, this.chain, beside ? ownPace : undefined)
    return {
      settings,
      time: sim.time,
      area: this.chain.measureArea(settings, sim, camera.camera),
    }
  }, (source) => this.chain.keyLevel(source), (id) => this.chain.scene?.trigger(id), () => this.crossfader?.active)
  readonly chain = new Sidechain(
    () => (this.audio.enabled ? this.audio.keyTap : undefined),
    () => this.crossfader?.shown(this.crossfader.side).settings ?? this.settings,
    () => this.stage.arrivingSettings,
    this.audio.readTick,
    this.audio.readPulse,
  )
  settings: Settings = preset(0)
  /** Holds the rock under a slide while a hand drags its shape. */
  private readonly rock = new SlideDrag()
  constructor() {
    this.stage.detector = this.chain
    this.camera.frame(this.settings)
    this.chain.addEventListener('status', this.bindWaterInput)
  }
  private bindWaterInput = () => {
    this.chain.syncWater(this.sim, this.settings)
  }
  readonly controlFrame = new ControlFrame()
  get live() {
    return this.photoFrame?.settings ?? materializeFrame(liveSettings(this.controlFrame.sample(this.rock.view(this.settings)), this.sim, this.chain))
  }
  /** The same values for reading only: a view, whose own keys are just its
   * changes. To spread, list, keep or send them, ask for `live`. */
  get glance() {
    return this.photoFrame?.settings ?? renderSettings(this.controlFrame.sample(this.rock.view(this.settings)), this.sim, this.chain)
  }
  index = 0
  crossfader: Crossfader | undefined
  readonly keys = new Map<string, number>()
  readonly paths = new PathClock()
  releasePath = () => {}
  pilot?: import('@waterfallsim/studio/scene/pathfinder').Flight
  readControls?: (now: number) => void
  json() {
    const mix = this.crossfader
    const pending = mix?.pendingFrame(mix.moving && this.stage.waitingForPartner)
    const { settings, index } = pending ?? this
    let stage: Stage | null = this.stage
    if (mix && pending) {
      const crosses = pending.incoming !== mix.reverse
      const slot = crosses ? mix.slot(opposite(mix.side)) : mix.active
      if (crosses) stage = this.stage.arriving
      // A new deck will open with its own camera and clock. Keep the live
      // picture playing while taking the snapshot, even if both decks wait.
      if (!stage || slot.before) {
        stage = new Stage()
        stage.camera.frame(settings)
        stage.sim.paused = this.sim.paused
      }
    }
    return sceneJSON(settings, stage.camera, stage.sim, index, mix?.serialize(stage.sim.signalTime, pending))
  }
  /** The loudest that something made by someone else may play. */
  get ownLevel() {
    return this.audio.ceiling ?? this.audioLevel
  }
  /** With sound on, a shared scene's sliders show the listener's own volume. */
  holdVolume() {
    const { ceiling, enabled } = this.audio
    if (enabled && ceiling !== undefined) this.setVolume(() => ceiling)
  }
  /** Nothing shared is left. While muted its own volume was on the slider, and
   * turning the sound on must not start from there. */
  freeVolume() {
    const { ceiling } = this.audio
    if (ceiling === undefined) return
    this.setVolume((level) => Math.min(level, ceiling))
    this.audio.ceiling = undefined
  }
  private setVolume(change: (level: number) => number) {
    const { crossfader } = this
    const apply = (settings: Settings) => {
      const audioLevel = change(settings.audioLevel)
      // In a morph this runs with every picture. A copy knows the scene it came
      // from, and the land and the boulders stay where that one has them.
      return settings.audioLevel === audioLevel ? settings : carryFeedback(settings, Object.assign(copySettings(settings), { audioLevel }))
    }
    this.restyle(apply(this.settings))
    for (const slot of crossfader ? [crossfader.slot('A'), crossfader.slot('B')] : []) {
      slot.settings = apply(slot.settings)
      if (slot.before) slot.before.settings = apply(slot.before.settings)
    }
  }
  // Ordinary edits stay on the tape. A new scene always starts fresh,
  // even if the previous wheel gesture has not been reported yet.
  resetSpeakerTape() {
    this.audio.jog?.move({ type: 'scene' })
  }
  /** Hand the old instruments and inserts to the outgoing deck. The
   * mixer starts the fade when the new scene is ready to be heard. */
  cutTo(target: Settings) {
    this.resetSpeakerTape()
    this.audio.jump(this.settings, target)
    this.settings = target
  }
  /** Pass a ceiling for a scene from someone else, usually ownLevel. */
  applyScene(text: string, beforeReplace?: () => void, ceiling?: number) {
    const saved: unknown = JSON.parse(text)?.crossfader
    const mix = saved === undefined ? undefined : Crossfader.restore(saved)
    // Reading it moves the camera and the water already.
    const last = this.copyLast()
    const { index, settings } = restoreScene(text, this.camera, this.sim)
    // An invalid import must leave the current tour or A/B mix intact.
    // restoreScene validates the whole file before writing any live state.
    beforeReplace?.()
    this.pendingSteps = 0
    this.crossfader = mix
    this.index = index
    // The file has the blend. A mix is drawn on the land of its near deck.
    if (mix) {
      // The crossfader owns both decks and restores their relative gain.
      this.resetSpeakerTape()
      mix.display(settings)
      this.settings = mix.frame().settings
    } else this.cutTo(settings)
    this.audio.ceiling = ceiling
    this.holdVolume()
    this.audio.clearTail()
    this.prepareSwitch(this.settings, true)
    this.keepLast(last)
    if (!this.last) this.renderer?.clear()
    this.invalidate()
  }
  tool: Tool = 'Orbit'
  private readonly playback = new PlaybackSample()
  fps = 0
  ready = false
  onStats = () => {}
  onLoadingView = (_visible: boolean, _finished = false) => {}
  // Restoring a session can select several decks before startup. Wait for
  // initialize to attach the first renderer before asking for a replacement.
  private awaitingFirstFrame = false
  private loadingView: LoadingView | undefined
  private loadingFade: Animation | undefined
  private stopLoadingView(finished = false) {
    // A completed preview may still cover Program during its short reveal.
    // Cancel that reveal on another cut, a blackout or device loss.
    this.loadingFade?.cancel()
    const fade = this.loadingView?.close(finished)
    this.loadingView = undefined
    this.loadingFade = fade
    if (fade) fade.onfinish = () => {
      if (this.loadingFade === fade) this.loadingFade = undefined
    }
  }
  toggleProgramFade(now: number) {
    this.programFade.toggle(now)
    if (this.programFade.black) this.stopLoadingView()
    this.invalidate()
  }
  private showLoadingView(settings: Settings, opening: boolean) {
    const { device, canvas, camera } = this
    if (!canvas || !device || this.capture || this.scrub || this.crossfader || this.compact ||
        this.pacer.software || this.photoOpen || this.recordSize || this.recovering ||
        this.programFade.black || this.stage.liveBlackout || this.stage.blackout) return
    const view = new LoadingView()
    const started = view.start({
      canvas, device, settings, camera, edge: this.budget.limits.edge, opening,
      paused: () => this.sim.paused,
      visible: (shown, finished) => this.onLoadingView(shown, finished),
    })
    if (started) this.loadingView = view
  }
  onLoading = (_step: number, _label: string) => {}
  /** The last picture stays while the next scene gets ready, long enough to
   * look like a missed click. Called again when it ends. */
  onWait = (_waiting: boolean) => {}
  /** Someone chose a scene that the one on screen still plays on for. */
  awaitsChoice = () => false
  awaitingCamera = () => false
  beforeRender = (_elapsed: number) => {}
  /** A pause keeps the camera where it is as well. Asked before every picture. */
  holdsCamera = () => false
  needsLiveReadout = () => false
  /** A line over the picture. With a problem it is about something that failed. */
  onNotice = (_message: string, _problem?: unknown) => {}
  onCopyBlocked = (_file: File) => {}
  /** A pointer has splashed, poured, thrown or dropped something. */
  onPlay = (_play: Play, _live: Settings, _stone?: Body) => {}
  /** A drag has left the pouring nozzle somewhere else. */
  onNozzle = () => {}
  /** Someone saved or copied the frame, with the settings in it. */
  onPicture: (live: Settings) => void = () => {}
  private exporting = false
  private photoOpen = false
  photoFrame: FrozenFrame | undefined
  /** The held controls of that picture. Its settings already include them. */
  photoControls: ControlFrame | undefined
  /** Counts what replaces the picture on stage: another scene, or another place in a mix or tour. */
  private staging = 0
  private exposure: AbortController | undefined
  hdrActive = false
  private format: GPUTextureFormat = 'bgra8unorm'
  private canExtend = false
  private readonly highRange = matchMedia('(dynamic-range: high)')
  private readonly motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
  private motionPending = false
  private syncMotion = () => {
    // Keep all tiles of a frozen photo and all legs of a scored run consistent.
    this.motionPending = !!(this.photoOpen || this.exposure || this.stats.onFrame)
    if (this.motionPending) return
    const reduced = this.motionPreference.matches
    for (const stage of [this.stage, this.previewStage]) {
      if (!stage) continue
      stage.camera.reducedMotion = reduced
      if (stage.arriving) stage.arriving.camera.reducedMotion = reduced
    }
    this.invalidate()
  }
  get hdrAvailable() {
    return this.budget.limits.hdr && this.canExtend && this.highRange.matches
  }
  get hdrMessage() {
    if (!this.budget.limits.hdr) return 'HDR is disabled in Performance → Graphics.'
    if (!this.canExtend) return 'SDR output. This browser does not expose extended WebGPU tone mapping.'
    if (!this.highRange.matches) return 'SDR output. This window needs a display with HDR enabled.'
    return this.hdrActive ? 'Switch to SDR output' : 'Extend highlights on this HDR display'
  }
  private configureRange(hdr: boolean) {
    const context = this.context!,
      device = this.device!
    let enabled = false
    if (hdr && this.hdrAvailable) {
      try {
        context.configure({
          device,
          format: 'rgba16float',
          colorSpace: 'srgb',
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING,
          alphaMode: 'opaque',
          toneMapping: { mode: 'extended' },
        })
        enabled = context.getConfiguration()?.toneMapping?.mode === 'extended'
      } catch {
        enabled = false
      }
    }
    if (!enabled)
      context.configure({
        device,
        format: this.format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING,
        alphaMode: 'opaque',
      })
    this.hdrActive = enabled
    if (hdr && !enabled) {
      this.settings = carryFeedback(this.settings, { ...this.settings, hdr: false })
      this.crossfader?.display(this.settings)
      this.onNotice(this.hdrAvailable ? 'Could not configure an HDR canvas. Using SDR.' : this.hdrMessage)
    }
    this.dirty = true
    this.onStats()
  }
  onError = (_reason: string, _cause?: unknown) => {}
  /** Zero once a replacement device has completed its first picture. */
  onRecovery = (_attempt: number) => {}
  /** The canvas holds a new picture. Copy it now, before it is presented. */
  onDrawn = (_canvas: HTMLCanvasElement) => {}
  private canvas?: HTMLCanvasElement
  /** The canvas in CSS pixels, until something may have resized it. Reading it on
   * every frame makes the browser restyle the whole interface before each draw. */
  private shown?: readonly [width: number, height: number] | undefined
  private watchSize?: ResizeObserver
  private context?: GPUCanvasContext
  private device?: GPUDevice
  private maps?: GPUTexture
  recordSize: { width: number; height: number } | undefined
  private capture: FrameCapture | undefined
  private pendingSteps = 0
  private disposed = false
  private frame = 0
  private before = 0
  private lastMotion = 0
  private report = 0
  private frames = 0
  readonly governor = new ResolutionGovernor()
  private stills: SceneStills | undefined
  private readonly miniatures = new Miniatures()
  readonly canDrawPicture = () =>
    this.ready && !this.disposed && !this.photoOpen && !this.capture && !this.recordSize &&
    (this.obscured() || this.pacer.pending < this.pacer.limit)

  readonly drawPicture = (index: number, signal: AbortSignal) => {
    if (!this.device || !this.renderer || this.disposed || this.photoOpen || !presets[index]) return Promise.resolve(undefined)
    this.stills ??= new SceneStills(this.device, this.format, this.miniatures, this.budget)
    return this.stills.draw(index, signal, this.renderer)
  }
  /** For the pictures that ship with the app (`npm run pictures`). A page
   * shows what it has. These wait for every texture of the scene. */
  readonly drawFinishedPicture = async (index: number, signal: AbortSignal) => {
    this.renderer?.prefetch(this.budget.render(preset(index)), false)
    const maps = this.maps && streamedMaps(this.maps)
    await maps?.settle(signal)
    if (maps?.missing.size) throw Error('Some textures did not load. Run this again.')
    return this.drawPicture(index, signal)
  }
  /** The preview the stage is drawing. */
  private stopPreview: (() => void) | undefined
  private previewStage: Stage | undefined
  private scrub: TourScrub | undefined
  private scrubReady: ((drawn: boolean) => void) | undefined
  private restoreCurtain: (() => void) | undefined
  // Pointer events only replace the pending sample. The normal display
  // budget and GPU fence decide when a new view can actually be submitted.
  readonly scrubTour = (sample?: TourPosition, screen?: HTMLCanvasElement, wait = false) => {
    // A different sample or a cancelled gesture retires the previous fence.
    this.scrubReady?.(false)
    this.scrubReady = undefined
    if (!sample) {
      if (!this.scrub) return
      this.scrub.destroy()
      this.scrub = undefined
      this.restoreCurtain?.()
      this.restoreCurtain = undefined
      this.before = this.report = performance.now()
      this.frames = 0
      this.invalidate()
      return
    }
    if (!this.ready || !this.canvas || this.disposed || this.photoOpen || this.capture || this.exposure)
      return wait ? Promise.resolve(false) : undefined
    if (!this.scrub) {
      const { style } = this.canvas
      const { clipPath, maskImage, opacity, filter } = style
      this.restoreCurtain = () => Object.assign(style, { clipPath, maskImage, opacity, filter })
      this.scrub = new TourScrub(this.budget, this.settings, this.camera.reducedMotion, screen, this.miniatures)
      this.audio.holdFrame()
      this.fit?.suspend()
      this.stats.suspend()
    }
    this.scrub.pending = sample
    if (wait) return new Promise<boolean>(resolve => { this.scrubReady = resolve })
  }
  private previewExpiry = 0
  obscured = () => false
  private dirty = true
  private gradePreview: GradePreview | undefined
  readonly previewGrade = (preview?: GradePreview) => {
    if (this.gradePreview === preview) return
    this.gradePreview = preview
    this.invalidate()
  }
  readonly readBeamClock = () => this.renderer?.beamClock
  readonly readWasteTurn = () => this.renderer?.wasteTurn ?? 0
  readonly readSails = () => this.renderer?.sailTurns
  readonly readInk = () => this.renderer?.inkTurns
  private glass?: GlassMonitor
  readonly watchGlass: GlassFeed = (glass) => {
    this.glass = glass
    this.dirty = true
    return () => {
      if (this.glass === glass) delete this.glass
    }
  }
  private pictureReader?: PictureReader
  /** Share the color sensor's tiny readback with a connected light bar. */
  onColors?: (rgba: Uint8Array) => void
  // The optional color sampler used to compile synchronously in the first
  // picture of a sensor scene. Start it with the cut and reuse it on resume.
  private mosaic?: { device: GPUDevice; pipeline?: GPURenderPipeline }
  private preparePicture(device: GPUDevice) {
    if (this.mosaic?.device === device) return this.mosaic.pipeline
    this.mosaic = { device }
    void PictureReader.prepare(device).then(pipeline => {
      if (this.mosaic?.device === device) this.mosaic.pipeline = pipeline
    }, error => {
      if (this.mosaic?.device !== device) return
      delete this.mosaic
      this.lastPicture = performance.now() + 5000
      pictures.error('Color sampling paused. The simulation continues.', error)
    })
    return
  }
  private lastPicture = -Infinity
  private stopPicture() {
    if (!this.pictureReader) return
    this.pictureReader.destroy()
    delete this.pictureReader
    this.lastPicture = -Infinity
    this.chain.scene?.picture?.reset()
    this.chain.previewPicture?.reset()
  }
  private readPicture(device: GPUDevice, output: GPUTexture, s: Settings, now: number) {
    const sensors = this.chain.scene?.picture || this.chain.previewPicture
    if (this.sim.paused || this.capture || (!sensors && !this.onColors))
      return this.stopPicture()
    if (now - this.lastPicture < (sensors ? 80 : 300)) return
    try {
      this.capturePicture(device, output, s, now)
    } catch (error) {
      this.stopPicture()
      this.lastPicture = now + 5000
      pictures.error('Color sampling paused. The simulation continues.', error)
    }
  }
  private capturePicture(device: GPUDevice, output: GPUTexture, s: Settings, now: number) {
    const { chain, sim } = this
    const live = chain.scene?.picture, preview = chain.previewPicture
    if (this.pictureReader?.device !== device) {
      this.stopPicture()
      const pipeline = this.preparePicture(device)
      if (!pipeline) return
      this.pictureReader = new PictureReader(device, pipeline)
      this.lastPicture = -Infinity
    }
    const reader = this.pictureReader, sampled = sim.time, aspect = output.width / output.height
    if (reader.read(output, pixels => {
      if (reader !== this.pictureReader || this.device !== device || this.disposed || this.sim !== sim ||
          sim.time < sampled || sim.time - sampled > .5 || sim.paused || this.capture) return
      if (live && live === chain.scene?.picture) live.receive(pixels, s, aspect)
      if (preview && preview === chain.previewPicture) preview.receive(pixels, s, aspect)
      this.onColors?.(pixels)
    })) this.lastPicture = now
  }

  private readonly videoMonitors = new Set<VideoMonitor | LoupeMonitor | SceneMonitor | PoppyMonitor | PineMonitor | PalmMonitor | MossMonitor | DeerMonitor | RedwoodMonitor | TreeMonitor | MoonfallMonitor | FaceMonitor | ShroomMonitor | TankMonitor | MudMonitor | OutfallMonitor>()
  private recordingFeed: VideoRecorderFeed | undefined
  recordPicture(canvas: HTMLCanvasElement) {
    const feed = new VideoRecorderFeed(canvas.width, canvas.height)
    this.recordingFeed = feed
    return {
      canvas: feed.canvas,
      close: () => {
        if (this.recordingFeed === feed) this.recordingFeed = undefined
        feed.close()
      },
    }
  }
  readonly watchVideo: VideoFeed = (canvas, view) => {
    // A folded studio window keeps its controls connected. Only borrow
    // a presentation texture while its monitor is actually on screen.
    const scene = view && !('view' in view) ? view : undefined
    const monitor = !view ? new VideoMonitor(canvas, 'wide', canvas.hasAttribute('data-preview-bus')) : 'view' in view ? new LoupeMonitor(canvas, view) : 'moonfall' in view ? new MoonfallMonitor(canvas, view)
      : 'cut' in view ? new SceneMonitor(canvas, view) : 'face' in view ? view.open(canvas) : 'shrooms' in view ? new ShroomMonitor(canvas, view) : 'tank' in view ? new TankMonitor(canvas, view) : 'mud' in view ? view.open(canvas) : 'outfall' in view ? view.open(canvas)
      : 'pines' in view ? new PineMonitor(canvas, view)
      : 'palms' in view ? new PalmMonitor(canvas, view) : 'moss' in view ? new MossMonitor(canvas, view)
      : 'herd' in view ? new DeerMonitor(canvas, view) : 'redwood' in view ? new RedwoodMonitor(canvas, view) : 'tree' in view ? new TreeMonitor(canvas, view) : new PoppyMonitor(canvas, view)
    let visible = false
    let attached = true
    const sync = () => {
      if (attached && visible && !document.hidden && canvas.isConnected && !this.disposed) {
        this.videoMonitors.add(monitor)
        this.dirty = true
        if (scene) scene.refresh = () => { this.dirty = true }
      } else {
        if (attached && !this.disposed && monitor instanceof LoupeMonitor) monitor.suspend()
        else monitor.close(attached && !this.disposed)
        this.videoMonitors.delete(monitor)
        if (scene) delete scene.refresh
      }
    }
    const unwatch = watchMeter(canvas, showing => {
      if (visible === showing) return
      visible = showing
      sync()
    })
    document.addEventListener('visibilitychange', sync)
    return () => {
      attached = false
      unwatch()
      document.removeEventListener('visibilitychange', sync)
      visible = false
      sync()
    }
  }
  private skyMonitor?: SkyMonitor
  readonly watchSky: SkyFeed = (screen) => {
    this.skyMonitor = screen
    if (!this.disposed && !this.photoOpen) this.renderer?.paintSky(screen, this.camera, true)
    return () => {
      if (this.skyMonitor === screen) delete this.skyMonitor
    }
  }
  private poolMonitor?: PoolMonitor
  readonly watchPool: PoolFeed = (screen) => {
    const repaint = () => {
      if (!this.disposed && !this.photoOpen) this.renderer?.paintPool(screen, true)
    }
    this.poolMonitor = screen
    // A blend or an A/B mix puts another simulation on screen. Ask each time.
    const { stage } = this
    screen.scene = {
      get time() { return stage.sim.time },
      get rings() { return stage.sim.rings },
      wet: (x, z) => (stage.sim.terrain?.at(x, z) ?? -1) < 0,
      repaint,
    }
    repaint()
    return () => {
      if (this.poolMonitor === screen) delete this.poolMonitor
    }
  }
  // A paused camera can settle between monitor samples. Only an attached
  // display that missed the final pose needs one last presentation texture.
  private get monitorBehind() {
    if (this.glass?.deferred) return true
    for (const monitor of this.videoMonitors)
      if (!(monitor instanceof LoupeMonitor) && monitor.deferred) return true
    return false
  }
  prepareBuildings() {
    if (this.ready && !this.disposed) this.renderer?.prepareBuildings(this.budget.render(this.live))
  }
  prepareFlood() {
    if (this.ready && !this.disposed) void this.renderer?.prepareFlood(this.budget.render(this.live))
  }
  private get canPrepareEdit() {
    return this.ready && !this.disposed && !this.photoOpen && !this.capture && !this.recordSize
  }
  prepareZones(key: string) {
    if (!this.canPrepareEdit) return
    this.renderer?.prepareZones(this.budget.render(this.live), key)
    // The other deck of a mix takes the zones too, on stone of its own.
    const { arriving, arrivingSettings } = this.stage
    if (arrivingSettings) arriving?.renderer?.prepareZones(this.budget.render(arrivingSettings), key)
  }
  prepareRocks() {
    if (!this.canPrepareEdit) return
    this.renderer?.prepareRocks(this.budget.render(this.live))
  }
  /** The first sphere can add a reflection probe. Compile its passes while the
   * controls open, without placing a sphere or allocating the probe. */
  prepareSpheres() {
    if (!this.canPrepareEdit) return
    const live = this.glance
    if (live.orbCount >= 0.5) return
    const preview = draftFrame(live)
    preview.orbCount = 1
    void this.renderer?.compileScene(this.budget.render(preview))
  }
  prepareSurges(patch: Partial<Settings>) {
    if (!this.canPrepareEdit) return
    this.renderer?.prepareSurges(this.budget.render(this.live), patch)
  }
  prepareFire() {
    if (!this.canPrepareEdit) return
    void this.renderer?.prepareFire(this.budget.render(this.live))
  }
  readonly readColorScope: ScopeReader = async (picture = false) => {
    if (this.disposed || this.photoOpen || this.capture || this.gradePreview || this.obscured()) return
    const renderer = this.renderer
    const index = this.index
    const reading = await renderer?.readColorScope(picture)
    if (!this.disposed && renderer === this.renderer && index === this.index) return reading
  }
  private probePoint: ProbeRequest | undefined
  private probeEpoch = 0
  get probe() {
    return this.probePoint
  }
  set probe(point: ProbeRequest | undefined) {
    if (!point) this.resetProbe(false)
    this.probePoint = point
  }
  private resetProbe(cut = true) {
    // A queued read can finish long after a cut, even on the same renderer.
    this.probeEpoch++
    this.sampledPoint = undefined
    this.lastSample = -Infinity
    if (cut) {
      const p = this.probePoint
      if (p?.commit || p?.from) this.probePoint = { x: p.x, y: p.y }
      this.onProbeReset('scene')
    }
  }
  onReading = (_r: Reading) => {}
  onProbeReset = (_reason: 'scene' | 'unavailable') => {}
  private sampledPoint: ProbeRequest | undefined
  private pendingProbe = false
  private lastSample = -Infinity

  private async acceptReading(sample: Promise<Reading>, point: ProbeRequest) {
    const epoch = this.probeEpoch, index = this.index, renderer = this.renderer
    const current = () => !this.disposed && this.probeEpoch === epoch && renderer === this.renderer &&
      index === this.index && this.probe && !!point.from === !!this.probe.from &&
      (!(this.probe.commit || point.commit) || point === this.probe)
    this.pendingProbe = true
    try {
      const reading = await sample
      if (current()) this.onReading(reading)
    } catch (error) {
      if (current()) {
        this.probe = undefined
        this.onProbeReset('unavailable')
        this.onNotice('Probe unavailable on this device', error)
      }
    } finally {
      if (renderer === this.renderer) this.pendingProbe = false
    }
  }
  pacer = new FramePacer()
  adapterLabel = 'WebGPU'
  private sampleGpu = this.pacer.measure.bind(this.pacer)
  private get pointerTool() {
    return this.tool === 'Drop' && this.glance.ball === 'Stick' ? 'Stick' : this.tool
  }
  private drag?: { x: number; y: number; action: Tool | 'Stick' | 'pan'; point: Vector3; lens:boolean }
  private pointers = new Map<number, Vector3>()
  private pinch = 0
  private handheld = false
  private readonly compact = appleMobile()
  private opening?: MobileStart | undefined
  private failed = false
  private readonly graphics = new GraphicsWatch()
  private generation = 0
  private retryTimer = 0
  private retryAfter = 0
  get recovering() {
    return this.generation > 0 && !this.ready && !this.disposed && !this.failed
  }

  async start(canvas: HTMLCanvasElement) {
    try {
      this.canvas = canvas
      this.watchSize ??= new ResizeObserver(() => { this.shown = undefined })
      this.watchSize.observe(canvas)
      if (this.compact) this.opening = mobileStart()
      const recover = this.opening?.begin()
      const saved = loadLimits()
      this.geometry.configure(loadGeometry())
      this.budget.halfReflections = loadHalfReflections()
      this.budget.rays.load()
      this.handheld = handheldScreen()
      const lite = recover ? 'ultra' : new URL(location.href).searchParams.get('lite')
      this.liteStart = lite !== null
      if (this.liteStart) this.budgetFor(laptopStart(saved ?? unrestricted, lite))
      else if (saved) this.budgetFor(saved)
      this.syncMotion()
      this.motionPreference.addEventListener('change', this.syncMotion)
      await this.initialize(canvas, 0, !this.liteStart && !saved)
    } catch (error) {
      if (!this.generation) this.fail(error instanceof Error ? error.message : String(error), error)
    }
  }

  private async initialize(canvas: HTMLCanvasElement, generation: number, autoFit = false) {
    // A slow request, upload or compilation can finish after another attempt
    // has already put a new device on this same canvas.
    const current = () => generation === this.generation && !this.disposed && !this.failed
    const progress = (step: number, label: string) => {
      if (!current()) return
      if (!generation) return this.onLoading(step, label)
      // Let slow devices progress through startup. Bound each step, including
      // a requestDevice or first submission that never settles.
      clearTimeout(this.retryTimer)
      this.retryTimer = window.setTimeout(() => {
        if (current() && !this.ready) this.interrupt('The graphics restart timed out. ' + label)
      }, this.pacer.software ? 180_000 : 30_000)
    }
    this.pacer.compact = this.compact
    progress(2, 'Starting graphics')
    // Before we have a device, neither its lost promise nor the frame clock
    // can detect a stall. Keep slow downloads and shaders outside this limit.
    const request = takeGraphics()
    const graphics = generation ? await request : await Promise.race([
      request,
      new Promise<void>(expire => {
        this.retryTimer = window.setTimeout(() => { if (current() && !this.ready) expire() }, 30_000)
      }),
    ])
    if (!graphics) {
      // A WebGPU request cannot be cancelled. Retire any late answer.
      void request.then(({ device }) => device.destroy(), () => {})
      throw new Error('WebGPU did not respond. Close other graphics tabs and try again.')
    }
    const { adapter, device } = graphics
    if (!current()) return device.destroy()
    if (!generation) clearTimeout(this.retryTimer)
    const context = canvas.getContext('webgpu')
    if (!context) {
      device.destroy()
      throw new Error('This browser could not initialize a WebGPU canvas.')
    }
    this.stats.gpuAvailable = device.features.has('timestamp-query')
    this.context = context
    this.device = device
    void device.lost.then(({ message }) => {
      if (current()) {
        report('device_lost', performance.now())
        this.interrupt('Graphics device lost.' + (message ? ' ' + message : ''))
      }
    })
    device.addEventListener('uncapturederror', (event) => {
      if (current()) this.interrupt(event.error.message, event.error)
    })
    this.format = navigator.gpu.getPreferredCanvasFormat()
    const format = this.format
    context.configure({
      device,
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING,
      alphaMode: 'opaque',
    })
    this.canExtend = !!context.getConfiguration?.()?.toneMapping
    const info = adapter.info
    const label = info?.description || [info?.vendor, info?.architecture].filter(Boolean).join(' ')
    this.pacer.software = softwareAdapter(adapter)
    this.adapterLabel = [this.pacer.software ? 'Software adapter' : 'WebGPU', label]
      .filter(Boolean)
      .join(' · ')
    if (autoFit || (this.fit && this.fit.software !== this.pacer.software)) {
      this.fit = new AutoFit(this.pacer.software, readFitHint(), this.handheld, label, this.compact)
      this.budgetFor(this.fit.limits)
    }
    progress(3, 'Loading terrain and textures')
    // Count both parallel jobs in completion order, including cache hits.
    // A software adapter can never leave the two lightest tiers. Don't
    // allocate the full desktop atlas before we even draw its first frame.
    // Transient Auto fit measurements on hardware never cap the atlas.
    const textureSize = this.compact ? 512 : materialSide(this.handheld, this.budget.limits, this.fit?.software === false)
    let first = true
    const waitingFor = (label: string) => {
      if (first) progress(4, label)
      first = false
    }
    // A phone or tablet keeps one step after another, to stay within its memory.
    const early = generation || this.pacer.software || this.handheld ? undefined : await takePipelines()
    if (!current()) return
    const openingSelection = this.settings
    const initial = this.budget.render(openingSelection)
    this.showLoadingView(initial, true)
    const overlap = this.pacer.software || this.handheld ? undefined : Renderer.overlap(device, format, early, initial)
    const [maps, opening, createRenderer] = await Promise.all([
      loadRock(device, () => { if (current()) this.invalidate() }, textureSize).then((atlas) => {
        if (current()) {
          this.maps = atlas
          const options = this.geometry.options
          if (options.enabled) streamedMaps(atlas)?.surface(options.cinematic)
        }
        else {
          streamedMaps(atlas)?.stop()
          atlas.destroy()
        }
        waitingFor('Loading terrain')
        return atlas
      }),
      loadScans().then(() => {
        waitingFor('Loading textures')
        return { ready: current() ? landscapes.opening(this.budget.render(this.settings)) : undefined }
      }),
      // Software adapters serialize pipeline compilation and texture uploads.
      // Put the initial atlas first so its copies cannot block on compilation.
      this.pacer.software || this.compact || overlap ? undefined : Renderer.prepare(device, format, false, initial),
    ])
    if (!current()) return
    progress(5, 'Building the landscape')
    await opening.ready
    if (!current()) return
    if (early && this.loadingView && landscapes.terrain(initial)) {
      await this.loadingView.lead(early.shared)
      if (!current()) return
    }
    // On iOS, finish the atlas upload before compiling one pipeline at a
    // time. Do not overlap ten Metal compilations and the terrain build.
    let create = overlap ?? createRenderer
    if (this.compact) {
      await device.queue.onSubmittedWorkDone()
      if (!current()) return
      progress(5, 'Preparing shaders')
      create = await Renderer.prepare(device, format, true, initial)
      if (!current()) return
    }
    create ??= Renderer.begin(device, format, initial)
    const renderer = await create(maps, this.budget.render(this.settings))
    if (!current()) return renderer.destroy()
    this.stage.attach(renderer)
    this.awaitingFirstFrame = true
    landscapes.shaders = (s) => this.renderer?.prepareLand(this.budget.render(s))
    // The plain passes are there. A land with its own would compile them in its first frame.
    await landscapes.shaders(this.settings)
    if (!current()) return
    // The user can select a different water material while create() is
    // compiling the original one. Give that selection the normal async cut
    // path before the first draw, without restarting the visible preview.
    this.waitingForScene = openingSelection !== this.settings && !this.compact && !this.pacer.software
      ? this.sceneWait(renderer, this.settings, true)
      : this.otherDeck()
    progress(6, 'Rendering the first frame')
    this.invalidate()
    this.before = this.report = performance.now()
    this.frame = requestAnimationFrame(this.animate)
    if (generation) this.advance(this.before)
  }
  private previewPacer = new PreviewPacer()
  /** A single search result can be opened with Enter without ever hovering
   * its card. Prepare the same full-size cut as a sustained hover. */
  readonly preparePick = (index: number) => {
    if (!this.ready || this.disposed || this.recovering || !this.renderer || !this.obscured() ||
        this.handheld || this.compact || this.pacer.software || index === this.index || !presets[index]) return
    const next = preset(index, this.settings)
    landscapes.prefetch(next)
    if (this.device && (sceneMask(next) & pictureMask)) this.preparePicture(this.device)
    void this.renderer.prefetch(this.budget.render(next), 'cut')
    return next
  }
  // Only the material atlas and compiled pipelines are shared. Time, camera,
  // wave buffers and render targets belong to this single hovered scene.
  readonly preview = (
    canvas: HTMLCanvasElement,
    index: number,
    slides?: () => SlideOptions,
    targetIndex?: number,
    opening?: Settings,
  ) => {
    const device = this.device,
      context = canvas.getContext('webgpu')
    if (!context || !device || !this.renderer || this.recovering) return () => {}
    this.stopPreview?.()
    const track = new SlideTrack()
    let options = slides?.()
    let current = index
    const source = opening ?? (targetIndex === undefined ? preset(index) : this.settings)
    let base: Settings = { ...source, quality: 'Low' }
    // Only a plain preset has public pixels. A morph can contain edits.
    const publicOpening = !opening && !slides && targetIndex === undefined
    context.configure({
      device,
      format: this.format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | (publicOpening ? GPUTextureUsage.COPY_SRC : 0),
      alphaMode: 'opaque',
    })
    if (publicOpening) this.stills ??= new SceneStills(device, this.format, this.miniatures, this.budget)
    const offer = publicOpening ? this.stills?.watch(index) : undefined
    clearTimeout(this.previewExpiry)
    this.previewStage ??= new Stage(this.budget)
    const stage = this.previewStage
    stage.sim.clear()
    stage.renderer?.clear()
    const controller = new AbortController()
    const { signal } = controller
    const shots = new Map<string, LandscapeData>()
    let partnerReady = false
    const stationary = new Set<string>()
    stage.camera.frame(base)
    stage.camera.reducedMotion = this.camera.reducedMotion
    stage.camera.arrival = 6
    stage.sim.time = stage.sim.signalTime = stillTime(base, publicOpening ? presets[index]?.previewAt : undefined)
    const thumbnail = canvas.hasAttribute('data-tile')
    // The library holds the main picture still during a live preview. Use
    // that time to prepare the full-size passes that a Low preview skips.
    // Only the inspected card gets them, never the grid of rolling tiles.
    let destination: Settings | undefined
    if (!thumbnail) {
      if (publicOpening) destination = this.preparePick(index)
      if (!destination) landscapes.prefetch(opening ?? preset(targetIndex ?? index, this.settings))
    }
    const pace = this.previewPacer
    pace.software = this.pacer.software
    pace.compact = this.compact
    let warmup = 1
    let frame = 0,
      before = performance.now()
    const draw = (now: number) => {
      if (this.disposed || signal.aborted) return
      const elapsed = (now - before) / 1000
      // A refresh can come slightly early. Allow what DeviceBudget allows.
      if (
        !pace.allow(now) ||
        (!warmup && elapsed + 0.00035 < 1 / Math.min(thumbnail ? 20 : 65, this.budget.limits.fps || Infinity))
      ) {
        frame = requestAnimationFrame(draw)
        return
      }
      before = now
      // The last rock strike is known only after the full mesh arrives.
      if (destination && landscapes.terrain(destination)) {
        void landscapes.shaders(destination)
        destination = undefined
      }
      if (slides && partnerReady) {
        // Reuse the running renderer and its wave grid as the pointer moves between effects.
        const selected = slides()
        if (options !== selected) {
          options = selected
          track.reset()
          stage.cancel()
          present(canvas)
          base = { ...(current === index ? source : preset(current)), quality: 'Low' }
        }
        const frame = track.advance(
          Math.min(0.2, elapsed),
          current,
          base,
          selected,
          current === index ? (targetIndex ?? index + 1) : index,
          current !== index && targetIndex !== undefined ? { ...source, quality: 'Low' } : undefined,
        )
        if (frame) {
          base = frame.settings
          current = frame.index
          stage.transition(frame, stage.arriving ? undefined : shots.get(fieldKey(frame.target)))
          present(canvas, frame)
        }
      }
      const { camera, sim } = stage
      const s = liveSettings(base, sim)
      const dt = warmup ? 1 / 60 : Math.min(elapsed, 0.08)
      stage.renderer!.syncTerrain(s, sim, slides ? shots.get(fieldKey(s)) : undefined)
      if (warmup && publicOpening) warmSkipPreview(sim, s)
      const steps = advanceLive(sim, dt, base, s)
      camera.advance(dt, s, stationary)
      camera.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
      const output = context.getCurrentTexture()
      stage.draw(output, s, steps, dt, 0)
      if (warmup) offer?.(stage.renderer!.deer?.arriving ? undefined : output)
      const id = pace.submit(now)
      warmup = 0
      const time = sim.time.toFixed(3)
      void device.queue.onSubmittedWorkDone().then(() => {
        pace.complete(id, performance.now())
        if (this.disposed || signal.aborted) return
        canvas.dataset.time = time
        if (pace.software) frame = requestAnimationFrame(draw)
      }, () => {
        pace.complete(id, performance.now())
        if (!signal.aborted) stop()
      })
      if (!pace.software) frame = requestAnimationFrame(draw)
    }
    const start = async () => {
      const settings = liveSettings(base, stage.sim)
      const prepared =
        !slides && stage.renderer?.matches(settings)
          ? undefined
          : await this.miniatures.build(settings, signal)
      if (this.disposed || signal.aborted) return
      if (!stage.renderer) stage.attach(this.renderer!.preview(this.format, settings, prepared))
      else stage.renderer.syncTerrain(settings, stage.sim, prepared)
      if (publicOpening) {
        await Promise.all([landscapes.shaders(settings), stage.renderer?.prefetch(settings, 'cut')])
      } else {
        await landscapes.shaders(settings)
        await stage.renderer?.compileScene(settings)
      }
      if (this.disposed || signal.aborted) return
      before = performance.now()
      // A returning scene can already be resident. Submit its opening as
      // soon as the worker or cache is ready, then follow the display clock.
      if (publicOpening && !document.hidden) draw(before)
      else frame = requestAnimationFrame(draw)
      // A slide preview alternates these same two shots. Let the first play
      // while the worker builds the second, then reuse both on every lap.
      if (slides) {
        if (prepared) shots.set(fieldKey(settings), prepared)
        const other = preset(targetIndex ?? (index + 1) % presets.length, base)
        const partner = await this.miniatures.build(other, signal)
        await landscapes.shaders(other)
        if (this.disposed || signal.aborted) return
        if (partner) shots.set(fieldKey(other), partner)
        partnerReady = true
      }
    }
    const stop = () => {
      if (signal.aborted) return
      controller.abort()
      offer?.()
      cancelAnimationFrame(frame)
      if (slides) present(canvas)
      context.unconfigure()
      this.stopPreview = undefined
      stage.cancel()
      this.previewExpiry = window.setTimeout(() => {
        stage.destroy()
        this.previewStage = undefined
      }, 1600)
    }
    this.stopPreview = stop
    pace.open(signal, () => void start().catch(error => {
      if (signal.aborted) return
      pictures.warn('The scene preview stopped', error)
      stop()
    }))
    return stop
  }
  /** Stop work that belongs to this device. Keep the CPU landscape cache,
   * camera, both sides of a mix, the audio graph and the broadcast alive. */
  private releaseGraphics() {
    this.awaitingFirstFrame = false
    delete this.mosaic
    this.sceneLoad = undefined
    this.stopLoadingView()
    this.stopPreview?.()
    clearTimeout(this.previewExpiry)
    this.scrubTour()
    this.previewStage?.destroy()
    this.previewStage = undefined
    this.stills?.dispose()
    this.stills = undefined
    this.spatial?.destroy()
    delete this.spatial
    this.glass?.close()
    this.skyMonitor?.close()
    this.poolMonitor?.close()
    this.recordingFeed?.close()
    for (const monitor of this.videoMonitors) monitor.close()
    if (this.maps) {
      streamedMaps(this.maps)?.stop()
      this.maps.destroy()
      delete this.maps
    }
    this.stage.releaseGraphics()
    this.device?.destroy()
    delete this.device
    this.hdrActive = false
  }
  private stopFrame(reason: string) {
    this.stopPicture()
    clearTimeout(this.retryTimer)
    this.reportWait(false)
    this.opening?.mark()
    this.exposure?.abort(new Error(reason))
    this.capture?.cancel(reason)
    this.capture = undefined
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }
  private interrupt(reason: string, cause?: unknown) {
    if (this.failed || this.disposed) return
    if (typeof GPUOutOfMemoryError !== 'undefined' && cause instanceof GPUOutOfMemoryError) report('gpu_memory', performance.now())
    const canvas = this.canvas, attempt = this.graphics.retry()
    if (!attempt || !canvas) return this.fail(reason, cause)
    // Chrome may take several seconds to restart its GPU process. A quick
    // rejection must not spend both attempts before it is back.
    if (attempt === 1) this.retryAfter = performance.now() + 5000
    // Retire callbacks before destroying the device. Several fences and the
    // lost promise can all report the same failure, in any order.
    const generation = ++this.generation
    this.ready = false
    this.stopFrame(reason)
    pictures.warn('Restarting graphics', [reason, this.adapterLabel, 'Attempt ' + attempt].join('\n'))
    this.onRecovery(attempt)
    this.releaseGraphics()
    this.pacer = new FramePacer()
    this.sampleGpu = this.pacer.measure.bind(this.pacer)
    this.previewPacer = new PreviewPacer()
    this.drawn = this.last = this.following = this.waitingForScene = undefined
    this.ahead = this.guessing = undefined
    this.lastPrefetch = ''
    this.frames = 0
    this.fit?.suspend()
    this.stats.suspend()
    this.budget.resetClock()
    this.pendingProbe = false
    this.resetProbe()
    // Do not write a lower profile over the user's choice.
    if (attempt > 1 || (typeof GPUOutOfMemoryError !== 'undefined' && cause instanceof GPUOutOfMemoryError)) {
      this.liteStart = true
      this.fit = undefined
      this.budgetFor(laptopStart(this.budget.limits, 'ultra'))
    }
    this.retryTimer = window.setTimeout(() => {
      void this.initialize(canvas, generation).catch(error => {
        if (generation === this.generation) this.interrupt(error instanceof Error ? error.message : String(error), error)
      })
    }, attempt === 1 ? 250 : Math.max(1500, this.retryAfter - performance.now()))
  }
  private fail(reason: string, cause?: unknown) {
    // A single device loss can reject the frame fence and several pipelines.
    // Keep the first useful error and prevent a late ready event hiding it.
    if (this.failed || this.disposed) return
    this.failed = true
    this.stopFrame(reason)
    if (!this.ready || this.generation) this.releaseGraphics()
    this.ready = false
    this.onError(reason || 'The browser stopped the WebGPU device.', cause)
  }
  dispose() {
    this.motionPreference.removeEventListener('change', this.syncMotion)
    this.cancelPhoto()
    this.capture?.cancel()
    this.capture = undefined
    this.disposed = true
    this.watchSize?.disconnect()
    clearTimeout(this.retryTimer)
    cancelAnimationFrame(this.frame)
    this.stopPicture()
    this.releaseGraphics()
    delete this.glass
    this.videoMonitors.clear()
    this.miniatures.dispose()
    this.stage.cancel()
    landscapes.dispose()
    this.chain.disconnect()
    this.audio.close()
  }
  prepareSwitch(settings: Settings, cut = false, selection?: Selection) {
    if (cut) {
      this.staging++
      this.retireTool()
    }
    this.sceneLoad = selection && this.ready ? {
      ...selection, scene: presets[this.index]?.name ?? 'Custom', terrain: 'requested',
    } : undefined
    // Full only has no preview, but the first attached renderer still needs
    // to prepare a replacement selection before drawing its first frame.
    const retarget = cut && !this.ready && (!!this.loadingView || (this.awaitingFirstFrame && !this.compact && !this.pacer.software))
    this.stopLoadingView()
    this.exposure?.abort(new Error('The scene changed during the exposure.'))
    this.resetProbe()
    const renderer = this.renderer
    // While a wait only starts over, the last scene plays on and still has to
    // hear of a pause and the volume.
    if (!this.waitingForScene) this.tended = undefined
    this.waitingForScene = undefined
    // What was being dragged comes as a whole too, and nothing on the way there.
    if (this.following) this.following = { edited: this.following.edited, shown: this.following.shown, cut: true }
    if (!renderer || (!this.ready && !retarget)) {
      // Next and the gallery already work while the first renderer warms.
      // Share its scan download and keep only the most recent selection.
      if (retarget) {
        const next = this.budget.render(settings)
        this.showLoadingView(next, true)
        const view = this.loadingView
        if (view) void loadScans().then(() => {
          if (this.loadingView === view) landscapes.prefetch(next, true)
        }, () => {}) // initialize reports download failures
      }
      return
    }
    // Decode alongside the landscape. Sound never holds the first frame.
    if (cut) this.audio.prepareField(settings)
    this.waitingForScene = this.sceneWait(renderer, settings, cut)
    if (this.waitingForScene && cut && this.stage.single) this.showLoadingView(settings, retarget)
  }
  private sceneWait(renderer: Renderer, settings: Settings, cut: boolean) {
    if (cut && this.device && (sceneMask(settings) & pictureMask)) this.preparePicture(this.device)
    const resident = renderer.matches(settings)
    const load = this.sceneLoad
    if (load) {
      load.terrain = resident ? 'resident' : landscapes.terrain(settings) ? 'cached' : 'requested'
      if (load.terrain !== 'requested') load.terrainReadyMs = 0
    }
    const landscape = resident ? undefined : landscapes.request(settings)
    // Drawing a new effect compiles it on the thread that presents the page,
    // and everything stops. Compile it in the background and keep the last
    // picture until then. A phone's immediate cut still compiles as it draws.
    const compile = !!landscape || !landscapes.compact
    const effects = renderer.prefetch(this.budget.render(settings), cut && compile ? 'cut' : compile)
    if (load && !effects) load.effectsReadyMs = 0
    let compiling = !!effects
    const compiled = () => {
      compiling = false
      if (load) load.effectsReadyMs = Math.round(performance.now() - load.start)
    }
    void effects?.then(compiled, compiled)
    const other = this.otherDeck()
    if (landscape || effects || other?.()) return () => {
      if (load && load.terrainReadyMs === undefined && landscapes.terrain(settings))
        load.terrainReadyMs = Math.round(performance.now() - load.start)
      return !!landscape?.() || !!other?.() || compiling
    }
  }
  /** Whether a mix still waits for the deck behind the near one. The worker
   * builds one land at a time, so ask only once the near one is there. */
  private otherDeck() {
    const { crossfader: mix } = this
    if (!mix) return
    const far = opposite(mix.side)
    if (!mix.shows(far)) return
    let asked = false, waiting: (() => boolean) | undefined
    return () => {
      if (!asked) waiting = landscapes.requestBeside(mix.shown(far).settings, mix.active.settings)
      asked = true
      return !!waiting?.()
    }
  }
  finishDrag(key: Parameter) {
    this.rock.release(this.settings, key)
  }
  /** After an edit, show each new landscape as soon as the worker has built
   * it. Until then the frame keeps the last settings that have one, so the
   * water always runs over its own rock. */
  follow(before: Settings) {
    if (!this.ready || !this.renderer) return
    // The picture still waits for a scene, so it waits for this edit of it too.
    if (this.waitingForScene) return this.prepareSwitch(this.settings)
    this.rock.edit(this.settings)
    if (this.following) this.following.edited = this.settings
    else if (!this.renderer.matches(this.settings)) this.following = { edited: this.settings, shown: before }
  }
  /** A scene has come with a cut, and an edit that is still in the hand goes along.
   * Ground on its way for the scene before is not for this one. */
  arrive(authored: Settings) {
    this.following = undefined
    this.follow(authored)
  }
  /** Take settings that only look or sound different. Ground that is still being built goes on for them. */
  restyle(settings: Settings) {
    if (this.following?.edited === this.settings) this.following.edited = settings
    this.settings = settings
  }
  /** A morph stops between two scenes, and the blend is a scene of its own from
   * now on. A lake cliff is cut anew for its falls, by the worker. Until then
   * the frame keeps the land that the blend stood on. */
  settle() {
    const { settings } = this, shown = copySettings(settings)
    keepBlend(settings)
    if (this.renderer && this.following?.edited !== settings && !this.renderer.matches(settings)) this.following = { edited: settings, shown }
    return settings
  }
  /** Show another frame of the mix. While the worker builds land for its near
   * side, the picture goes on waiting for that. The far side has land of its own. */
  fade(frame: SlideFrame, replace?: 'active' | 'other') {
    const { renderer, following } = this
    if (this.drag && (replace === 'active' || this.stage.crosses(frame.incoming))) this.retireTool()
    this.staging++
    this.index = frame.index
    this.settings = frame.settings
    this.stage.scrub(frame, replace)
    if (following && !replace && this.renderer === renderer) following.edited = frame.settings
  }
  /** Where the fader stays for now: at its end until the other deck can be
   * shown, or on its side of the middle until the near one has its new land. */
  holdsFader({ incoming }: SlideFrame) {
    const { stage, following } = this
    return stage.waitsAt ?? (following && stage.crosses(incoming) ? stage.progress : undefined)
  }
  private following: Following | undefined
  /** The settings to draw now. The newest edit is built next, not every step. */
  private settingsToDraw() {
    const { settings, following } = this, renderer = this.renderer!
    renderer.keepsLand = false
    // A picture carries the newest settings, so it has to show them.
    if (following?.edited === settings && !this.capture && this.awaitsLand(following, renderer)) return this.meanwhile(following)
    this.following = undefined
    if (following) {
      this.dirty = true
      this.stage.replan(settings)
    }
    return this.capture ? settings : this.withRock(settings)
  }
  /** Take the edited land one step further: the worker builds it, then the
   * graphics card gets it piece by piece, while the worker builds the next.
   * Whether the picture still has to wait for the newest one. */
  private awaitsLand(following: Following, renderer: Renderer): boolean {
    const { edited } = following
    if (renderer.matches(edited)) return false
    if (following.asked && !following.coming && !following.waiting?.()) {
      const there = landscapes.has(following.asked), newest = sameLand(following.asked, edited)
      // Another scene can take its place in the line, so it is asked for twice.
      // Without a worker the page has to build it.
      if (!there && newest && following.missed) return false
      following.missed = !there && newest
      if (there) following.coming = following.asked
      following.asked = undefined
    }
    let landed = false
    if (following.coming && (following.cut || renderer.bring(following.coming))) {
      following.shown = following.coming
      following.coming = undefined
      if (sameLand(following.shown, edited)) return false
      landed = this.dirty = true
    }
    if (following.asked || (following.coming && sameLand(following.coming, edited))) return true
    following.asked = edited
    following.waiting = landscapes.request(edited)
    // What is there already can come at once. Only one land comes in a frame.
    return landed || !!following.coming || !!following.waiting || this.awaitsLand(following, renderer)
  }
  /** While the worker builds: the old scene, or the new one if only its slide needs other land. */
  private meanwhile(following: Following) {
    const { settings } = this, { audioLevel } = settings, { shown } = following, renderer = this.renderer!
    renderer.keepsLand = renderer.carries(settings)
    if (renderer.keepsLand) return this.withRock(settings)
    // The volume has nothing to do with the ground, so it never waits for that.
    if (shown.audioLevel !== audioLevel) following.shown = carryFeedback(shown, Object.assign(copySettings(shown), { audioLevel }))
    return following.shown
  }
  /** An LFO can move loose stones too, as where it stops a river. Their land
   * comes the same way as an edited one. */
  private keepLand(live: Settings) {
    const renderer = this.renderer!
    if (this.capture || renderer.matches(live) || (!live.octopus?.mix && !live.px24?.on && !this.controlFrame.active && !Object.keys(live.routes).length) || !renderer.carries(live)) return
    if (this.following || landscapes.request(live) || (landscapes.has(live) && !renderer.bring(live))) renderer.keepsLand = true
    // It may have taken the place of the next scene of a tour.
    else this.stage.replan(live)
  }
  private withRock(settings: Settings) {
    const held = this.rock.view(settings) !== settings, drawn = this.rock.next(settings, performance.now() / 1000)
    // A paused scene draws until the last rock stands, and the windows hear of it.
    if (drawn !== settings) this.dirty = true
    else if (held) this.onStats()
    return drawn
  }
  private sceneLoad: SceneLoad | undefined
  clear(framing = this.settings, selection?: Selection) {
    this.pendingSteps = 0
    // The new scene may play in the same voices. No echo of the old one stays.
    this.audio.clearTail()
    this.stage.cancel()
    this.prepareSwitch(this.settings, true, selection)
    this.keepLast(this.waitingForScene && this.copyLast())
    this.sim.clear()
    // Its waves go on as well. They are gone once the next scene comes.
    if (!this.last) this.renderer?.clear()
    this.camera.frame(framing)
    this.invalidate()
  }
  invalidate() {
    this.dirty = true
    this.shown = undefined
  }
  // Hold the display clock as well as the simulation. The frozen frame may
  // be in mid-transition, at a live sidechain peak or during an orbit.
  beginPhoto() {
    if (!this.ready || !this.canvas || !this.device || this.disposed || this.waitingForScene || this.following || this.stage.waitingForPartner)
      return 'Wait for the scene to finish loading.'
    if (this.exporting || this.recordSize || this.photoOpen || this.exposure) return 'A capture is already in progress.'
    // The dialog releases held controls. Keep the picture as it was when
    // the shutter opened, across every tile and retry, without editing JSON.
    const { staging } = this, settings = copySettings(this.live)
    // The camera, bodies and clocks as a file would keep them. An edit to
    // the settings since then does not reach the held picture.
    const stage = () => sceneJSON(settings, this.camera, this.sim, 0)
    const held = stage()
    this.photoFrame = {
      settings,
      shown: this.shown ?? [this.canvas.clientWidth, this.canvas.clientHeight],
      json: this.json(),
      current: () => staging === this.staging && stage() === held,
    }
    this.photoControls = this.controlFrame.active ? this.controlFrame.snapshot() : undefined
    this.photoOpen = true
    this.keys.clear()
    this.fit?.suspend()
    this.audio.holdFrame()
    return undefined
  }
  endPhoto() {
    this.cancelPhoto()
    this.photoOpen = false
    this.photoFrame = this.photoControls = undefined
    this.before = this.report = performance.now()
    this.frames = 0
    this.invalidate()
  }
  photoPlan(options: PhotoOptions) {
    if (!this.canvas || !this.device) throw Error('No picture available.')
    return photoPlan(this.canvas.width, this.canvas.height, options, this.device.limits)
  }
  cancelPhoto() {
    this.exposure?.abort()
  }
  async expose(options: PhotoOptions, detail: Exposure['detail'], report: ProgressListener, review?: (proof: PhotoProof) => void) {
    const { photoFrame } = this
    if (!this.photoOpen || !photoFrame || this.disposed || !this.device || this.exposure) throw Error('No frozen picture available.')
    if (!photoFrame.current()) throw Error(photoChanged)
    const plan = this.photoPlan(options)
    const { settings: live, json } = photoFrame
    this.exposure = new AbortController()
    const { signal } = this.exposure
    const device = this.device
    let drawing = false
    try {
      report({ phase: 'Preparing', done: 0, total: plan.exposures })
      const maps = this.maps && streamedMaps(this.maps)
      maps?.request(live)
      await maps?.settle(signal)
      signal.throwIfAborted()
      await device.queue.onSubmittedWorkDone()
      signal.throwIfAborted()
      return await renderPhoto(
        device, plan,
        (image, offset) => {
          if (!drawing && this.renderer) this.renderer.geometryScale = this.geometry.scale(true)
          drawing = true
          this.stage.draw(image, live, 0, 0, 0, 1, undefined, { plan, offset, detail })
        },
        json, signal, report, review,
      )
    } finally {
      if (drawing && !this.disposed && device === this.device) this.stage.releasePhoto()
      this.exposure = undefined
      this.invalidate()
    }
  }
  /** Pass the held photoFrame to save exactly that, or controls to hold them for the next picture. */
  async snapshot(clipboard = false, source?: FrozenFrame | ControlFrame) {
    if (this.exporting || this.disposed || this.photoOpen || this.exposure) return 'A capture is already in progress.'
    this.exporting = true
    const request = new FrameCapture(clipboard, source)
    this.stopPicture()
    this.capture = request
    this.invalidate()
    if (clipboard) this.onNotice('Preparing PNG…')
    const message = await request.finish((file) => {
      if (!this.disposed) this.onCopyBlocked(file)
    })
    this.exporting = false
    if (request.delivered) this.onPicture(request.frozen?.settings ?? this.live)
    if (!this.disposed) this.onNotice(message, request.problem)
    return message
  }
  step() {
    this.sim.paused = true
    this.pendingSteps++
  }
  private editTool(patch: Partial<Pick<Settings, 'path' | 'pourX' | 'pourZ'>>) {
    const base = this.crossfader?.active.settings ?? this.settings
    // In a tour this can be a blend. A copy knows the scene it came from, so the
    // boulders and the land stay where that one has them.
    const next = carryFeedback(base, Object.assign(copySettings(base), patch))
    if (this.crossfader) {
      this.crossfader.edit(next)
      this.fade(this.crossfader.frame())
    } else this.restyle(next)
  }
  bullet() {
    this.camera.auto = !this.camera.auto
    if (this.camera.auto) {
      this.editTool({ path: 'Manual' })
      this.sim.paused = true
      const drops = this.sim.bodies.filter((b) => b.kind === 'drop')
      const highest = drops.reduce<(typeof drops)[number] | undefined>(
        (a, b) => (!a || b.p.y > a.p.y ? b : a),
        undefined,
      )
      if (highest) {
        this.camera.target.copy(highest.p)
        this.camera.radius = 3.9
      }
    }
    this.invalidate()
  }
  // A tour can nominate its next landscape. Never let an adjacent but
  // unrelated catalog entry evict the next cue from the worker queue.
  suggestedScene: () => Settings | undefined = () => preset((this.index + 1) % presets.length)
  private waitingForScene: (() => boolean) | undefined
  /** What the last picture showed, if that was a single scene. */
  private drawn: { scene: Settings; sim: Simulation; renderer: Renderer; recorded: boolean } | undefined
  get cameraReady() {
    return !!this.drawn && !this.switching && this.drawn.sim === this.sim
  }
  /** The scene before, which plays on until the next one can be drawn. */
  private last: { scene: Settings; sim: Simulation; camera: CameraRig; renderer: Renderer; at: number; recorded: boolean } | undefined
  /** The next scene starts in the same water and camera. So copies of both go on
   * for the scene before. In the middle of a morph or a fade the picture stays
   * as it is. */
  private copyLast(): typeof this.last {
    const { drawn, stage: { sim, camera, renderer } } = this
    if (this.last || !drawn || drawn.sim !== sim || drawn.renderer !== renderer) return
    return { scene: drawn.scene, sim: sim.forkForPhoto(), camera: camera.fork(), renderer, at: this.before, recorded: drawn.recorded }
  }
  private keepLast(last: typeof this.last) {
    this.drawn = undefined
    if (!last || !this.waitingForScene) return
    this.last = last
    this.chain.moveWater(this.sim, last.sim)
  }
  /** One more picture of the scene before. Its sound goes on by itself, and the
   * tour and the hands on the controls belong to the next one already. */
  private playOn(now: number) {
    const { last, stage, chain, canvas, context, device } = this
    if (!last || !canvas || !context || !device || this.capture || this.scrub || last.renderer !== stage.renderer || !stage.single) return
    if (this.sim.paused) {
      last.at = now
      return
    }
    if (!this.pacer.allow(now, true) || !this.budget.allow(now)) return
    const { scene, sim, camera } = last, next = { sim: stage.sim, camera: stage.camera }
    const dt = Math.min(0.1, Math.max(0, (now - last.at) / 1000))
    last.at = now
    if (chain.mode && chain.mode !== 'Water') chain.tick(renderSettings(scene, sim, chain), dt)
    const settings = renderSettings(scene, sim, chain)
    chain.syncWater(sim, settings)
    if (!last.recorded) navigate(camera, dt, settings, this.keys)
    chain.observeListener(camera.radius, camera.dive)
    chain.observeArea(settings, sim, camera.camera)
    const steps = advanceLive(sim, dt, scene, settings, chain), live = renderSettings(scene, sim, chain)
    if (!last.recorded) camera.update(canvas.width / canvas.height, live.fov, 0, live, sim.terrain, sim)
    Object.assign(stage, { sim, camera })
    // The worker is busy with the next scene. Loose stones that an LFO moves stay as they are.
    last.renderer.keepsLand = true
    try {
      this.paint(context.getCurrentTexture(), live, steps, dt)
    } finally {
      Object.assign(stage, next)
    }
    this.submitted(device, now)
  }
  /** The camera of the picture on screen, which a hand on it turns. */
  private get view() {
    return this.last?.camera ?? this.camera
  }
  /** The next scene can be drawn. */
  private endLast() {
    if (!this.last) return
    this.last = undefined
    this.renderer?.clear()
  }
  private paint(output: GPUTexture, live: Settings, steps: number, dt: number) {
    const renderer = this.renderer!
    // Save stills at native resolution inside the device cap. An
    // ordinary video recording keeps the live scale for pacing.
    const reconstruct = this.budget.limits.renderScale < 100 && !this.capture
    if (reconstruct) this.spatial ??= new SpatialDisplay(this.device!)
    else this.spatial?.clear()
    const display = reconstruct ? this.spatial?.prepare(output, this.budget.limits) : undefined
    // Stills, fixed-size recordings and scored tests keep the full reflection.
    const fixed = !!this.capture || !!this.recordSize
    // Compare only the live view. Each scale is a fresh frame value, so
    // switching light off here never touches the saved controls or the scan.
    const before = !fixed && this.comparingBefore
    const lightOnly = before && this.detailComparison?.lightOnly
    const scale = this.stats.onFrame ? originalScale : this.geometry.scale(fixed, before && !lightOnly)
    if (lightOnly && scale.cinematic) scale.cinematic.light = 0
    renderer.geometryScale = scale
    renderer.halfReflections = this.budget.halfReflections && !this.capture && !this.recordSize
    this.stage.fixedRays = !!this.capture || !!this.recordSize
    renderer.finishTrees = !!this.capture
    renderer.gradePreview = this.capture || this.recordSize ? undefined : this.gradePreview
    renderer.previewMonitor = this.videoMonitors.size > 0 && Array.from(this.videoMonitors).some(m => m instanceof VideoMonitor && m.preview)
    renderer.recordingMonitor = !!this.recordingFeed
    const growing = this.stage.draw(
      output,
      live,
      steps,
      dt,
      0,
      this.recordSize || this.capture ? 1 : this.governor.incomingScale,
      display,
    )
    renderer.gradePreview = undefined
    renderer.gpuSample = undefined
    // The first picture on a replacement device is a trial. Wait for its
    // completion before replacing the picture held by ON AIR.
    if (!this.capture && !this.recovering) {
      this.recordingFeed?.paint(this.device!, renderer.recordingTexture ?? output)
      this.onDrawn(this.canvas!)
    }
    return growing
  }
  /** The picture still shows the scene before. `onWait` tells it only once the wait is long. */
  get switching() {
    return !!this.waitingForScene
  }
  private lastPrefetch = ''
  private ahead: {
    slow: number[]
    quick: number[]
    /** The effect that compiles, and the frames finished meanwhile. */
    job?: { frames: number; last: number; longest: number } | undefined
    /** Frames have been seen to go on while an effect compiled. */
    smooth: boolean
    /** Or an effect held them up. */
    stops: boolean
    mixed: boolean
    from: number
    /** Stops of a tour that lack nothing. */
    known: WeakSet<Settings>
  } | undefined
  /** A look of the scene, or of a window that has just opened, compiled during this report. */
  private lookCompiled = false
  /** An effect of the scene that comes next compiled during this report. */
  private compiled = false
  /** An effect compiled during this report, for the next scene or behind one that held its pace until then.
   * Whatever slow frames that brought say nothing about the size the device can hold. */
  private get besideEffect() {
    // Compiling alone does not hold a picture this slow for long. The scene is too heavy, and a first visit compiles for half a minute.
    return this.compiled || (this.lookCompiled && this.fps >= 20) || (!!this.ahead?.mixed && this.ahead.from === this.index)
  }
  /** The stops of a tour after the next one, in the order they come. */
  comingScenes: () => Iterable<Settings> = () => []
  /** The effects of the scene that probably comes next, while they compile. */
  private guessing: Promise<unknown> | undefined
  /** While a scene plays, compile the effects of all the others, one at a time.
   * Some take seconds, and picking their scene would hold the last picture that
   * long. Phones save their battery, and a software adapter needs the time.
   * Firefox draws nothing while an effect compiles. So a quick one goes first,
   * and only once frames kept coming do the slow ones follow. */
  private lookAhead(coming = false) {
    const { renderer, fit } = this
    // The first measurements of a device should see nothing but the scene.
    if (!renderer || this.pacer.software || this.handheld || this.compact || !this.measuringFrame || (fit && !fit.useGovernor)) return
    this.ahead ??= { ...scenesToPrepare(this.index), smooth: false, stops: false, mixed: false, from: -1, known: new WeakSet() }
    const { ahead } = this
    const start = performance.now()
    const begin = (settings: Settings) => {
      const compiled = renderer.compileAhead(this.budget.render(settings), ahead.smooth)
      if (!compiled) return false
      const begun = performance.now(), job = { frames: 0, last: begun, longest: 0 }
      ahead.job = job
      ahead.mixed = true
      ahead.from = this.index
      void compiled.then(() => {
        if (ahead !== this.ahead) return
        ahead.job = undefined
        const now = performance.now(), longest = Math.max(job.longest, now - job.last)
        if (job.frames > 1 && longest < (now - begun) / 2) ahead.smooth = true
        // Whatever held the picture still that long must not happen again.
        if (longest > 300 && longest > 0.8 * (now - begun) && this.drawing) {
          ahead.stops = true
          ahead.slow = ahead.quick = []
        }
      }, () => { ahead.job = undefined; ahead.stops = true })
      return true
    }
    // In a tour the program knows what comes. The next stop is ready, so go on with those after it.
    if (coming) {
      if (!ahead.job && !ahead.stops) for (const settings of this.comingScenes()) {
        if (ahead.known.has(settings)) continue
        if (begin(settings)) return
        ahead.known.add(settings)
      }
      return
    }
    while (!ahead.job && performance.now() - start < 1) {
      const scenes = ahead.smooth && ahead.slow.length ? ahead.slow : ahead.quick
      const [scene] = scenes
      if (scene === undefined) return
      if (!begin(preset(scene))) scenes.shift()
    }
  }
  /** Frames should be coming, one after the other. */
  private get drawing() {
    return this.measuringFrame && !this.waitingForScene && !this.photoOpen && !this.exposure && !this.obscured()
  }
  private waitedFrom = 0
  private waitShown = false
  private reportWait(waiting: boolean, now = 0) {
    this.waitedFrom = waiting ? this.waitedFrom || now : 0
    const shown = waiting && now - this.waitedFrom > 150
    if (shown === this.waitShown) return
    this.waitShown = shown
    this.onWait(shown)
  }
  private submitted(device: GPUDevice, now: number, sample?: FrameSample, loading?: LoadingView, load?: SceneLoad) {
    const submitted = this.pacer.submit(now)
    const beside = this.ahead?.job
    const ready = this.scrubReady
    if (load) load.submittedMs = Math.round(performance.now() - load.start)
    void device.queue.onSubmittedWorkDone().then(() => {
      if (device !== this.device || this.disposed || this.failed) return
      const completed = performance.now()
      if (load) {
        const { start, ...milestones } = load
        const firstFrameMs = Math.round(completed - start)
        if (firstFrameMs >= 250) console.info('Scene load', { ...milestones, firstFrameMs })
      }
      if (loading && this.loadingView === loading) this.stopLoadingView(true)
      if (ready && ready === this.scrubReady) {
        this.scrubReady = undefined
        ready(true)
      }
      if (beside) {
        beside.frames++
        beside.longest = Math.max(beside.longest, completed - beside.last)
        beside.last = completed
      }
      this.pacer.complete(submitted, completed)
      this.graphics.completed(completed)
      if (sample) sample.completionMs = completed - sample.atMs
      if (!this.ready) {
        const restored = this.recovering
        this.awaitingFirstFrame = false
        this.ready = true
        this.opening?.complete()
        if (restored) {
          clearTimeout(this.retryTimer)
          this.invalidate()
          pictures.info('Graphics restarted', this.adapterLabel)
          this.onRecovery(0)
        }
        this.onStats()
      }
    }, (error: unknown) => {
      if (device === this.device) this.interrupt(error instanceof Error ? error.message : String(error), error)
    })
  }

  private animate = (now: number) => {
    if (this.disposed || this.failed) return
    this.frame = requestAnimationFrame(this.animate)
    if (!this.capture?.frozen) this.readControls?.(now)
    this.rest.paint(now)
    this.advance(now)
  }
  private readonly rest = new PageRest()
  /** Browsers stop or slow the animation frames of a page nobody sees. A
   * stream still needs its pictures, so it asks for them here. */
  readonly drawHidden = () => {
    const now = performance.now()
    // The worker can be the only clock available for a replacement device's
    // first frame. It must wait until setup has scheduled that frame.
    if (this.rest.check(now, document.hidden) && (this.ready || (this.recovering && this.frame)) && !this.disposed && !this.failed)
      this.advance(now)
  }
  /** False when the browser never gave the page its graphics. */
  get hasDevice() {
    return !!this.context
  }
  private get audioLevel() {
    return (this.crossfader?.active.settings ?? this.settings).audioLevel
  }
  private soundFailed = false
  get audioUpdateFailed() { return this.soundFailed }
  private heard: { settings: Settings; time: number; area: Sidechain['area']; mix: Crossfader | undefined; level?: number } | undefined
  private tended: { paused: boolean; level: number } | undefined
  private updateSound(settings: Settings) {
    this.heard = this.audio.enabled
      ? { settings, time: this.sim.time, area: this.chain.area, mix: this.crossfader }
      : undefined
    this.playSound()
  }
  private playSound(waiting = false) {
    if (!this.heard) return
    const { settings, time, area, mix, level } = this.heard
    // A fault in the sound does not stop the picture, nor the next try.
    try {
      this.audio.updateScene(this.sim.paused, atDrive(settings, level), time, area, mix, waiting)
      this.soundFailed = false
    } catch (error) {
      if (!this.soundFailed) log.error('The sound failed. The picture goes on', error)
      this.soundFailed = true
    }
  }
  /** The last scene plays on while its picture waits for the next one. A pause
   * and the volume still have to reach it. */
  private tendSound() {
    const { heard, audioLevel: level, sim: { paused } } = this
    const before = this.tended ?? { paused, level }
    this.tended = { paused, level }
    if (paused) this.audio.holdFrame()
    if (!heard) return
    // Keep one override on the last audible frame. Repeated slider edits
    // need neither a full settings copy nor a chain of prior overrides.
    if (level !== before.level) heard.level = level
    if (!paused && (before.paused || level !== before.level)) this.playSound(true)
  }
  private advance(now: number) {
    try {
      if (this.graphics.stalled(now, this.pacer.pending > 0, this.pacer.software)) {
        report('gpu_stall', performance.now())
        return this.interrupt('The graphics device stopped finishing frames.')
      }
      this.drawFrame(now)
    } catch (error) {
      this.interrupt(String(error), error)
    }
  }
  private prepareCanvas(settings: Settings) {
    const canvas = this.canvas!, device = this.device!
    const adaptive = settings.size === 'Auto' && (!this.capture || this.capture.clipboard) ? this.governor.scale : 1
    const requested = this.budget.render(settings)
    const shown = this.capture?.frozen?.shown ?? this.shown ?? [canvas.clientWidth, canvas.clientHeight] as const
    // Remember it only while something reports the next resize.
    if (this.watchSize && !this.capture?.frozen) this.shown = shown
    const { width, height } = this.recordSize ?? frameSize(
      requested,...shown,window.devicePixelRatio,
      device.limits.maxTextureDimension2D,adaptive,this.budget.limits.edge,
    )
    const resized = canvas.width !== width || canvas.height !== height
    if (resized) {
      canvas.width = width
      canvas.height = height
    }
    // PNG export uses the SDR output transform even on HDR displays.
    const hdr = requested.hdr && !this.capture && !this.recordSize
    if (hdr !== this.hdrActive || (hdr && !this.hdrAvailable)) this.configureRange(hdr)
    return { requested, width, height, resized }
  }
  private drawFrame(now: number) {
    // The Photo dialog has closed. Draw its held shot before advancing
    // controls, fades, the camera, the cue clock or either simulation.
    if (this.capture?.frozen && !this.capture.frozen.current()) {
      // The held camera and water are gone. Neither scene could be saved whole.
      this.capture.cancel(photoChanged)
      this.capture = undefined
    }
    if (this.capture?.frozen) {
      if (!this.pacer.allow(now, this.ready)) return
      const { settings, json } = this.capture.frozen
      this.before = now
      this.prepareCanvas(settings)
      this.renderer!.syncTerrain(settings, this.sim, undefined, true)
      this.stage.held = true
      try {
        this.paint(this.context!.getCurrentTexture(), settings, 0, 0)
      } finally {
        this.stage.held = false
      }
      this.submitted(this.device!, now)
      this.capture.encode(this.canvas!, () => json)
      this.capture = undefined
      this.invalidate()
      return
    }
    if (this.motionPending && !this.photoOpen && !this.exposure && !this.stats.onFrame) this.syncMotion()
    if ((!this.recovering && (this.photoOpen || this.exposure)) || (this.ready && this.obscured() && !this.capture && !this.recordingFeed)) {
      this.fit?.suspend()
      // Leave the last canvas frame in the compositor behind the menu.
      this.before = this.report = now
      this.frames = 0
      this.reportWait(false)
      if (this.stats.enabled) this.stats.suspend()
      return
    }
    // A live fade continues on a paused picture. It does not advance the
    // camera, the transport or sound, and it never belongs to a saved scene.
    if (this.programFade.advance(now)) {
      this.stage.liveBlackout = this.programFade.opacity
      this.invalidate()
    }
    // Preserve the outgoing frame and defer both physics and the cue clock.
    // The next submission still reports the full switch gap in the trace.
    const cameraPending = !this.scrub && this.awaitingCamera()
    const waiting = !!this.waitingForScene?.() || cameraPending
    this.reportWait(waiting || this.awaitsChoice() || !!this.renderer?.building, now)
    if (waiting) {
      const load = this.sceneLoad
      if (load && !load.waitingAtOneSecond && performance.now() - load.start >= 1000) {
        const pending = []
        if (load.terrainReadyMs === undefined) pending.push('terrain')
        if (load.effectsReadyMs === undefined) pending.push('effects')
        if (cameraPending) pending.push('camera path')
        if (!pending.length) pending.push('terrain effects')
        load.waitingAtOneSecond = pending
        console.info('Scene load pending', { scene: load.scene, source: load.source, terrain: load.terrain, pending })
      }
      this.fit?.suspend()
      // Frames held back on purpose say nothing about the speed.
      this.before = this.report = now
      this.frames = 0
      this.tendSound()
      try {
        if (!this.loadingView?.visible) this.playOn(now)
      } catch (error) {
        // The picture stays as it is, and the next scene comes all the same.
        pictures.error('The scene before could not play on', error)
        this.endLast()
      }
      return
    }
    this.endLast()
    if (this.sceneLoad && this.sceneLoad.preparedMs === undefined)
      this.sceneLoad.preparedMs = Math.round(performance.now() - this.sceneLoad.start)
    if (this.waitingForScene) this.stage.replan(this.settings)
    this.waitingForScene = this.tended = undefined
    // A tour keeps the next cue staged throughout each hold. Count these
    // normal single-scene frames. Ignore cuts and blends on either side
    // of beforeRender(), where a transition can start or end.
    const measuring = this.measuringFrame
    if (!measuring) this.fit?.suspend()
    const logging = this.stats.enabled && !document.hidden && !this.rest.resting
    const start = logging ? performance.now() : 0
    if (!this.pacer.allow(now, this.ready)) {
      if (logging) {
        if (this.sim.paused) this.stats.suspend()
        else this.stats.skip(start, this.pacer.pending, this.pacer.capacity(this.ready))
      }
      return
    }
    if (!this.ready || this.capture || this.budget.allow(now)) {
      if (this.scrub) {
        this.before = now
        if (this.scrub.prepare()) {
          const { context, renderer, device, canvas } = this
          if (!context || !renderer || !device || !canvas) return
          const output = context.getCurrentTexture()
          this.spatial ??= new SpatialDisplay(device)
          const display = this.spatial.prepare(output, this.budget.limits, this.compact ? 640 : 896)
          const frame = this.scrub.draw(renderer, output, device, display, this.stage.liveBlackout)
          present(canvas, frame)
          if (this.scrub.screen) present(this.scrub.screen, frame)
          this.submitted(device, now)
        }
        return
      }
      const previous = this.sim
      const previousIndex = this.index
      // A pause can stop painting entirely. Cancel any outstanding read now.
      if (this.sim.paused) this.stopPicture()
      if (this.chain.mode && this.chain.mode !== 'Water') {
        if (this.sim.paused) this.chain.pause()
        else this.chain.tick(this.glance, Math.min(0.5, (now - this.before) / 1000))
      }
      this.stage.awaited = false
      this.beforeRender(Math.max(0, (now - this.before) / 1000))
      // A tour can start fading the stage inside beforeRender.
      if (this.stage.blackout && (this.loadingView || this.loadingFade)) this.stopLoadingView()
      this.stage.warmHidden()
      if (this.stage.awaited || this.stage.waitingForPartner || this.guessing || (this.stage.preparing && this.renderer?.compilingAny)) this.compiled = true
      if (this.sim !== previous || this.index !== previousIndex) this.resetProbe()
      if (this.sim !== previous) delete previous.waterInput
      const canvas = this.canvas!,
        device = this.device!,
        scene = (this.capture?.controls ?? this.controlFrame).sample(this.settingsToDraw()),
        settings = renderSettings(scene, this.sim, this.chain)
      this.chain.syncWater(this.sim, settings)
      // The pilot follows elapsed wall seconds even after a missed frame. Navigation
      // and live physics use dt, capped at 100 ms so a long stall cannot produce a
      // single huge movement. The scene clock then advances in fixed steps.
      const elapsed = Math.max(0, (now - this.before) / 1000)
      const dt = Math.min(0.1, elapsed)
      this.before = now
      const { requested, width, height, resized } = this.prepareCanvas(settings)
      this.keepLand(settings)
      this.renderer!.syncTerrain(settings, this.sim, undefined, true)
      if (this.paths.current && (this.keys.size > Number(this.keys.has('boost')) || this.camera.auto)) this.releasePath()
      const pilot = this.pilot
      const playback = this.paths.current
      const moving = pilot ? pilot.advance(elapsed, this.sim.terrain)
        : !playback && navigate(this.camera, dt, settings, this.keys, this.holdsCamera())
      this.chain.observeListener(this.camera.radius, this.camera.dive)
      this.chain.observeArea(settings, this.sim, this.camera.camera)
      // Coalesce movement while a map is pending, including on a paused
      // shot. A release takes priority over the next scheduled hover.
      if (this.sim.paused && (resized || this.dirty || moving || this.pendingSteps)) this.sampledPoint = undefined
      const point = this.probe
      const changed = point !== this.sampledPoint
      const inspect = point && !this.pendingProbe && (point.commit || now - this.lastSample >= (changed ? 80 : 250))
      if (
        !this.sim.paused ||
        moving ||
        this.pendingSteps ||
        (inspect && changed) ||
        this.dirty ||
        resized ||
        this.camera.auto ||
        this.capture ||
        this.monitorBehind
      ) {
        // Rapid taps can arrive between animation frames. Drain them within
        // the same 24-step budget used by real-time playback at 2× speed.
        const steps = this.pendingSteps
          ? Math.min(24, this.pendingSteps)
          : advanceLive(this.sim, dt, scene, settings, this.chain)
        if (this.pendingSteps) {
          this.pendingSteps -= steps
          for (let i = 0; i < steps; i++) {
            this.sim.tick(i === 0 ? settings : renderSettings(scene, this.sim, this.chain))
            this.sim.signalTime += STEP
          }
          this.onStats()
        }
        // A live pointer or dial can invalidate the scene every frame.
        // Let displays keep their own cadence while the scene is running.
        const refreshMonitors = resized || (this.sim.paused && (this.dirty || steps > 0 || !moving))
        this.dirty = false
        // Windows float over a fixed composition. Picking, display and capture share the same optical axis.
        const live = renderSettings(scene, this.sim, this.chain)
        // The LFO may have got there in these steps.
        this.keepLand(live)
        this.camera.update(width / height, live.fov, 0, live, this.sim.terrain, this.sim, (pilot ?? playback)?.eye, elapsed)
        // Sensor levels and triggers now include every completed weather
        // step. Deliver the same routed sample that this frame displays.
        if (this.audio.enabled && this.chain.area && (live.wind !== settings.wind || live.airTemp !== settings.airTemp))
          this.chain.observeArea(live, this.sim, this.camera.camera)
        // Deliver the controls before acquiring a texture or encoding a frame.
        // During a blend Stage.draw still has to advance the incoming simulation.
        const waitForPartner = this.stage.blending
        if (!waitForPartner) this.updateSound(live)
        const output = this.context!.getCurrentTexture()
        let sample: FrameSample | undefined
        const renderer = this.renderer!
        if (
          this.stats.gpuAvailable &&
          (logging || !this.pacer.software) &&
          this.stats.drawNumber++ % (logging ? 5 : 12) === 0
        ) {
          // Readback can arrive after a scene change. Associate it with the
          // originating draw even if a new benchmark section is now active.
          const measure = this.sampleGpu
          renderer.gpuSample = logging
            ? (ms) => {
                measure(ms)
                if (sample) sample.gpuMs = ms
              }
            : measure
        }
        const growing = this.paint(output, live, steps, dt)
        if (waitForPartner) this.updateSound(live)
        const first = !this.drawn && this.stage.single
        this.drawn = this.stage.single ? { scene, sim: this.sim, renderer, recorded: !!(pilot || playback) } : undefined
        if (first && this.ready) this.onStats()
        this.readPicture(device, output, live, now)
        if (this.glass && !this.capture && !this.obscured()) this.glass.paint(device, output, now, refreshMonitors)
        if (this.videoMonitors.size && !this.obscured()) {
          for (const monitor of this.videoMonitors) if (monitor instanceof PoppyMonitor) renderer.paintPoppies(monitor, refreshMonitors)
          else if (monitor instanceof PineMonitor) renderer.paintPines(monitor, refreshMonitors)
          else if (monitor instanceof PalmMonitor) renderer.paintPalms(monitor, refreshMonitors)
          else if (monitor instanceof ShroomMonitor) renderer.paintShrooms(monitor, refreshMonitors)
          else if (monitor instanceof TankMonitor) renderer.paintTank(monitor, refreshMonitors)
          else if (monitor instanceof MossMonitor) renderer.paintMoss(monitor, refreshMonitors)
          else if (monitor instanceof DeerMonitor) renderer.paintDeer(monitor, refreshMonitors)
          else if (monitor instanceof MoonfallMonitor || 'face' in monitor) monitor.paint(device, refreshMonitors, this.sim.paused)
          else if ('mud' in monitor) monitor.paint(device, refreshMonitors, this.sim.time)
          else if ('outfall' in monitor) monitor.paint(device, refreshMonitors, this.sim.paused, this.sim.time, renderer.wasteTurn)
          else if (monitor instanceof RedwoodMonitor) renderer.paintRedwood(monitor, refreshMonitors)
          else if (monitor instanceof TreeMonitor) renderer.paintTree(monitor, refreshMonitors)
          else if (monitor instanceof VideoMonitor && monitor.preview) monitor.paint(device, renderer.previewTexture ?? output, refreshMonitors)
          else monitor.paint(device, output, refreshMonitors, this.sim.paused && !this.camera.auto)
        }
        if (this.skyMonitor && !this.capture && !this.obscured()) renderer.paintSky(this.skyMonitor, this.camera, refreshMonitors)
        if (this.poolMonitor && !this.capture && !this.obscured()) renderer.paintPool(this.poolMonitor, refreshMonitors)
        if (logging) {
          sample = {
            atMs: performance.now(),
            kind: 'submit',
            pending: this.pacer.pending,
            limit: this.pacer.capacity(this.ready),
            scene: this.index,
            width,
            height,
            quality: requested.quality,
            phase: this.stage.blending ? 'blend' : this.stage.preparing ? 'prepare' : 'single',
          }
          this.stats.push(now, start, sample)
        }
        if (inspect) {
          const sample = renderer.inspect(point, output, this.camera, live, this.sim)
          if (sample) {
            this.lastSample = now
            this.sampledPoint = point
            void this.acceptReading(sample, point)
          }
        }
        this.frames++
        this.gpuIdle = this.pacer.idle(this.governor.target)
        this.lookCompiled ||= renderer.compiling
        this.checkPerformance(now, measuring && !resized && this.measuringFrame && this.sim === previous)
        if ((this.controlFrame.active || settings.octopus?.mix || settings.px24?.on || Object.keys(settings.routes).length || this.needsLiveReadout()) && now - this.lastMotion > 33) {
          this.lastMotion = now
          this.onStats()
        }
        this.submitted(device, now, sample, this.loadingView, this.sceneLoad)
        this.sceneLoad = undefined
        if (growing) this.invalidate()
        if (this.capture) {
          const capture = this.capture
          this.capture = undefined
          capture.encode(canvas, () => this.json())
          // A paused scene may never request another frame. Restore the
          // temporary Color inspection or the live controls once the capture
          // owns its pixels.
          if (this.gradePreview || capture.controls) this.invalidate()
        }
      } else {
        this.updateSound(settings)
        // The sky map survives presentation. Catch up without redrawing
        // the whole stage when only this screen missed the last pose.
        if (this.skyMonitor?.deferred) this.renderer?.paintSky(this.skyMonitor, this.camera, true)
        if (this.poolMonitor?.deferred) this.renderer?.paintPool(this.poolMonitor, true)
        if (logging) this.stats.suspend()
      }
      if (now - this.report >= 400) {
        // A morph to the next scene needs other passes once the water is stained.
        const guess = `${this.index} ${stainActive(this.settings)}`
        const settled = this.ready && !this.stage.preparing
        const looked = this.lastPrefetch === guess
        if (settled && !looked) {
          this.lastPrefetch = guess
          const next = this.suggestedScene()
          if (next) {
            landscapes.prefetch(next)
            if (!landscapes.compact) {
              const job = this.renderer?.compileScene(this.budget.render(next), false, true)
              this.guessing = job
              const done = () => { if (this.guessing === job) this.guessing = undefined }
              void job?.then(done, done)
              this.stage.compileBetween(this.settings, next)
            }
          }
        }
        this.fps = Math.round((1000 * this.frames) / (now - this.report))
        if (settled && this.drawing && !this.stats.onFrame)
          this.playback.add(this.index, now - this.report, this.frames)
        if (settled && !this.sim.paused && !document.hidden && !this.rest.resting && !this.recordSize &&
          !this.capture && !this.stats.onFrame && !this.stage.blending && !this.lookCompiled) {
          const { target, fps } = this.budget.limits
          if (!this.detailComparison) this.geometry.sample(this.fps, target, fps)
        }
        if (!this.sim.paused && this.ready && !this.recordSize && !document.hidden && !this.rest.resting &&
            (!this.fit || this.stage.blending || (measuring && this.fit.useGovernor)))
          this.governor.sample(this.fps, this.stage.blending, settings.size === 'Auto', this.gpuIdle, this.besideEffect)
        this.budget.rays.sample(this.fps, this.pacer.gpuMs, this.budget.rayTarget,
          measuring && this.measuringFrame && !this.besideEffect && requested.trace, this.gpuIdle)
        this.compiled = this.lookCompiled = false
        // Measure the scene alone for a while between two effects.
        if (this.ahead?.mixed) this.ahead.mixed = !!this.ahead.job
        else if (settled && looked && !this.stage.blending && this.governor.calm > 1) this.lookAhead()
        else if (this.ready && this.stage.staged && !this.renderer?.compilingAny && this.governor.calm > 1) this.lookAhead(true)
        this.frames = 0
        this.report = now

        this.onStats()
      }
    }
  }
  private position(e: PointerEvent) {
    const rect = this.canvas!.getBoundingClientRect()
    const tool = this.drag?.action ?? this.pointerTool
    const s = this.glance
    let lens=false
    const point=this.camera.pick(
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
      (ray) => {
        const hot = tool === 'Stick' ? pickHearth(ray,s,this.sim,false)
          : tool === 'Pour' || tool === 'Splash' ? this.sim.drumFires.pick(ray,s) ?? pickHearth(ray,s,this.sim,true) : null
        const candidate = hot ?? this.sim.pickWater(ray, s, this.camera.dive.active)
        if(tool==='Orbit'||tool==='pan')return candidate
        const hit=this.sim.spheres.pick(ray,s,this.sim.time,this.sim.riverTravel)
        if(!hit || (candidate && ray.origin.distanceToSquared(hit)>=ray.origin.distanceToSquared(candidate)))return candidate
        lens=true
        if(tool==='Drop'||tool==='Pour')hit.y=Math.max(hit.y,this.sim.spheres.top(s,this.sim.time,this.sim.riverTravel,hit.x,hit.z))
        return hit
      },
    )
    return {point,lens}
  }
  private distance() {
    const [a, b] = this.pointers.values()
    return a && b ? a.distanceTo(b) : 0
  }
  down = (e: PointerEvent) => {
    this.canvas!.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId, new Vector3(e.clientX, e.clientY))
    if (this.pointers.size > 1) {
      this.pinch = this.distance()
      this.sim.pourAt = null
      delete this.drag
      return
    }
    const action = e.shiftKey || e.button === 2 ? 'pan' : e.altKey || e.button === 1 ? 'Orbit' : this.pointerTool
    if (action !== 'Orbit' && action !== 'pan') {
      // The water to play with is not on screen yet.
      if (this.last) return
      const rect = this.canvas!.getBoundingClientRect()
      if (!this.camera.inPicture((e.clientY - rect.top) / rect.height)) return
    }
    const {point,lens} = this.position(e)
    this.drag = { x: e.clientX, y: e.clientY, action, point, lens }
    if (action === 'Orbit' || action === 'pan') {
      this.view.auto = false
    }
    if (action === 'Pour') {
      this.sim.beginPour(point, this.glance)
      this.onPlay('pour', this.glance)
    }
    if (action === 'Stick' && this.sim.hearth.state !== 'Ready') this.sim.hearth.lift()
    this.invalidate()
    this.onStats()
  }
  move = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return
    this.pointers.get(e.pointerId)!.set(e.clientX, e.clientY, 0)
    if (this.pointers.size >= 2) {
      const dist = this.distance()
      if (!this.pilot) {
        this.releasePath()
        this.view.zoom((this.pinch - dist) * 3)
      }
      this.pinch = dist
    } else if (this.drag) {
      const drag = this.drag
      if (drag.action === 'Stick') this.sim.hearth.drag(this.position(e).point)
      if (drag.action === 'Pour') this.sim.pourAt = this.position(e).point
      if (drag.action === 'Orbit' || drag.action === 'pan') {
        const dx = e.clientX - drag.x,
          dy = e.clientY - drag.y
        if (!this.pilot) {
          this.releasePath()
          if (drag.action === 'Orbit') this.view.orbitBy(dx, dy)
          else this.view.panBy(dx, dy)
        }
        drag.x = e.clientX
        drag.y = e.clientY
      }
    }
    this.invalidate()
  }
  /** A tool's hit point belongs to the departing scene. Camera gestures
   * can keep running across the cut. */
  retireTool() {
    if (this.drag && this.drag.action !== 'Orbit' && this.drag.action !== 'pan') this.letGo()
  }
  /** The Probe takes over the canvas, including camera gestures. */
  letGo() {
    this.pointers.clear()
    this.sim.pourAt = null
    delete this.drag
  }
  up = (e: PointerEvent) => {
    // Capture can deliver a retired finger's release during a newer drag.
    if (!this.pointers.delete(e.pointerId)) return
    if (
      e.type !== 'pointercancel' &&
      this.drag?.action === 'Pour' &&
      this.settings.pourLocked &&
      this.sim.pourAt
    ) {
      const { x, z } = this.sim.pourAt
      const patch = {
        pourX: Math.max(-10, Math.min(10, x)),
        pourZ: Math.max(-24, Math.min(15, z)),
      }
      this.editTool(patch)
      this.onNozzle()
      this.invalidate()
      this.onStats()
    }
    this.sim.pourAt = null
    if (!this.drag) {
      // After a pinch, two fingers still zoom and the last one turns the view.
      this.pinch = this.distance()
      const [left] = this.pointers.values()
      if (left && this.pointers.size === 1)
        this.drag = { x: left.x, y: left.y, action: 'Orbit', point: this.camera.target, lens: false }
      return
    }
    const { action, point, x, y, lens } = this.drag
    delete this.drag
    if (e.type === 'pointercancel') return
    const clicked = Math.hypot(e.clientX - x, e.clientY - y) < 7
    const target = this.position(e).point
    const dir = target.clone().sub(point).normalize()
    if (action === 'Drop') {
      this.sim.float(point, this.glance, clicked ? new Vector3() : dir)
      this.onPlay('drop', this.glance)
    }
    if (action === 'Stick') this.sim.hearth.release(this.glance, target)
    if (action === 'Splash') {
      this.sim.splash(
        point,
        this.glance,
        1,
        clicked ? new Vector3() : dir,
        !clicked && target.y > 0 && target.y > this.sim.poolLevel(this.glance, target.x, target.z) + 0.01
          ? target : undefined,
      )
      this.onPlay('splash', this.glance)
    }
    if (action === 'Skip') {
      const next = this.sim.bodies.length
      if(clicked && lens) this.sim.skipToLens(this.camera.camera.position,point,this.glance)
      else if (clicked && point.y > 5) {
        // Aim a tap down the current. Dragging still sets a custom heading.
        this.sim.skip(point, new Vector3(0, 0, 1), this.glance)
      } else if (clicked) {
        const start = this.camera.camera.position.clone().lerp(point, 0.54)
        start.y = this.sim.poolLevel(this.glance, start.x, start.z)
        this.sim.skip(start, point.sub(start), this.glance)
      } else this.sim.skip(point, dir, this.glance)
      // A full pool or a rejected lens shot cannot claim the previous
      // stone, which could even belong to an automatic throw.
      const body = this.sim.bodies[next]
      if (body?.kind === 'stone') this.onPlay('skip', this.glance, body)
    }
    this.invalidate()
    this.onStats()
  }
  wheel = (e: WheelEvent) => {
    e.preventDefault()
    if (this.pilot) return
    // A trackpad pinch arrives as Ctrl and small wheel steps. Follow the
    // fingers, but never by more than one notch of a wheel at a time.
    const pinch = e.ctrlKey && Math.abs(e.deltaY) < 100
    this.releasePath()
    this.view.zoomBy(pinch ? Math.max(-100, Math.min(100, e.deltaY * 7.7)) : e.deltaY)
    this.invalidate()
  }
}
