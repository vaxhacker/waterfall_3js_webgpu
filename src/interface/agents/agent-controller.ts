/**
 * What an AI agent in the browser may do with the app. Everything goes through
 * the method that the matching button or key uses. The tools it is offered are
 * in tools.ts, and host.ts says what they expect.
 */
import type { ReactiveControllerHost } from 'lit'
import { Vector3 } from 'three'
import type { Lab } from '../../lab'
import type { Side } from '../../simulation/scenes/crossfader/crossfader'
import { eventLog } from '../../simulation/events/event-log'
import { plainText } from '../../simulation/core/plain-text'
import type { Shuffle } from '../../simulation/scenes/random'
import { presets, type Settings, type Tool } from '../../simulation/settings/settings'
import type { SlideOptions } from '../../simulation/tours/transitions/slides'
import { type Follow, type Tour, tours } from '../../simulation/tours/tours'
import { unreachable } from '../../simulation/core/typed'
import type { AppId } from '../apps/app-directory'
import type { MixAction } from '../scenes/crossfader/crossfader'
import type { DyeAction } from '../water/dye/dye'
import type { EditedScene, EditHistoryController } from '../history/edit-history-controller'
import type { SentSurge } from '../water/surges/lip-launcher'
import type { LoupeSettings, SceneLoupe } from '../camera/loupe/loupe'
import type { MixController } from '../scenes/crossfader/mix-controller'
import type { ProbeController } from '../camera/probe/probe-controller'
import type { Glides, SettingGlides } from '../settings/setting-glides'
import type { TourController } from '../tours/tour-controller'
import type { WindowController } from '../windows/window-controller'
import type { AgentHost, SceneAction, ScreenAction, TourAction, View } from './host'
import { offerTools } from './register'

/** What an agent needs from the app: nearly everything that a person can do. */
export interface AgentShell extends ReactiveControllerHost {
  readonly lab: Lab
  readonly renderRoot: HTMLElement | DocumentFragment

  // The parts of the app that have their own file
  readonly edits: EditHistoryController
  readonly glides: SettingGlides
  readonly mix: MixController
  readonly probe: Pick<ProbeController, 'look'>
  readonly tours: TourController
  readonly windows: Pick<WindowController, 'isOpen' | 'toggle'>

  // How things are
  /** Why there is no picture any more, or nothing. */
  readonly error: string
  /** Photo or a benchmark is using the picture. */
  readonly pictureTaken: boolean
  /** The last picture is standing still until the next scene is ready. */
  readonly waiting: boolean
  readonly edited: Pick<EditedScene, 'moving'>
  /** The scene being edited. */
  readonly editable: Settings
  readonly hiddenUI: boolean
  readonly math: boolean
  readonly magnifying: boolean
  readonly loupeSettings: LoupeSettings
  readOpenApps(): ReadonlySet<AppId>

  // Settings and scenes
  /** Without `set`, a choice in the patch counts as a panel that sent it with
   * all that belongs to it. */
  tune(patch: Partial<Settings>, set?: Partial<Settings>): void
  /** End a tour or morph where it is. */
  halt(): void
  load(index: number): void
  applyShared(json: string): void
  shuffle(event: CustomEvent<Shuffle>): void
  resetPatterns(): void
  restartRecipe(): void

  // Water, dye and fire
  splashAt(x?: number, z?: number): void
  testSkip(): void
  sendSurge(event: CustomEvent<SentSurge>): void
  /** False if nothing happened. */
  dyeAction(event: CustomEvent<DyeAction>): boolean
  stick(action: 'Fire' | 'Pool' | 'Lift'): void
  hearthAction(event: CustomEvent<'douse' | 'relight'>): void

  // Time, sound and camera
  pause(): void
  sound(): Promise<void>
  bullet(): void
  home(wide?: boolean): void
  goUpstream(): void

  // The screen
  hide(): void
  showMath(): Promise<void>
  tool(tool: Tool): void
  toggleLoupe(): void
  stopLoupe(): void
  changeLoupe(event: CustomEvent<Partial<LoupeSettings>>): void
  openApp(event: CustomEvent<AppId>): void
  closeApp(event: CustomEvent<AppId>): void
}

