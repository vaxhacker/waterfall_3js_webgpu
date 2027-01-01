import type { SongComparison } from '@waterfallmusic/sdk/explorer-changes'
import type { SongControl } from '@waterfallmusic/sdk/explorer-controls'
import { type SongNode, songTrail } from '@waterfallmusic/sdk/explorer-nodes'
import {
  folderText,
  readFolders,
  type ControlFolder,
  type Folders,
} from '@waterfallsim/studio/scene/control-folders'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

// Save addresses, never knobs or song data. Unavailable bookmarks wait
// for a matching track or device. A change history belongs to one song.
export const collectionStorage = 'waterfallmusic.explorer.v1'
export const folderStorage = 'waterfallmusic.explorer.folders.v1'
const recent = '~recent'
const favorites = '~favorites'
const depthKey = 'waterfallmusic.explorer.recent.depth'
export const recentDepths = [10, 20, 50, 100]

function readDepth() {
  try {
    const depth = Number(localStorage.getItem(depthKey))
    if (recentDepths.includes(depth)) return depth
  } catch {
    // The library can be session-only.
  }
  return 20
}

export function original(node: SongNode) {
  return node.field && node.id.startsWith('~')
    ? decodeURIComponent(node.id.slice(node.id.lastIndexOf('/') + 1))
    : node.id
}

function read(text: string | null) {
  const lists = new Map<string, string[]>()
  try {
    const saved: unknown = JSON.parse(text ?? '[]')
    if (Array.isArray(saved)) {
      for (const entry of saved) {
        if (!Array.isArray(entry)) continue
        const [name, ids] = entry
        if (typeof name !== 'string' || !Array.isArray(ids)) continue
        lists.set(
          name,
          ids.filter((id): id is string => typeof id === 'string' && id.includes('#')),
        )
      }
    }
  } catch {
    // Storage can be unavailable in embedded desks.
  }
  return lists
}

// Studio's folder reader accepts identifier keys only. Escape punctuation in
// a full Music address so even two copies of the same insert stay distinct.
const punctuation = '_/#:.-+'
export function linkKey(id: string) {
  return (
    'music_' +
    id.replace(/[^A-Za-z0-9]/g, ch => {
      const at = punctuation.indexOf(ch)
      return at < 0 ? '_x' + ch.charCodeAt(0).toString(16).padStart(4, '0') : '_' + at
    })
  )
}

export function linkAddress(key: string) {
  if (!key.startsWith('music_')) return ''
  const id = key
    .slice(6)
    .replace(/_(x[0-9a-f]{4}|[0-6])/g, (_, part: string) =>
      part[0] === 'x' ? String.fromCharCode(parseInt(part.slice(1), 16)) : punctuation[Number(part)]!,
    )
  return id.includes('#') && linkKey(id) === key ? id : ''
}

// Migrate the old flat folders on first use. Leave their saved copy intact
// until the new collection can be written successfully.
function personal(lists: Map<string, string[]>) {
  const raw = localStorage.getItem(folderStorage)
  if (raw !== null) return readFolders(JSON.parse(raw))
  const rows: ControlFolder[] = []
  for (const [name, ids] of lists) {
    if (!name.startsWith('folder/')) continue
    rows.push({
      id: 'legacy-' + rows.length,
      parent: '',
      name: folderText(name.slice(7)) || 'New folder',
      note: '',
      links: [...new Set(ids)].map(key => ({ key: linkKey(key) })),
    })
  }
  return readFolders(rows)
}

function reading(control: SongControl, settings: Settings) {
  const key = control.studioKey as Parameter | undefined
  if (!key) return control.value
  return JSON.stringify([
    control.value,
    settings.routes[key],
    settings.routeAmounts?.[key],
    settings.routeRanges?.[key],
    settings.chainLanes?.[key],
  ])
}

