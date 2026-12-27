import { isMacro } from './macro-dials'
import { macroLabel } from './macros'
import { formerScene, presetIndex } from './config'
import { earlierScenes } from './earlier-scenes'
import { depthDefaults, fittedLandscape } from './later-settings'
import { realFalls } from './real-falls'
import { defaults, preset, presets, presetView, type Settings } from './settings'
import { surgeChoices, surgeShape } from './surge-kinds'

export type Values = { readonly [K in keyof Settings]?: Settings[K] | undefined }

/** A scene as it arrived, kept as its differences from the preset. */
export interface Visit {
  readonly index: number
  /** Someone else made it, so it stays at the listener's own volume. */
  readonly shared?: boolean
  readonly loaded: Values
  /** On reopening an edit, Reset goes back to how the earlier visit began. */
  readonly reset?: Values
}
/** How a step came about, for the person reading the list. */
export interface Origin {
  /** The window or part of the app it was made in. */
  readonly place?: string | undefined
  /** The button or menu choice that made it. */
  readonly control?: string | undefined
  readonly input?: 'Click' | 'Tap' | 'Drag' | 'Wheel' | 'Keyboard' | undefined
  /** How long a drag took, in milliseconds. */
  readonly lasted?: number | undefined
}
/** Edits and applied mixes change the scene. Every other kind opens one. */
export type StepKind = 'edit' | 'mix' | 'open' | 'browse' | 'shuffle' | 'import' | 'link' | 'morph' | 'tour' | 'session'
export interface Step {
  readonly id: number
  /** The step it was made from. 0 is the start of the session. */
  readonly parent: number
  readonly at: number
  readonly kind: StepKind
  readonly visit: Visit
  readonly before: Values
  readonly after: Values
  /** The applied mix has something in it that someone else made. */
  readonly shared?: boolean
  readonly origin: Origin
  /** The scene's own name for the macro that was moved. */
  readonly macro?: string | undefined
}
export const opens = ({ kind }: Pick<Step, 'kind'>) => kind !== 'edit' && kind !== 'mix'

/** A scene by its name, which outlives its place in the library. */
interface SavedVisit {
  readonly scene: string
  readonly shared?: boolean
  readonly loaded: Values
  readonly reset?: Values
  /** `loaded` holds everything the scene sets itself too. An update can change
   * the scene, and the visit stays as it was. Version 1.6 stored only the rest. */
  readonly whole?: true
}
/** A step to store. Only one that opens a scene says which. */
export type SavedStep = Omit<Step, 'visit'> & { readonly visit?: SavedVisit }
export interface SavedHistory {
  readonly root: SavedVisit
  readonly began: number
  readonly count: number
  readonly at: number
  readonly tip: number
}

/** A place in the history. Each side of an A/B mix has its own. Going back
 * moves `at`. `tip` is the end of the version being followed, for Redo. */
export interface Line {
  at: number
  tip: number
  /** Undo stops here. The other side of a mix starts in the middle. */
  floor: number
  visit: Visit
  /** The settings last looked at. */
  seen: Settings
  /** The step that was just made here. Only that one can still grow. */
  made?: number | undefined
}

// The display keeps these when another scene opens, and the oscillators
// rewrite their clock to stay in phase. None of them is an edit.
const outside = new Set<string>(['lfoClock', 'size', 'quality', 'hdr'])
const keys = (Object.keys(defaults) as (keyof Settings)[]).filter((key) => !outside.has(key))
/** What a scene sets itself. The display keeps its own. */
const own = (index: number): Values => {
  const scene = presetView(index)
  // These two defaults changed in 1.13. Name even an inherited value so a
  // fresh visit can be distinguished from a fitted room saved before then.
  return {
    hallCut: scene.hallCut, resortReplace: scene.resortReplace,
    ...Object.fromEntries(Object.entries(scene).filter(([key]) => !outside.has(key))),
  }
}
const saveVisit = ({ index, shared, loaded, reset }: Visit): SavedVisit =>
  ({ scene: presets[index]?.name ?? '', ...(shared ? { shared } : {}), loaded: { ...own(index), ...loaded }, ...(reset ? { reset } : {}), whole: true })
