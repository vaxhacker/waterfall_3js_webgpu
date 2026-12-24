import { validateSettings } from '../sim/config'
import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Crossfader, SceneSlot, Side } from '../sim/crossfader'
import { difference, EditHistory, opens, type Line, type StepKind, type Visit } from '../sim/edit-history'
import { preset, type Settings } from '../sim/settings'
import { GestureWatch } from './gesture-watch'
import { HistoryStore } from './history-store'
import type { SceneOwner } from './loaded-scenes'
import { sceneName, stepWords } from './step-words'

/** The scene as the shell holds it now. */
export interface EditedScene {
  readonly ready: boolean
  readonly index: number
  readonly settings: Settings
  /** Stands for the scene until another one loads. */
  readonly owner: SceneOwner
  readonly mix: Crossfader | undefined
  /** Something is changing the scene by itself. */
  readonly moving: 'morph' | 'tour' | 'score' | undefined
  /** The scene a morph is on its way to. */
  readonly heading: number | undefined
  /** The volume the app holds every scene to while sound is on. */
  readonly heldVolume: number | undefined
}
export interface Arrival {
  readonly index: number
  readonly settings: Settings
  /** The scene as it was when it opened, for Reset. Left out if it is still the same one. */
  readonly loaded?: Settings
  /** Someone else made it. */
  readonly shared?: boolean
  /** It is no longer as it was when it opened. */
  readonly edited?: boolean
}
export interface HistoryShell extends ReactiveControllerHost {
  readonly edited: EditedScene
  /** End a tour or morph where it is. */
  halt(): void
  arrive(arrival: Arrival): void
  /** Blend into it, then call `arrived`. */
  morphInto(arrival: Required<Arrival>): void
  say(message: string): void
}
/** A session that was found again after a reload. */
export interface Recovered extends Required<Arrival> {
  readonly link: string
  readonly ceiling: number | undefined
}
interface Place {
  owner: SceneOwner
  line: Line
}
const pause = 1000
const firstStep = ({ index, settings, owner }: EditedScene) => new EditHistory(index, settings, undefined, undefined, !!owner.shared)

/** Records what happens to the scene and takes it back.
 *
 * It looks at the scene after every update of the shell and compares, so no
 * path that changes a setting can be missed. */
export class EditHistoryController implements ReactiveController {
  history: EditHistory | undefined
  /** What the next change is, if the scene alone does not tell. */
  expect: StepKind | undefined
  /** Set while the shell swaps the scene in several moves. */
  paused = false
  private readonly gesture = new GestureWatch(() => this.look())
  private place: Place | undefined
  private sides: Record<Side, Place> | undefined
  /** Where the scene was before the mix, for Cancel. */
  private before: Place | undefined
  private moved: 'morph' | 'tour' | undefined
  /** The step a morph is on its way to, with its settings. */
  private toward: { id: number; settings: Settings } | undefined
  /** Such a morph was stopped, so the screen shows no step at all. */
  private adrift = false
  private last = { serial: -1, at: 0 }
  private volume: number | undefined
  private store: HistoryStore | undefined
  /** Replace what is stored with the next save. */
  private whole = false
  private saving = 0

  constructor(private readonly shell: HistoryShell) {
    shell.addController(this)
  }
  hostConnected() {
    this.gesture.connect()
    window.addEventListener('pagehide', this.save)
  }
  hostDisconnected() {
    this.gesture.disconnect()
    window.removeEventListener('pagehide', this.save)
    this.save()
  }
  hostUpdated() {
    if (!this.gesture.held) this.look()
  }

