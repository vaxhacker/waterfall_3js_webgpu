import { emptyFolders, folderText, readFolders, type ControlFolder, type Folders, type Shortcut } from '@waterfallsim/studio/scene/control-folders'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { macroLabel } from '@waterfallsim/studio/scene/macros'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { ExplorerNode } from '@waterfallsim/studio/ui/explorer-nodes'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { known } from '@waterfallsim/studio/ui/setting-finder'

export type Scope = 'mine' | 'shared'
export const storage = 'cascade.myFolders.v1'
export const owner = (id: string): Scope | undefined => id.startsWith('~mine') ? 'mine' : id.startsWith('~shared') ? 'shared' : undefined
export const folderId = (path: string) => path.split('#')[0]?.split(' › ').slice(1).at(-1) ?? ''
export const shortcut = (path: string) => path.split('#')[1] ?? ''
export function newId() { return Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('-') }

export function folderPath(scope: Scope, list: Folders, id: string) {
  const path = []
  for (let row = list.find(f => f.id === id); row; row = list.find(f => f.id === row?.parent)) path.unshift(row.id)
  return ['~' + scope, ...path].join(' › ')
}

export function folderTree(scope: Scope, list: Folders, scene: Settings, draft?: ControlFolder): ExplorerNode {
  const items = draft ? [...list, draft] : list
  function visit(parent: string, path: string): ExplorerNode[] {
    return items.filter(row => row.parent === parent).map(row => {
      const id = path + ' › ' + row.id
      const links = row.links.flatMap(({ key, alias }): ExplorerNode[] =>
        known(key) ? [{ id: id + '#' + key, label: alias || (isMacro(key) ? macroLabel(scene, key) : settingLabel(key)), field: key }] : [])
      return { id, label: row.name, count: links.length, children: [...visit(row.id, id), ...links] }
    })
  }
  const id = '~' + scope
  return { id, label: scope === 'mine' ? 'My folders' : 'Scene folders', count: items.length, children: visit('', id) }
}

/** Clipboards are snapshots. A cut is conditional on its source still being
 * intact. Copying between owners never removes a shortcut from the source. */
export interface Clip {
  from?: Scope
  source?: Folders
  cut?: boolean
  parent: string
  folders: Folders
  links: Shortcut[]
}
export function collect(scope: Scope, list: Folders, paths: string[], cut: boolean): Clip {
  const parent = folderId(paths[0] ?? '')
  const links: Shortcut[] = []
  const folders: ControlFolder[] = []
  function pick(id: string) {
    const folder = list.find(f => f.id === id)
    if (!folder || folders.includes(folder)) return
    folders.push(folder)
    for (const child of list) if (child.parent === id) pick(child.id)
  }
  for (const path of paths) {
    const key = shortcut(path)
    if (key) {
      const link = list.find(f => f.id === parent)?.links.find(l => l.key === key)
      if (link) links.push(link)
    } else pick(folderId(path))
  }
  return { from: scope, source: list, parent, folders, links, cut }
}
export const pickedFields = (fields: Field[]): Clip => ({
  links: fields.map(key => ({ key })), folders: [], parent: '',
})

export function without(list: Folders, clip: Clip): Folders {
  const remove = new Set(clip.folders.map(f => f.id))
  const links = new Set(clip.links.map(l => l.key))
  return list.filter(f => !remove.has(f.id)).map(f =>
    f.id !== clip.parent ? f : { ...f, links: f.links.filter(l => !links.has(l.key)) })
}

export function uniqueName(list: Folders, parent: string, title: string) {
  const names = new Set(list.filter(f => f.parent === parent).map(f => f.name.toLowerCase()))
  let name = folderText(title) || 'New folder'
  let i = 2
  while (names.has(name.toLowerCase())) name = folderText(title, 56) + ' (' + i++ + ')'
  return name
}

export function paste(scope: Scope, target: Folders, parent: string, clip: Clip, before = ''): Folders {
  if (clip.links.length && !parent) throw Error('Choose a folder for the controls.')
  if (parent && !target.some(f => f.id === parent)) throw Error('The destination has moved.')
  const move = clip.cut && clip.from === scope
  if (move && JSON.stringify(clip.source) !== JSON.stringify(target)) throw Error('The source changed. Cut again.')
  if (move && clip.folders.some(f => f.id === parent)) throw Error('A folder cannot contain itself.')
  if (move && before && ((parent === clip.parent && clip.links.some(l => l.key === before)) ||
    clip.folders.some(f => f.id === before && f.parent === parent))) return target
  const list = [...(move ? without(target, clip) : target)]
  if (clip.links.length) {
    const i = list.findIndex(f => f.id === parent)
    const folder = list[i]
    if (!folder) throw Error('Choose a folder.')
    const links = [...folder.links]
    const at = links.findIndex(l => l.key === before)
    const added = clip.links.filter(l => !links.some(h => h.key === l.key))
    if (move && added.length !== clip.links.length) throw Error('That shortcut already exists here.')
    links.splice(at < 0 ? links.length : at, 0, ...added)
    list[i] = { ...folder, links }
  }
  const ids = new Map<string, string>()
  for (const f of clip.folders) {
    const id = move ? f.id : newId()
    const to = ids.get(f.parent) ?? parent
    ids.set(f.id, id)
    const at = list.findIndex(item => item.id === before && item.parent === to)
    const name = uniqueName(list, to, f.name)
    list.splice(at < 0 ? list.length : at, 0, { id, name, parent: to, links: f.links, note: f.note, ...(move && f.start && { start: true }) })
  }
  return readFolders(list)
}

export function personalFolders() {
  try { return readFolders(JSON.parse(localStorage.getItem(storage) ?? '[]')) }
  catch { return emptyFolders }
}
