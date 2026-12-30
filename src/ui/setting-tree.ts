import { legacyControlKey } from '@waterfallsim/studio/scene/legacy-controls'
import { channelIds, trackName } from '@waterfallsim/studio/scene/insert-design'
import { macroKeys } from '@waterfallsim/studio/scene/macro-dials'
import { macroLabel, unassignedMacro } from '@waterfallsim/studio/scene/macros'
import { settingNames, type Settings } from '@waterfallsim/studio/scene/settings'
import { isField } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { generatedPath, pathFor } from '@waterfallsim/studio/ui/paths'
import { missingInsert, stripEffects } from '@waterfallsim/studio/ui/setting-availability'
import { otherLocations, settingLocations } from '@waterfallsim/studio/ui/setting-locations'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'

export interface FolderPlace<P extends string = string> {
  readonly place: P
  readonly folder: string
}
/** A folder of settings. Its body is a list of settings, or pieces of the
 * scene folders, or both. */
export interface SettingFolder<P extends string = string> extends TreeNode {
  readonly children: readonly SettingFolder<P>[]
  readonly fields: readonly Field[]
  readonly pieces: readonly FolderPlace<P>[]
  /** Settings to name right under this folder. They are its `fields`, or the
   * ones its pieces draw. */
  readonly named: readonly Field[]
  /** The pieces of the folder above draw this one as a section of theirs. */
  readonly inner?: boolean
  /** An effect that is not in its mixer chain. One row stands for it. */
  readonly unused?: Field
}
/** The titles inside each place of the scene, in the order they show.
 * Untitled controls come first, under an empty title. */
export type FolderTitles<P extends string> = ReadonlyMap<string, readonly FolderPlace<P>[]>

const separator = ' › '
// Only the order is written here. Any place that is missing goes last.
const order = ['Fluid', 'World', 'Motion', 'Render', 'Color', 'Mixer', 'Input', 'Macros', 'Apps']
const rank = (top: string | undefined) => (top && order.includes(top) ? order.indexOf(top) : order.length)
const within = (path: string, folder: string) => path === folder || path.startsWith(folder + separator)

/** The full path of a setting. The generated location goes deeper than the
 * breadcrumb. When the two name different windows, the breadcrumb wins. */
export function placeOf(key: Field) {
  const path = pathFor(key)
  const exact = generatedPath(key)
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
  for (const key of settingNames) {
    if (!isField(key) || legacyControlKey(key)) continue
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
    folder.fields.push(...inOrder(path, fields))
  }
  return root
}

// Scene folders can borrow controls, such as the liquid, from an app.
// Skip unrelated paths before expanding long lists like the mixer’s.
function guestsFor(root: string) {
  const guests = new Map<string, Field[]>()
  function invite(key: string, path: string) {
    if (!isField(key) || legacyControlKey(key) || placeOf(key) === path) return
    const list = guests.get(path)
    if (list) list.push(key)
    else guests.set(path, [key])
  }
  for (const [path, keys] of Object.entries(settingLocations)) {
    if (within(path, root)) for (const key of keys.split(' ')) invite(key, path)
  }
  for (const [key, paths] of Object.entries(otherLocations))
    for (const path of paths) if (within(path, root)) invite(key, path)
  return guests
}

/** Settings in the order of their controls, as far as it is known. */
function inOrder(path: string, fields: readonly Field[]) {
  const known = settingLocations[path]?.split(' ') ?? []
  const at = new Map(known.map((key, i) => [key, i]))
  return [...fields].sort((a, b) => (at.get(a) ?? known.length) - (at.get(b) ?? known.length))
}

const sum = (folders: readonly SettingFolder[]) => folders.reduce((n, folder) => n + (folder.count ?? 0), 0)

function listed<P extends string>({ id, label, fields, children }: Draft): SettingFolder<P> {
  const inside = [...children.values()].map((child) => listed<P>(child))
  return { id, label, fields, named: fields, pieces: [], children: inside, filled: !!fields.length, count: fields.length + sum(inside) }
}
const countAll = (item: Draft): number => [...item.children.values()].reduce((n, child) => n + countAll(child), item.fields.length)
const unique = (keys: readonly Field[]) => [...new Set(keys)]
const allNamed = (folder: SettingFolder): readonly Field[] => [...folder.named, ...folder.children.flatMap(allNamed)]

