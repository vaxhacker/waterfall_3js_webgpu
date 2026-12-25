import type { Parameter, RouteRange, Settings } from '../../../simulation/settings/settings'

type Patch = Partial<Settings>
type Entry = { name: string; before: Patch; after: Patch }
const routing = ['routes', 'chainLanes', 'routeAmounts', 'routeRanges'] as const
const isRouting = (key: string) => routing.some((k) => k === key)

function restoreRoutes(entry: Entry, base: Settings, patch: Patch, redo: boolean) {
  const from = redo ? entry.before : entry.after
  const to = redo ? entry.after : entry.before
  let kept = 0
  for (const field of routing) {
    const left = from[field], right = to[field]
    if (!left || !right) continue
    const keys = Object.keys({ ...left, ...right }) as Parameter[]
    const next = { ...base[field] }
    let changed = false
    for (const key of keys) {
      const read = (s: Patch) => {
        if (field === 'routes') return (s.routes?.[key] ?? 0) & 16
        if (field === 'chainLanes') return s.chainLanes?.[key]
        return s[field]?.[key]?.[16]
      }
      const expected = read(from), desired = read(to)
      if (expected === desired) continue
      if (read(base) !== expected) {
        kept++
        continue
      }
      changed = true
      if (field === 'routes') {
        const mask = ((base.routes[key] ?? 0) & ~16) | ((to.routes![key] ?? 0) & 16)
        if (mask) next[key] = mask
        else delete next[key]
      } else if (field === 'chainLanes') {
        const lane = to.chainLanes![key]
        if (lane) next[key] = lane
        else delete next[key]
      } else {
        const values: Record<number, number | RouteRange | undefined> = { ...base[field][key] }
        if (desired === undefined) delete values[16]
        else values[16] = desired
        if (Object.keys(values).length || right[key]) Object.assign(next, { [key]: values })
        else delete next[key]
      }
    }
    if (changed) Object.assign(patch, { [field]: next })
  }
  return kept
}

/** Per editable scene. Keep sparse snapshots of touched controls. The
 * routing maps are immutable, so sharing their references is safe. Undo
 * owns only SC, never an A–D bit or a subsequently edited destination. */
export class InputHistory {
  private readonly entries: Entry[] = []
  private cursor = 0
  private gesture: Entry | undefined
  private pressed = false
  notice = ''
  get undo() { return this.entries[this.cursor - 1]?.name }
  get redo() { return this.entries[this.cursor]?.name }
  begin() { this.pressed = true }
  end() { this.pressed = false; this.gesture = undefined }

  remember(name: string, base: Settings, patch: Patch) {
    const entry = this.gesture ?? { name, before: {}, after: {} }
    let changed = false
    for (const field of Object.keys(patch) as (keyof Settings)[]) {
      if (patch[field] === base[field]) continue
      if (!(field in entry.before)) Object.assign(entry.before, { [field]: base[field] })
      Object.assign(entry.after, { [field]: patch[field] })
      changed = true
    }
    if (!changed || this.gesture) return
    this.notice = ''
    this.entries.splice(this.cursor)
    this.entries.push(entry)
    if (this.entries.length > 48) this.entries.shift()
    this.cursor = this.entries.length
    if (this.pressed) this.gesture = entry
  }

  restore(base: Settings, redo: boolean) {
    this.end()
    const entry = this.entries[redo ? this.cursor : this.cursor - 1]
    if (!entry) return
    this.cursor += redo ? 1 : -1
    const from = redo ? entry.before : entry.after
    const to = redo ? entry.after : entry.before
    const patch: Patch = {}
    let kept = restoreRoutes(entry, base, patch, redo)
    for (const field of Object.keys(to) as (keyof Settings)[]) {
      if (isRouting(field)) continue
      if (from[field] !== base[field]) kept++
      else Object.assign(patch, { [field]: to[field] })
    }
    this.notice = (redo ? 'Redid ' : 'Undid ') + entry.name + (kept ? ' · Kept ' + kept + ' later edits' : '')
    return patch
  }
}
