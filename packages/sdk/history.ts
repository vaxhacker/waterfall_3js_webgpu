import { HistoryTree, type HistoryStep } from '@waterfallsim/sdk/history/tree'

export { HistoryTree, type HistoryStep, type HistoryCursor } from '@waterfallsim/sdk/history/tree'

export interface DocumentSnapshot<T> {
  readonly version: 1
  readonly at: number
  readonly values: readonly T[]
}

function field(record: object, key: PropertyKey): unknown {
  const property = Object.getOwnPropertyDescriptor(record, key)
  if (!property || !('value' in property)) throw new TypeError(`Missing history field ${String(key)}`)
  return property.value
}

/** One document with a single redo path. Supply immutable values. The history
 * and its snapshots retain references, so use JSON-safe values for JSON saves. */
export class DocumentHistory<T> {
  private readonly steps = new HistoryTree<HistoryStep & { value: T }>()
  private readonly cursor = { at: 0, tip: 0, floor: 0 }
  private group: string | undefined

  constructor(private readonly initial: T) {}

  get value(): T {
    const step = this.steps.get(this.cursor.at)
    return step ? step.value : this.initial
  }
  get canUndo() {
    return this.steps.back(this.cursor) !== undefined
  }
  get canRedo() {
    return this.cursor.at !== this.cursor.tip
  }

  private append(value: T) {
    const parent = this.cursor.at
    const id = parent + 1
    this.steps.set(id, { id, parent, value })
    this.cursor.at = this.cursor.tip = id
  }

  /** Consecutive edits with the same group form one undo step. */
  edit(value: T, group?: string) {
    if (group !== this.group) this.commit()
    if (Object.is(value, this.value)) return
    // Replace the unfinished step, or cut off redo after a manual undo.
    if (this.group !== undefined) this.undo()
    while (this.cursor.tip > this.cursor.at) this.steps.delete(this.cursor.tip--)
    if (Object.is(value, this.value)) return // The gesture returned to its start.
    this.append(value)
    this.group = group
  }

  commit() {
    this.group = undefined
  }
  undo() {
    this.commit()
    const previous = this.steps.back(this.cursor)
    if (previous !== undefined) this.cursor.at = previous
  }
  redo() {
    this.commit()
    const next = this.steps.ahead(this.cursor)
    if (next !== undefined) this.cursor.at = next
  }

  snapshot(): DocumentSnapshot<T> {
    const values = [this.initial]
    for (const step of this.steps.values()) values.push(step.value)
    return { version: 1, at: this.cursor.at, values }
  }

  /** Validate every value, including redo, before handing back a new document.
   * The caller's reader must throw if a value is invalid. */
  static restore<T>(input: unknown, read: (value: unknown) => T): DocumentHistory<T> {
    if (!input || typeof input !== 'object' || Array.isArray(input) || field(input, 'version') !== 1)
      throw new TypeError('Expected a version 1 document history')
    const at = field(input, 'at')
    const values = field(input, 'values')
    if (!Array.isArray(values) || typeof at !== 'number' || !Number.isInteger(at) || at < 0 || at >= values.length)
      throw new TypeError('Invalid document history position')
    const history = new DocumentHistory(read(field(values, 0)))
    for (let i = 1; i < values.length; i++) history.append(read(field(values, i)))
    history.cursor.at = at
    return history
  }
}