/** Settings can go between versions of the app. */
const present = (values: Values) => Object.fromEntries(Object.entries(values).filter(([key]) => Object.hasOwn(defaults, key))) as Values
/** What a scene has now and did not have in 1.6: surges, more depth, or another view of its plants. */
const before = (scene: string): Values => ({
  ...depthDefaults,
  ...formerScene(scene),
  // The one scene that had surges already.
  ...(scene === 'Skógafoss' ? {} : { ...realFalls.defaults, ...surgeChoices, ...surgeShape.defaults }),
  ...earlierScenes[scene],
})
function readVisit({ scene, shared, loaded, reset, whole }: SavedVisit): Visit {
  const index = presetIndex(scene)
  if (index < 0) throw Error('A scene of this history is gone')
  const now = presetView(index)
  // What the scene sets now and the visit does not name was at its start.
  const start = whole ? Object.fromEntries(Object.keys(own(index)).map((key) => [key, defaults[key as keyof Settings]])) : before(scene)
  // Even a whole visit leaves the automatic panel to the scene's name.
  // After retirement the new name can have a different panel.
  const panel = whole && formerScene(scene)?.macroLook
  const saved = { ...start, ...fittedLandscape, ...(panel && { macroLook: panel }), ...present(loaded) }
  const then = Object.entries(saved).filter(([key, value]) => !same(value, now[key as keyof Settings]))
  return { index, ...(shared ? { shared } : {}), loaded: Object.fromEntries(then) as Values, ...(reset ? { reset: present(reset) } : {}) }
}
const same = (a: unknown, b: unknown) =>
  a === b || (typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b))

export function difference(from: Settings, to: Settings, skip?: keyof Settings) {
  const before: Record<string, unknown> = {}
  const after: Record<string, unknown> = {}
  for (const key of keys) {
    if (key === skip || same(from[key], to[key])) continue
    before[key] = from[key]
    after[key] = to[key]
  }
  return { before: before as Values, after: after as Values, size: Object.keys(after).length }
}

/** Every edit of the session. Going back and doing something else starts a
 * new version from there. The steps left behind stay where they were.
 *
 * A step keeps only the values that changed. `state` rebuilds any of them.
 *
 * @fires change
 */
export class EditHistory extends EventTarget {
  private readonly steps = new Map<number, Step>()
  private readonly lines = new Set<Line>()
  private count = 0
  /** Steps to store, and to remove, since `take`. */
  private readonly fresh = new Set<number>()
  private readonly gone = new Set<number>()
  /** The position on screen. During a mix, the side being edited. */
  line: Line
  root: Visit
  began: number

