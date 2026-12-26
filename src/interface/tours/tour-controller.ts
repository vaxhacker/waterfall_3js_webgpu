/**
 * Tours and morphs: whatever takes the app from one scene to another by
 * itself. A tour goes from stop to stop, a morph goes to one scene, and both
 * travel on one SlideTrack. simulation/tours/tours.ts keeps the place in a tour, and the
 * stage of the lab builds and blends the pictures.
 */
import type { ReactiveControllerHost } from 'lit'
import type { AchievementWatch } from '../achievements/watch'
import { landscapes } from '../../renderer/land/terrain/cache'
import type { Lab } from '../../lab'
import { cameraMoves } from '../../simulation/camera/camera'
import type { Drivers, Held } from '../../simulation/modulation/drivers'
import { framingKeys } from '../../simulation/camera/framing'
import { settleTourMacros } from '../../simulation/tours/built-in/macro-sessions'
import { assignable, carryFeedback } from '../../simulation/modulation/modulation'
import { joinTours, randomTour } from '../../simulation/tours/next-tour'
import { RandomScenes } from '../../simulation/scenes/random-scene'
import { applyPatch } from '../../simulation/settings/recipe'
import {
  controls,
  type Parameter,
  preset,
  presets,
  type Settings,
  settingNames,
} from '../../simulation/settings/settings'
import { ShotPath } from '../../simulation/camera/moves/shot'
import {
  carried,
  defaultSlides,
  editUnderway,
  goesAlong,
  isBlend,
  personalKeys,
  type SlideFrame,
  type SlideOptions,
  SlideTrack,
} from '../../simulation/tours/transitions/slides'
import { positionShot } from '../../simulation/tours/tour-scrub'
import {
  type Cue,
  cueSettings,
  type Follow,
  sameStops,
  sameTour,
  sceneIndex,
  type Tour,
  TourPlayer,
  tours,
} from '../../simulation/tours/tours'
import type { Opened, EditedScene, EditHistoryController } from '../history/edit-history-controller'
import type { MixController } from '../scenes/crossfader/mix-controller'
import { present } from '../shell/present'
import type { ProbeController } from '../camera/probe/probe-controller'
import type { SceneOwners } from '../scenes/scene-owners'
import type { SettingGlides } from '../settings/setting-glides'
import { keepFollow, type PlayTourAt, withKeptFollow } from './tours'
import type { WindowController } from '../windows/window-controller'

/** What is built once for a whole scene. */
const rock = (Object.keys(controls) as Parameter[]).filter(
  (key) => !assignable(key) && !framingKeys.some((framing) => framing === key),
)

/** Macros leave alone what someone stronger holds: the hand, and for those of
 * a tour a glide as well. */
export function spareHeld(
  stronger: ReadonlyMap<Parameter, Held> | undefined,
  base: Settings,
  next: Settings,
  patch: Partial<Settings> = {},
) {
  for (const [key, held] of stronger ?? [])
    if (patch[key] === undefined && next[key] !== base[key]) next[key] = held.valueIn(base)
}

/** What tours and morphs need from the app around them. */
export interface TourShell extends ReactiveControllerHost {
  readonly canvas: HTMLCanvasElement
  readonly lab: Lab
  readonly owners: SceneOwners
  readonly mix: Pick<MixController, 'advance' | 'blended' | 'end'>
  readonly windows: Pick<WindowController, 'front' | 'set'>
  readonly probe: Pick<ProbeController, 'end'>
  readonly edits: Pick<EditHistoryController, 'arrived' | 'duringTour' | 'look' | 'paused'>
  readonly edited: Pick<EditedScene, 'moving'>
  readonly achievements: Pick<AchievementWatch, 'did' | 'progress' | 'returned' | 'toured'>
  /** Who moves a setting at this moment, by hand or with a glide. */
  readonly drivers: Pick<Drivers, 'above'>
  readonly glides: Pick<SettingGlides, 'lasting' | 'stay' | 'stop'>
  /** The person asked for less motion. */
  readonly calm: MediaQueryList
  /** A menu, a dialog or another tab is in front of the picture. */
  readonly interrupted: boolean
  tourStopped?(): void
  /** Someone put the controls away. */
  hiddenUI: boolean
  /** Open a scene without a morph. */
  load(index: number, kind: 'browse'): void
  /** The scene on screen was changed by hand, if these differ. */
  noteEdit(before: Settings, after: Settings): void
  /** Stop the time, or let it run again. */
  pause(): void
  stopLoupe(): void
  menu(name: null): void
  updateLayout(): void
  /** A line over the picture. With null the log does not keep it. */
  hint(message: string, level: null | 'Warning'): void
}

export class TourController {
  // On screen
  player: TourPlayer | null = null
  /** The tour is a show, with the controls out of the way. */
  presenting = false
  /** The transition, for a tour and for a morph. */
  readonly track = new SlideTrack((from, to) => {
    const { audio, stage } = this.shell.lab
    stage.retarget(to)
    audio.retarget(from, to)
  })
  options: SlideOptions // the transition the person has chosen