export class AgentController implements AgentHost {
  private offered: AbortController | undefined // ends the offer of the tools

  constructor(private readonly shell: AgentShell) {}

  /** Offer the tools to an agent in this browser, if there is one. */
  offer() {
    this.offered = new AbortController()
    void offerTools(this, this.offered.signal)
  }

  withdraw() {
    this.offered?.abort()
  }

  // Whether it can work now
  get blocked() {
    const { shell } = this
    if (shell.error)
      return 'The simulator stopped after a graphics failure. The page has to be reloaded.'
    if (!shell.lab.ready) return 'The simulator is not running yet. Try again in a few seconds.'
    if (shell.pictureTaken)
      return 'Photo or a benchmark is using the picture. Try again when it is closed.'
    return undefined
  }

  get loading() {
    const { lab, waiting, tours } = this.shell
    return (
      !lab.ready ||
      lab.switching ||
      waiting ||
      tours.destination !== null ||
      !!tours.player?.entering
    )
  }

  // What is on screen
  get scene() {
    const { lab } = this.shell
    return presets[lab.crossfader?.active.index ?? lab.index]?.name ?? ''
  }

  get morphingInto() {
    const { destination, player } = this.shell.tours
    return destination === null || player ? undefined : presets[destination]?.name
  }

  get paused() {
    return this.shell.lab.sim.paused
  }

  get orbiting() {
    return this.shell.lab.camera.auto
  }

  get sound() {
    const { audio } = this.shell.lab
    return audio.enabled ? audio.state : 'off'
  }

  get input() {
    return this.shell.lab.chain.mode
  }

  get events() {
    return eventLog.events
  }

  get clock() {
    const { sim, audio, camera } = this.shell.lab
    return {
      time: sim.time,
      signalTime: sim.signalTime,
      particles: sim.bodies.length,
      skips: sim.skips,
      audioTick: audio.readTick(),
      targetDistance: camera.targetDistance,
    }
  }

  /** What is at this point of the picture. */
  get waitingForMix() {
    const mix = this.shell.lab.crossfader
    return !!mix && mix.dial !== mix.position
  }

  look(x: number, y: number, signal?: AbortSignal) {
    return this.shell.probe.look(x, y, signal)
  }

  // Settings
  get settings() {
    return this.shell.editable
  }

  get live() {
    return this.shell.lab.live
  }

  get gliding() {
    return this.shell.glides.targets
  }

  change(patch: Partial<Settings>) {
    const { shell } = this
    // Two calls in the same second are still two steps.
    shell.edits.apart()
    shell.glides.stop(Object.keys(patch))
    shell.tune(patch, patch)
  }

  glide(glides: Glides, now?: Partial<Settings>) {
    const { shell } = this
    shell.edits.apart()
    // The first small step would end a morph anyway. Until then it could end the move. A tour plays on.
    if (shell.edited.moving === 'morph') shell.halt()
    if (now) {
      shell.glides.stop(Object.keys(now))
      shell.edits.goOn(true, Object.keys(now))
      shell.tune(now, now)
    }
    shell.glides.start(glides, !!now)
  }

  /** Start automation, or the floating patterns, from the beginning. */
  restart(what: 'automation' | 'patterns') {
    if (what === 'patterns') this.shell.resetPatterns()
    else this.shell.restartRecipe()
  }

  // The history
  get history() {
    return this.shell.edits.history
  }

  get unrecorded() {
    return !!this.shell.edited.moving
  }

  goToStep(id: number) {
    this.shell.edits.go(id)
  }

  // Scenes
  loadScene(index: number) {
    this.shell.load(index)
  }

  json() {
    return this.shell.lab.json()
  }

  openScene(json: string) {
    this.shell.applyShared(json)
  }

  morphTo(index: number, options: SlideOptions) {
    this.shell.tours.morphTo(index, options)
  }

