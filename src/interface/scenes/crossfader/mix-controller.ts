/**
 * The A/B mix as the app has it: opening it, choosing the scene of a side,
 * putting the blend on screen, and ending it in one of three ways.
 * simulation/scenes/crossfader/crossfader.ts does the blending and crossfader.ts draws the fader.
 */
import type { ReactiveControllerHost } from 'lit'
import type { AchievementWatch } from '../../achievements/watch'
import { landscapes } from '../../../renderer/land/terrain/cache'
import type { Lab } from '../../../lab'
import { Crossfader, opposite, type Side } from '../../../simulation/scenes/crossfader/crossfader'
import { difference } from '../../../simulation/history/edit-history'
import type { Level } from '../../../simulation/events/event-log'
import type { Settings } from '../../../simulation/settings/settings'
import type { MixAction, SceneCrossfader } from './crossfader'
import type { EditHistoryController } from '../../history/edit-history-controller'
import type { SceneOwner } from '../loaded-scenes'
import { refreshMix } from './mix-part'
import type { SceneOwners } from '../scene-owners'
import { smallScreen } from '../../windows/small-screen'
import type { TourController } from '../../tours/tour-controller'

/** What the mix needs from the app around it. */
export interface MixShell extends ReactiveControllerHost {
  readonly renderRoot: HTMLElement | DocumentFragment
  readonly lab: Lab
  readonly owners: SceneOwners
  readonly edits: Pick<EditHistoryController, 'look' | 'mixCancelled' | 'paused'>
  readonly achievements: Pick<AchievementWatch, 'did' | 'returned'>
  readonly tours: Pick<TourController, 'options' | 'reset'>
  /** A menu, a dialog or another tab is in front of the picture. */
  readonly interrupted: boolean
  /** What recipes have set in a scene since it opened. */
  given(owner: SceneOwner): Partial<Settings> | undefined
  /** Only what differs from this start is work by hand. */
  countFrom(owner: SceneOwner, start: Settings): void
  stopLoupe(): void
  menu(name: 'presets' | null): void
  hint(message: string, level?: Level, problem?: unknown): void
  dismissHint(message: string): void
}

const keptHint = 'Mix kept · Select A/B to adjust it'

export class MixController {
  /** The controls are put away while the mix stays on. */
  folded = false
  /** The scene from before the mix, for Cancel. */
  original: string | undefined
  /** What recipes had set in it. */
  originalGiven: Partial<Settings> | undefined
  private shown: Side | undefined // the side that the app drew last

  // Choosing a scene in the library
  picking: Side | undefined // for this side
  private asked: HTMLElement | undefined // what in Explorer asked for it

  private setAside: Crossfader | undefined // by a performance score
  /** An agent asked for a sweep, from a place that the mix has yet to reach. */
  private lateSweep: { mix: Crossfader; position: number; seconds: number } | undefined

  constructor(private readonly shell: MixShell) {}

  get fader() {
    return this.shell.renderRoot.querySelector<SceneCrossfader>('scene-crossfader')
  }

  /** It shows something of both its scenes. */
  get blended() {
    const mix = this.shell.lab.crossfader
    return !!mix && (mix.layered || (mix.position > 0 && mix.position < 1))
  }

  /** Start a mix, with this scene on the other side. If one is on, show its
   * controls or put them away. */
  open(target?: number) {
    const { shell } = this
    const { lab, owners } = shell
    if (!lab.ready) return
    if (!lab.crossfader || target !== undefined) {
      this.keepBlend()
      // A slider can still be held. Its edit belongs to the scene before the mix.
      shell.edits.look()
      this.original = lab.json()
      this.originalGiven = shell.given(owners.single)
      const scene = { index: lab.index, settings: lab.settings }
      lab.crossfader = new Crossfader(scene, target, shell.tours.options)
      owners.loaded.carry(owners.single, lab.crossfader.slot('A'))
    } else if (!this.folded) return this.finish('keep')
    shell.dismissHint(keptHint)
    this.folded = false
    shell.stopLoupe()
    lab.keys.clear()
    shell.menu(null)
    this.sync()
    void shell.updateComplete
      .then(() => this.fader?.updateComplete)
      .then(() => this.fader?.focusSlider())
  }