  // On the way to the next stop
  private ahead = 0 // presses of Next still to honor once the transition lands
  private requested = false // the landscape they lead to
  /** The stop on screen, while the player already stands on one that is passed over. */
  private shown: { position: number; elapsed: number } | undefined
  /** The next stop, prepared during the hold. `sound` says whether sound was on. */
  private upcoming: { cue: Cue; settings: Settings; sound: boolean } | undefined
  private readonly shotPath = new ShotPath()

  // A morph
  destination: number | null = null // the preset it is going to
  private arrival: Opened | undefined // a step of the history, in place of a preset
  private afterMorph: number | undefined // where to go from there
  private morphOptions: SlideOptions | undefined
  private readonly randomScenes = new RandomScenes()
  private heading: { to: Settings; from: Settings } | undefined
  private brought: Partial<Settings> = {} // changes supplied by a preset during a blend

  // Waiting
  private owed = 0 // seconds of a transition already spent waiting
  private pressed = false // Next was pressed, and its scene has not begun to come
  private skipped = 0 // consecutive scenes the renderer could not prepare
  private loading: (() => boolean) | undefined // true until the landscape that comes next is built
  private landing: (() => void) | undefined // what happens once the transition is over
  private macrosWait = false // the tour started paused, so its macros come later

  /** The last tours that came at random, newest first. */
  private recent: string[] = []

  constructor(private readonly shell: TourShell) {
    this.options = shell.calm.matches ? { ...defaultSlides, mode: 'Cut' } : defaultSlides
  }

  /** Something that someone else made plays, or is on its way. */
  get shared() {
    return !!this.player?.tour.shared || !!this.arrival?.shared
  }

  /** The tour moves the macros of the scene on screen. */
  get macrosPlay() {
    // Past the middle of a fade the next scene is already on screen.
    return !!(this.track.arriving ? this.player?.tour : this.player?.staged)?.openMacros
  }

  // Starting a tour
  /** Get the first stop of a tour on screen, and wait there for Play. */
  readonly cue = (e: CustomEvent<Tour>) => {
    const selected = e.detail
    // Looking at another tour never ends the one that plays.
    if (this.player && !this.player.cued) return
    this.landing = undefined
    if (this.player && sameTour(this.player.tour, selected)) return
    this.settle(() => {
      this.reset()
      this.player = new TourPlayer(structuredClone(selected), true)
      this.player.cued = true
      this.shell.owners.open()
      this.enter()
    })
  }

  readonly startFromLibrary = (e: CustomEvent<Tour>) => {
    const { player, shell } = this
    if (!player || player.ended || !sameTour(player.tour, e.detail)) return this.play(e.detail)
    // The first stop is already on screen. Resume it without reconstructing
    // the simulation, restarting held notes or losing an orbit adjustment.
    if (player.held) player.toggleHold()
    this.landing = undefined
    shell.achievements.progress.collect('tour', player.tour.name)
    shell.lab.sim.paused = false
    this.showMacros(player.tour)
    shell.menu(null)
    shell.updateLayout()
    shell.canvas.focus({ preventScroll: true })
  }

  /** The windows of settings hold the tour as it was written, not as the list has it. */
  readonly start = ({ detail }: CustomEvent<Tour>) =>
    this.play(withKeptFollow(tours.find(({ name }) => name === detail.name) ?? detail))
  play(tour: Tour, presenting = false) {
    this.shell.menu(null)
    // Play starts the water again, so a tour flows in then too.
    this.shell.lab.sim.paused = false
    this.settle(() => this.open(tour, presenting, true))
  }

  /** A tour from a link opens at its first scene. The others flow in. */
  open(tour: Tour, presenting = false, flowing = false) {
    const { shell } = this
    this.reset()
    if (presenting) {
      shell.probe.end()
      shell.stopLoupe()
    }
    this.presenting = presenting
    this.player = new TourPlayer(tour, presenting)
    shell.owners.open()
    shell.achievements.progress.collect('tour', tour.name)
    if (!presenting) this.showMacros(tour)
    if (flowing) this.enter()
    else this.jumpTo(0)
    shell.lab.sim.paused = false
    shell.menu(null)
    shell.updateLayout()
    shell.canvas.focus({ preventScroll: true })
    if (!presenting) shell.hint(tour.name, null)
  }

  /** Let a transition on screen land first, so that nothing snaps. */
  private settle(then: () => void) {
    const { lab } = this.shell
    if (!this.track.active || lab.sim.paused || !lab.ready) return then()
    this.landing = then
    this.track.hurry()
  }

