import type { ReactiveController, ReactiveControllerHost } from 'lit'

const storageKey = 'cascade.tags.v1'
export const tagLength = 32
export type TagMap = ReadonlyMap<string, readonly string[]>

/** One spelling for a tag typed by hand. Nothing is left of blank text. */
export function cleanTag(text: string) {
  return [...text.normalize('NFC').replace(/[\s\p{C}]+/gu, ' ').trim()].slice(0, tagLength).join('').trim()
}
const fold = (tag: string) => cleanTag(tag).toLowerCase()
const alphabetical = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })

// Another version, another tab or a person may have written this. Take what
// makes sense and leave the rest. Keys are kept even if no setting has that
// name today, so tags survive a setting that a later version brings back.
function parse(text: string | null): Map<string, readonly string[]> {
  const tags = new Map<string, readonly string[]>()
  let saved: unknown
  try {
    saved = JSON.parse(text ?? '{}')
  } catch {
    return tags
  }
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return tags
  for (const [key, value] of Object.entries(saved)) {
    if (!Array.isArray(value)) continue
    const names = new Map<string, string>()
    for (const item of value) {
      const name = typeof item === 'string' ? cleanTag(item) : ''
      if (name && !names.has(fold(name))) names.set(fold(name), name)
    }
    if (names.size) tags.set(key, [...names.values()])
  }
  return tags
}

/** A person's own tags, by flat setting key. Every window and tab of this
 * browser shares them. A scene never contains them. */
export class SettingTags extends EventTarget {
  private map: Map<string, readonly string[]>
  /** False once a write fails. From then on this copy is the only one. */
  private stored = true

  constructor(
    private readonly storage: () => Storage = () => localStorage,
    private readonly key = storageKey,
  ) {
    super()
    this.map = this.read() ?? new Map()
  }
  private read() {
    try {
      return parse(this.storage().getItem(this.key))
    } catch {
      return undefined
    }
  }
  private write(edit: (tags: Map<string, readonly string[]>) => void) {
    // Another tab can have saved since the last event. Edit its latest copy.
    const tags = new Map((this.stored && this.read()) || this.map)
    edit(tags)
    for (const [key, names] of tags) if (!names.length) tags.delete(key)
    this.map = tags
    try {
      this.storage().setItem(this.key, JSON.stringify(Object.fromEntries(tags)))
      this.stored = true
    } catch {
      // Private windows and full disks refuse. Tags still work until reload.
      this.stored = false
    }
    this.dispatchEvent(new Event('change'))
  }
  /** Call for each storage event. A null key means everything was cleared. */
  receive(key: string | null) {
    if (key !== null && key !== this.key) return
    const saved = this.read()
    // Tags that could not be written exist only here. Add the other tab's
    // tags to them instead of replacing them.
    if (saved) this.map = this.stored || key === null ? saved : new Map([...saved, ...this.map])
    this.dispatchEvent(new Event('change'))
  }

  /** The whole map. A new object after every change, so Lit can compare it. */
  get entries(): TagMap {
    return this.map
  }
  of(key: string): readonly string[] {
    return this.map.get(key) ?? []
  }
  /** Every tag in use, in order, with the settings that carry it. */
  all() {
    const names = new Map<string, { name: string; keys: string[] }>()
    for (const [key, tags] of this.map) {
      for (const name of tags) {
        const tag = names.get(fold(name)) ?? { name, keys: [] }
        tag.keys.push(key)
        names.set(fold(name), tag)
      }
    }
    return [...names.values()].sort((a, b) => alphabetical(a.name, b.name))
  }
  add(key: string, text: string) {
    const name = cleanTag(text)
    if (!name) return
    const known = this.all().find((tag) => fold(tag.name) === fold(name))?.name ?? name
    this.write((tags) => {
      const list = tags.get(key) ?? []
      if (!list.some((tag) => fold(tag) === fold(name))) tags.set(key, [...list, known].sort(alphabetical))
    })
  }
  remove(key: string, name: string) {
    this.write((tags) => tags.set(key, (tags.get(key) ?? []).filter((tag) => fold(tag) !== fold(name))))
  }
  /** Rename everywhere. Taking the name of another tag joins the two. */
  rename(from: string, text: string) {
    const name = cleanTag(text)
    if (!name) return
    const known = fold(name) === fold(from) ? name : this.all().find((tag) => fold(tag.name) === fold(name))?.name ?? name
    this.write((tags) => {
      for (const [key, list] of tags) {
        if (!list.some((tag) => fold(tag) === fold(from))) continue
        const rest = list.filter((tag) => fold(tag) !== fold(from) && fold(tag) !== fold(name))
        tags.set(key, [...rest, known].sort(alphabetical))
      }
    })
  }
  delete(name: string) {
    this.write((tags) => {
      for (const [key, list] of tags) tags.set(key, list.filter((tag) => fold(tag) !== fold(name)))
    })
  }
}

/** One set of tags for the page, read when a window first asks for it. */
function sharedTags(key: string) {
  let shared: SettingTags | undefined
  return () => {
    if (shared) return shared
    const tags = new SettingTags(undefined, key)
    shared = tags
    addEventListener('storage', (event) => tags.receive(event.key))
    return tags
  }
}
export const settingTags = sharedTags(storageKey)
/** A person's own tags on achievements, by achievement id. */
export const achievementTags = sharedTags('cascade.achievement-tags.v1')

/** Updates a view whenever tags change in any window or tab. */
export class TagController implements ReactiveController {
  private readonly receive = () => this.host.requestUpdate()
  constructor(private readonly host: ReactiveControllerHost, readonly tags = settingTags()) {
    host.addController(this)
  }
  hostConnected() {
    this.tags.addEventListener('change', this.receive)
    // A cached window may have missed storage events while it was closed.
    this.receive()
  }
  hostDisconnected() {
    this.tags.removeEventListener('change', this.receive)
  }
}
