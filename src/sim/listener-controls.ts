import type { Settings } from '@waterfallsim/studio/scene/settings'
import { personalKeys } from '@waterfallsim/studio/scene/slides'

/** The display and listener outlive the scenes being mixed. Settings
 * still carries their values for saved scenes, mappings and old links. */
export { personalKeys }
export type ListenerPatch = Partial<Pick<Settings, typeof personalKeys[number]>>
const personal = new Set<string>(personalKeys)
export const listenerKey = (key: string) => personal.has(key)

export function listenerEdit(patch: Partial<Settings>): boolean {
  const keys = Object.keys(patch)
  return keys.length > 0 && keys.every(listenerKey)
}

/** A moving picture has no stable scene history position. Keep the
 * listener's gestures reversible until the picture lands or is stopped. */
export class LiveLevels {
  private changes: { before: number; after: number }[] = []
  private cursor = 0
  get undo() { return this.changes[this.cursor - 1]?.before }
  get redo() { return this.changes[this.cursor]?.after }
  record(before: number, after: number, join: boolean) {
    if (before === after) return
    const last = this.changes[this.cursor - 1]
    if (join && last && this.cursor === this.changes.length && last.after === before) {
      if (last.before === after) this.changes.length = --this.cursor
      else last.after = after
    } else {
      this.changes.length = this.cursor
      this.changes.push({ before, after })
      this.cursor++
    }
  }
  move(back: boolean) {
    const level = back ? this.undo : this.redo
    if (level !== undefined) this.cursor += back ? -1 : 1
    return level
  }
}