  /** Flow into the tour from the scene on screen, which runs on until the
   * first one is built. A tour picked while paused cuts, as Next does. */
  private enter(restored = false) {
    const { player, shell } = this
    const { lab } = shell
    if (!player) return
    shell.owners.limitVolume()
    if (!restored && (!lab.ready || lab.sim.paused || (player.tour.fadeIn && !player.cued)))
      this.jumpTo(0)
    else {
      const first = this.planned(player.current)
      player.enter(joinTours(lab.settings, first, shell.calm.matches))
      // After a reload let the current landscape finish first.
      if (lab.ready) this.loading = this.waitFor(first, player.exit)
    }
    shell.updateLayout()
  }

  private showMacros(tour: Tour) {
    const { shell } = this
    this.macrosWait = false
    if (!tour.openMacros) return
    shell.windows.set('macros', true)
    shell.windows.front = 'macros'
    shell.hiddenUI = false
  }

  /** The time runs again. */
  resumed() {
    if (this.macrosWait && this.player) this.showMacros(this.player.tour)
  }

  // From the tour editor
  readonly playFromMarker = ({ detail }: CustomEvent<PlayTourAt>) => {
    const { tour, index, offset } = detail
    if (!Number.isInteger(index) || !tour.cues[index] || !Number.isFinite(offset)) return
    // The editor starts playback here. Scrubbing and seeking within a tour
    // should not bring the panel back after someone has closed it.
    const starting = this.player?.tour !== tour || this.player.cued || this.macrosWait
    if (!this.goesOn(tour)) this.shell.owners.open()
    this.reset()
    this.presenting = false
    this.player = new TourPlayer(tour)
    if (index || offset) this.player.start = undefined
    if (starting && !detail.paused) this.showMacros(tour)
    else if (starting) this.macrosWait = !!tour.openMacros
    this.jumpTo(index, offset)
    this.shell.lab.sim.paused = !!detail.paused
    this.shell.updateLayout()
  }

  /** With its stops edited, or under a new name, it is still the tour that was opened. */
  private goesOn(tour: Tour) {
    const playing = this.player?.tour
    if (!playing) return false
    return playing.name === tour.name || sameStops({ ...tour, name: playing.name }, playing)
  }

  readonly draftPlayback = ({ detail }: CustomEvent<'pause' | 'resume'>) => {
    const { player, shell } = this
    if (!player) return
    if (detail === 'resume' && player.held) player.toggleHold()
    if (shell.lab.sim.paused !== (detail === 'pause')) shell.pause()
    shell.lab.invalidate()
    shell.requestUpdate()
  }

  saved(tour: Tour) {
    this.shell.achievements.toured(tour)
    this.lookAgain()
  }

  // What follows a tour
  /** Let a tour wait for the one on screen to end. Only one waits. */
  private playNext(tour: Tour) {
    const { player, shell } = this
    const { calm, lab } = shell
    if (!player) return
    const first = cueSettings(tour.cues[0]!, lab.settings)
    const begin = () => {
      shell.owners.open()
      this.recent = [tour.name, ...this.recent.slice(0, 19)]
      if (!shell.hiddenUI) shell.hint(tour.name, null)
    }
    player.follow = {
      tour,
      begin,
      get exit() {
        return joinTours(lab.settings, first, calm.matches, player.tour)
      },
    }
    shell.requestUpdate()
  }

  /** Get the tour ready that follows at random. */
  private lookAhead(player: TourPlayer) {
    const { tour } = player
    const { after } = tour
    if (!after || player.follow || player.followed === tour) return
    player.followed = tour
    // Random goes on from there, with the same morph.
    this.playNext({ ...randomTour([tour.name, ...this.recent]), loop: false, after })
  }

  /** Someone changed the follow action of a tour. */
  follow(tour: Tour) {
    const { player } = this
    const live = !!player && sameStops(player.tour, tour)
    if (live) player.setFollow(tour)
    // Whoever changes a tour that came at random means this one time.
    if (!live || !player.atRandom) keepFollow(tour)
    this.lookAgain()
  }

  /** For this time only. The choice that the person made for this tour stays. */
  followOnce(follow: Follow) {
    this.player?.setFollow(follow)
    this.lookAgain()
  }

  /** What follows can be another tour now, or the same one with changes. */
  private lookAgain() {
    if (this.player) this.player.follow = this.player.followed = undefined
    // Forget the scene being prepared, if the tour now ends here.
    if (!this.player?.next) {
      this.upcoming = undefined
      this.shell.lab.stage.cancel()
    }
    this.shell.requestUpdate()
  }

  // From stop to stop
  readonly jumpTo = (position: number, offset?: number) => {
    const { player, shell } = this
    const { lab } = shell
    if (!player) return
    const there = offset === undefined ? player.seek(position) : player.playAt(position, offset)
    if (!there) return
    this.track.reset()
    this.forgetWay()
    present(shell.canvas)
    shell.owners.next(player.tour.shared)
    lab.index = sceneIndex(player.current.scene)
    const target = this.withHeld(this.cueSound(player.current))
    lab.audio.jump(lab.settings, target)
    lab.settings = target
    lab.clear()
    if (offset !== undefined) {
      const cue = player.current
      const frame = player.next && offset >= cue.hold ? this.advance(0, true) : undefined
      positionShot(lab.stage, this.shotPath, cue, target, offset, frame)
      if (!frame && this.loading) this.pendingShot = { cue, target, offset }
    }
    shell.requestUpdate()
  }