  constructor(index: number, now: Settings, at = Date.now(), private readonly limit = 10_000, shared = false) {
    super()
    this.root = this.visit(index, now, shared)
    this.began = at
    this.line = this.follow({ at: 0, tip: 0, floor: 0, visit: this.root, seen: now })
  }
  get size() {
    return this.steps.size
  }
  step(id: number) {
    return this.steps.get(id)
  }
  private keep(step: Step) {
    this.steps.set(step.id, step)
    this.fresh.add(step.id)
    this.gone.delete(step.id)
  }
  private drop(id: number) {
    this.steps.delete(id)
    this.fresh.delete(id)
    this.gone.add(id)
  }
  /** Store every step with the next `take`. */
  all() {
    for (const id of this.steps.keys()) this.fresh.add(id)
  }
  /** What changed since this was last asked, to store it. */
  take() {
    const put = [...this.fresh].flatMap((id): SavedStep[] => {
      const step = this.steps.get(id)
      if (!step) return []
      const { visit, ...rest } = step
      return [opens(step) ? { ...rest, visit: saveVisit(visit) } : rest]
    })
    const drop = [...this.gone]
    this.fresh.clear()
    this.gone.clear()
    const { began, count, line: { at, tip } } = this
    return { put, drop, history: { root: saveVisit(this.root), began, count, at, tip } satisfies SavedHistory }
  }
  /** Go on with a stored history. Throws if it does not hold together. */
  static restore(saved: SavedHistory, steps: readonly SavedStep[], display: Settings, limit?: number) {
    const history = new EditHistory(0, preset(0, display), saved.began, limit)
    history.root = readVisit(saved.root)
    for (const step of [...steps].sort((a, b) => a.id - b.id)) history.steps.set(step.id, history.read(step))
    history.count = Math.max(saved.count, steps.reduce((most, { id }) => Math.max(most, id), 0))
    const { line } = history
    for (const id of [saved.at, saved.tip]) if (id && !history.steps.has(id)) throw Error('The place in this history is missing')
    line.at = saved.at
    line.tip = history.trail(saved.tip).includes(saved.at) ? saved.tip : history.newest(saved.at)
    line.visit = history.steps.get(saved.at)?.visit ?? history.root
    line.seen = history.state(saved.at, display)
    return history
  }
  /** A stored history to look at. Steps that this version cannot read, or that
   * fail the `check`, are left out with all that was made from them. Throws if
   * its start is gone. */
  static review(saved: SavedHistory, steps: readonly SavedStep[], display: Settings, check?: (step: Step) => unknown) {
    if (!Number.isFinite(saved.began)) throw Error('This history has no start')
    const history = EditHistory.restore({ ...saved, at: 0, tip: 0 }, [], display)
    for (const stored of [...steps].sort((a, b) => a.id - b.id)) {
      try {
        const step = history.read(stored)
        check?.(step)
        if (Number.isFinite(step.at)) history.steps.set(step.id, step)
      } catch {
        // The others are still worth having.
      }
    }
    const last = history.newest(0), { line } = history
    const place = (id: number) => (!id || history.steps.has(id) ? id : last)
    line.tip = place(saved.tip)
    history.go(line, place(saved.at), history.state(place(saved.at), display))
    return history
  }
  private read({ visit: opened, ...rest }: SavedStep): Step {
    const visit = opened ? readVisit(opened) : rest.parent ? this.steps.get(rest.parent)?.visit : this.root
    if (!visit || (rest.parent && !this.steps.has(rest.parent))) throw Error('A step of this history is missing')
    return {
      id: rest.id, parent: rest.parent, at: rest.at, kind: rest.kind, visit, before: present(rest.before), after: present(rest.after),
      origin: rest.origin, ...(rest.macro ? { macro: rest.macro } : {}),
      // An earlier version did not say whose scenes were in a mix. Hold those to the listener's own volume.
      ...(rest.shared || rest.kind === 'mix' ? { shared: rest.shared ?? true } : {}),
    }
  }
  follow(line: Line) {
    this.lines.add(line)
    return line
  }
  leave(line: Line) {
    this.lines.delete(line)
  }
  private changed() {
    this.dispatchEvent(new Event('change'))
  }
  private visit(index: number, now: Settings, shared: boolean): Visit {
    return { index, ...(shared ? { shared } : {}), loaded: difference(preset(index, now), now).after }
  }
  private append(line: Line, step: Omit<Step, 'id' | 'parent'>) {
    const full: Step = { id: ++this.count, parent: line.at, ...step }
    this.keep(full)
    line.at = line.tip = line.made = full.id
    line.visit = step.visit
    return full
  }
  private push(line: Line, step: Omit<Step, 'id' | 'parent'>) {
    const full = this.append(line, step)
    this.prune()
    this.changed()
    return full
  }