  browse(to: 'next' | 'previous' | 'random') {
    const { tours } = this.shell
    if (to === 'random') tours.randomScene()
    else tours.stepScene(to === 'next' ? 1 : -1)
  }

  shuffle(options: Shuffle) {
    const { shell } = this
    const detail = { ...options, currentIndex: shell.lab.index }
    shell.shuffle(new CustomEvent('shuffle', { detail }))
  }

  // Tours
  get playing() {
    return this.shell.tours.player?.tour
  }

  get tour() {
    const { player } = this.shell.tours
    if (!player) return undefined
    const { tour, position, held } = player
    const name = plainText(tour.name, 120)
    return { name, scene: position + 1, scenes: tour.cues.length, held }
  }

  playTour(tour: Tour) {
    const { shell } = this
    if (tours.includes(tour)) shell.tours.start(new CustomEvent('play-tour', { detail: tour }))
    // A new tour keeps its own follow action, even if a saved one has its name.
    else shell.tours.play(tour)
  }

  followTour(follow: Follow) {
    this.shell.tours.followOnce(follow)
  }

  controlTour(action: TourAction, scene = 0) {
    const { tours } = this.shell
    if (action === 'stop') tours.stop()
    else if (action === 'go_to') tours.jumpTo(scene)
    else if (action === 'next') tours.step(1)
    else if (action === 'previous') tours.step(-1)
    else if (tours.player && tours.player.held !== (action === 'hold')) tours.hold()
  }

  // The A/B mix
  get mix() {
    const mix = this.shell.lab.crossfader
    if (!mix) return undefined
    const name = (side: Side) => presets[mix.slot(side).index]?.name ?? ''
    return {
      a: name('A'),
      b: name('B'),
      position: Math.round(100 * mix.dial),
      moving: mix.moving,
      ...(mix.coverage ? { style: mix.coverage } : {}),
    }
  }

  get weaker() {
    const mix = this.shell.lab.crossfader
    if (!mix || mix.dial <= 0 || mix.dial >= 1) return undefined
    return mix.slot(mix.side === 'A' ? 'B' : 'A').settings
  }

  startMix(index: number) {
    this.shell.mix.open(index)
  }

  moveMix(position: number) {
    this.shell.mix.moveTo(position)
  }

  sweepMix(seconds: number) {
    const { lab, glides, mix } = this.shell
    if (!lab.crossfader) return
    // Every step of a slow change would stop the sweep.
    glides.stop()
    mix.sweep(seconds)
  }

  finishMix(action: MixAction) {
    this.shell.mix.finishAsAsked(action)
  }

  // Water, dye and fire
  tapPool(x: number, z: number) {
    const { lab } = this.shell
    const ring = lab.sim.touchPool(x, z, lab.live)
    if (ring) lab.invalidate()
    return ring
  }

  surge(across: number, size: number) {
    this.shell.sendSurge(new CustomEvent('send-surge', { detail: { across, size } }))
  }

  dye(action: Extract<DyeAction, string>) {
    return this.shell.dyeAction(new CustomEvent('dye-action', { detail: action }))
  }

  stick(action: 'Fire' | 'Pool' | 'Lift') {
    this.shell.stick(action)
    return this.shell.lab.sim.hearth.state
  }

  // The camera, in degrees and metres
  get view(): View {
    const { camera, live } = this.shell.lab
    const { yaw, pitch, radius } = camera.whereabouts(live)
    const { target } = camera
    return {
      azimuth: degrees(yaw),
      elevation: degrees(pitch),
      distance: metres(radius),
      target: [metres(target.x), metres(target.y), metres(target.z)],
    }
  }

  /** Taking the camera by hand ends its automatic path, as a drag does. */
  set view(value: View) {
    this.moveCamera(value)
  }

  moveCamera({ azimuth, elevation, distance, target }: Partial<View>) {
    const { shell } = this
    const { camera } = shell.lab
    const now = camera.whereabouts(shell.lab.live)
    if (shell.editable.path !== 'Manual') shell.tune({ path: 'Manual' })
    camera.auto = false
    camera.arrival = Math.max(camera.arrival, shell.editable.settle)
    camera.yaw = azimuth === undefined ? now.yaw : (azimuth * Math.PI) / 180
    camera.pitch = elevation === undefined ? now.pitch : (elevation * Math.PI) / 180
    camera.radius = distance ?? Math.min(37, now.radius)
    if (target) camera.target.set(...target)
    shell.lab.invalidate()
  }

