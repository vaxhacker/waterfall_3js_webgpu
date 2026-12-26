import type { Parameter, RouteRange, Settings } from '../../../simulation/settings/settings'

type Patch = Partial<Settings>
type Entry = { name: string; before: Patch; after: Patch }
const routing = ['routes', 'chainLanes', 'routeAmounts', 'routeRanges'] as const
const isRouting = (key: string) => routing.some((k) => k === key)

// A detector, its depth and its destination span belong to one connection.
// Compare values because a restored scene may own a fresh range object.
function sameConnection(a: Patch, b: Patch, key: Parameter) {
  const x = a.routeRanges?.[key]?.[16], y = b.routeRanges?.[key]?.[16]
  return (((a.routes?.[key] ?? 0) ^ (b.routes?.[key] ?? 0)) & 16) === 0
    && a.chainLanes?.[key] === b.chainLanes?.[key]
    && a.routeAmounts?.[key]?.[16] === b.routeAmounts?.[key]?.[16]
    && x?.min === y?.min && x?.max === y?.max && x?.curve === y?.curve && x?.scale === y?.scale
}

function restoreRoutes(entry: Entry, base: Settings, patch: Patch, redo: boolean) {
  const from = redo ? entry.before : entry.after
  const to = redo ? entry.after : entry.before
  const kept = new Set<Parameter>()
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
      if (!sameConnection(from, base, key)) {
        if (!sameConnection(to, base, key)) kept.add(key)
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
  return kept.size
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
      if (isRouting(field) && !('routes' in entry.before)) {
        for (const key of routing) {
          Object.assign(entry.before, { [key]: base[key] })
          Object.assign(entry.after, { [key]: base[key] })
        }
      }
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
    const index = redo ? this.cursor : this.cursor - 1
    const entry = this.entries[index]
    if (!entry) return
    const from = redo ? entry.before : entry.after
    const to = redo ? entry.after : entry.before
    const patch: Patch = {}
    const conflicts = restoreRoutes(entry, base, patch, redo)
    let kept = conflicts
    for (const field of Object.keys(to) as (keyof Settings)[]) {
      if (isRouting(field)) continue
      if (from[field] !== base[field]) kept++
      else if (to[field] !== base[field]) Object.assign(patch, { [field]: to[field] })
    }
    // The toolbar can already have undone this edit. If the app takes the
    // shortcut, an obsolete entry must not take the opposite shortcut back.
    // A newer connection still needs protection in both directions.
    if (!conflicts && !Object.keys(patch).length) {
      this.entries.splice(index, 1)
      this.cursor = index
      this.notice = ''
      return
    }
    this.cursor += redo ? 1 : -1
    this.notice = (redo ? 'Redid ' : 'Undid ') + entry.name + (kept ? ' · Kept ' + kept + (kept === 1 ? ' later edit' : ' later edits') : '')
    return patch
  }
}