  /** Another scene is on screen. */
  open(line: Line, index: number, now: Settings, kind: StepKind, origin: Origin = {}, at = Date.now(), shared = false, start?: Settings) {
    const reset = start && difference(now, start)
    const visit = { ...this.visit(index, now, shared), ...(reset?.size ? { reset: reset.after } : {}) }
    line.seen = now
    const last = this.steps.get(line.at)
    // Going through the scenes one by one is one step while nothing is edited.
    if (kind === 'browse' && last?.kind === 'browse' && line.at === line.tip && !this.leads(last.id)) {
      this.keep({ ...last, at, visit, origin })
      line.visit = visit
      this.changed()
      return
    }
    this.push(line, { at, kind, visit, before: {}, after: {}, origin })
  }
  /** The other side of a mix opens a scene and goes its own way from here. */
  fork(from: Line, index: number, now: Settings, origin: Origin = {}, at = Date.now(), shared = false) {
    const line = this.follow({ ...from, seen: now })
    line.floor = this.push(line, { at, kind: 'open', visit: this.visit(index, now, shared), before: {}, after: {}, origin }).id
    return line
  }
  /** One master gesture has a position on both timelines, even if the
   * slider lands on the value one side already had. Keep the positions
   * linked only while both still describe the original gesture. */
  private readonly partners = new WeakMap<Step, Step>()
  partner(step: Step) {
    const other = this.partners.get(step)
    return other && this.step(other.id) === other ? other : undefined
  }
  master(a: Line, b: Line, level: number, origin: Origin, join: boolean) {
    const last = this.step(a.at)
    const other = last && this.partner(last)
    const extending = join && last && other && other.id === b.at && a.made === a.at && b.made === b.at &&
      !this.leads(a.at) && !this.leads(b.at)
    const at = Date.now()
    const beforeA = (extending && last.before.audioLevel !== undefined) ? last.before.audioLevel : a.seen.audioLevel
    const beforeB = (extending && other.before.audioLevel !== undefined) ? other.before.audioLevel : b.seen.audioLevel
    if (level === beforeA && level === beforeB) {
      if (extending) {
        for (const [line, step] of [[a, last], [b, other]] as const) {
          this.drop(step.id)
          line.at = line.tip = step.parent
          line.made = undefined
        }
        this.changed()
      }
      return
    }
    const write = (line: Line, before: number, previous?: Step) => {
      const next = { at, origin, before: { audioLevel: before }, after: { audioLevel: level } }
      if (!extending || !previous) return this.append(line, { ...next, kind: 'edit', visit: line.visit })
      const step = { ...previous, ...next }
      this.keep(step)
      return step
    }
    const left = write(a, beforeA, last), right = write(b, beforeB, other)
    this.partners.set(left, right)
    this.partners.set(right, left)
    this.prune()
    this.changed()
  }
  /** The scene was edited. Edits that `join` belong to the step before if they
   * change one of its settings again, or in any case with 'all'.
   * False if nothing that counts has changed. */
  edit(line: Line, now: Settings, { kind = 'edit', origin = {}, at = Date.now(), join = false, skip, shared = false }: {
    kind?: 'edit' | 'mix'; origin?: Origin; at?: number; join?: boolean | 'all'; skip?: keyof Settings | undefined; shared?: boolean
  } = {}) {
    const change = difference(line.seen, now, skip)
    line.seen = now
    if (!change.size) return false
    const last = this.steps.get(line.at)
    if (join && last?.kind === 'edit' && last.id === line.made && line.at === line.tip && this.joins(last, change.after, join === 'all')) {
      const before = { ...change.before, ...last.before }
      const after = { ...last.after, ...change.after }
      const left = (Object.keys(after) as (keyof Settings)[]).filter((key) => !same(before[key], after[key]))
      const pick = (values: Values) => Object.fromEntries(left.map((key) => [key, values[key]])) as Values
      if (left.length) this.keep({ ...last, at, origin: { ...last.origin, ...origin }, before: pick(before), after: pick(after) })
      else {
        // It is back where it started, so nothing happened.
        this.drop(last.id)
        line.at = line.tip = last.parent
        line.made = undefined
      }
      this.changed()
      return true
    }
    const macro = Object.keys(change.after).find(isMacro)
    this.push(line, {
      at, kind, visit: line.visit, before: change.before, after: change.after, origin,
      ...(macro && isMacro(macro) ? { macro: macroLabel(now, macro) } : {}),
      ...(shared || kind === 'mix' ? { shared } : {}),
    })
    return true
  }
  private joins(last: Step, after: Values, all: boolean) {
    return (all || Object.keys(after).some((key) => Object.hasOwn(last.after, key))) && !this.leads(last.id)
  }
  /** Whether another step was made from this one, which must stay as it is then. */
  private leads(id: number) {
    return [...this.steps.values()].some(({ parent }) => parent === id)
  }

