import { routeTables as routing } from '../sim/route-tables'
import { EditLinks } from '../sim/edit-links'
import type { Parameter, RouteRange, Settings } from '../sim/settings'

type Patch = Partial<Settings>
type Key = keyof Settings
type Entry = { name: string; before: Patch; after: Patch; links: EditLinks }
const isRouting = (key: string) => routing.some((k) => k === key)

// A detector, its depth and its destination span belong to one connection.
// Compare values because a restored scene may own a fresh range object.
function sameConnection(a: Patch, b: Patch, key: Parameter) {
  const left = a.chainFollowers?.[key], right = b.chainFollowers?.[key]
  const x = a.routeRanges?.[key]?.[16], y = b.routeRanges?.[key]?.[16]
  return (((a.routes?.[key] ?? 0) ^ (b.routes?.[key] ?? 0)) & 16) === 0
    && left?.enabled === right?.enabled && left?.attack === right?.attack
    && left?.hold === right?.hold && left?.release === right?.release
    && a.chainLanes?.[key] === b.chainLanes?.[key]
    && a.routeAmounts?.[key]?.[16] === b.routeAmounts?.[key]?.[16]
    && x?.min === y?.min && x?.max === y?.max && x?.curve === y?.curve && x?.scale === y?.scale
    && x?.sourceMin === y?.sourceMin && x?.sourceMax === y?.sourceMax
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
        if (field === 'chainFollowers') return s.chainFollowers?.[key]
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
      } else if (field === 'chainFollowers') {
        const response = to.chainFollowers![key]
        if (response) next[key] = response
        else delete next[key]
      } else if (field === 'chainLanes') {
        const lane = to.chainLanes![key]
        if (lane) next[key] = lane
        else delete next[key]
      } else {
        const values: Record<number, number | RouteRange | undefined> = { ...base[field][key] }
        if (desired === undefined) delete values[16]
        else values[16] = to[field]![key]![16]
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
  private pending: { entry: Entry; base: Settings } | undefined
  private pressed = false
  notice = ''
  get undo() { return this.entries[this.cursor - 1]?.name }
  get redo() { return this.entries[this.cursor]?.name }
  begin() { this.pressed = true }
  end() { this.pressed = false; this.gesture = undefined }

  /** Accept the authored response to this gesture point. The display may
   * still be showing its previous frame, or a different live LFO value. */
  accept(applied: Settings) {
    if (!this.pending || this.pending.base === applied) return
    const { entry: { links, after } } = this.pending
    this.pending = undefined
    // SC connections and independent dials have their own conflict checks.
    const direct = Object.fromEntries((Object.keys(after) as Key[])
      .filter(key => !isRouting(key) && links.related(applied, key)).map(key => [key, after[key]]))
    links.current(applied, direct)
  }

  remember(name: string, base: Settings, patch: Patch) {
    this.accept(base)
    const entry: Entry = this.gesture ?? { name, before: {}, after: {}, links: new EditLinks() }
    const direct: Patch = {}
    let changed = false
    for (const field of Object.keys(patch) as Key[]) {
      if (patch[field] === base[field]) continue
      if (!isRouting(field)) Object.assign(direct, { [field]: patch[field] })
      else if (!('routes' in entry.before)) {
        for (const key of routing) {
          Object.assign(entry.before, { [key]: base[key] })
          Object.assign(entry.after, { [key]: base[key] })
        }
      }
      if (!(field in entry.before)) Object.assign(entry.before, { [field]: base[field] })
      Object.assign(entry.after, { [field]: patch[field] })
      changed = true
    }
    if (!changed) return
    const keys = Object.keys(direct) as Key[]
    if (keys.length) {
      entry.links.record(base, direct)
      // With no links to move, a later assignment is a separate edit,
      // even if it arrives before the panel paints again.
      if (this.pending?.entry === entry || keys.some(key => entry.links.related(base, key)))
        this.pending = { entry, base }
      else entry.links.accept(base)
    }
    if (this.gesture) return
    this.notice = ''
    this.entries.splice(this.cursor)
    this.entries.push(entry)
    if (this.entries.length > 48) this.entries.shift()
    this.cursor = this.entries.length
    if (this.pressed) this.gesture = entry
  }

  restore(base: Settings, redo: boolean) {
    this.end()
    this.accept(base)
    const index = redo ? this.cursor : this.cursor - 1
    const entry = this.entries[index]
    if (!entry) return
    const { links } = entry
    const origin = redo ? 'before' : 'after', destination = redo ? 'after' : 'before'
    const from = links.include(entry[origin], origin), to = links.include(entry[destination], destination)
    const patch: Patch = {}
    let conflicts = restoreRoutes(entry, base, patch, redo)
    // Restore a linked group together, including unchanged assignments.
    // Reversing just the source would drive a newer arm through the old edit.
    const fields = (Object.keys(to) as Key[]).filter(key => !isRouting(key))
    const linked = fields.filter(key => key === 'octopus' || key === 'macroMap' || links.related(base, key))
    if (linked.length && !(links.matches(base, destination) && linked.every(key => base[key] === to[key]))) {
      if (links.matches(base, origin) && linked.every(key => base[key] === from[key])) {
        for (const key of linked) Object.assign(patch, { [key]: to[key] })
      } else conflicts++
    }
    let kept = conflicts
    for (const field of fields) {
      if (linked.includes(field)) continue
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
