import { colorDefaults, type ColorSettings } from '@waterfallsim/studio/scene/color'
import { EditLinks } from '@waterfallsim/studio/scene/edit-links'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { isGradeKey, type GradeSettings } from '@waterfallsim/studio/scene/zones'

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
  private links = new EditLinks()
  private continuing = false
  private gesture: object | undefined
  private available = false
  get canUndo() {
    return this.available
  }
  clear() {
    this.before = {}
    this.after = {}
    this.links = new EditLinks()
    this.gesture = undefined
    this.continuing = this.available = false
  }
  separate() {
    this.continuing = false
  }
  reconcile(values: Partial<Settings>) {
    if (this.available && !this.links.current(values, this.after)) this.clear()
  }
  remember(values: Partial<Settings>, patch: Partial<Settings>, gesture?: object) {
    const changed = keys(patch).filter((k) =>
      (k === 'dyeMask' || isGradeKey(k) || Object.hasOwn(colorDefaults, k)) && values[k] !== patch[k])
    if (!changed.length) return
    // A horizontal movement followed by a vertical one can touch disjoint
    // fields. Keep both in one Undo without writing back the idle axis.
    const same = gesture ? this.gesture === gesture : !this.gesture && changed.some((k) => k in this.after)
    if (!this.continuing || !same) this.clear()
    this.gesture = gesture
    const direct: Patch = {}
    for (const k of changed) {
      if (!(k in this.before)) Object.assign(this.before, { [k]: values[k] })
      Object.assign(direct, { [k]: patch[k] })
    }
    Object.assign(this.after, direct)
    this.links.record(values, direct)
    this.continuing = true
    this.available = keys(this.after).some((k) => this.before[k] !== this.after[k])
  }
  undo(values: Partial<Settings>) {
    this.reconcile(values)
    const restore = this.available ? this.links.include(this.before) : undefined
    this.clear()
    return restore
  }
}