  /** The settings as they were after a step, or at the start for 0. */
  state(id: number, display: Settings): Settings {
    const edits: Values[] = []
    let step = this.steps.get(id)
    const { index, loaded } = step?.visit ?? this.root
    for (; step && !opens(step); step = this.steps.get(step.parent)) edits.push(step.after)
    return Object.assign(preset(index, display), loaded, ...edits.reverse())
  }
  /** Whether something someone else made is on screen after a step. */
  shared(id: number) {
    let step = this.steps.get(id)
    const visit = step?.visit ?? this.root
    for (; step && !opens(step); step = this.steps.get(step.parent)) if (step.shared) return true
    return !!visit.shared
  }
  /** The volume after going from one step to another. The app holds scenes at
   * the listener's own volume without a step, so only the steps on the way
   * can change it. */
  volume(from: number, to: number, now: number) {
    const up = this.trail(from), down = this.trail(to)
    const shared = new Set(up.filter((id) => down.includes(id)))
    let level = now
    for (const id of up) if (!shared.has(id)) level = this.steps.get(id)?.before.audioLevel ?? level
    for (const id of down.reverse()) if (!shared.has(id)) level = this.steps.get(id)?.after.audioLevel ?? level
    return level
  }
  /** The scene as it was when it opened, to compare with. */
  loaded({ index, loaded, reset }: Visit, display: Settings): Settings {
    return Object.assign(preset(index, display), loaded, reset)
  }
  /** Where Undo goes. */
  back(line = this.line) {
    return line.at === line.floor ? undefined : this.steps.get(line.at)?.parent
  }
  /** Where Redo goes. */
  ahead(line = this.line) {
    if (line.at === line.tip) return
    let step = this.steps.get(line.tip)
    while (step && step.parent !== line.at) step = this.steps.get(step.parent)
    return step?.id
  }
  /** Stand on a step. Redo then follows the newest version it is part of. */
  go(line: Line, id: number, now: Settings) {
    line.at = id
    line.made = undefined
    line.visit = this.steps.get(id)?.visit ?? this.root
    line.seen = now
    if (!this.trail(line.tip).includes(id)) line.tip = this.newest(id)
    this.changed()
  }
  /** Another side of the mix is being edited, or the mix is over. */
  select(line: Line) {
    if (this.line === line) return
    this.line = line
    this.changed()
  }
  /** The steps that lead here, newest first, down to the start. */
  trail(id: number) {
    const ids: number[] = []
    for (let step = this.steps.get(id); step; step = this.steps.get(step.parent)) ids.push(step.id)
    ids.push(0)
    return ids
  }
  /** The steps made from each step, oldest first. */
  children() {
    const next = new Map<number, Step[]>()
    for (const step of this.steps.values()) {
      const siblings = next.get(step.parent)
      if (siblings) siblings.push(step)
      else next.set(step.parent, [step])
    }
    return next
  }
  /** The latest step made from this one, however far on. Itself if none. */
  newest(id: number, next = this.children()): number {
    let latest = id
    const open = [id]
    for (let at = open.pop(); at !== undefined; at = open.pop()) {
      latest = Math.max(latest, at)
      for (const step of next.get(at) ?? []) open.push(step.id)
    }
    return latest
  }

  /** Old history gets coarser, not shorter. The oldest steps that follow each
   * other become one, and every version keeps its end. */
  private prune() {
    while (this.steps.size > this.limit) {
      const next = this.children()
      const held = new Set([...this.lines].flatMap(({ at, tip, floor }) => [at, tip, floor]))
      const only = (step: Step) => (next.get(step.id)?.length === 1 ? next.get(step.id)?.[0] : undefined)
      const old = [...this.steps.values()].find((step) => {
        const after = only(step)
        return after && !held.has(step.id) && opens(step) === opens(after)
      })
      const after = old && only(old)
      if (old && after) {
        this.drop(old.id)
        this.keep({
          ...after, parent: old.parent,
          ...(opens(after) ? {} : { before: { ...after.before, ...old.before }, after: { ...old.after, ...after.after } }),
          ...(old.shared ? { shared: true } : {}),
        })
        continue
      }
      // Only scenes and forks are left. The oldest end nobody stands on goes.
      const end = [...this.steps.values()].find(({ id }) => !next.has(id) && !held.has(id))
      if (!end) return
      this.drop(end.id)
    }
  }
}