  /** A cut to a stop takes along what someone holds, like one that the tour makes. */
  private withHeld(authored: Settings) {
    const { drivers, lab, owners } = this.shell
    const held = carried(drivers.above('tour')?.keys() ?? [], lab.settings, authored)
    if (!held) return authored
    const target = { ...authored, ...held }
    this.shell.noteEdit(authored, target)
    owners.loaded.set(owners.single, authored)
    return target
  }

  readonly step = (direction: -1 | 1) => {
    const { player, shell } = this
    if (!player) return
    const { position, tour } = player
    const back = direction === -1 && this.ahead > 0
    if (!shell.lab.sim.paused && (back || (direction === 1 && player.next))) {
      if (back) this.skip(-1)
      else if (player.departing || this.track.active) {
        // A cold destination already owns the worker before its first
        // frame. Keep that request and the displayed cue together.
        if (player.later(2 + this.ahead)) this.skip(1)
        this.track.hurry()
      } else this.leaveFor(position + 1)
      shell.requestUpdate()
      return
    }
    // While paused, a press cuts. Count the presses that were still waiting.
    const { length } = tour.cues
    // On the way to the next stop, Previous returns to the one before it.
    const dest =
      position + this.ahead + (back || (direction === -1 && player.departing) ? 0 : direction)
    if (!player.follow || dest < (player.wrapping ? 2 * length : length))
      return this.jumpTo(tour.loop || player.wrapping ? (dest + length) % length : dest)
    player.seek(length - 1)
    player.depart()
    this.jumpTo(0)
  }

  /** Whatever was still to come is off. */
  private forgetWay() {
    this.pendingShot = undefined
    this.upcoming = undefined
    this.brought = {}
    this.owed = 0
    this.pressed = false
    this.loading = undefined
    this.landing = undefined
    this.ahead = 0
    this.shown = undefined
  }

  private skip(by: 1 | -1) {
    this.ahead += by
    this.requested = false
  }

  /** Travel from the scene on screen to a later cue, passing over any between. */
  private leaveFor(position: number, pressed = true) {
    const { player } = this
    if (!player) return
    const {
      follow,
      tour: {
        cues: { length },
        loop,
      },
    } = player
    const target = follow
      ? Math.min(position, length)
      : loop
        ? position % length
        : Math.min(position, length - 1)
    if (target === player.position && !player.departing) return
    const before = (target + length - 1) % length
    if (before !== player.position) {
      this.shown ??= { position: player.position, elapsed: player.elapsedHold }
      player.seek(before)
    }
    player.depart()
    // The world on screen keeps running while its successor is built.
    this.owed = 0
    this.pressed = pressed
    this.pendingShot = undefined
    this.loading = this.waitFor(this.planned(player.next!), player.exit)
  }

  readonly hold = () => {
    if (this.player?.ended) return this.play(this.player.tour)
    this.player?.toggleHold()
    this.shell.requestUpdate()
  }

  readonly stop = () => {
    const { shell, player } = this
    const { lab } = shell
    if (
      player?.next &&
      player.exit.mode === 'Video transition' &&
      (lab.stage.progress ?? 0) > 0.5
    ) {
      const foreground = lab.stage.keepForeground()
      if (foreground) {
        lab.settings = foreground
        lab.index = sceneIndex(player.next.scene)
        shell.owners.next(player.tour.shared)
      }
    }
    this.reset()
    shell.menu(null)
    shell.updateLayout()
    shell.canvas.focus({ preventScroll: true })
  }

  readonly exitPresentation = () => {
    this.presenting = false
    this.shell.updateLayout()
  }

  private cueSound(cue: Cue) {
    return this.keepVolume(cueSettings(cue, this.shell.lab.settings))
  }

  /** Respect the listener's master fader when scene mixes change. */
  private keepVolume(settings: Settings) {
    const { lab } = this.shell
    if (!lab.audio.enabled) return settings
    settings.audioLevel = lab.settings.audioLevel
    return settings
  }

  // Morphs
  /** Step through the scenes, from the one a morph is heading for. */
  stepScene(direction: -1 | 1) {
    const { shell } = this
    const { lab } = shell
    if (this.destination === null || this.player || lab.sim.paused)
      return shell.load(lab.index + direction, 'browse')
    const { length } = presets
    const target = ((this.afterMorph ?? this.destination) + direction + length) % length
    if (!this.track.active) return this.morphTo(target, this.morphOptions)
    this.afterMorph = target
    this.track.hurry()
    landscapes.request(preset(target, lab.settings))
    shell.requestUpdate()
  }

