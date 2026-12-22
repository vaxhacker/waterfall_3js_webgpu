import { legacyColorKey } from '../sim/material-edits'
import { channelIds, trackName } from '../sim/insert-design'
import { macroKeys } from '../sim/macro-dials'
import { unassignedMacro } from '../sim/macros'
import { defaults, type Settings } from '../sim/settings'
import { isField } from './catalog'
import type { Field } from './fields'
import { pathFor } from './paths'
import { missingInsert, stripEffects } from './setting-availability'
import { otherLocations, settingLocations } from './setting-locations'
import type { TreeNode } from './tree-view'

export interface FolderPlace<P extends string = string> {
  readonly place: P
  readonly folder: string
}
/** A folder of settings. Its body is a list of settings, or pieces that the
 * Simulation panel already draws, or both. */
export interface SettingFolder<P extends string = string> extends TreeNode {
  readonly children: readonly SettingFolder<P>[]
  readonly fields: readonly Field[]
  readonly pieces: readonly FolderPlace<P>[]
  /** An effect that is not in its mixer chain. One row stands for it. */
  readonly unused?: Field
}
/** The titles inside each Simulation place, in the order the panel has them.
 * Untitled controls come first, under an empty title. */
export type FolderTitles<P extends string> = ReadonlyMap<string, readonly FolderPlace<P>[]>

const separator = ' › '
// Only the order is written here. Any place that is missing goes last.
const order = ['Fluid', 'World', 'Motion', 'Render', 'Color', 'Mixer', 'Input', 'Macros', 'Apps']
const rank = (top: string | undefined) => (top && order.includes(top) ? order.indexOf(top) : order.length)
const within = (path: string, folder: string) => path === folder || path.startsWith(folder + separator)

const generated = new Map<string, string>()
for (const [path, keys] of Object.entries(settingLocations)) for (const key of keys.split(' ')) generated.set(key, path)

/** The full path of a setting. The generated location goes deeper than the
 * breadcrumb. When the two name different windows, the breadcrumb wins. */
export function placeOf(key: Field) {
  const path = pathFor(key)
  const exact = generated.get(key)
  return exact && within(exact, path) ? exact : path
}

/** Settings in the order of the tree's top folders. */
export function byPlace(keys: readonly Field[]): Field[] {
  return keys
    .map((key) => ({ key, position: rank(placeOf(key).split(separator)[0]) }))
    .sort((a, b) => a.position - b.position)
    .map(({ key }) => key)
}

interface Draft {
  id: string
  label: string
  fields: Field[]
  children: Map<string, Draft>
}
function draft(): Draft {
  const root: Draft = { id: '', label: '', fields: [], children: new Map() }
  const homes = new Map<string, Field[]>()
  for (const key of Object.keys(defaults)) {
    if (!isField(key) || legacyColorKey(key)) continue
    const path = placeOf(key)
    const list = homes.get(path)
    if (list) list.push(key)
    else homes.set(path, [key])
  }
  // Visit the generated paths first. They are already in reading order.
  for (const path of new Set([...Object.keys(settingLocations), ...homes.keys()])) {
    const fields = homes.get(path)
    if (!fields) continue
    let folder = root
    for (const label of path.split(separator)) {
      let next = folder.children.get(label)
      if (!next) {
        next = { id: folder.id ? folder.id + separator + label : label, label, fields: [], children: new Map() }
        folder.children.set(label, next)
      }
      folder = next
    }
    // Keep the order of the controls in their own window where it is known.
    const known = settingLocations[path]?.split(' ') ?? []
    const at = new Map(known.map((key, i) => [key, i]))
    folder.fields.push(...fields.sort((a, b) => (at.get(a) ?? known.length) - (at.get(b) ?? known.length)))
  }
  return root
}

const sum = (folders: readonly SettingFolder[]) => folders.reduce((n, folder) => n + (folder.count ?? 0), 0)

function listed<P extends string>({ id, label, fields, children }: Draft): SettingFolder<P> {
  const inside = [...children.values()].map((child) => listed<P>(child))
  return { id, label, fields, pieces: [], children: inside, filled: !!fields.length, count: fields.length + sum(inside) }
}
const countAll = (item: Draft): number => [...item.children.values()].reduce((n, child) => n + countAll(child), item.fields.length)
// A folder can also show a few settings that live somewhere else.
const guests = (id: string) => Object.values(otherLocations).filter((paths) => paths.some((path) => within(path, id))).length

