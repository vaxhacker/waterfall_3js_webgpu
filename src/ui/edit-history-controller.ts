import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Crossfader, SceneSlot, Side } from '../sim/crossfader'
import { difference, EditHistory, opens, type Line, type StepKind } from '../sim/edit-history'
import { preset, type Settings } from '../sim/settings'
import { GestureWatch } from './gesture-watch'
import { sceneName, stepWords } from './step-words'

/** The scene as the shell holds it now. */
export interface EditedScene {
  readonly ready: boolean
  readonly index: number
  readonly settings: Settings
  /** Stands for the scene until another one loads. */
  readonly owner: object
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
}
export interface HistoryShell extends ReactiveControllerHost {
  readonly edited: EditedScene
  /** End a tour or morph where it is. */
  halt(): void
  arrive(arrival: Arrival): void
  say(message: string): void
}
interface Place {
  owner: object
  line: Line
}
const pause = 1000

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
  private last = { serial: -1, at: 0 }
  private volume: number | undefined

  constructor(private readonly shell: HistoryShell) {
    shell.addController(this)
  }
  hostConnected() {
    this.gesture.connect()
  }
  hostDisconnected() {
    this.gesture.disconnect()
  }
  hostUpdated() {
    if (!this.gesture.held) this.look()
  }

  /** Record what changed since the last look. */
  look() {
    const scene = this.shell.edited
    if (this.paused || !scene.ready) return
    if (!this.history) {
      this.history = new EditHistory(scene.index, scene.settings)
      this.place = { owner: scene.owner, line: this.history.line }
      this.volume = scene.heldVolume
      if (!scene.mix) return
    }
    if (scene.moving) {
      if (scene.moving !== 'score') this.moved = scene.moving
      return
    }
    if (scene.mix) this.lookAtMix(this.history, scene.mix)
    else {
      if (this.sides) this.mixApplied(this.history, scene.owner)
      if (this.place) this.compare(this.history, this.place, scene, scene.owner)
    }
    this.expect = this.moved = undefined
    this.volume = scene.heldVolume
  }

  private compare(history: EditHistory, place: Place, { index, settings }: SceneSlot, owner: object) {
    const { line } = place
    if (line.seen === settings && place.owner === owner) return
    const { gesture, last } = this
    const at = Date.now()
    // Turning the sound on can move the volume. Nobody moved the slider.
    const held = this.shell.edited.heldVolume
    const skip = held !== undefined && held === this.volume && settings.audioLevel === held ? 'audioLevel' : undefined
    if (index === line.visit.index && !this.moved && (place.owner === owner || this.unchanged(line, settings))) {
      const join = gesture.serial === last.serial && at - last.at < pause
      if (history.edit(line, settings, { origin: gesture.origin, at, join, skip })) this.last = { serial: gesture.serial, at }
    } else if (index !== line.visit.index || !this.unchanged(line, settings))
      history.open(line, index, settings, this.expect ?? this.moved ?? 'open', gesture.origin, at)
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
        B: { owner: b, line: history.fork(line, b.index, b.settings, this.gesture.origin) },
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
  private mixApplied(history: EditHistory, owner: object) {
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
    if (!this.settle() || !this.history || id === this.history.line.at) return
    if (id && !this.history.step(id)) return
    this.travel(id)
    this.shell.say(id ? `Now at ${this.words(id)}` : `Back to the start, ${sceneName(this.history.root)}`)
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
    else if (heading === undefined) shell.halt()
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
  private travel(id: number) {
    const { history, shell, place } = this
    if (!history || !place) return
    const { line } = place
    const from = line.visit
    const settings = history.state(id, shell.edited.settings)
    const audioLevel = history.volume(line.at, id, shell.edited.settings.audioLevel)
    history.go(line, id, settings)
    const { visit } = line
    if (visit === from) settings.audioLevel = audioLevel
    this.paused = true
    shell.arrive({ index: visit.index, settings, ...(visit === from ? {} : { loaded: history.loaded(visit, settings) }) })
    this.paused = false
    const { mix, owner, settings: now } = shell.edited
    place.owner = mix ? mix.active : owner
    line.seen = mix ? mix.active.settings : now
    this.moved = this.expect = undefined
    this.volume = shell.edited.heldVolume
    this.gesture.forget()
  }
}
