import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { presetTags, type PresetTags } from '@waterfallmusic/sdk/preset-tags'
import type { CatalogEntry, DeviceKind } from '@waterfallmusic/sdk/track-devices'

/** The kinds in the order a signal meets them. */
export const kindNames: Readonly<Record<DeviceKind, string>> = {
  midi: 'MIDI',
  instrument: 'Instruments',
  effect: 'Audio effects',
  modulator: 'Modulators',
}
const kinds = Object.keys(kindNames) as DeviceKind[]
export const folderPlace = (entry: CatalogEntry) => entry.kind + '/' + entry.folder

type Terms = ReturnType<typeof searchEntry>
/** One factory preset, ready to be searched. */
interface IndexedPreset {
  readonly name: string
  readonly tagWords: readonly string[]
  readonly tags: Terms
  /** Its name too. */
  readonly all: Terms
}
export interface IndexedDevice {
  readonly entry: CatalogEntry
  readonly title: Terms
  readonly tagWords: readonly string[]
  readonly folderWords: readonly string[]
  /** Tags and folder. */
  readonly tagged: Terms
  /** Title, tags and folder. */
  readonly labels: Terms
  /** All of that and the help. */
  readonly all: Terms
  readonly presets: readonly IndexedPreset[]
}

// Every picker that opens asks for the same lists.
const prepared = new WeakMap<PresetTags, readonly IndexedPreset[]>()
function indexPresets(tags: PresetTags): readonly IndexedPreset[] {
  const known = prepared.get(tags)
  if (known) return known
  const presets = [...tags].map(([name, words]) => {
    // Every device has a Default, so that name finds nothing.
    const all = searchEntry(name === 'Default' ? '' : name, words)
    return {
      name,
      tagWords: words.map(singular),
      // The words of the vocabulary are plain already.
      tags: { title: '', terms: ` ${words.join(' ')} `, hashtags: all.hashtags },
      all,
    }
  })
  // Default often repeats a preset that has a name. That one goes first.
  const rows = [
    ...presets.filter(({ name }) => name !== 'Default'),
    ...presets.filter(({ name }) => name === 'Default'),
  ]
  prepared.set(tags, rows)
  return rows
}

/** Prepare the catalog once. Devices of one folder come together. */
export function indexDevices(
  entries: readonly CatalogEntry[],
  tagsOf: (key: string) => PresetTags = presetTags,
): readonly IndexedDevice[] {
  const folders = [...new Set(entries.map(folderPlace))]
  return entries
    .map(entry => {
      const { key, title, tags, folder, help } = entry
      return {
        entry,
        title: searchEntry(title, []),
        tagWords: wordsOf(tags),
        folderWords: wordsOf([folder]),
        tagged: searchEntry('', [...tags, folder]),
        labels: searchEntry(title, [...tags, folder]),
        all: searchEntry(title, [...tags, folder], help),
        // One unit of EQ+ has the presets of EQ+ itself, which offers them.
        presets: key.split(':').length > 2 ? [] : indexPresets(tagsOf(key)),
      }
    })
    .sort(
      (a, b) =>
        kinds.indexOf(a.entry.kind) - kinds.indexOf(b.entry.kind) ||
        folders.indexOf(folderPlace(a.entry)) - folders.indexOf(folderPlace(b.entry)),
    )
}

/** True when `typed` is a slip away from the start of `word`: a letter
 * missing, extra, wrong or swapped with its neighbour. Longer words may
 * hold two slips and short ones none. */
export function nearly(typed: string, word: string) {
  const slips = typed.length < 4 ? 0 : typed.length < 8 ? 1 : 2
  let before: number[] = []
  let last = Array.from({ length: word.length + 1 }, (_, i) => i)
  for (let i = 1; i <= typed.length; i++) {
    const row = [i]
    for (let j = 1; j <= word.length; j++) {
      const same = typed[i - 1] === word[j - 1]
      let cost = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (same ? 0 : 1))
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1])
        cost = Math.min(cost, before[j - 2]! + 1)
      row.push(cost)
    }
    before = last
    last = row
  }
  return Math.min(...last) <= slips
}

/** What people call things. A word here also finds these folders and tags, of
 * devices and presets, after everything that carries the word itself. */
