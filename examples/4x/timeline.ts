import { HistoryTree, type HistoryCursor, type HistoryStep } from '@waterfallsim/sdk/history'
import type { Galaxy } from '@4xsimulator/sdk/model'
import { readGalaxy } from '@4xsimulator/sdk/exchange'

type Path = (string | number)[]
type Change = [Path, unknown]
interface Step extends HistoryStep {
  at: number
  title: string
  changes: Change[]
  turn: number
  detail: string
}

// Only store the fields that changed, including the exact effects of a run.
// Replaying a branch never reruns AI or depends on a future version's rules.
function changes(a: unknown, b: unknown, path: Path = [], result: Change[] = []): Change[] {
  if (a === b) return result
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && path[0] !== 'log') {
    for (let i = 0; i < a.length; i++) changes(a[i], b[i], [...path, i], result)
  } else if (
    a &&
    b &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    !Array.isArray(a) &&
    !Array.isArray(b)
  ) {
    // A nested record can gain or lose optional fields. Replace that record
    // atomically so replay never tries to write to an absent property.
    if (
      path.length &&
      (Object.keys(a).length !== Object.keys(b).length || Object.keys(b).some(key => !Object.hasOwn(a, key)))
    ) {
      result.push([path, b])
      return result
    }
    if (!path.length)
      for (const key of ['archive', 'awards', 'wars', 'decade'])
        if (Object.hasOwn(a, key) && !Object.hasOwn(b, key)) result.push([[key], null])
    for (const [key, v] of Object.entries(b))
      changes((a as Record<string, unknown>)[key], v, [...path, key], result)
  } else result.push([path, b])
  return result
}

function check(condition: unknown) {
  if (!condition) throw Error('The history contains a damaged step.')
}
function apply(target: Galaxy, list: Change[]) {
  for (const [path, value] of list) {
    check(Array.isArray(path) && path.length > 0 && path.length < 12)
    const field = path[0]
    if (
      path.length === 1 &&
      (field === 'archive' || field === 'awards' || field === 'wars' || field === 'decade')
    ) {
      if (value === null) delete target[field]
      else Object.assign(target, { [field]: structuredClone(value) })
      continue
    }
    let obj: unknown = target
    for (const [i, key] of path.entries()) {
      check(
        obj !== null &&
          typeof obj === 'object' &&
          Object.hasOwn(obj, key) &&
          (Array.isArray(obj)
            ? Number.isInteger(key)
            : typeof key === 'string' && key !== '__proto__' && key !== 'constructor' && key !== 'prototype'),
      )
      const record = obj as Record<string, unknown>
      if (i === path.length - 1) record[key] = structuredClone(value)
      else obj = record[key]
    }
  }
}

function describe(g: Galaxy, delta: Change[]) {
  const lines: string[] = []
  for (const [path, next] of delta) {
    if (path[0] === 'log') continue
    let prev: unknown = g
    for (const k of path) prev = (prev as Record<string, unknown>)[k]
    const key = path
      .map((k, i) => {
        if (typeof k === 'string') return k
        if (path[i - 1] === 'systems') return g.systems[k]?.name
        if (path[i - 1] === 'planets') return g.systems[Number(path[1])]?.planets[k]?.name
        if (['factions', 'troops'].includes(String(path[i - 1]))) return g.factions[k]?.name
        return k + 1
      })
      .join(' · ')
    const brief = (v: unknown) => (Array.isArray(v) ? v.length + ' entries' : String(v))
    lines.push(key + '  ' + brief(prev) + ' → ' + brief(next))
    if (lines.length === 20) break
  }
  return lines.join('\n').slice(0, 3500)
}

