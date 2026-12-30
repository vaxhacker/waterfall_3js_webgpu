import { rememberArrivals, restoreArrivals } from '@waterfallsim/studio/scene/arrival'
import { validateSettings } from '@waterfallsim/studio/scene/config'
import type { ReactiveController, ReactiveControllerHost } from 'lit'
import type { Crossfader, SceneSlot, Side } from '@waterfallsim/studio/scene/crossfader'
import { difference, EditHistory, opens, type Line, type SavedStep, type StepKind, type Values } from '@waterfallsim/studio/scene/edit-history'
import { preset, type Settings } from '@waterfallsim/studio/scene/settings'
import { LiveLevels } from '@waterfallsim/studio/scene/listener-controls'
import { onPatternClock } from '@waterfallsim/studio/scene/px24'
import { GestureWatch } from '@waterfallsim/studio/ui/gesture-watch'
import { HistoryStore, type EarlierSession, type StoredStep } from '@waterfallsim/studio/ui/history-store'
import { sceneToken, type SceneOwner } from '@waterfallsim/studio/ui/loaded-scenes'
import { sceneName, stepWords } from '@waterfallsim/studio/ui/step-words'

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
  /** Undoing a master fader move can restore different levels on A and B. */
  readonly otherLevel?: number | undefined
  readonly index: number
  readonly settings: Settings
  /** The scene as it was when it opened, for Reset. Left out if it is still the same one. */
  readonly loaded?: Settings
  /** The same for a scene that goes on, in case nobody has noted it yet. */
  readonly start?: Settings
  /** Someone else made it. */
  readonly shared?: boolean
  /** It is no longer as it was when it opened. */
  readonly edited?: boolean
  /** What recipes had set in it by then, and nobody by hand. */
  readonly given?: Partial<Settings> | undefined
  /** Only a step within the scene that is open, so nothing else is opened. */
  readonly sameVisit?: boolean
}
/** A step that is opened as a scene of its own. */
export type Opened = Required<Omit<Arrival, 'start' | 'otherLevel'>>
export interface HistoryShell extends ReactiveControllerHost {
  readonly edited: EditedScene
  /** What recipes have set in a scene since it opened. */
  given(owner: SceneOwner): Partial<Settings> | undefined
  /** End a tour or morph where it is. */
  halt(): void
  arrive(arrival: Arrival, bank?: SceneSlot): void
  restoreLevel(level: number): void
  /** Blend into it, then call `arrived`. */
  morphInto(arrival: Opened): void
  say(message: string): void
}
/** A session that was found again after a reload. */
export interface Recovered extends Opened {
  readonly link: string
  readonly ceiling: number | undefined
}
/** The sessions of other tabs, open or closed. None of this ever fails. What
 * cannot be read is not there. */
export interface Sessions {
  list(): Promise<readonly EarlierSession[]>
  open(id: string): Promise<EditHistory | undefined>
  remove(id: string): Promise<boolean>
  /** Wait until one of these is no longer open in a tab. Fails once it is aborted. */
  closed(ids: readonly string[], signal: AbortSignal): Promise<void>
}
/** A step of an earlier session to go to, or to blend into. */
export interface Reopening {
  readonly history: EditHistory
  readonly step: number
  readonly blend: boolean
}
interface Place {
  owner: SceneOwner
  line: Line
}
const pause = 1000
const visitOf = (history: EditHistory, id: number) => history.step(id)?.visit ?? history.root
// Root and each immutable step identify a branch even when their levels match.
const checkpoint = (history: EditHistory, line: Line) => history.step(line.at) ?? history.root
/** While muted, a scene from someone else shows the volume it was saved with.
 * A step keeps what the listener would have heard, so Undo is never louder. */
const audible = (settings: Settings, limit: number | undefined) =>
  limit !== undefined && settings.audioLevel > limit ? { ...settings, audioLevel: limit } : settings
type Given = Map<number, Partial<Settings> | undefined>
/** What recipes had set by each stored step. How the scene opened is part of it,
 * for a shell that knows no more than its preset. If a step does not say, all
 * that it changed is. */