/** A Simulation place keeps the panel's folders. What they hold deeper down
 * is already a disclosure inside the folder, so the tree stops there. */
function simulation<P extends string>(item: Draft, pieces: readonly FolderPlace<P>[]): SettingFolder<P> {
  const titled = pieces.filter(({ folder }) => folder)
  const children = titled.map((piece): SettingFolder<P> => {
    const found = item.children.get(piece.folder)
    return { id: item.id + separator + piece.folder, label: piece.folder, fields: [], pieces: [piece], children: [], filled: true,
      count: (found ? countAll(found) : 0) + guests(item.id + separator + piece.folder) }
  })
  // A breadcrumb such as “Fluid › Kool-Aid” names a condition, not a folder.
  // Its controls are among the untitled ones.
  const loose = pieces.filter(({ folder }) => !folder)
  return { id: item.id, label: item.label, fields: [], pieces: loose, children, filled: !!loose.length, count: countAll(item) }
}

function strips<P extends string>(folder: SettingFolder<P>): SettingFolder<P> {
  const names: string[] = (['Master', ...channelIds] as const).map((id) => trackName(id))
  const at = ({ label }: TreeNode) => (names.includes(label) ? names.indexOf(label) : names.length)
  return { ...folder, children: [...folder.children].sort((a, b) => at(a) - at(b)) }
}

/** An effect outside the chain has dozens of settings that do nothing. Give
 * it one row, which leads to the mixer. */
function withoutUnused<P extends string>(mixer: SettingFolder<P>, s: Settings): SettingFolder<P> {
  const children = mixer.children.map((strip) => {
    const devices = strip.children.map((device): SettingFolder<P> => {
      const first = device.fields[0]
      if (!first || !missingInsert(s, first)) return device
      return { id: device.id, label: device.label, note: 'not in use', fields: [], pieces: [], children: [], unused: first }
    })
    return { ...strip, children: devices, count: strip.fields.length + sum(devices) }
  })
  return { ...mixer, children, count: sum(children) }
}

/** Only the mixer and macro folders depend on the active scene. */
export class SettingTree<P extends string> {
  private readonly folders: readonly SettingFolder<P>[]
  private previous?: Settings
  private layout = ''
  private current: readonly SettingFolder<P>[] = []

  /** `pieces` lists what the Simulation panel draws for each place. A place
   * can also borrow a piece, such as the button that opens Input. */
  constructor(pieces: FolderTitles<P>) {
    const tops = [...draft().children.values()]
    this.folders = tops.sort((a, b) => rank(a.label) - rank(b.label)).map((top) => {
      const own = pieces.get(top.label)
      if (own?.some(({ place }) => place === top.label)) return simulation(top, own)
      const folder = listed<P>(top)
      const placed = top.label === 'Mixer' ? strips(folder) : folder
      return own ? { ...placed, pieces: own, filled: true } : placed
    })
  }
  /** Preserve node identity through ordinary edits and modulation frames. */
  nodes(s: Settings) {
    if (this.previous === s) return this.current
    this.previous = s
    const chain = (['Master', ...channelIds] as const).map((id) => stripEffects(s, id).join()).join('|')
    const assigned = macroKeys.filter((key) => !unassignedMacro(s, key))
    const layout = `${chain}|${assigned.join()}`
    if (layout !== this.layout) {
      this.layout = layout
      this.current = this.folders.map((folder) => {
        if (folder.label === 'Mixer') return withoutUnused(folder, s)
        if (folder.label !== 'Macros') return folder
        const fields = folder.fields.filter((key) => !unassignedMacro(s, key))
        return { ...folder, fields, filled: !!fields.length, count: fields.length + sum(folder.children) }
      })
    }
    return this.current
  }
}

/** The folders from the top down to the one that shows a setting. */
export function folderTrail<P extends string>(folders: readonly SettingFolder<P>[], key: Field) {
  const path = placeOf(key)
  const trail: SettingFolder<P>[] = []
  for (let level = folders; ; ) {
    const next = level.find((folder) => within(path, folder.id))
    if (!next) return trail
    trail.push(next)
    level = next.children
  }
}
