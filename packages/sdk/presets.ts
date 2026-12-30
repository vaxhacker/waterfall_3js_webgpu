/** A host owns its snapshot schema. Built-in presets are never written to storage. */
export interface SavedPreset<T> { name: string; data: T }
export interface PresetPort<T> {
  read(): readonly SavedPreset<T>[]
  write(rows: SavedPreset<T>[], from?: string, to?: string): void
  check(row: SavedPreset<T>): SavedPreset<T>
  factory?(): readonly { name: string }[]
}

const clean = (name: string) => name.trim().toLowerCase()

/** Read before every edit so another window's saved programs survive.
 * The adapter can preserve legacy file formats and update collection links. */
export class PresetLibrary<T> {
  constructor(private readonly port: PresetPort<T>) {}

  list() { return this.port.read() }

  save(name: string, data: T, replace?: string) {
    this.put(this.list(), name, data, replace)
  }

  private put(rows: readonly SavedPreset<T>[], name: string, data: T, replace?: string) {
    const next = this.port.check({ name: name.trim(), data })
    if (!next.name.trim()) throw Error('Choose a preset name.')
    const taken = [...rows.filter(row => row.name !== replace), ...this.port.factory?.() ?? []]
    if (taken.some(row => clean(row.name) === clean(next.name))) throw Error('That name is already taken.')
    const updated = [...rows]
    if (replace === undefined) updated.unshift(next)
    else {
      const index = updated.findIndex(row => row.name === replace)
      if (index < 0) throw Error('Preset no longer exists.')
      updated[index] = next
    }
    this.port.write(updated, replace, next.name)
  }

  rename(from: string, to: string) {
    const rows = this.list()
    const row = rows.find(row => row.name === from)
    if (!row) throw Error('Preset no longer exists.')
    this.put(rows, to, row.data, from)
  }

  remove(name: string) {
    const rows = this.list()
    const kept = rows.filter(row => row.name !== name)
    if (kept.length === rows.length) throw Error('Preset no longer exists.')
    this.port.write(kept, name)
  }
}

/** Storage events reach other tabs. The matching custom event reaches this one. */
export function watchPresets(key: string, refresh: () => void, channel = key) {
  if (typeof window === 'undefined') return () => {}
  const changed = (event: Event) => {
    if (event instanceof CustomEvent && event.detail !== channel) return
    if (event instanceof StorageEvent && event.key && event.key !== key) return
    refresh()
  }
  window.addEventListener('app-presets-changed', changed)
  window.addEventListener('storage', changed)
  return () => {
    window.removeEventListener('app-presets-changed', changed)
    window.removeEventListener('storage', changed)
  }
}

export function presetsChanged(channel: string) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('app-presets-changed', { detail: channel }))
}

/** Plain JSON bank. Validate every row before allowing a write, even on delete. */
export function storedPresets<T>(options: {
  key: string
  decode: (data: unknown) => T
  nameLimit?: number
  factory?: () => readonly { name: string }[]
  storage?: () => Pick<Storage,'getItem' | 'setItem'>
}) {
  const { key, decode, nameLimit = 60, storage = () => localStorage } = options
  const check = ({ name, data }: SavedPreset<T>) => {
    if (typeof name !== 'string' || !name.trim() || name.length > nameLimit) throw Error('Choose a short preset name.')
    return { name:name.trim(), data:decode(data) }
  }
  return new PresetLibrary<T>({
    check,
    factory: () => options.factory?.() ?? [],
    read() {
      const text = storage().getItem(key)
      if (text === null) return []
      const rows: unknown = JSON.parse(text)
      if (!Array.isArray(rows)) throw Error('Unreadable preset list.')
      const items = rows.map(check)
      if (new Set(items.map(item => clean(item.name))).size !== items.length) throw Error('Duplicate preset name.')
      return items
    },
    write(rows) {
      storage().setItem(key, JSON.stringify(rows))
      presetsChanged(key)
    },
  })
}