export const synonyms: Readonly<Record<string, readonly string[]>> = {
  verb: ['reverb'],
  room: ['reverb'],
  hall: ['reverb'],
  echo: ['delay'],
  equalizer: ['eq'],
  equaliser: ['eq'],
  compressor: ['dynamics'],
  compression: ['dynamics'],
  limiter: ['dynamics'],
  drive: ['distortion'],
  overdrive: ['distortion'],
  fuzz: ['distortion'],
  saturation: ['distortion'],
  chorus: ['modulation'],
  flanger: ['modulation'],
  phaser: ['modulation'],
  slapback: ['slap'],
  hihat: ['hats'],
  shuffle: ['swing'],
  gritty: ['dirty'],
  mellow: ['soft'],
  punchy: ['punch'],
  lofi: ['crush'],
}
const singular = (word: string) => (word.length > 2 ? word.replace(/(?<=o)es$|(?<=[^s])s$/, '') : word)
const meanings = new Map(
  Object.entries(synonyms).map(([word, means]) => [singular(word), means.map(singular)]),
)
const wordsOf = (labels: readonly string[]) =>
  labels.flatMap(label => searchEntry(label, []).title.split(' ')).map(singular)

interface Match {
  /** Lower is better. */
  readonly at: number
  /** The preset that matched where the device alone did not. */
  readonly preset?: string
}
/** Undefined is no match. A preset comes after every title, folder and tag of
 * a device, and before a word somewhere in the help. */
function ranking(text: string, devices: readonly IndexedDevice[]) {
  const { words, hashes } = searchQuery(text)
  const tokens = words.split(' ').filter(Boolean).map(singular)
  const query = searchQuery([...tokens, ...hashes].join(' '))
  const parts = tokens.map(token => ({
    carried: searchQuery(token),
    meant: meanings.get(token) ?? [],
  }))
  const means = ({ labels }: IndexedDevice, words: readonly string[]) =>
    !hashes.length &&
    parts.some(({ meant }) => meant.length) &&
    parts.every(({ carried, meant }) => carried.matches(labels) || meant.some(word => words.includes(word)))
  // WF33 finds WF-33.
  const joined = words.replaceAll(' ', '')
  const titled = ({ title }: IndexedDevice) => {
    if (words && title.title.startsWith(words)) return 1
    if (query.matches(title)) return 2
    if (joined.length > 2 && !hashes.length && title.title.replaceAll(' ', '').includes(joined)) return 3
    return undefined
  }
  // The name of a folder asks for what is in it before a title elsewhere.
  const inside = ({ folderWords }: IndexedDevice) => tokens.length === 1 && folderWords.includes(tokens[0]!)
  const names = devices.some(inside)
  const alone = (device: IndexedDevice) => {
    const { title, tagWords, folderWords, labels } = device
    const at = titled(device)
    if (words && title.title === words) return 0
    if (inside(device)) return at ?? (tagWords.includes(tokens[0]!) ? 4 : 5)
    if (at) return names ? at + 5 : at
    if (query.matches(labels)) return 9
    if (means(device, folderWords)) return 10
    if (means(device, tagWords)) return 11
    return undefined
  }
  // The device can answer a part: a dark preset of a pad is a dark pad.
  // Words in tags count before words in names: Shard Pad is no pad.
  const inPresets = ({ presets, tagged, labels }: IndexedDevice): Match | undefined => {
    const tests: ((preset: IndexedPreset) => boolean)[] = [
      ({ tags }) => query.matches(tags, tagged),
      ({ all }) => query.matches(all, labels),
      ({ all, tagWords }) =>
        !hashes.length &&
        parts.every(
          ({ carried, meant }) => carried.matches(all, labels) || meant.some(word => tagWords.includes(word)),
        ),
    ]
    for (const [i, test] of tests.entries()) {
      const preset = presets.find(test)
      if (preset) return { at: 12 + i, preset: preset.name }
    }
    return undefined
  }
  return (device: IndexedDevice): Match | undefined => {
    const at = alone(device)
    if (at !== undefined) return { at }
    return inPresets(device) ?? (query.matches(device.all) ? { at: 15 } : undefined)
  }
}

/** What the picker is asked to show. A place is `all`, `favorites`, `recent`,
 * a kind, or a kind and folder. */