  /** Find the history this tab had before a reload. It is in place at once.
   * The shell decides whether to show its scene. */
  async recover(display: Settings): Promise<Recovered | undefined> {
    try {
      const { store, kept } = await HistoryStore.open()
      this.store = store
      // Too late to go back if someone is already at work.
      if (!kept || this.history) {
        this.whole = true
        this.later()
        return
      }
      // A copy of another tab's session is new here. So is one that does not fit.
      this.whole = kept.session.id !== store.id
      const { session: { link, ceiling }, steps, session } = kept
      let history: EditHistory
      try {
        history = EditHistory.restore(session, steps, display)
        // The app may have changed since. Never open what it cannot show.
        validateSettings(history.line.seen)
      } catch {
        this.whole = true
        return
      }
      const { line } = history
      if (ceiling !== undefined) line.seen = { ...line.seen, audioLevel: Math.min(ceiling, line.seen.audioLevel) }
      this.begin(history, {})
      if (this.whole) history.all()
      return { ...this.opened(history, line.visit, line.seen), link, ceiling }
    } catch {
      // Private windows and full disks keep nothing. Undo lasts as long as the page.
      return
    }
  }
  /** The recovered scene is on screen. */
  recovered() {
    const { place, shell: { edited } } = this
    if (!place) return
    place.owner = edited.owner
    place.line.seen = edited.settings
    this.volume = edited.heldVolume
  }
  private begin(history: EditHistory, owner: SceneOwner) {
    this.history?.removeEventListener('change', this.later)
    this.history = history
    history.addEventListener('change', this.later)
    this.place = { owner, line: history.line }
    this.volume = this.shell.edited.heldVolume
    this.later()
  }
  /** Forget every step and go on from the scene as it is. */
  clear() {
    const { edited } = this.shell
    if (!this.history || edited.mix || edited.moving) return this.shell.say('Finish the mix, tour or morph first')
    this.whole = true
    this.adrift = false
    this.begin(firstStep(edited), edited.owner)
    this.shell.requestUpdate()
  }
  /** A drag or a held key makes many changes. Store them together. */
  private readonly later = () => {
    this.saving ||= window.setTimeout(this.save, 250)
  }
  private readonly save = () => {
    clearTimeout(this.saving)
    this.saving = 0
    const { store, history, whole } = this
    // Whichever of the two comes last asks again.
    if (!store || !history) return
    this.whole = false
    const { put, drop, history: saved } = history.take()
    store.save({ ...saved, link: location.hash, ceiling: this.shell.edited.heldVolume }, put, drop, whole)
      // Everything is still here. Try once more from the start with the next step.
      .catch(() => { this.whole = true; history.all() })
  }

  /** Record what changed since the last look. */
  look() {
    const scene = this.shell.edited
    if (this.paused || !scene.ready) return
    let { history } = this
    if (!history) {
      history = firstStep(scene)
      this.begin(history, scene.owner)
      if (!scene.mix) return
    }
    if (scene.moving) {
      if (scene.moving !== 'score') this.moved = scene.moving
      return
    }
    if (scene.mix) this.lookAtMix(history, scene.mix)
    else {
      if (this.sides) this.mixApplied(history, scene.owner)
      if (this.place) this.compare(history, this.place, scene, scene.owner)
    }
    this.expect = this.moved = this.toward = undefined
    this.volume = scene.heldVolume
  }

  private compare(history: EditHistory, place: Place, { index, settings }: SceneSlot, owner: SceneOwner) {
    const { line } = place
    if (line.seen === settings && place.owner === owner) return
    const { gesture, last } = this
    const at = Date.now()
    // Turning the sound on can move the volume. Nobody moved the slider.
    const held = this.shell.edited.heldVolume
    // The limit on a scene from someone else can also end, at the level it held.
    const limit = held ?? this.volume
    const skip = limit !== undefined && (held === undefined || held === this.volume) &&
      settings.audioLevel === (held ?? Math.min(line.seen.audioLevel, limit)) ? 'audioLevel' : undefined
    if (index === line.visit.index && !this.moved && (place.owner === owner || this.unchanged(line, settings))) {
      const join = gesture.serial === last.serial && at - last.at < pause
      if (history.edit(line, settings, { origin: gesture.origin, at, join, skip })) this.last = { serial: gesture.serial, at }
    } else if (index !== line.visit.index || !this.unchanged(line, settings))
      history.open(line, index, settings, this.expect ?? this.moved ?? 'open', gesture.origin, at, !!owner.shared)
    place.owner = owner
    line.seen = settings
  }
  private unchanged(line: Line, settings: Settings) {
    return !difference(line.seen, settings).size
  }