  /** Show the controls of the mix that is on. */
  async unfold() {
    if (this.folded) this.open()
    await this.shell.updateComplete
    return this.fader
  }

  /** Put the controls away, go on with one scene, or go back to the one from before. */
  finish(action: MixAction) {
    const { shell } = this
    const mix = shell.lab.crossfader
    if (!mix) return
    if (action === 'keep') this.putAway(mix)
    else if (action === 'apply') this.apply(mix)
    else if (!this.cancel(mix)) return
    shell.requestUpdate()
    shell.renderRoot.querySelector<HTMLButtonElement>('.mix-launch')?.focus({ preventScroll: true })
  }

  /** The side being edited goes on alone, with the scene that plays there. */
  end() {
    const { lab, owners } = this.shell
    const { crossfader: mix } = lab
    if (!mix) return
    const scene: SceneOwner = {}
    owners.loaded.carry(mix.shown(mix.side), scene)
    if (this.blended && !mix.switcher) scene.edited = true
    owners.single = scene

    lab.stage.cancel()
    mix.stop()
    lab.crossfader = undefined
    this.original = undefined
    this.picking = this.shown = undefined
    this.lateSweep = undefined
    this.folded = false
  }

  /** Put the blend on screen. `replace` says which side has other settings than before. */
  private readonly readBeat = () => {
    const { audio, sim, live } = this.shell.lab
    return {
      tick: audio.readTick() ?? (sim.signalTime * live.audioTempo) / 15,
      tempo: live.audioTempo,
    }
  }