export interface DeviceLook {
  readonly query: string
  readonly tags: ReadonlySet<string>
  readonly place: string
}
export interface DeviceLists {
  readonly favorites: ReadonlySet<string>
  /** Latest first. */
  readonly recent: readonly string[]
}
export interface FoundDevices {
  readonly rows: readonly CatalogEntry[]
  /** How many devices each place holds for this search and these tags. */
  readonly counts: ReadonlyMap<string, number>
  /** How many rows each tag would leave. */
  readonly tags: ReadonlyMap<string, number>
  /** The preset to offer for each row that a preset brought in, by device key. */
  readonly presets: ReadonlyMap<string, string>
  /** Nothing is spelled that way, so these are the closest. */
  readonly near: boolean
}

export function findDevices(
  devices: readonly IndexedDevice[],
  { query, tags, place }: DeviceLook,
  { favorites, recent }: DeviceLists,
): FoundDevices {
  const text = query.trim()
  let matches = devices
  let near = false
  const presets = new Map<string, string>()
  if (text) {
    const rank = ranking(text, devices)
    const ranked = devices.flatMap(device => {
      const match = rank(device)
      if (match?.preset) presets.set(device.entry.key, match.preset)
      return match ? [{ device, at: match.at }] : []
    })
    matches = ranked.sort((a, b) => a.at - b.at).map(({ device }) => device)
    const typed = searchQuery(text).words.split(' ').filter(Boolean)
    if (!matches.length && typed.length) {
      matches = devices.filter(({ labels }) => {
        const words = labels.terms.trim().split(' ')
        return typed.every(token => words.some(word => word.startsWith(token) || nearly(token, word)))
      })
      near = matches.length > 0
    }
  }
  const places = ({ key, kind, folder }: CatalogEntry) => [
    'all',
    kind,
    kind + '/' + folder,
    ...(favorites.has(key) ? ['favorites'] : []),
    ...(recent.includes(key) ? ['recent'] : []),
  ]
  const counts = new Map<string, number>()
  const open = new Map<string, number>()
  const rows: CatalogEntry[] = []
  const add = (map: Map<string, number>, id: string) => map.set(id, (map.get(id) ?? 0) + 1)
  for (const { entry } of matches) {
    if (![...tags].every(tag => entry.tags.includes(tag))) continue
    const at = places(entry)
    for (const id of at) add(counts, id)
    if (!at.includes(place)) continue
    rows.push(entry)
    for (const tag of new Set(entry.tags)) add(open, tag)
  }
  if (place === 'recent' && !text) rows.sort((a, b) => recent.indexOf(a.key) - recent.indexOf(b.key))
  return { rows, counts, tags: open, presets, near }
}

/** The smallest step back from an empty result that shows something. */
export function wayOut(devices: readonly IndexedDevice[], look: DeviceLook, lists: DeviceLists) {
  const tries = [
    { look: { ...look, place: 'all' }, where: 'in all devices' },
    { look: { ...look, place: 'all', tags: new Set<string>() }, where: 'without tags' },
    { look: { query: '', tags: new Set<string>(), place: 'all' }, where: '' },
  ]
  for (const { look, where } of tries) {
    const { length } = findDevices(devices, look, lists).rows
    if (length) return { look, label: where ? `Show ${length} ${where}` : `Show all ${length}` }
  }
  return undefined
}

const storageKey = 'waterfallmusic.picker.v1'
const recentLimit = 12
const strings = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : []

/** Favorites and Recent. They outlast the page when storage works and last
 * until it closes when it does not. */
export class DeviceShelf implements DeviceLists {
  favorites: ReadonlySet<string> = new Set()
  recent: readonly string[] = []
  private kept = true
  constructor(
    private readonly storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => window.localStorage,
  ) {}
  /** Another tab may have changed them. Read before showing or editing. */
  read() {
    // A list that could not be stored exists only here.
    if (!this.kept) return
    try {
      const saved = JSON.parse(this.storage().getItem(storageKey) ?? '{}')
      this.favorites = new Set(strings(saved?.favorites))
      this.recent = strings(saved?.recent).slice(0, recentLimit)
    } catch {
      // Private browsing or a damaged entry. Go on with what is here.
    }
  }
  private write() {
    try {
      this.storage().setItem(
        storageKey,
        JSON.stringify({ favorites: [...this.favorites], recent: this.recent }),
      )
    } catch {
      this.kept = false
    }
  }
  star(key: string, on: boolean) {
    this.read()
    const next = new Set(this.favorites)
    if (on) next.add(key)
    else next.delete(key)
    this.favorites = next
    this.write()
  }
  use(key: string) {
    this.read()
    this.recent = [key, ...this.recent.filter(id => id !== key)].slice(0, recentLimit)
    this.write()
  }
}