  private lookAtMix(history: EditHistory, mix: Crossfader) {
    const a = mix.slot('A'), b = mix.slot('B')
    if (!this.sides) {
      if (!this.place) return
      const { line, owner } = this.place
      this.before = { owner, line: history.follow({ ...line }) }
      this.compare(history, this.place, a, a)
      this.sides = {
        A: this.place,
        B: { owner: b, line: history.fork(line, b.index, b.settings, this.gesture.origin, undefined, !!(b as SceneOwner).shared) },
      }
    } else {
      // Swapping turns the letters round. Each scene keeps its own line.
      const { A, B } = this.sides
      if (A.owner === b || B.owner === a) this.sides = { A: B, B: A }
      this.compare(history, this.sides.A, a, a)
      this.compare(history, this.sides.B, b, b)
    }
    history.select(this.sides[mix.side].line)
    this.place = this.sides[mix.side]
  }
  /** The mix closed and its blend goes on as one scene. */
  private mixApplied(history: EditHistory, owner: SceneOwner) {
    const { index, settings } = this.shell.edited
    this.endMix(history)
    if (!this.place || index !== this.place.line.visit.index) return
    history.edit(this.place.line, settings, { kind: 'mix', origin: this.gesture.origin })
    this.place.owner = owner
  }
  private endMix(history: EditHistory) {
    for (const { line } of this.sides ? [this.sides.A, this.sides.B] : [])
      if (line !== this.place?.line) history.leave(line)
    if (this.before) history.leave(this.before.line)
    this.sides = this.before = undefined
  }
  /** Cancel returned to the scene before the mix. What was tried on both sides stays in the list. */
  mixCancelled() {
    const { history, before } = this
    if (!history || !before || !this.sides) return
    const { line } = before
    this.place = { owner: this.shell.edited.owner, line }
    this.endMix(history)
    history.follow(line)
    line.seen = this.shell.edited.settings
    history.select(line)
  }