  sync(replace?: 'active' | 'other') {
    const { shell } = this
    const { lab } = shell
    const mix = lab.crossfader
    if (!mix) return
    mix.readBeat = this.readBeat
    lab.holdVolume()
    let frame = mix.frame()
    if (lab.ready && lab.switching && !lab.stage.scrubbing) {
      // The picture waits for a saved mix. It waits for this change of it now.
      lab.index = frame.index
      lab.settings = frame.settings
      if (replace === 'active') lab.clear()
      else lab.prepareSwitch(lab.settings)
      refreshMix()
      return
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
    if (this.shown !== mix.side || replace) shell.requestUpdate()
    this.shown = mix.side
  }

  /** The scene that was chosen for this side is there. */
  private show(mix: Crossfader, side: Side) {
    this.shell.owners.limitVolume()
    this.sync(side === mix.side ? 'active' : 'other')
  }

  /** What the chosen scenes still lack, asked again after every edit of them. */
  askFor(mix: Crossfader) {
    for (const side of ['A', 'B'] as const) {
      const slot = mix.slot(side)
      if (!slot.before) continue
      const other = mix.shown(opposite(side))
      slot.waiting = landscapes.requestBeside(slot.settings, other.settings)
    }
  }

  readonly changed = ({ detail }: CustomEvent<'active' | 'kept' | undefined>) => {
    if (detail !== 'kept') return this.sync(detail)
    // The blend on screen still has its land. The scene made of it may need another.
    const { lab } = this.shell
    const { settings } = lab
    this.sync()
    lab.follow(settings)
  }

  /** Before every picture. */
  advance(mix: Crossfader, dt: number) {
    const { lab } = this.shell
    if (this.lateSweep && !lab.stage.waitingForPartner) this.startLateSweep(mix, this.lateSweep)
    if (!lab.stage.scrubbing) {
      mix.display(lab.settings)
      this.sync()
      return
    }
    for (const side of mix.arrive()) {
      this.askFor(mix)
      this.show(mix, side)
    }
    if (
      mix.moving &&
      !lab.stage.waitingForPartner &&
      !this.shell.interrupted &&
      mix.advance(Math.min(dt, 0.2))
    )
      this.sync()
  }

  // What an agent asks for. The other scene may still be loading.
  /** 0 is all A and 1 is all B. */
  moveTo(position: number) {
    const { lab } = this.shell
    const mix = lab.crossfader
    this.lateSweep = undefined
    // The page would stand still to build the other scene itself.
    if (lab.stage.waitingForPartner) {
      mix?.follow(position)
      return this.shell.requestUpdate()
    }
    mix?.seek(position)
    this.sync()
  }

  /** Cross to the other side, at the speed of a full pass in this time. */
  sweep(seconds: number) {
    const { lab } = this.shell
    const mix = lab.crossfader
    if (!mix) return
    // Playing now would forget the place it is on its way to.
    const waits = lab.stage.waitingForPartner && mix.moving
    this.lateSweep = waits ? { mix, position: mix.dial, seconds } : undefined
    if (!waits) this.play(mix, seconds)
  }

  /** Finish, and make one scene of the place that was asked for, also before
   * the mix has reached it. */
  finishAsAsked(action: MixAction) {
    const { lab } = this.shell
    const mix = lab.crossfader
    this.lateSweep = undefined
    if (mix && action === 'apply' && lab.stage.waitingForPartner && mix.moving) {
      mix.seek(mix.dial)
      this.sync()
    }
    this.finish(action)
  }

  /** The place is reached, unless someone has moved or closed the mix meanwhile. */
  private startLateSweep(mix: Crossfader, late: NonNullable<MixController['lateSweep']>) {
    this.lateSweep = undefined
    if (mix !== late.mix || !mix.moving || mix.dial !== late.position) return
    mix.seek(late.position)
    this.play(mix, late.seconds)
  }

  /** Once across. */
  private play(mix: Crossfader, seconds: number) {
    mix.loop = false
    mix.seconds = seconds
    mix.play()
    this.sync()
  }

  // Choosing a scene in the library
  readonly chooseEndpoint = (e: CustomEvent<Side>) => {
    const { shell } = this
    this.picking = e.detail
    // The fader takes the keyboard after a choice there. Explorer gets it back.
    const [scene] = e.composedPath()
    const elsewhere = scene instanceof HTMLElement && e.currentTarget !== this.fader
    this.asked = elsewhere ? scene : undefined
    shell.menu('presets')
    if (smallScreen()) return
    void shell.updateComplete.then(() =>
      shell.renderRoot.querySelector('preset-browser')?.shadowRoot?.querySelector('input')?.focus(),
    )
  }

  /** Put this scene on the side that waits for one. False if none does. */
  choose(index: number) {
    const { picking: side, shell } = this
    const mix = shell.lab.crossfader
    if (!mix || !side) return false
    // A deck on screen plays on until the next land and its stone are there.
    // One out of sight changes at once, and the stage waits before it shows it.
    mix.choose(side, index, mix.shows(side))
    this.askFor(mix)
    if (mix.slot(side).waiting) {
      refreshMix()
      shell.requestUpdate()
    } else {
      mix.slot(side).before = undefined
      this.show(mix, side)
    }
    return true
  }

  /** The library closes. Give the keyboard back to whoever asked for a scene.
   * False if nobody gets it. */
  stopChoosing(returnFocus = true) {
    const { shell, asked, picking } = this
    this.picking = this.asked = undefined
    if (!returnFocus) return false
    if (asked) {
      // It can take the keyboard only once the library has closed.
      shell.requestUpdate()
      void shell.updateComplete.then(() => asked.focus({ preventScroll: true }))
    } else if (picking) void this.fader?.focusSlider()
    return !!(asked || picking)
  }

  // A performance score needs the picture for itself
  /** Put the mix aside with its cancel snapshot and the state of its controls. */
  suspend() {
    const { lab } = this.shell
    this.setAside = lab.crossfader
    lab.stage.cancel()
    lab.crossfader = undefined
  }

  /** The score restores both sides as new ones. They keep their edits, so they
   * also need the values those edits started from. */
  resume() {
    const { lab, owners } = this.shell
    for (const side of ['A', 'B'] as const)
      if (this.setAside && lab.crossfader)
        owners.loaded.carry(this.setAside.slot(side), lab.crossfader.slot(side))
    this.setAside = undefined
  }

  get suspended() {
    return !!this.setAside
  }

  // The three ways to finish
  private putAway(mix: Crossfader) {
    const { achievements } = this.shell
    mix.stop()
    if (mix.position > 0 && mix.position < 1) achievements.did('mix')
    this.folded = true
    refreshMix()
    this.shell.hint(keptHint)
  }

  private apply(mix: Crossfader) {
    const { lab } = this.shell
    const { active } = mix
    const { before } = active
    const hurried = mix.hurry(lab.stage.waitingForPartner)
    if (hurried) ({ index: lab.index, settings: lab.settings } = mix.frame())
    this.keepBlend()
    // The deck that goes on has not been on screen yet, so it opens like any other scene.
    if (hurried && (before || mix.active !== active)) lab.clear()
    lab.invalidate()
  }

  /** The mix ends and its blend goes on as a scene of its own. Not for a morph
   * or a tour: those start from the picture that is on screen. */
  private keepBlend() {
    const { lab, tours } = this.shell
    const { blended } = this
    const covered = !!lab.crossfader?.layered || !!lab.crossfader?.switcher
    tours.reset()
    if (blended && !covered) lab.settle()
  }

  /** False if the scene from before cannot be shown. The mix is still on then. */
  private cancel(mix: Crossfader) {
    const { original: snapshot, originalGiven, shell } = this
    const { edits, owners } = shell
    const loaded = owners.loaded.known(owners.single)
    edits.paused = true
    const back = snapshot ? this.restore(snapshot) : this.backToA(mix)
    edits.paused = false
    if (!back) return false
    edits.mixCancelled()
    if (snapshot) this.forgetRecipes(mix, loaded, originalGiven)
    return true
  }

  /** What recipes did to the deck of this scene is gone with the mix. */
  private forgetRecipes(
    mix: Crossfader,
    loaded: Settings | undefined,
    given: Partial<Settings> | undefined,
  ) {
    const { shell } = this
    const { achievements, lab, owners } = shell
    // After an update nobody knows any more how it loaded.
    if (!loaded) return shell.countFrom(owners.single, lab.settings)
    const deck = [mix.slot('A'), mix.slot('B')].find((slot) => owners.loaded.known(slot) === loaded)
    const back = deck
      ? (difference(deck.settings, lab.settings).after as Partial<Settings>)
      : lab.settings
    achievements.returned(loaded, given, back)
  }

  private restore(snapshot: string) {
    const { lab, owners, tours } = this.shell
    const original = owners.single
    try {
      // The cancel snapshot can predate a release. Validate it before
      // removing either deck, just as we would for an imported scene.
      const limit = original.shared ? lab.ownLevel : undefined
      lab.applyScene(snapshot, () => tours.reset(), limit)
      owners.single = original
      // The original may differ from both decks after a swap or a
      // replacement. Only use its preset once the snapshot has validated.
      owners.loaded.usePresetIfMissing(original, lab.index, lab.settings)
      return true
    } catch (error) {
      const message = 'The original scene could not be restored. Your mix is still open.'
      this.shell.hint(message, 'Warning', error)
      return false
    }
  }

  /** Without a snapshot, side A is the scene from before. */
  private backToA(mix: Crossfader) {
    const { lab, owners, tours } = this.shell
    const original = owners.single
    const before = mix.slot('A')
    tours.reset()
    owners.loaded.carry(before, original)
    owners.single = original
    owners.limitVolume()
    lab.index = before.index
    lab.settings = before.settings
    lab.clear()
    lab.invalidate()
    return true
  }
}