  /** Whoever presses the die is waiting, so this is a short morph. */
  readonly randomScene = () =>
    this.settle(() => {
      const { calm, lab } = this.shell
      if (!lab.ready) return
      const index = this.randomScenes.take(lab.index)
      const settings = this.keepVolume(preset(index, lab.settings))
      this.morphInto(
        {
          index,
          settings,
          loaded: settings,
          shared: false,
          edited: false,
          given: undefined,
          sameVisit: false,
        },
        { ...joinTours(lab.settings, settings, calm.matches), out: 0.6, in: 0.9 },
      )
    })

  morphTo(index: number, options?: SlideOptions) {
    this.shell.owners.open()
    this.startMorph(index, preset(index, this.shell.lab.settings), options)
  }

  morphInto(arrival: Opened, options?: SlideOptions) {
    if (!arrival.sameVisit) this.shell.owners.open()
    this.startMorph(arrival.index, arrival.settings, options)
    this.arrival = arrival
    this.shell.owners.limitVolume()
  }

  private startMorph(index: number, settings: Settings, options?: SlideOptions) {
    const { shell } = this
    this.reset()
    this.morphOptions = options
    this.heading = { to: settings, from: shell.lab.settings }
    this.destination = index
    this.loading = this.waitFor(settings, this.transition)
    shell.lab.sim.paused = false
    shell.menu(null)
    shell.lab.invalidate()
    shell.requestUpdate()
  }

  /** A pending choice survives a change of volume, quality or output size. */
  sparesChoice(before: Settings, after: Settings) {
    if (!this.heading || this.track.active) return false
    return settingNames.every(
      (key) =>
        key === 'lfoClock' || after[key] === before[key] || personalKeys.some((one) => one === key),
    )
  }

  /** Carry personal settings changed while the destination was loading. */
  private get chosen() {
    const {
      heading,
      shell: {
        lab: { settings, stage },
      },
    } = this
    if (!heading) return undefined
    const changed = personalKeys.filter((key) => settings[key] !== heading.from[key])
    if (!changed.length) return heading.to
    const to = editUnderway(
      heading.to,
      Object.fromEntries(changed.map((key) => [key, settings[key]])),
    )
    if (changed.every((key) => key === 'audioLevel')) stage.retarget(to)
    this.heading = { to, from: settings }
    return to
  }

  /** A manual choice should show progress. An automatic hold ending should not. */
  readonly awaitsChoice = () =>
    !!this.loading &&
    !this.shell.lab.sim.paused &&
    (this.destination !== null ||
      this.pressed ||
      (!!this.player?.entering && !this.player.atRandom))

  private waitFor(target: Settings, { mode, waterReveal }: SlideOptions) {
    const { lab } = this.shell
    const waiting = () => lab.stage.awaits(target, mode, lab.settings, waterReveal)
    return waiting() ? waiting : undefined
  }

  /** What presets changed for us can survive arrival without counting as a manual edit. */
  rememberPreset(given: Partial<Settings> | undefined) {
    if (given && this.track.active) this.brought = { ...this.brought, ...given }
  }

  /** The scene that may come next, so that its landscape is ready. */
  suggest(neighbor: () => Settings | undefined) {
    const { lab } = this.shell
    if (lab.crossfader || this.track.active) return
    const next = this.randomScenes.after(lab.index)
    if (!this.player) return next === undefined ? neighbor() : preset(next, lab.settings)
    // Cache the opening during the final hold. Replaying a one-shot show
    // should stay as responsive as advancing through its middle.
    const cue = this.player.next ?? this.player.tour.cues[0]
    return cue && cueSettings(cue, lab.settings)
  }

  // Someone changes a setting while a tour plays
  /** The tour plays on without what was changed here. Its next scene takes that
   * back. Of the changes, `set` is what they chose. The rest came with it. */
  edit(settings: Settings, set: Partial<Settings>) {
    const { track } = this
    const { edits, lab, owners } = this.shell
    const { settings: before, stage } = lab
    // The step this makes keeps the blend, with what is shared in it.
    if (track.active && owners.fromOthers) owners.current.shared = true
    edits.duringTour(before, settings, (scene, first) => this.settled(scene, first))
    if (cameraMoves.some((key) => settings[key] !== before[key])) owners.single.steered = true

    lab.settings = settings
    if (track.active) lab.settings = this.takeOnTheWay(before, settings, set)
    owners.newRock ||=
      stage.renderer?.matches(lab.settings) === false ||
      (!!track.blend && stage.outgrown(track.blend.to))
  }

  /** The same during a transition. Returns the scene to show. */
  private takeOnTheWay(before: Settings, settings: Settings, set: Partial<Settings>) {
    const change: Record<string, unknown> = {}
    for (const key of settingNames) if (settings[key] !== before[key]) change[key] = settings[key]
    // What came with a choice goes where that goes: a theme has its colors and
    // a macro its settings, but a liquid leaves its viscosity in this scene.
    const chosen = Object.entries(set).filter(([key]) => goesAlong(key))
    const along = applyPatch(before, Object.fromEntries(chosen))
    const shown = this.track.take(change, (key) => along[key] !== before[key])
    return shown ?? carryFeedback(settings, editUnderway(before, settings))
  }