  get canUndo() {
    return this.history?.back() !== undefined || !!this.moved
  }
  get canRedo() {
    return this.history?.ahead() !== undefined
  }
  /** What Undo and Redo would do, for their hints. */
  get next() {
    const { history } = this
    const back = history && history.back() !== undefined ? history.step(history.line.at) : undefined
    const ahead = history?.step(history.ahead() ?? -1)
    return { undo: back && stepWords(back).name, redo: ahead && stepWords(ahead).name }
  }
  undo(held = false) {
    if (!this.settle() || !this.history) return
    const { history } = this
    // The morph had not arrived. Undo it alone.
    if (this.adrift) {
      this.travel(history.line.at)
      return this.shell.say(`Back to ${history.line.at ? this.words(history.line.at) : sceneName(history.root)}`)
    }
    const step = history.step(history.line.at)
    const back = history.back()
    if (back === undefined || !step) return this.shell.say('Nothing to undo')
    // A held key must not flash through whole scenes.
    if (held && opens(step)) return
    this.travel(back)
    this.shell.say(opens(step) ? `Back to ${sceneName(history.line.visit)}` : `Undid ${this.words(step.id, true)}`)
  }
  redo(held = false) {
    if (this.shell.edited.moving || !this.settle() || !this.history) return
    const id = this.history.ahead()
    const step = this.history.step(id ?? -1)
    if (id === undefined || !step) return this.shell.say('Nothing to redo')
    if (held && opens(step)) return
    this.travel(id)
    this.shell.say(opens(step) ? `Forward to ${sceneName(step.visit)}` : `Redid ${this.words(id)}`)
  }
  /** Go to any step, on any version. */
  go(id: number) {
    if (!this.has(id) || !this.settle() || !this.history || (id === this.history.line.at && !this.adrift)) return
    this.travel(id)
    this.shell.say(id ? `Now at ${this.words(id)}` : `Back to the start, ${sceneName(this.history.root)}`)
  }
  /** Blend from the picture on screen into any step. */
  morph(id: number) {
    // The two sides of a mix are a blend already.
    if (this.shell.edited.mix) return this.go(id)
    if (!this.has(id) || !this.settle() || !this.history || (id === this.history.line.at && !this.adrift)) return
    const { settings, visit } = this.target(this.history, id)
    this.shell.morphInto(this.opened(this.history, visit, settings))
    this.toward = { id, settings }
  }
  /** The morph is over and its step is on screen. */
  arrived() {
    const { history, place, toward } = this
    if (!history || !place || !toward) return
    history.go(place.line, toward.id, toward.settings)
    this.landed(place)
    // An edit made on the way is a step from here.
    place.line.seen = toward.settings
    this.toward = undefined
  }
  private has(id: number) {
    return id === 0 || !!this.history?.step(id)
  }
  private words(id: number, back = false) {
    const step = this.history?.step(id)
    if (!step) return ''
    const { name, changes } = stepWords(step)
    const [only] = changes.values()
    if (changes.size !== 1 || !only || only.was === only.now) return name
    return back ? `${name}, ${only.now} back to ${only.was}` : `${name}, ${only.was} to ${only.now}`
  }

  /** Finish what is under way, so Undo never skips an edit. */
  private settle() {
    const { shell, history } = this
    const { moving, heading, settings } = shell.edited
    if (!history || !this.place || this.gesture.held || moving === 'score') return false
    if (!moving) this.look()
    else if (this.toward) {
      this.paused = true
      shell.halt()
      this.paused = false
      this.toward = this.moved = undefined
      this.adrift = true
    } else if (heading === undefined) shell.halt()
    else {
      // Redo opens the scene a morph was going to, not the blend it had reached.
      this.paused = true
      shell.halt()
      this.paused = false
      history.open(this.place.line, heading, preset(heading, settings), 'morph', this.gesture.origin)
      this.moved = undefined
    }
    return true
  }
  /** The settings of a step, at the volume in use if it is the same scene. */
  private target(history: EditHistory, id: number) {
    const { line } = history
    const now = this.shell.edited.settings
    const settings = history.state(id, now)
    const visit = history.step(id)?.visit ?? history.root
    if (visit === line.visit) settings.audioLevel = history.volume(line.at, id, now.audioLevel)
    return { settings, visit }
  }
  private opened(history: EditHistory, visit: Visit, settings: Settings): Required<Arrival> {
    const loaded = history.loaded(visit, settings)
    return { index: visit.index, settings, loaded, shared: !!visit.shared, edited: difference(loaded, settings, 'audioLevel').size > 0 }
  }
  private travel(id: number) {
    const { history, shell, place } = this
    if (!history || !place) return
    const { line } = place
    const { settings, visit } = this.target(history, id)
    const same = visit === line.visit && !this.adrift
    history.go(line, id, settings)
    this.paused = true
    shell.arrive(same ? { index: visit.index, settings } : this.opened(history, visit, settings))
    this.paused = false
    this.landed(place)
  }
  private landed(place: Place) {
    const { line } = place
    const { shell } = this
    this.adrift = false
    const { mix, owner, settings: now } = shell.edited
    place.owner = mix ? mix.active : owner
    line.seen = mix ? mix.active.settings : now
    this.moved = this.expect = undefined
    this.volume = shell.edited.heldVolume
    this.gesture.forget()
  }
}
