import { isMacro } from './macro-dials'
import { macroLabel } from './macros'
import { defaults, preset, type Settings } from './settings'

export type Values = { readonly [K in keyof Settings]?: Settings[K] | undefined }

/** A scene as it arrived, kept as its differences from the preset. */
export interface Visit {
  readonly index: number
  readonly loaded: Values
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
export type StepKind = 'edit' | 'mix' | 'open' | 'browse' | 'shuffle' | 'import' | 'link' | 'morph' | 'tour'
export interface Step {
  readonly id: number
  /** The step it was made from. 0 is the start of the session. */
  readonly parent: number
  readonly at: number
  readonly kind: StepKind
  readonly visit: Visit
  readonly before: Values
  readonly after: Values
  readonly origin: Origin
  /** The scene's own name for the macro that was moved. */
  readonly macro?: string | undefined
}
export const opens = ({ kind }: Pick<Step, 'kind'>) => kind !== 'edit' && kind !== 'mix'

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
}

// The display keeps these when another scene opens, and the oscillators
// rewrite their clock to stay in phase. None of them is an edit.
const outside = new Set<string>(['lfoClock', 'size', 'quality', 'hdr'])
const keys = (Object.keys(defaults) as (keyof Settings)[]).filter((key) => !outside.has(key))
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
  /** The position on screen. During a mix, the side being edited. */
  line: Line
  readonly root: Visit
  readonly began: number

  constructor(index: number, now: Settings, at = Date.now(), private readonly limit = 1000) {
    super()
    this.root = this.visit(index, now)
    this.began = at
    this.line = this.follow({ at: 0, tip: 0, floor: 0, visit: this.root, seen: now })
  }
  get size() {
    return this.steps.size
  }
  step(id: number) {
    return this.steps.get(id)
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
  private visit(index: number, now: Settings): Visit {
    return { index, loaded: difference(preset(index, now), now).after }
  }
  private push(line: Line, step: Omit<Step, 'id' | 'parent'>) {
    const full: Step = { id: ++this.count, parent: line.at, ...step }
    this.steps.set(full.id, full)
    line.at = line.tip = full.id
    line.visit = step.visit
    this.prune()
    this.changed()
    return full
  }

  /** Another scene is on screen. */
  open(line: Line, index: number, now: Settings, kind: StepKind, origin: Origin = {}, at = Date.now()) {
    const visit = this.visit(index, now)
    line.seen = now
    const last = this.steps.get(line.at)
    // Going through the scenes one by one is one step while nothing is edited.
    if (kind === 'browse' && last?.kind === 'browse' && line.at === line.tip) {
      this.steps.set(last.id, { ...last, at, visit, origin })
      line.visit = visit
      this.changed()
      return
    }
    this.push(line, { at, kind, visit, before: {}, after: {}, origin })
  }
  /** The other side of a mix opens a scene and goes its own way from here. */
  fork(from: Line, index: number, now: Settings, origin: Origin = {}, at = Date.now()) {
    const line = this.follow({ ...from, seen: now })
    line.floor = this.push(line, { at, kind: 'open', visit: this.visit(index, now), before: {}, after: {}, origin }).id
    return line
  }
  /** The scene was edited. Edits that `join` belong to the step before.
   * False if nothing that counts has changed. */
  edit(line: Line, now: Settings, { kind = 'edit', origin = {}, at = Date.now(), join = false, skip }: {
    kind?: 'edit' | 'mix'; origin?: Origin; at?: number; join?: boolean; skip?: keyof Settings | undefined
  } = {}) {
    const change = difference(line.seen, now, skip)
    line.seen = now
    if (!change.size) return false
    const last = this.steps.get(line.at)
    if (join && last?.kind === 'edit' && line.at === line.tip && this.joins(last, change.after)) {
      const before = { ...change.before, ...last.before }
      const after = { ...last.after, ...change.after }
      const left = (Object.keys(after) as (keyof Settings)[]).filter((key) => !same(before[key], after[key]))
      const pick = (values: Values) => Object.fromEntries(left.map((key) => [key, values[key]])) as Values
      if (left.length) this.steps.set(last.id, { ...last, at, before: pick(before), after: pick(after) })
      else {
        // It is back where it started, so nothing happened.
        this.steps.delete(last.id)
        line.at = line.tip = last.parent
      }
      this.changed()
      return true
    }
    const macro = Object.keys(change.after).find(isMacro)
    this.push(line, {
      at, kind, visit: line.visit, before: change.before, after: change.after, origin,
      ...(macro && isMacro(macro) ? { macro: macroLabel(now, macro) } : {}),
    })
    return true
  }
  private joins(last: Step, after: Values) {
    return Object.keys(after).some((key) => Object.hasOwn(last.after, key)) &&
      ![...this.steps.values()].some(({ parent }) => parent === last.id)
  }

  /** The settings as they were after a step, or at the start for 0. */
  state(id: number, display: Settings): Settings {
    const edits: Values[] = []
    let step = this.steps.get(id)
    const { index, loaded } = step?.visit ?? this.root
    for (; step && !opens(step); step = this.steps.get(step.parent)) edits.push(step.after)
    return Object.assign(preset(index, display), loaded, ...edits.reverse())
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
  loaded({ index, loaded }: Visit, display: Settings): Settings {
    return Object.assign(preset(index, display), loaded)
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
        this.steps.delete(old.id)
        this.steps.set(after.id, {
          ...after, parent: old.parent,
          ...(opens(after) ? {} : { before: { ...after.before, ...old.before }, after: { ...old.after, ...after.after } }),
        })
        continue
      }
      // Only scenes and forks are left. The oldest end nobody stands on goes.
      const end = [...this.steps.values()].find(({ id }) => !next.has(id) && !held.has(id))
      if (!end) return
      this.steps.delete(end.id)
    }
  }
}