  /** The scene as stopping the tour leaves it. */
  private settled(settings: Settings, first = false) {
    if (!this.macrosPlay) return settings
    const { drivers, lab } = this.shell
    let held = drivers.above('tour')
    if (first && held)
      held = new Map([...held].map(([key, { before }]) => [key, { valueIn: before, before }]))
    const next = settleTourMacros(settings, lab.sim.signalTime, lab.chain, held)
    spareHeld(held, settings, next)
    return next
  }

  /** End the tour, the morph or the mix that is on. The scene on screen goes on alone. */
  reset() {
    const { shell } = this
    const { edits, glides, lab, owners } = shell
    const mix = lab.crossfader
    // A tour, a morph or a mix that ends here is a step before what comes next.
    const ends = !!shell.edited.moving || !!mix
    lab.audio.cancelTransition()
    // Stopping between two scenes keeps the blend, with what is shared in it.
    if (lab.stage.blackout) {
      lab.stage.blackout = 0
      lab.invalidate()
    }
    const shared =
      (mix ? shell.mix.blended && !mix.switcher : this.track.active) && owners.fromOthers
    if (mix) shell.mix.end()
    // A move that someone started is stronger than the tour, and outlasts it.
    const moves = !!this.player && glides.lasting
    if (this.player) {
      if (this.macrosPlay) {
        lab.settings = this.settled(lab.settings)
        lab.invalidate()
      }
      this.player = null
      shell.tourStopped?.()
      this.macrosWait = false
      if (this.presenting) this.exitPresentation()
    }
    this.forgetWay()
    this.destination = null
    this.arrival = undefined
    this.afterMorph = undefined
    this.morphOptions = undefined
    this.heading = undefined
    this.skipped = 0
    // Stopping between two scenes keeps the blend. It is a scene of its own.
    if (this.track.active) {
      const blend = lab.settle()
      // Undo supplies the original itself.
      if (edits.paused) owners.loaded.forget(owners.single)
      else owners.loaded.set(owners.single, blend)
    }
    if (shared) owners.single.shared = true
    owners.limitVolume()
    if (this.track.active || lab.stage.preparing) {
      lab.stage.cancel()
      present(shell.canvas)
    }
    this.track.reset()
    if (moves) glides.stay()
    if (ends) edits.look()
  }

  // Before every picture
  /** Take one step. An A/B mix never runs together with a tour or a morph. */
  readonly advance = (dt: number, seeking = false) => {
    const { lab } = this.shell
    const shot = this.pendingShot
    const frame = this.stepTour(shot && lab.sim.paused ? 0 : dt, seeking || !!shot)
    if (frame && shot && this.pendingShot === shot) {
      this.pendingShot = undefined
      positionShot(lab.stage, this.shotPath, shot.cue, shot.target, shot.offset, frame)
      lab.invalidate()
    }
    lab.stage.blackout = this.player?.blackout ?? 0
    return frame
  }

  private pendingShot: { cue: Cue; target: Settings; offset: number } | undefined
  private stepTour(dt: number, seeking: boolean) {
    const { player, shell } = this
    const { lab } = shell
    if (lab.crossfader) return void shell.mix.advance(lab.crossfader, dt)
    if (player) this.lookAhead(player)

    const idle = !player && this.destination === null
    if (idle || (!seeking && lab.sim.paused) || shell.interrupted) {
      player?.disarm()
      return
    }
    // Keep the outgoing world running while a cold destination loads.
    if (this.loading?.()) return
    this.loading = undefined

    const elapsed = Math.min(dt, 0.2)
    const next = player?.next
    const time = player ? this.passTime(player, elapsed) : elapsed
    if (time === undefined) {
      if (player && next) this.prepare(player, next, elapsed)
      return
    }
    if (player && !next) {
      shell.achievements.did('tour-end')
      if (!player.ended) this.reset()
      shell.requestUpdate()
      return
    }

    const options = this.transition
    const target = this.track.active ? undefined : next ? this.planned(next) : this.chosen
    if (player && this.waitsForRock(target, options)) {
      this.owed += time
      return
    }
    if (target) {
      // Seeking across a transition cuts straight to the chosen frame.
      const waiting = seeking
        ? landscapes.shaders(target) && (() => !!landscapes.shaders(target))
        : this.waitFor(target, options)
      if (waiting) {
        this.loading = waiting
        this.owed += time
        return
      }
      if (!seeking && lab.stage.refused) return this.passOver()
    }
    // An immediate exit has no dwell in which to build its destination.
    // Use the preceding transition, including the wrap of a looping tour.
    if (player && !this.track.active && next?.hold === 0 && !this.ahead) {
      const after = player.later(2)
      if (after) landscapes.prefetch(this.cueSound(after))
    }
    const owed = player ? this.owed : 0
    this.owed = 0
    this.pressed = false
    const frame = this.track.advance(
      time + owed,
      lab.index,
      lab.settings,
      options,
      this.destination ?? (next ? sceneIndex(next.scene) : undefined),
      target,
      player ? [...(shell.drivers.above('tour')?.keys() ?? [])] : undefined,
    )
    if (!frame) return
    this.show(frame)
    shell.requestUpdate()
    return frame
  }