/** A section inside a scene folder. On its own it is a list of settings. */
function inner<P extends string>(id: string, label: string, found: Draft | undefined, guests: ReadonlyMap<string, Field[]>): SettingFolder<P> {
  const named = inOrder(id, unique([...(found?.fields ?? []), ...(guests.get(id) ?? [])]))
  // A section can consist of nothing but guests.
  const start = id + separator
  const labels = new Set(found?.children.keys())
  for (const path of guests.keys()) {
    const [name] = path.startsWith(start) ? path.slice(start.length).split(separator) : []
    if (name) labels.add(name)
  }
  const children = [...labels].map((name) => inner<P>(start + name, name, found?.children.get(name), guests))
  const folder = { id, label, fields: named, named, pieces: [], children, filled: !!named.length, inner: true }
  return { ...folder, count: unique(allNamed(folder)).length }
}

/** A place of the scene keeps its folders and the controls drawn there.
 * Sections inside a folder are folders of the tree as well. */
function scenePlace<P extends string>(item: Draft, pieces: readonly FolderPlace<P>[]): SettingFolder<P> {
  const guests = guestsFor(item.id)
  const titled = pieces.filter(({ folder }) => folder)
  const children = titled.map((piece): SettingFolder<P> => {
    const folder = inner<P>(item.id + separator + piece.folder, piece.folder, item.children.get(piece.folder), guests)
    return { ...folder, fields: [], pieces: [piece], filled: true, inner: false }
  })
  // A breadcrumb such as “Fluid › Kool-Aid” names a condition, not a folder.
  // Its controls are among the untitled ones.
  const loose = pieces.filter(({ folder }) => !folder)
  const titles = new Set(titled.map(({ folder }) => folder))
  const own = (at: Draft): Field[] => [...at.fields, ...[...at.children.values()].flatMap(own)]
  const named = inOrder(item.id, unique([...item.fields,
    ...[...item.children.values()].filter(({ label }) => !titles.has(label)).flatMap(own), ...(guests.get(item.id) ?? [])]))
  return { id: item.id, label: item.label, fields: [], named, pieces: loose, children, filled: !!loose.length, count: countAll(item) }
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
      return { id: device.id, label: device.label, note: 'not in use', fields: [], named: [], pieces: [], children: [], unused: first }
    })
    return { ...strip, children: devices, count: strip.fields.length + sum(devices) }
  })
  return { ...mixer, children, count: sum(children) }
}

/** Every tree with the same pieces has the same folders. Lay them out once. */
const laidOut = new WeakMap<FolderTitles<string>, readonly SettingFolder[]>()
function layOut<P extends string>(pieces: FolderTitles<P>) {
  const tops = [...draft().children.values()]
  const folders = tops.sort((a, b) => rank(a.label) - rank(b.label)).map((top) => {
    const own = pieces.get(top.label)
    if (own?.some(({ place }) => place === top.label)) return scenePlace(top, own)
    const folder = listed<P>(top)
    const placed = top.label === 'Mixer' ? strips(folder) : folder
    return own ? { ...placed, pieces: own, filled: true } : placed
  })
  laidOut.set(pieces, folders)
  return folders
}

/** Only the mixer and macro folders depend on the active scene. */
export class SettingTree<P extends string> {
  private readonly folders: readonly SettingFolder<P>[]
  private previous?: Settings
  private layout = ''
  private current: readonly SettingFolder<P>[] = []

  /** `pieces` lists what the scene folders draw for each place. A place
   * can also borrow a piece, such as the controls of the A/B mix. */
  constructor(pieces: FolderTitles<P>) {
    this.folders = (laidOut.get(pieces) as readonly SettingFolder<P>[] | undefined) ?? layOut(pieces)
  }
  /** Preserve node identity through ordinary edits and modulation frames. */
  nodes(s: Settings) {
    if (this.previous === s) return this.current
    this.previous = s
    const chain = (['Master', ...channelIds] as const).map((id) => stripEffects(s, id).join()).join('|')
    const assigned = macroKeys.filter((key) => !unassignedMacro(s, key))
    const names = assigned.map((key) => macroLabel(s, key))
    const layout = JSON.stringify([chain, assigned, names])
    if (layout !== this.layout) {
      this.layout = layout
      this.current = this.folders.map((folder) => {
        if (folder.label === 'Mixer') return withoutUnused(folder, s)
        if (folder.label !== 'Macros') return folder
        const fields = folder.fields.filter((key) => !unassignedMacro(s, key))
        return { ...folder, fields, named: fields, filled: !!fields.length, count: fields.length + sum(folder.children) }
      })
    }
    return this.current
  }
}

/** The folders from the top down to the one that shows a setting. */
export function folderTrail<P extends string>(folders: readonly SettingFolder<P>[], key: Field, path = placeOf(key)) {
  const trail: SettingFolder<P>[] = []
  for (let level = folders; ; ) {
    const next = level.find((folder) => within(path, folder.id))
    if (!next) return trail
    trail.push(next)
    level = next.children
  }
}