function readGiven(history: EditHistory, steps: readonly StoredStep[]) {
  const all: Given = new Map([[0, history.root.loaded as Partial<Settings>]])
  for (const { id, given, ...stored } of [...steps].sort((a, b) => a.id - b.id)) {
    const { loaded, reset } = visitOf(history, id)
    const opened = reset ? { ...loaded, ...reset } : loaded
    const before = opens(stored) ? opened : all.get(stored.parent)
    all.set(id, (given === null ? before : given ? { ...opened, ...given } : { ...before, ...stored.after }) as Partial<Settings>)
  }
  return all
}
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
  /** The last edit made in the tour that plays. */
  private tourEdit: number | undefined
  /** What the steps add up to, while a drag leaves out what the tour moves. */
  private told: Settings | undefined
  /** The step a morph is on its way to: its settings, and how it is recorded. */
  private toward: { settings: Settings; land(line: Line): void } | undefined
  /** The visit that the last such morph went to. */
  private morphVisit: Line['visit'] | undefined
  /** Such a morph was stopped, so the screen shows no step at all. */
  private adrift = false
  // Comparing deck A must not make deck B's previous step look like
  // part of this gesture. Each history line tracks its own last edit.
  private last = new WeakMap<Line, { serial: number; at: number }>()
  /** What recipes had set by each step. */
  private given: Given = new Map()
  private volume: number | undefined
  private store: HistoryStore | undefined
  private answered: (store?: HistoryStore) => void = () => undefined
  /** The store once the disk has answered, or nothing if it keeps nothing. */
  private readonly stored = new Promise<HistoryStore | undefined>((resolve) => { this.answered = resolve })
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

  /** Find the history this tab had before a reload and go on with it. The
   * shell decides whether to `show` its scene. If it does not, the scene on
   * screen is the next step. */
  async recover(show: (found: Recovered) => void) {
    try {
      // A link may have opened before the disk answers. Remember which
      // visit it started even if the first paint consumes the hint.
      const linked = this.expect === 'link' ? this.shell.edited.owner : undefined
      const { store, kept } = await HistoryStore.open()
      // Too late to go back if someone is already at work. Both histories stay.
      this.store = kept && this.history?.size ? await store.renew() : store
      if (!kept || this.history?.size) {
        this.whole = true
        this.later()
        return
      }
      // A copy of another tab's session is new here. So is one that does not fit.
      this.whole = kept.session.id !== store.id
      const { session: { link, ceiling }, steps, session } = kept
      let history: EditHistory, found: Opened, given: Given
      try {
        history = EditHistory.restore(session, steps, this.shell.edited.settings)
        given = readGiven(history, steps)
        // The app may have changed since. Never open what it cannot show.
        found = this.opened(history, history.line.at, audible(history.line.seen, ceiling), given.get(history.line.at))
      } catch {
        // It joins the earlier sessions, with what can still be read of it.
        if (!this.whole) this.store = await store.renew()
        this.whole = true
        return
      }
      history.line.seen = found.settings
      this.begin(history, {}, given)
      if (this.whole) history.all()
      // An update has brought the scene back by itself. While muted, one from
      // someone else has the volume it was saved with there.
      const { edited } = this.shell
      if (edited.owner === linked) this.expect = 'link'
      else if (!this.expect && found.shared && edited.owner.shared && edited.index === found.index &&
        !difference(found.settings, edited.settings, 'audioLevel').size) this.recovered()
      show({ ...found, link, ceiling })
    } catch {
      // Private windows and full disks keep nothing. Undo lasts as long as the page.
    } finally {
      this.answered(this.store)
    }
  }
  private readonly damaged = new Set<string>()
  /** What recipes had set in the earlier sessions that were opened. */
  private readonly reviewed = new WeakMap<EditHistory, Given>()
  readonly sessions: Sessions = {
    list: async () => {
      const found = await (await this.stored)?.list().catch(() => [])
      return found?.filter(({ id }) => !this.damaged.has(id)) ?? []
    },
    open: async (id) => {
      try {
        const kept = await (await this.stored)?.read(id)
        if (kept) {
          const history = EditHistory.review(kept.session, kept.steps, this.shell.edited.settings, stepWords)
          this.reviewed.set(history, readGiven(history, kept.steps.filter(({ id: step }) => history.step(step))))
          return history
        }
      } catch {
        this.damaged.add(id)
      }
      return void this.shell.say('This session could not be opened')
    },
    remove: async (id) => {
      const store = await this.stored
      return store?.remove(id).catch(() => false) ?? false
    },
    closed: async (ids, signal) => (await this.stored)?.closed(ids, signal),
  }
  /** The recovered scene is on screen. */
  recovered() {
    const { place, shell: { edited } } = this
    if (!place) return
    place.owner = edited.owner
    place.line.seen = edited.settings
    this.volume = edited.heldVolume
    this.expect = undefined
  }
  private begin(history: EditHistory, owner: SceneOwner, given: Given = new Map([[history.line.at, this.shell.given(owner)]])) {
    this.history?.removeEventListener('change', this.later)
    this.history = history
    history.addEventListener('change', this.later)
    this.place = { owner, line: history.line }
    rememberArrivals(checkpoint(history, history.line), sceneToken(owner))
    this.given = given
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
    // The tab may go away before the frame that records the last release.
    this.gesture.flush()
    clearTimeout(this.saving)
    this.saving = 0
    const { store, history, whole } = this
    // Whichever of the two comes last asks again.
    if (!store || !history) return
    this.whole = false
    const { put, drop, history: saved } = history.take()
    store.save({ ...saved, link: location.hash, ceiling: this.shell.edited.heldVolume }, put.map(this.withGiven), drop, whole)
      // Keep the full history for the next edit or the store's one quota retry.
      .catch(async (error: unknown) => {
        this.whole = true
        history.all()
        if (await store.makeRoom(error).catch(() => false)) this.later()
      })
  }

  /** A slow change makes one step on each line it touches. */
  private runs = new WeakMap<Line, number>()
  private liveLevels: LiveLevels | undefined
  private masterGesture: { serial: number; at: number; glide: boolean } | undefined
  private running: ReadonlySet<string> | undefined
  private runSerial = -1
  /** What it has set while a button is down. */
  private went: Values = {}
  /** The next edit is made by a slow change of these settings. All it does is
   * one step, unless someone does something else on the way. */
  goOn(first: boolean, keys: Iterable<string>) {
    const { gesture } = this
    if (!gesture.held) this.look()
    if (first) {
      this.runs = new WeakMap()
      this.masterGesture = undefined
    }
    // What was done by hand before has a step now. Only a drag that begins later can get into it.
    if (first || !gesture.held) this.runSerial = gesture.serial
    const names = new Set(keys)
    this.running = names.size ? names : undefined
  }
  /** The slow change has made its edit. A macro moves other settings along, and they belong to it too. */
  wentOn(from: Settings, to: Settings) {
    // Otherwise the next look comes before anyone can do something.
    if (this.gesture.held) this.went = { ...this.went, ...difference(from, to).after }
  }
  /** The next edit is a step of its own, however soon it comes. A drag goes on as one. */
  apart() {
    if (this.gesture.held) return
    this.masterGesture = undefined
    this.look()
    this.last = new WeakMap()
  }
  private readonly withGiven = (step: SavedStep): StoredStep => {
    const given = this.given.get(step.id)
    return { ...step, given: given && (opens(step) || given !== this.given.get(step.parent)) ? given : null }
  }
  /** The fader owns a single gesture. Take its history before projecting
   * the new setting onto the two decks, even during a held drag. */
  master(level: number, apply: () => void) {
    const { history, gesture } = this
    const { mix, moving, settings, heldVolume } = this.shell.edited
    if (!history || this.paused || (!mix && moving !== 'tour' && moving !== 'morph')) return apply()
    const at = Date.now(), glide = !!this.running?.has('audioLevel')
    const last = this.masterGesture
    const join = !!last && (glide ? last.glide :
      !last.glide && last.serial === gesture.serial && (gesture.held || at - last.at < pause))
    this.masterGesture = { serial: gesture.serial, at, glide }
    if (!mix) {
      this.liveLevels ??= new LiveLevels()
      this.liveLevels.record(audible(settings, heldVolume).audioLevel, level, join)
      apply()
      return
    }
    this.lookAtMix(history, mix)
    if (!this.sides) return apply()
    const a = this.sides.A.line, b = this.sides.B.line
    a.seen = audible(a.seen, heldVolume)
    b.seen = audible(b.seen, heldVolume)
    history.master(a, b, level, gesture.origin, join)
    apply()
    for (const line of [a, b]) {
      const deck = mix.slot(line === a ? 'A' : 'B')
      this.given.set(line.at, this.shell.given(deck))
      rememberArrivals(checkpoint(history, line), sceneToken(deck))
      line.seen = deck.settings
    }
    this.volume = this.shell.edited.heldVolume
  }
  endLiveLevels() {
    this.liveLevels = this.masterGesture = undefined
  }
  /** Record what changed since the last look. */
  look() {
    const scene = this.shell.edited
    if (this.paused || !scene.ready) return
    let { history } = this
    if (!history) {
      history = firstStep(scene)
      this.begin(history, scene.owner)
      this.expect = undefined
      if (!scene.mix) return
    }
    if (scene.moving) {
      if (scene.moving !== 'score') this.moved = scene.moving
      return
    }
    if (this.liveLevels) this.endLiveLevels()
    if (scene.mix) this.lookAtMix(history, scene.mix)
    else {
      if (this.sides) this.mixApplied(history, scene.owner)
      if (this.place) this.compare(history, this.place, scene, scene.owner)
    }
    this.expect = this.moved = this.toward = this.tourEdit = this.running = undefined
    this.went = {}
    this.gesture.cancelled = false
    // What is on screen has a step now, whatever became of a morph.
    this.adrift = false
    this.volume = scene.heldVolume
  }

  /** A setting was changed and the tour plays on. What the tour did until then
   * is a step before it. What it moves during one drag is no part of the edit,
   * and makes a step when the tour ends or something else is changed. */
  duringTour(from: Settings, to: Settings, rest: (settings: Settings, first: boolean) => Settings) {
    this.endLiveLevels()
    const { history, place } = this
    if (!history || !place) return
    const { line } = place, { index, owner, heldVolume } = this.shell.edited
    // Whatever was done by hand has a step at once here, so none of it can be in a slow change.
    if (this.running) this.runSerial = this.gesture.serial
    const drag = this.stays(place) && this.continues(line)
    const before = drag ? from : rest(from, true), after = drag ? to : rest(to, false)
    if (drag && line.seen !== this.told) this.told = { ...line.seen }
    if (drag) line.seen = before
    else {
      this.moved = 'tour'
      this.compare(history, place, { index, settings: before }, owner)
    }
    this.moved = undefined
    this.compare(history, place, { index, settings: after }, owner)
    if (drag && this.told) line.seen = Object.assign(this.told, difference(before, after).after)
    this.moved = 'tour'
    this.running = undefined
    this.tourEdit = history.line.at
    this.volume = heldVolume
  }
  /** The last step of a tour that plays on has these from a preset. They are no work by hand. */
  gave(given: Partial<Settings>) {
    const { place } = this
    if (place && Object.keys(given).length) this.given.set(place.line.at, { ...this.given.get(place.line.at), ...given })
  }
  /** Whether the scene of the last step is still on screen. */
  private stays({ owner, line }: Place) {
    const { edited } = this.shell
    return owner === edited.owner && line.visit.index === edited.index
  }
  /** Whether Undo takes back the last edit, and not the tour that it was made in. */
  get undoesEdit() {
    return !!this.place && this.stays(this.place) && this.tourEdit === this.history?.line.at
  }
  /** Whether the next edit belongs to the last step. A slow change goes on in
   * its own step. During a drag it is a part of that. */
  private continues(line: Line, at = Date.now()) {
    const { gesture, running } = this
    const last = this.last.get(line)
    const byHand = gesture.serial === last?.serial && (gesture.held || at - last.at < pause)
    return running ? (line.at === this.runs.get(line) || (byHand && gesture.held)) && 'all' : byHand
  }

  private compare(history: EditHistory, place: Place, { index, settings }: SceneSlot, owner: SceneOwner) {
    const { line } = place
    if (line.seen === settings && place.owner === owner) return
    const prior = checkpoint(history, line)
    const { gesture } = this
    const at = Date.now()
    // Turning the sound on can move the volume. Nobody moved the slider.
    const held = this.shell.edited.heldVolume
    // The limit on a scene from someone else can also end, at the level it held.
    const limit = held ?? this.volume
    const skip = limit !== undefined && (held === undefined || held === this.volume) &&
      settings.audioLevel === (held ?? Math.min(line.seen.audioLevel, limit)) ? 'audioLevel' : undefined
    let given = this.shell.given(owner)
    // Explicit loads and deck replacements start a new visit even when its
    // settings match. A score restore can replace a deck but keep its token.
    const replaced = place.owner !== owner && sceneToken(place.owner) !== sceneToken(owner)
    const opened = replaced && (this.expect !== undefined || this.sides !== undefined)
    if (opened || index !== line.visit.index || ((replaced || this.moved) && difference(line.seen, settings).size)) {
      history.open(line, index, settings, this.expect ?? this.moved ?? 'open', gesture.origin, at, !!owner.shared)
    } else if (!this.moved) {
      // A scene that a tour has just opened is not known there yet. The step before has it.
      given ??= this.given.get(line.at)
      const { running, went } = this
      if (running && gesture.serial !== this.runSerial) {
        // A drag that ends here is a step of its own, before the slow change goes on.
        this.runSerial = gesture.serial
        // It made whatever is no longer as the slow change left it.
        const byHand = { ...settings }
        for (const key of Object.keys(went) as (keyof Settings)[]) if (went[key] === settings[key]) Object.assign(byHand, { [key]: line.seen[key] })
        const until = this.given.get(line.at)
        if (history.edit(line, audible(byHand, held), { origin: gesture.origin, at, skip })) {
          this.given.set(line.at, until)
          rememberArrivals(checkpoint(history, line), sceneToken(owner))
        }
      }
      const join = this.continues(line, at), own = running && (!join || line.at === this.runs.get(line))
      line.seen = audible(line.seen, this.volume)
      if (history.edit(line, audible(settings, held), { origin: gesture.origin, at, join, skip })) {
        if (own || line.made === undefined) this.last.delete(line)
        else this.last.set(line, { serial: gesture.serial, at })
        // Back where it started, it has no step, and must not go on in the one before.
        if (own) {
          if (join && !history.step(this.runs.get(line) ?? 0)) this.runs.delete(line)
          else this.runs.set(line, line.at)
        }
      }
    } else given ??= this.given.get(line.at)
    this.given.set(line.at, given)
    const step = checkpoint(history, line)
    // Only a no-op or a joined drag that removed its own step rolled back.
    // A surviving edit has a new Step object, even if it kept the same id.
    const rolledBack = prior === step || line.made === undefined
    if (gesture.cancelled && place.owner === owner && rolledBack) restoreArrivals(step, sceneToken(owner))
    else rememberArrivals(step, sceneToken(owner))
    place.owner = owner
    line.seen = settings
  }

  private lookAtMix(history: EditHistory, mix: Crossfader) {
    const a = mix.slot('A'), b = mix.slot('B')
    if (!this.sides) {
      if (!this.place) return
      const { line, owner } = this.place
      // A muted scene can show its sender's full volume. Undo after
      // Cancel can only return to the listener's original level.
      this.before = { owner, line: history.follow({ ...line, seen: audible(line.seen, this.volume) }) }
      this.compare(history, this.place, a, a)
      this.sides = {
        A: this.place,
        B: { owner: b, line: history.fork(line, b.index, b.settings, this.gesture.origin, undefined, !!(b as SceneOwner).shared) },
      }
      this.given.set(this.sides.B.line.at, this.shell.given(b))
      rememberArrivals(checkpoint(history, this.sides.B.line), sceneToken(b))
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
    const { index, settings, heldVolume } = this.shell.edited
    this.endMix(history)
    if (!this.place || index !== this.place.line.visit.index) return
    const { line } = this.place
    line.seen = audible(line.seen, this.volume)
    history.edit(line, audible(settings, heldVolume), { kind: 'mix', origin: this.gesture.origin, shared: !!owner.shared })
    this.given.set(line.at, this.shell.given(owner))
    rememberArrivals(checkpoint(history, line), sceneToken(owner))
    this.place.owner = owner
  }
  private endMix(history: EditHistory) {
    for (const { line } of this.sides ? [this.sides.A, this.sides.B] : [])
      if (line !== this.place?.line) history.leave(line)
    if (this.before) {
      history.leave(this.before.line)
      // Side B had nothing before it. What goes on alone comes after the mix.
      if (this.place) this.place.line.floor = this.before.line.floor
    }
    this.sides = this.before = undefined
  }
  /** Cancel returned to the scene before the mix. What was tried on both sides stays in the list. */
  mixCancelled() {
    const { history, before, sides, shell: { edited } } = this
    if (!history || !before || !sides) return
    // A mix from a link or an update was not made of the scene before it. Its
    // side A can be what is left. Anything else is a scene of its own.
    const visit = sceneToken(edited.owner)
    const fromA = visit !== sceneToken(before.owner) && visit === sceneToken(sides.A.owner)
    const kept = (fromA ? [sides.A, before] : [before, sides.A]).find(({ line }) =>
      line.visit.index === edited.index && !difference(line.seen, edited.settings, 'audioLevel').size)
    this.place = kept ?? before
    const { line } = this.place
    this.endMix(history)
    history.follow(line)
    if (kept) {
      kept.owner = edited.owner
      // A shared visit token may have been edited in the mix. Recover
      // the earlier balance before creating the surviving listener step.
      restoreArrivals(checkpoint(history, line), visit)
      // Only the listener can differ from the original scene here.
      // Keep that gesture reversible without reopening the cancelled mix.
      if (kept === before && history.edit(line, audible(edited.settings, edited.heldVolume), { origin: this.gesture.origin })) {
        this.given.set(line.at, this.shell.given(edited.owner))
        rememberArrivals(checkpoint(history, line), visit)
      }
      line.seen = edited.settings
    }
    history.select(line)
  }

  get canUndo() {
    return this.liveLevels?.undo !== undefined || this.history?.back() !== undefined || !!this.moved
  }
  get canRedo() {
    return this.liveLevels?.redo !== undefined || this.history?.ahead() !== undefined
  }
  /** What Undo and Redo would do, for their hints. */
  get next() {
    const { history } = this
    const back = history && history.back() !== undefined ? history.step(history.line.at) : undefined
    const ahead = history?.step(history.ahead() ?? -1)
    return {
      undo: this.liveLevels?.undo !== undefined ? 'Master volume' : back && stepWords(back).name,
      redo: this.liveLevels?.redo !== undefined ? 'Master volume' : ahead && stepWords(ahead).name,
    }
  }
  /** Says what it did, and returns that. Nothing if it did nothing. */
  private report(message: string) {
    this.shell.say(message)
    return message
  }
  undo(held = false, bank?: SceneSlot): string | undefined {
    this.masterGesture = undefined
    const level = !this.gesture.held ? this.liveLevels?.move(true) : undefined
    if (level !== undefined) {
      this.shell.restoreLevel(level)
      return this.report(`Master volume ${level}%`)
    }
    const at = this.history?.line.at
    // An edit made while the tour plays is a step of its own, and Undo takes that back.
    const from = this.shell.edited.moving === 'tour' && this.tourEdit !== at ? at : undefined
    const place = this.settle(true, bank)
    if (!place || !this.history) return
    const { history } = this, { line } = place
    // The tour had yet to show its first scene. The edit before it stays.
    if (from !== undefined && from === line.at) {
      this.moved = undefined
      return this.report('Stopped the tour')
    }
    // The morph had not arrived. Undo it alone.
    if (this.adrift) {
      if (!this.travel(line.at, place, bank)) return
      return this.report(`Back to ${line.at ? this.words(line.at) : sceneName(history.root)}`)
    }
    const step = history.step(line.at)
    const back = history.back(line)
    if (back === undefined || !step) return void this.shell.say('Nothing to undo')
    // A held key must not flash through whole scenes.
    if (held && opens(step)) return
    if (!this.travel(back, place, bank)) return
    return this.report(opens(step) ? `Back to ${sceneName(line.visit)}` : `Undid ${this.words(step.id, true)}`)
  }
  redo(held = false, bank?: SceneSlot): string | undefined {
    this.masterGesture = undefined
    const level = !this.gesture.held ? this.liveLevels?.move(false) : undefined
    if (level !== undefined) {
      this.shell.restoreLevel(level)
      return this.report(`Master volume ${level}%`)
    }
    if (this.shell.edited.moving) return
    const place = this.settle(false, bank)
    if (!place || !this.history) return
    const id = this.history.ahead(place.line)
    const step = this.history.step(id ?? -1)
    if (id === undefined || !step) return void this.shell.say('Nothing to redo')
    if (held && opens(step)) return
    if (!this.travel(id, place, bank)) return
    return this.report(opens(step) ? `Forward to ${sceneName(step.visit)}` : `Redid ${this.words(id)}`)
  }
  /** Go to any step, on any version. */
  go(id: number) {
    if (!this.has(id) || !this.settle() || !this.history || (id === this.history.line.at && !this.adrift)) return
    if (!this.travel(id)) return
    this.shell.say(id ? `Now at ${this.words(id)}` : `Back to the start, ${sceneName(this.history.root)}`)
  }
  /** Go to a step of an earlier session. It opens as a new step of this one, so
   * Undo returns to what was here, and the other session stays as it is. */
  reopen(past: EditHistory, id: number, blend = false) {
    if ((id && !past.step(id)) || !this.settle() || !this.history) return
    const { history, shell, place } = this
    if (!place) return
    const found = this.shown(() => this.opened(past, id, past.state(id, shell.edited.settings), this.reviewed.get(past)?.get(id)))
    if (!found) return
    const { index, settings, loaded, shared } = found, { origin } = this.gesture
    // The same picture can have a different starting point for Reset.
    const land = (line: Line, now = settings) => {
      history.open(line, index, now, 'session', origin, Date.now(), shared, loaded)
      this.given.set(line.at, found.given)
    }
    // The two sides of a mix are a blend already.
    if (blend && !shell.edited.mix) {
      shell.morphInto(found)
      this.toward = { settings, land }
      this.morphVisit = visitOf(past, id)
      return
    }
    shell.arrive(found)
    land(place.line, shell.edited.settings)
    this.landed(place)
    this.look()
    shell.say(`Now at ${id ? this.words(id, false, past) : sceneName(past.root)}`)
  }
  /** Blend from the picture on screen into any step. */
  morph(id: number) {
    // The two sides of a mix are a blend already.
    if (this.shell.edited.mix) return this.go(id)
    if (!this.has(id) || !this.settle() || !this.history || (id === this.history.line.at && !this.adrift)) return
    const target = this.target(this.history, id)
    if (!target) return
    const { history } = this, { settings } = target
    this.shell.morphInto(target)
    this.toward = { settings, land: (line) => history.go(line, id, settings) }
    this.morphVisit = visitOf(history, id)
  }
  /** The morph is over and its step is on screen. */
  arrived() {
    const { place, toward } = this
    if (!place || !toward) return
    toward.land(place.line)
    this.landed(place)
    // An edit made on the way is a step from here.
    place.line.seen = toward.settings
    this.toward = undefined
  }
  private has(id: number) {
    return id === 0 || !!this.history?.step(id)
  }
  private words(id: number, back = false, history = this.history) {
    const step = history?.step(id)
    if (!step) return ''
    const { name, changes } = stepWords(step)
    const [only] = changes.values()
    if (changes.size !== 1 || !only || only.was === only.now) return name
    return back ? `${name}, ${only.now} back to ${only.was}` : `${name}, ${only.was} to ${only.now}`
  }

  /** Finish what is under way, so Undo never skips an edit. */
  private settle(undoing = false, bank?: SceneSlot): Place | undefined {
    const { shell, history } = this
    const { moving, heading, settings, mix, ready } = shell.edited
    if (!history || !this.place || this.gesture.held || moving === 'score') return
    // Mixer shortcuts follow a physical deck. Flush both lines as usual,
    // keeping the picture selected for the toolbar and the saved history.
    if (bank) {
      if (!mix || !ready || moving || this.paused) return
      const side = bank === mix.slot('A') ? 'A' : bank === mix.slot('B') ? 'B' : undefined
      if (!side) return
      this.look()
      const place = this.sides?.[side]
      return place?.owner === bank ? place : undefined
    }
    if (!moving) this.look()
    else if (this.toward) {
      this.paused = true
      shell.halt()
      this.paused = false
      this.toward = this.moved = undefined
      this.adrift = true
    } else if (heading === undefined) {
      // What the tour moved since an edit of this scene goes back with it.
      this.paused = undoing && this.undoesEdit
      shell.halt()
      this.paused = false
      this.moved = this.tourEdit = undefined
    } else {
      // Redo opens the scene a morph was going to, not the blend it had reached.
      this.paused = true
      shell.halt()
      this.paused = false
      history.open(this.place.line, heading, preset(heading, settings), 'morph', this.gesture.origin)
      this.moved = undefined
    }
    return this.place
  }
  /** A step as the shell can show it, at the volume in use if it is the same scene. */
  private target(history: EditHistory, id: number, place?: Place, bank?: SceneSlot) {
    const line = place?.line ?? history.line
    const { settings: current, heldVolume } = this.shell.edited
    const now = bank?.settings ?? current
    const settings = history.state(id, now), visit = visitOf(history, id)
    // A morph that was stopped has the volume somewhere on the way, too.
    const { audioLevel } = audible(this.adrift ? line.seen : now, heldVolume)
    if (visit === line.visit) settings.audioLevel = history.volume(line.at, id, audioLevel)
    // A morph opens what it goes to as it starts, also if it never gets there.
    const sameVisit = visit === (this.adrift ? this.morphVisit : line.visit)
    // Only direct edits on this line keep its running simulation. A
    // morph, even within one visit, starts a new clock on the other side.
    const continuing = place && sameVisit && !this.adrift ? now : undefined
    return this.shown(() => ({ ...this.opened(history, id, settings, this.given.get(id), continuing), sameVisit }))
  }
  private shown(open: () => Opened) {
    try {
      return open()
    } catch {
      this.shell.say('This scene could not be restored')
      return
    }
  }
  /** Throws if a stored step holds something this version cannot show. */
  private opened(history: EditHistory, id: number, state: Settings, given: Arrival['given'], continuing?: Settings): Opened {
    const visit = visitOf(history, id)
    const settings = validateSettings(state), loaded = validateSettings(history.loaded(visit, state))
    settings.px24 = onPatternClock(settings.px24, continuing?.px24)
    loaded.px24 = onPatternClock(loaded.px24, continuing?.px24)
    return { index: visit.index, settings, loaded, shared: history.shared(id), edited: difference(loaded, settings, 'audioLevel').size > 0, given, sameVisit: false }
  }
  /** False if the step cannot be shown. */
  private travel(id: number, place = this.place, bank?: SceneSlot) {
    const { history, shell } = this
    if (!place || !history) return false
    const { line } = place
    const target = this.target(history, id, place, bank)
    if (!target) return false
    const { index, settings, loaded: start, shared, given } = target
    const same = visitOf(history, id) === line.visit && !this.adrift
    const { mix } = shell.edited
    const otherSide = place === this.sides?.A ? 'B' : 'A'
    const other = mix && this.sides?.[otherSide].line
    let otherLevel: number | undefined, otherStep: number | undefined
    if (same && other) {
      const undo = id === history.back(line)
      const step = history.step(undo ? line.at : id)
      const pair = step && (undo || step.parent === line.at) && history.partner(step)
      // An intervening edit on the other side must never be rolled back.
      if (settings.audioLevel !== line.seen.audioLevel) otherLevel = other.seen.audioLevel
      if (pair && (undo ? other.at === pair.id : history.ahead(other) === pair.id)) {
        otherStep = undo ? pair.parent : pair.id
        otherLevel = history.volume(other.at, otherStep, other.seen.audioLevel)
      }
    }
    history.go(line, id, settings)
    this.paused = true
    shell.arrive(same ? { index, settings, start, shared, given, otherLevel } : target, bank)
    if (other && mix && otherStep !== undefined)
      history.go(other, otherStep, mix.slot(otherSide).settings)
    this.paused = false
    this.landed(place, bank)
    return true
  }
  private landed(place: Place, bank?: SceneSlot) {
    const { line } = place
    const { shell } = this
    this.adrift = false
    const { mix, owner, settings: now } = shell.edited
    const slot = bank ?? mix?.active
    place.owner = slot ?? owner
    if (this.history) restoreArrivals(checkpoint(this.history, line), sceneToken(place.owner))
    line.seen = slot?.settings ?? now
    this.moved = this.expect = undefined
    this.volume = shell.edited.heldVolume
    this.gesture.forget()
  }
}