/** A control outside its own folder, named with its place: "MIDI 1 · Pan". */
export function placed(rows: readonly SongNode[], key: string): SongNode | undefined {
  const trail = songTrail(rows, key)
  const node = trail.at(-1)
  if (!node?.field || node.id !== key) return
  const path = trail.filter(row => row.id !== row.place + '/controls').map(row => row.label)
  return { ...node, label: path.join(' · ') }
}

// A folder panel can outlive Explorer. Keep unsaved folders and the disk
// version they started from together for this page, without sharing editors.
let pendingFolders: { mine: Folders; saved: Folders } | undefined

export class ExplorerCollections {
  depth = readDepth()
  private held: readonly string[] | undefined
  setDepth(depth: number) {
    if (!recentDepths.includes(depth)) return
    this.depth = depth
    try {
      localStorage.setItem(depthKey, String(depth))
    } catch {
      // Keep using the selected depth in memory.
    }
    this.update(recent, ids => ids.slice(0, depth))
  }
  holdRecent(hold: boolean) {
    if (!hold) this.held = undefined
    else this.held ??= this.ids(recent)
  }
  private ordered() {
    const latest = this.ids(recent)
    if (!this.held) return [...latest]
    const kept = this.held.filter(id => latest.includes(id))
    this.held = [...kept, ...latest.filter(id => !kept.includes(id))]
    return [...this.held]
  }
  private lists = new Map<string, string[]>()
  private loaded: string | null = null
  // A second desk can write between a storage event and the next gesture.
  // Read just the bookmarks here. Personal folders have their own conflict checks.
  private sync() {
    try {
      const text = localStorage.getItem(collectionStorage)
      if (text !== this.loaded) {
        this.lists = read(text)
        this.loaded = text
      }
    } catch {
      // A blocked store must leave the in-memory copy intact.
    }
  }
  private saved: Folders = []
  mine = this.saved
  draft: { scope: 'mine' | 'shared'; folder: ControlFolder } | undefined
  constructor() {
    this.reload()
  }
  get temporary() {
    return this.mine !== this.saved
  }
  reload() {
    this.depth = readDepth()
    this.sync()
    if (pendingFolders) {
      this.mine = pendingFolders.mine
      this.saved = pendingFolders.saved
      return
    }
    try {
      this.saved = this.mine = personal(this.lists)
    } catch {
      // Leave an unreadable library untouched. Edits can still be exported.
    }
  }
  savePersonal(next: Folders) {
    let current: Folders | undefined
    try {
      current = personal(this.lists)
    } catch {
      // A blocked or invalid store must not be overwritten.
    }
    if (current && JSON.stringify(current) !== JSON.stringify(this.saved)) {
      if (!this.temporary) {
        this.mine = this.saved = current
        throw Error('Folders changed in another tab. Try again.')
      }
    } else if (current) {
      try {
        localStorage.setItem(folderStorage, JSON.stringify(next))
        this.saved = next
      } catch {
        // Keep session-only edits available for export.
      }
    }
    this.mine = next
    pendingFolders = this.temporary ? { mine: this.mine, saved: this.saved } : undefined
    window.dispatchEvent(new CustomEvent('music-folders-change', { detail: this }))
  }
  ids(name: string): readonly string[] {
    return this.lists.get(name) ?? []
  }
  replace(name: string, ids: readonly string[]) {
    this.update(name, () => [...new Set(ids)])
  }
  update(name: string, change: (ids: readonly string[]) => readonly string[]) {
    this.sync()
    this.put(name, [...change(this.ids(name))])
  }
  // Merge both current lists in one write, including changes from another desk.
  merge(from: string, to: string) {
    this.sync()
    const old = this.ids(from)
    if (!old.length || from === to) return false
    this.lists.delete(from)
    this.put(to, [...new Set([...this.ids(to), ...old])])
    return true
  }
  names(kind: 'tag' | 'folder') {
    const prefix = kind + '/'
    return [...this.lists.keys()]
      .filter(name => name.startsWith(prefix))
      .map(name => name.slice(prefix.length))
  }
  has(id: string, name = favorites) {
    return !!this.lists.get(name)?.includes(id)
  }
  private put(name: string, ids: string[]) {
    if (ids.length) this.lists.set(name, ids)
    else this.lists.delete(name)
    try {
      const text = JSON.stringify([...this.lists])
      localStorage.setItem(collectionStorage, text)
      this.loaded = text
    } catch {
      // Keep the change for the lifetime of this Explorer.
    }
    window.dispatchEvent(new CustomEvent('music-collections-change', { detail: this }))
  }
  toggle(id: string, name = favorites) {
    const pinned = this.has(id, name)
    this.sync()
    if (pinned !== this.has(id, name)) return
    const list = this.lists.get(name) ?? []
    this.put(name, list.includes(id) ? list.filter(other => other !== id) : [...list, id])
  }
  edited(id: string, control: SongControl, before: Settings, after: Settings, next: SongControl) {
    const start = reading(control, before)
    if (start === reading(next, after)) return
    this.record(id)
  }
  record(id: string) {
    this.sync()
    const list = this.lists.get(recent) ?? []
    if (list[0] !== id) this.put(recent, [id, ...list.filter(other => other !== id)].slice(0, this.depth))
  }
  folders(
    rows: readonly SongNode[],
    _scene: object,
    settings: Settings,
    comparison?: SongComparison,
  ): SongNode[] {
    const folder = (id: string, label: string, keys = this.lists.get(id)): SongNode => {
      const children: SongNode[] = []
      for (const key of keys ?? []) {
        const node = placed(rows, key)
        if (node) children.push({ ...node, id: id + '/' + encodeURIComponent(key) })
      }
      return { id, label, folder: true, count: children.length, children, controls: [] }
    }
    // Every address here comes from these rows, so the count needs no lookup.
    // A finished song lists thousands. Build them only for an open list.
    const overview = (id: string, label: string, keys: readonly string[]): SongNode => {
      let children: readonly SongNode[] | undefined
      return {
        id,
        label,
        folder: true,
        count: keys.length,
        hasChildren: keys.length > 0,
        get children(): readonly SongNode[] {
          children ??= folder(id, label, [...keys]).children ?? []
          return children
        },
        controls: [],
      }
    }
    const group = (id: string, label: string, kind: 'tag' | 'folder'): SongNode => {
      const children = this.names(kind)
        .map(name => folder(id + '/' + encodeURIComponent(name), name, this.lists.get(kind + '/' + name)))
        .filter(row => row.count)
      return { id, label, folder: true, count: children.length, children, controls: [] }
    }
    const tree = (scope: 'mine' | 'shared', label: string, list: Folders): SongNode => {
      const items = this.draft?.scope === scope ? [...list, this.draft.folder] : list
      const branch = (id: string, item?: ControlFolder): SongNode => {
        const nested = items.filter(f => f.parent === (item?.id ?? '')).map(f => branch(id + '/' + f.id, f))
        const aliases = new Map(item?.links.map(link => [linkAddress(link.key), link.alias]))
        const row = folder(id, item?.name ?? label, [...aliases.keys()])
        const links =
          row.children?.map(node => {
            const alias = aliases.get(original(node))
            return alias ? { ...node, label: alias, tip: node.label } : node
          }) ?? []
        return {
          ...row,
          count: item ? links.length : items.length,
          children: [...nested, ...links],
          ...(item?.start && { note: 'Opens first' }),
          ...(item?.note && { tip: item.note }),
        }
      }
      return branch('~' + scope)
    }
    return [
      overview('~song', 'This song', [...(comparison?.recipe ?? [])]),
      overview(
        '~changed',
        'Changed',
        [...(comparison?.changed ?? [])].filter(id => !id.includes('/destinations#')),
      ),
      folder(favorites, 'Favorites'),
      group('~tags', 'Tags', 'tag'),
      folder(recent, 'Recent edits', this.ordered()),
      tree('mine', 'My folders', this.mine),
      tree('shared', 'Song folders', settings.explorerFolders),
    ]
  }
}