export class Timeline {
  readonly steps = new HistoryTree<Step>()
  readonly cursor: HistoryCursor = { at: 0, tip: 0, floor: 0 }
  readonly root: Galaxy
  private current: Galaxy
  private anchor: Galaxy | undefined
  constructor(initial: Galaxy) {
    this.root = this.current = initial
  }
  get value() {
    return this.current
  }
  get canUndo() {
    return this.steps.back(this.cursor) !== undefined
  }
  get canRedo() {
    return this.steps.ahead(this.cursor) !== undefined
  }
  commit() {
    this.anchor = undefined
  }
  edit(next: Galaxy, title: string, playing = false) {
    const base = playing && this.anchor ? this.anchor : this.current
    const delta = changes(base, next)
    if (!delta.length) return
    const previous = playing && this.anchor ? this.steps.get(this.cursor.at) : undefined
    const id = previous?.id ?? this.steps.size + 1
    const parent = previous?.parent ?? this.cursor.at
    const detail = describe(base, delta)
    const first = detail.split('\n')[0]!
    const step: Step = {
      id,
      parent,
      at: Date.now(),
      title: playing
        ? 'Simulated ' + (next.turn - base.turn) + (next.turn === base.turn + 1 ? ' month' : ' months')
        : (title || first || 'Edit').slice(0, 160),
      changes: delta,
      turn: next.turn,
      detail,
    }
    this.steps.set(id, step)
    this.cursor.at = this.cursor.tip = id
    this.current = next
    this.anchor = playing ? base : undefined
    return step
  }
  private state(id: number) {
    const result = structuredClone(this.root)
    for (const key of this.steps.trail(id).reverse()) {
      if (key) apply(result, this.steps.get(key)!.changes)
    }
    return result
  }
  go(id: number) {
    if (id !== 0 && !this.steps.has(id)) throw Error('Unknown history step.')
    this.commit()
    this.steps.go(this.cursor, id)
    this.current = this.state(id)
  }
  undo() {
    this.go(this.steps.back(this.cursor) ?? this.cursor.at)
  }
  redo() {
    this.go(this.steps.ahead(this.cursor) ?? this.cursor.at)
  }
  save() {
    return JSON.stringify({
      format: '4XSimulator',
      version: 1,
      root: this.root,
      steps: [...this.steps.values()],
      at: this.cursor.at,
      tip: this.cursor.tip,
    })
  }
  /** Validate all branches in parent order, even the ones the user has left. */
  static read(text: string) {
    const file = JSON.parse(text)
    if (file?.format !== '4XSimulator') return new Timeline(readGalaxy(text))
    check(file.version === 1 && Array.isArray(file.steps))
    const history = new Timeline(readGalaxy(JSON.stringify(file.root)))
    let last = structuredClone(history.root)
    let previous = 0
    for (const entry of file.steps as Step[]) {
      const { id, parent, title, at, changes } = entry
      check(
        id === history.steps.size + 1 &&
          Number.isInteger(parent) &&
          parent >= 0 &&
          parent < id &&
          typeof title === 'string' &&
          title.length <= 160 &&
          Number.isFinite(at) &&
          Math.abs(at) <= 8640000000000000 &&
          Array.isArray(changes),
      )
      if (parent !== previous) last = history.state(parent)
      // A pre-unification officer council was stored under "ministers".
      // Full faction replacements are migrated by readGalaxy below.
      for (const [path] of changes) {
        if (path[0] !== 'factions' || typeof path[1] !== 'number' || path[2] !== 'ministers') continue
        const f = last.factions[path[1]]
        if (f && f.ministers === undefined && Array.isArray(f.council)) path[2] = 'council'
      }
      const detail = describe(last, changes)
      apply(last, changes)
      const validated = readGalaxy(JSON.stringify(last))
      // Older edits can replace entire factions. Include the normalized
      // financial records on replay as well as when validating the import.
      const normalized = changes.slice()
      last.factions.forEach((f, i) => {
        if (
          !f.finance?.society?.institutions ||
          (f.council === undefined && validated.factions[i]?.council !== undefined)
        ) {
          const faction = validated.factions[i]!
          normalized.push([['factions', i], structuredClone(faction)])
          last.factions[i] = faction
        }
      })
      history.steps.set(id, { id, parent, title, at, turn: last.turn, changes: normalized, detail })
      previous = id
    }
    check((file.tip === 0 || history.steps.has(file.tip)) && history.steps.trail(file.tip).includes(file.at))
    history.cursor.tip = file.tip
    history.go(file.at)
    return history
  }
  /** Attach an imported session as a new branch so the original desk remains reachable. */
  attach(other: Timeline) {
    const base = this.edit(other.root, 'Imported starting galaxy')?.id ?? this.cursor.at
    const offset = this.steps.size
    const id = (i: number) => (i ? offset + i : base)
    for (const step of other.steps.values()) {
      this.steps.set(id(step.id), { ...step, id: id(step.id), parent: id(step.parent) })
    }
    this.cursor.tip = id(other.cursor.tip)
    this.go(id(other.cursor.at))
  }
}