  /** The page stands still if it has to build new rock itself. A fade shows the
   * rock that is there until the worker is done. A blend waits, and then this
   * is true. What is held as it begins can need other land in the next scene. */
  private waitsForRock(target: Settings | undefined, { mode }: SlideOptions) {
    const { drivers, glides, lab, owners } = this.shell
    const { active, blend: running } = this.track
    const next = !active && isBlend(mode) ? target : undefined
    const held = next && drivers.above('tour')
    if (!owners.newRock && !held) return false

    const { settings: from } = lab
    const to = held ? { ...next, ...carried(held.keys(), from, next) } : next
    const blend = active ? running : to && { from, to }
    if (blend) {
      // Rock does not go along. A glide of it would hold up the tour for as long as it lasts.
      if (owners.newRock) glides.stop(rock)
      this.loading = lab.stage.lacking(from, blend.from, blend.to)
      if (this.loading) return true
    }
    owners.newRock = false
    return false
  }

  /** Let a tour run on. Returns the time to spend on a transition, if one is due. */
  private passTime(player: TourPlayer, elapsed: number) {
    const { achievements, lab } = this.shell
    if (!player.held && !player.departing) {
      const start = player.elapsedHold
      this.advanceShot(player.current, start, start + elapsed)
    }
    const { chain } = lab
    const attack = chain.mode && chain.mode !== 'Water' ? chain.accent : undefined
    const playing = player.tour
    const time = player.tick(elapsed, attack)
    if (player.tour === playing) return time

    // The tour that waited takes over. Its first stop uses the same readiness check.
    if (!playing.loop) achievements.did('tour-end')
    return time
  }

  /** A failed shader must not replace a working scene. Try at most one lap. */
  private passOver(): undefined {
    const { player, shell } = this
    if (player && !player.entering && player.later(2) && ++this.skipped < player.tour.cues.length) {
      shell.lab.stage.cancel()
      this.leaveFor(player.position + 2, false)
      shell.hint(
        'A scene of this tour could not be prepared. It goes on to the next one.',
        'Warning',
      )
      return
    }
    this.reset()
    shell.updateLayout()
    shell.hint('The next scene could not be prepared. This one stays.', 'Warning')
  }

  private readonly stops = new WeakMap<Cue, Settings>()

  /** Prepare the following stops once each while the nearer one is in flight. */
  readonly comingStops = () =>
    [2, 3, 4]
      .flatMap((steps) => this.player?.later(steps) ?? [])
      .map((cue) => {
        const settings = this.stops.get(cue) ?? cueSettings(cue, this.shell.lab.settings)
        this.stops.set(cue, settings)
        return settings
      })

  private advanceShot({ shot, hold }: Cue, start: number, end: number) {
    const { lab } = this.shell
    if (shot && hold > 0)
      this.shotPath.advance(lab.camera, lab.settings, shot, start / hold, end / hold)
  }

  /** Get the next stop ready while this one holds. */
  private prepare(player: TourPlayer, next: Cue, elapsed: number) {
    const { settings, stage } = this.shell.lab
    const target = this.planned(next)
    const { mode, waterReveal } = player.exit
    const left = player.holdRemaining
    stage.prepare(
      target,
      isBlend(mode),
      left,
      elapsed,
      mode === 'Video transition' ? undefined : settings,
      waterReveal,
    )
  }

  /** The next stop, with the quality, output size and volume that are in use. */
  private planned(next: Cue) {
    const { audio, settings, stage } = this.shell.lab
    const { quality, hdr, size, audioLevel } = settings
    const sound = audio.enabled
    const plan = this.upcoming
    if (
      plan?.cue !== next ||
      plan.sound !== sound ||
      plan.settings.quality !== quality ||
      plan.settings.hdr !== hdr ||
      plan.settings.size !== size
    ) {
      const fresh = { cue: next, settings: this.cueSound(next), sound }
      this.upcoming = fresh
      return fresh.settings
    }
    if ((sound || next.keepVolume) && plan.settings.audioLevel !== audioLevel) {
      // The world that is ready can stay. Only its volume is new.
      plan.settings = { ...plan.settings, audioLevel }
      stage.retarget(plan.settings)
    }
    return plan.settings
  }

  /** How the transition looks. A morph takes what was chosen for it. */
  private get transition(): SlideOptions {
    if (this.destination === null)
      return this.player ? { ...this.player.exit, hold: 0 } : this.options
    const chosen = this.morphOptions ?? this.options
    const blend = isBlend(chosen.mode) ? chosen.mode : 'Cascade morph'
    const options = { ...chosen, hold: 0, mode: this.morphOptions?.mode ?? blend }
    if (options.out + options.in === 0) options.in = options.out = 0.75
    return options
  }

