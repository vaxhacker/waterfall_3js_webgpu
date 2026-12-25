import { colorDefaults, type ColorSettings } from './color'
import { isGradeKey, type GradeSettings } from '../zones'

type Values = GradeSettings & ColorSettings & { dyeMask?: number }
type Key = keyof Values
type Patch = Partial<Values>
const keys = (patch: Patch) => Object.keys(patch) as Key[]

/** One undo for the last uninterrupted Color gesture, including the side
 * effects of a preset or first palette edit. Only the authored values for
 * touched fields are stored. This deliberately excludes live modulation. */
export class ColorHistory {
  private before: Patch = {}
  private after: Patch = {}
  private continuing = false
  private available = false
  get canUndo() {
    return this.available
  }
  clear() {
    this.before = {}
    this.after = {}
    this.continuing = this.available = false
  }
  separate() {
    this.continuing = false
  }
  reconcile(values: Values) {
    if (this.available && keys(this.after).some((k) => this.after[k] !== values[k])) this.clear()
  }
  remember(values: Values, patch: Patch) {
    const changed = keys(patch).filter((k) =>
      (k === 'dyeMask' || isGradeKey(k) || Object.hasOwn(colorDefaults, k)) && values[k] !== patch[k])
    if (!changed.length) return
    if (!this.continuing || !changed.some((k) => k in this.after)) this.clear()
    for (const k of changed) {
      if (!(k in this.before)) Object.assign(this.before, { [k]: values[k] })
      Object.assign(this.after, { [k]: patch[k] })
    }
    this.continuing = true
    this.available = keys(this.after).some((k) => this.before[k] !== this.after[k])
  }
  undo(values: Values) {
    this.reconcile(values)
    const restore = this.available ? this.before : undefined
    this.clear()
    return restore
  }
}