  // The screen
  get apps() {
    return this.shell.readOpenApps()
  }

  setApp(id: AppId, open: boolean) {
    const { shell } = this
    const event = new CustomEvent('app', { detail: id })
    // An open app can still be folded, hidden or behind another one.
    if (open) shell.openApp(event)
    else shell.closeApp(event)
  }

  get screen() {
    const { shell } = this
    return {
      controls: !shell.hiddenUI,
      math: shell.math,
      macros: shell.windows.isOpen('macros'),
      loupe: shell.magnifying,
      tool: shell.lab.tool,
    }
  }

  setScreen(action: ScreenAction) {
    const { shell } = this
    const { controls, math, macros } = this.screen
    switch (action) {
      case 'show_controls':
      case 'hide_controls':
        if (controls !== (action === 'show_controls')) shell.hide()
        break
      case 'open_math':
      case 'close_math':
        if (math !== (action === 'open_math')) void shell.showMath()
        break
      case 'open_macros':
      case 'close_macros':
        if (macros !== (action === 'open_macros')) shell.windows.toggle('macros')
        break
      case 'river_view':
        shell.goUpstream()
        break
      case 'wide_view':
        shell.home(true)
        break
      case 'leave_presentation':
        shell.tours.exitPresentation()
        break
      default:
        unreachable(action)
    }
  }

  get tool() {
    return this.shell.lab.tool
  }

  set tool(tool: Tool) {
    this.shell.tool(tool)
  }

  get loupe() {
    const { magnifying, loupeSettings } = this.shell
    return magnifying ? loupeSettings : undefined
  }

  async setLoupe(options: Partial<LoupeSettings> | undefined, x?: number, y?: number) {
    const { shell } = this
    if (!options) return shell.stopLoupe()
    if (!shell.magnifying) shell.toggleLoupe()
    if (!shell.magnifying) return
    shell.changeLoupe(new CustomEvent('loupe-change', { detail: options }))
    await shell.updateComplete
    if (x === undefined || y === undefined) return
    shell.renderRoot.querySelector<SceneLoupe>('scene-loupe')?.aimAt(x, y)
  }

  /** The things that have one button or key. An undo or a redo returns what it did. */
  async act(action: SceneAction, x?: number, z?: number): Promise<string | undefined> {
    const { shell } = this
    const { lab } = shell
    switch (action) {
      case 'splash':
        shell.splashAt(x, z)
        break
      case 'skip':
        shell.testSkip()
        break
      case 'drop':
        lab.sim.float(new Vector3(x ?? 0, 0, z ?? 3), lab.live)
        lab.invalidate()
        break
      case 'pause':
      case 'resume':
        if (lab.sim.paused !== (action === 'pause')) shell.pause()
        break
      case 'step':
        lab.step()
        lab.invalidate()
        break
      case 'sound_on':
        // Until the first click Chrome keeps a new sound waiting, without an answer.
        if (navigator.userActivation?.hasBeenActive && !lab.audio.enabled) await shell.sound()
        break
      case 'sound_off':
        if (lab.audio.enabled) await shell.sound()
        break
      case 'orbit_on':
      case 'orbit_off':
        if (lab.camera.auto !== (action === 'orbit_on')) shell.bullet()
        break
      case 'reset_view':
        shell.home()
        break
      case 'undo':
      case 'redo':
        return shell.edits[action]()
      case 'douse':
      case 'relight':
        shell.hearthAction(new CustomEvent('hearth-action', { detail: action }))
        break
      default:
        unreachable(action)
    }
    return undefined
  }
}

const degrees = (angle: number) => Number(((angle * 180) / Math.PI).toFixed(2))
const metres = (value: number) => Number(value.toFixed(3))