  /** Put a picture of the transition on screen, and go on from there if it was the last. */
  private show(frame: SlideFrame) {
    const { canvas, lab } = this.shell
    lab.index = frame.index
    lab.audio.transition(lab.settings, frame)
    lab.settings = frame.settings
    // The next stop may have been prepared before the sound came on.
    lab.holdVolume()
    lab.stage.transition(frame)
    if (frame.swap && frame.authored && !isBlend(frame.mode)) lab.arrive(frame.authored)
    if (!frame.complete && this.ahead) this.hurryOn(frame)
    const onward = frame.complete ? this.arrive(frame) : undefined
    if (frame.swap) lab.invalidate()
    present(canvas, frame)

    const { landing } = this
    if (frame.complete && landing) {
      this.landing = undefined
      landing()
    } else if (onward !== undefined && onward !== frame.index)
      this.morphTo(onward, this.morphOptions)
  }

  /** Next was pressed again while this transition ran. */
  private hurryOn(frame: SlideFrame) {
    const passed = this.player?.later(1 + this.ahead)
    if (!passed) return
    this.track.hurry()
    // Build the scene the presses lead to while this one lands. A phone
    // caches one landscape, so wait until this transition has used its own.
    if (this.requested || !(isBlend(frame.mode) || frame.incoming)) return
    this.requested = true
    landscapes.request(this.cueSound(passed))
  }

  /** The transition is over. Returns the scene to morph to next, if one was asked for. */
  private arrive({ authored }: SlideFrame) {
    const { player, shell } = this
    const { achievements, edits, lab, owners } = shell
    const onward = player ? undefined : this.afterMorph
    this.skipped = 0
    owners.next(player?.tour.shared)
    if (authored) {
      owners.single.edited = true
      owners.loaded.set(owners.single, authored)
      const kept = Object.entries(this.brought).filter(
        ([key, value]) => lab.settings[key as keyof Settings] === value,
      )
      achievements.returned(
        owners.loaded.known(owners.single),
        kept.length ? Object.fromEntries(kept) : undefined,
      )
      // A lake cliff arrived with the rock of the scene as it was made.
      lab.settle()
    }
    this.destination = null
    this.afterMorph = undefined
    this.upcoming = undefined
    this.heading = undefined
    this.brought = {}
    if (this.arrival) {
      const { loaded, shared, edited, given } = this.arrival
      Object.assign(owners.single, { shared, edited })
      owners.loaded.set(owners.single, loaded)
      achievements.returned(owners.loaded.known(owners.single), given)
      this.arrival = undefined
      edits.arrived()
    }
    if (player) {
      player.advance()
      this.shown = undefined
      // The first fraction of this hold can fall inside the callback
      // that completed the previous transition.
      this.advanceShot(player.current, 0, player.elapsedHold)
      if (this.ahead) this.leaveFor(player.position + this.ahead)
      this.ahead = 0
    }
    return onward
  }

  // Over a reload
  /** Past the middle of a fade the next stop is already on screen. */
  get arrived() {
    return !!this.player?.next && this.track.arriving
  }

  snapshot() {
    const { arrived, player } = this
    return {
      tour: player?.tour,
      // The scene on screen comes before all of its stops.
      entering: !!player?.entering && !arrived,
      position: player && (arrived ? player.coming : (this.shown?.position ?? player.position)),
      elapsed: arrived ? 0 : (this.shown?.elapsed ?? player?.elapsedHold),
      manual: player?.manual,
      held: arrived ? undefined : player?.held,
      fadeState: arrived && player?.wrapping ? ('opened' as const) : player?.fadeState,
      cued: player?.cued,
      randomTours: this.recent,
      atRandom: player?.atRandom,
      presenting: this.presenting,
      options: this.options,
    }
  }

  /** Go on with a tour where it was. Throws if its scene is not the one on screen. */
  restore(tour: Tour, state: Partial<ReturnType<TourController['snapshot']>> & { next?: unknown }) {
    const player = new TourPlayer(tour, !!state.manual)
    if (
      !state.entering &&
      (!player.seek(state.position ?? 0, state.elapsed) ||
        sceneIndex(player.current.scene) !== this.shell.lab.index)
    )
      throw Error('Unavailable cue')
    if (typeof state.held === 'boolean' && player.held !== state.held) player.toggleHold()
    player.restoreFadeState(state.fadeState)
    player.cued = !!state.cued
    // It goes on where it was. One that still waits to start has its title.
    if (!player.cued) player.start = undefined
    this.player = player
    this.presenting = !!state.presenting
    if (state.entering) this.enter(true)
    player.atRandom = !!state.atRandom
    this.recent = state.randomTours ?? []
    // Version 1.4 had a button for a random tour.
    if (state.next === true) player.setFollow({ loop: false, after: {} })
  }
}
