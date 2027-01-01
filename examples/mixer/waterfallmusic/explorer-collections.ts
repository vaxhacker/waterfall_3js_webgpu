import type { SongControl } from '@waterfallmusic/sdk/explorer-controls'
import { type SongNode, songTrail } from '@waterfallmusic/sdk/explorer-nodes'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

// Save addresses, never knobs or song data. Unavailable bookmarks wait
// for a matching track or device. A change history belongs to one song.
const storage = 'waterfallmusic.explorer.v1'
const recent = '~recent'
const favorites = '~favorites'
const changes = new WeakMap<object, Map<string, unknown>>()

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
    // Ignore a malformed collection.
  }
  return lists
}

function reading(control: SongControl, settings: Settings) {
  const key = control.studioKey as Parameter | undefined
  if (!key) return control.value
  return JSON.stringify([
    settings[key],
    settings.routes[key],
    settings.routeAmounts?.[key],
    settings.routeRanges?.[key],
    settings.chainLanes?.[key],
  ])
}

export class ExplorerCollections {
  private lists = new Map<string, string[]>()
  private loaded: string | null = null
  constructor() {
    this.refresh()
  }
  // Another desk can save between the last storage event and our next edit.
  // Leave in-memory changes alone when a blocked write left storage unchanged.
  refresh(key: string | null = storage) {
    if (key !== storage && key !== null) return false
    try {
      const text = localStorage.getItem(storage)
      if (text === this.loaded) return false
      this.lists = read(text)
      this.loaded = text
      return true
    } catch {
      return false
    }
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
      localStorage.setItem(storage, text)
      this.loaded = text
    } catch {
      // Keep the change for the lifetime of this Explorer.
    }
  }
  toggle(id: string, name = favorites) {
    const pinned = this.has(id, name)
    this.refresh()
    if (pinned !== this.has(id, name)) return
    const list = this.lists.get(name) ?? []
    this.put(name, pinned ? list.filter(other => other !== id) : [...list, id])
  }
  edited(
    scene: object,
    id: string,
    control: SongControl,
    before: Settings,
    after: Settings,
    next: SongControl,
  ) {
    const start = reading(control, before)
    if (start === reading(next, after)) return
    const baseline = changes.get(scene) ?? new Map<string, unknown>()
    if (!baseline.has(id)) baseline.set(id, start)
    changes.set(scene, baseline)
    if (this.lists.get(recent)?.[0] === id) return
    this.refresh()
    const list = this.lists.get(recent) ?? []
    if (list[0] !== id) this.put(recent, [id, ...list.filter(other => other !== id)].slice(0, 20))
  }
  folders(rows: readonly SongNode[], scene: object, settings: Settings): SongNode[] {
    const baseline = changes.get(scene)
    const folder = (id: string, label: string, keys = this.lists.get(id)): SongNode => {
      const children: SongNode[] = []
      for (const key of keys ?? []) {
        const trail = songTrail(rows, key)
        const node = trail.at(-1)
        if (!node?.field || node.id !== key) continue
        if (id === '~changed' && reading(node.field, settings) === baseline?.get(key)) continue
        const path = trail.filter(row => row.id !== row.place + '/controls').map(row => row.label)
        children.push({ ...node, id: id + '/' + encodeURIComponent(key), label: path.join(' · ') })
      }
      return { id, label, folder: true, count: children.length, children, controls: [] }
    }
    const group = (id: string, label: string, kind: 'tag' | 'folder'): SongNode => {
      const children = this.names(kind)
        .map(name => folder(id + '/' + encodeURIComponent(name), name, this.lists.get(kind + '/' + name)))
        .filter(row => row.count)
      return { id, label, folder: true, count: children.length, children, controls: [] }
    }
    return [
      folder('~changed', 'Changed', [...(baseline?.keys() ?? [])]),
      folder(favorites, 'Favorites'),
      folder(recent, 'Recent edits'),
      group('~tags', 'Tags', 'tag'),
      group('~mine', 'My folders', 'folder'),
    ]
  }
}
