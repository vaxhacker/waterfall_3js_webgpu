/**
 * The A/B mix as the app has it: opening it, choosing the scene of a side,
 * putting the blend on screen, and ending it in one of three ways.
 * sim/crossfader.ts does the blending and crossfader.ts draws the fader.
 */
import type { ReactiveControllerHost } from 'lit'
import type { AchievementWatch } from '../achievements/watch'
import type { Lab } from '../lab'
import { Crossfader, type Side } from '../sim/crossfader'
import type { Level } from '../sim/event-log'
import type { SlideOptions } from '../sim/slides'
import type { MixAction, SceneCrossfader } from './crossfader'
import type { EditHistoryController } from './edit-history-controller'
import type { SceneOwner } from './loaded-scenes'
import { refreshMix } from './mix-part'
import type { SceneOwners } from './scene-owners'
import { smallScreen } from './small-screen'

/** What the mix needs from the app around it. */
export interface MixShell extends ReactiveControllerHost {
  readonly renderRoot: HTMLElement | DocumentFragment
  readonly lab: Lab
  readonly owners: SceneOwners
  readonly edits: Pick<EditHistoryController, 'paused' | 'mixCancelled'>
  readonly achievements: Pick<AchievementWatch, 'did'>
  /** The transition the person has chosen. */
  readonly options: SlideOptions
  /** A menu, a dialog or another tab is in front of the picture. */
  readonly interrupted: boolean
  /** End the tour, the morph or the mix that is on. */
  resetTrack(): void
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
  private shown: Side | undefined // the side that the app drew last

  // Choosing a scene in the library
  picking: Side | undefined // for this side
  private asked: HTMLElement | undefined // what in Explorer asked for it

  private setAside: Crossfader | undefined // by a performance score

  constructor(private readonly shell: MixShell) {}

  get fader() {
    return this.shell.renderRoot.querySelector<SceneCrossfader>('scene-crossfader')
  }
  /** It shows something of both its scenes. */
  get blended() {
    const mix = this.shell.lab.crossfader
    return !!mix && (!!mix.coverage || (mix.position > 0 && mix.position < 1))
  }

  /** Start a mix, with this scene on the other side. If one is on, show its
   * controls or put them away. */
  open(target?: number) {
    const { shell } = this
    const { lab, owners } = shell
    if (!lab.ready) return
    if (!lab.crossfader || target !== undefined) {
      shell.resetTrack()
      this.original = lab.json()
      const scene = { index: lab.index, settings: lab.settings }
      lab.crossfader = new Crossfader(scene, target, shell.options)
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
  finish(action: MixAction) {
    const { shell, original: snapshot } = this
    const { edits, lab, owners } = shell
    const mix = lab.crossfader
    if (!mix) return
    const original = owners.single
    if (action === 'keep') {
      mix.stop()
      if (mix.position > 0 && mix.position < 1) shell.achievements.did('mix')
      this.folded = true
      refreshMix()
      shell.hint(keptHint)
    } else if (action === 'cancel' && snapshot) {
      // The cancel snapshot can predate a release. Validate it before
      // removing either deck, just as we would for an imported scene.
      edits.paused = true
      try {
        const limit = original.shared ? lab.ownLevel : undefined
        lab.applyScene(snapshot, () => shell.resetTrack(), limit)
        owners.single = original
        // The original may differ from both decks after a swap or a
        // replacement. Only use its preset once the snapshot has validated.
        owners.loaded.usePresetIfMissing(original, lab.index, lab.settings)
      } catch (error) {
        const message = 'The original scene could not be restored. Your mix is still open.'
        shell.hint(message, 'Warning', error)
        return
      } finally {
        edits.paused = false
      }
      edits.mixCancelled()
    } else {
      edits.paused = action === 'cancel'
      shell.resetTrack()
      if (action === 'cancel') {
        owners.loaded.carry(mix.slot('A'), original)
        owners.single = original
        owners.limitVolume()
        lab.index = mix.slot('A').index
        lab.settings = mix.slot('A').settings
        lab.clear()
        edits.paused = false
        edits.mixCancelled()
      }
      lab.invalidate()
    }
    shell.requestUpdate()
    shell.renderRoot.querySelector<HTMLButtonElement>('.mix-launch')?.focus({ preventScroll: true })
  }
  /** The side being edited goes on alone. */
  end() {
    const { lab, owners } = this.shell
    const scene: SceneOwner = {}
    owners.loaded.carry(owners.current, scene)
    if (this.blended) scene.edited = true
    owners.single = scene

    lab.stage.cancel()
    lab.crossfader = undefined
    this.original = undefined
    this.picking = this.shown = undefined
    this.folded = false
  }

  /** Put the blend on screen. `replace` says which side has other settings than before. */
  sync(replace?: 'active' | 'other') {
    const { shell } = this
    const { lab } = shell
    const mix = lab.crossfader
    if (!mix) return
    lab.holdVolume()
    const frame = mix.frame()
    lab.index = frame.index
    lab.settings = frame.settings
    lab.stage.scrub(frame, replace)
    if (replace) lab.audio.clearTail((replace === 'active') === mix.reverse ? 'to' : 'from')
    lab.invalidate()
    // During a throw repaint only the mixer. The shell still refreshes its
    // stats and theme, and Explorer changes sides at the midpoint.
    refreshMix()
    if (this.shown !== mix.side || replace) shell.requestUpdate()
    this.shown = mix.side
  }
  readonly changed = (e: CustomEvent<'active' | undefined>) => this.sync(e.detail)
  /** Before every picture. */
  advance(mix: Crossfader, dt: number) {
    const { lab } = this.shell
    if (!lab.stage.scrubbing) {
      mix.display(lab.settings)
      this.sync()
    } else if (
      mix.moving &&
      !lab.stage.waitingForPartner &&
      !this.shell.interrupted &&
      mix.advance(Math.min(dt, 0.2))
    )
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
    const { lab, owners } = this.shell
    const mix = lab.crossfader
    if (!mix || !this.picking) return false
    mix.choose(this.picking, index)
    owners.limitVolume()
    this.sync(this.picking === mix.side ? 'active' : 'other')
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
}
