import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { presetTags, type PresetTags } from '@waterfallmusic/sdk/preset-tags'
import type { CatalogEntry, DeviceKind, Program } from '@waterfallmusic/sdk/track-devices'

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
  /** Tags, folder and the other words for it. */
  readonly tagged: Terms
  /** Title and all of those. */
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
      const { key, title, tags, folder, help, words = [] } = entry
      const labels = [...tags, folder, ...words]
      return {
        entry,
        title: searchEntry(title, []),
        tagWords: wordsOf(tags),
        folderWords: wordsOf([folder]),
        tagged: searchEntry('', labels),
        labels: searchEntry(title, labels),
        all: searchEntry(title, labels, help),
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

/** What people call things. A word or phrase here also finds these folders and
 * tags, of devices and presets, after everything that carries the words
 * themselves. */
export const synonyms: Readonly<Record<string, readonly string[]>> = {
  '808': ['drums', 'bass'],
  accent: ['velocity'],
  ambient: ['pad', 'drone', 'texture'],
  arp: ['arpeggio'],
  arpeggiator: ['arpeggio'],
  atmosphere: ['pad', 'drone', 'texture'],
  automation: ['lfo', 'macro'],
  bassline: ['bass'],
  beat: ['drums'],
  'beat repeat': ['slices'],
  breakbeat: ['drums', 'slices'],
  cc: ['expression'],
  chance: ['random'],
  chime: ['bells'],
  choir: ['voice'],
  chop: ['slices'],
  chorus: ['modulation'],
  compression: ['dynamics'],
  compressor: ['dynamics'],
  dice: ['random'],
  drive: ['distortion'],
  'drum machine': ['drums'],
  ducking: ['sidechain'],
  dynamics: ['velocity'],
  echo: ['delay'],
  'envelope follower': ['sidechain'],
  eq: ['filter'],
  equaliser: ['eq'],
  equalizer: ['eq'],
  euclidean: ['rhythm'],
  flanger: ['modulation'],
  fuzz: ['distortion'],
  gate: ['length', 'tremolo'],
  gritty: ['dirty'],
  generative: ['generator'],
  groove: ['timing', 'rhythm'],
  guitar: ['distortion'],
  hall: ['reverb'],
  hihat: ['hats'],
  harmony: ['chords'],
  human: ['humanize'],
  infinite: ['freeze'],
  legato: ['length'],
  limiter: ['dynamics'],
  'lo fi': ['vintage'],
  lofi: ['vintage', 'crush'],
  mellow: ['soft'],
  modulation: ['lfo'],
  mpe: ['expression'],
  octave: ['pitch'],
  organ: ['vintage'],
  overdrive: ['distortion'],
  pan: ['tremolo'],
  percussion: ['drums'],
  phaser: ['modulation'],
  piano: ['keys'],
  probability: ['random'],
  progression: ['chords'],
  punchy: ['punch'],
  quantize: ['timing'],
  robotic: ['humanize'],
  room: ['reverb'],
  saturation: ['distortion'],
  scale: ['pitch'],
  sequencer: ['steps'],
  shimmer: ['reverb'],
  shuffle: ['swing'],
  slapback: ['slap'],
  soundscape: ['nature', 'texture'],
  staccato: ['length'],
  strum: ['chords'],
  stutter: ['slices'],
  tape: ['vintage'],
  transpose: ['pitch'],
  verb: ['reverb'],
  vocal: ['voice'],
  wobble: ['lfo'],
}
const singular = (word: string) => (word.length > 2 ? word.replace(/(?<=o)es$|(?<=[^s])s$/, '') : word)
const meanings = new Map(
  Object.entries(synonyms).map(([words, means]) => [
    words.split(' ').map(singular).join(' '),
    means.map(singular),
  ]),
)
const longest = Math.max(...[...meanings.keys()].map(words => words.split(' ').length))
/** What was typed in parts, with the words of a known phrase together. */
function partsOf(tokens: readonly string[]) {
  const parts: string[] = []
  for (let i = 0; i < tokens.length; ) {
    let size = Math.min(longest, tokens.length - i)
    while (size > 1 && !meanings.has(tokens.slice(i, i + size).join(' '))) size--
    parts.push(tokens.slice(i, i + size).join(' '))
    i += size
  }
  return parts
}
const wordsOf = (labels: readonly string[]) =>
  labels.flatMap(label => searchEntry(label, []).title.split(' ')).map(singular)

interface Match {
  /** Lower is better. */
  readonly at: number
  /** The preset that matched where the device alone did not. */
  readonly preset?: string
}
/** Where the presets start whose names match. Before them come those whose tags do. */
const presetNames = 13
/** Undefined is no match. A preset comes after every title, folder and tag of
 * a device, and before a word somewhere in the help. */
function ranking(text: string, devices: readonly IndexedDevice[]) {
  const { words, hashes } = searchQuery(text)
  const tokens = words.split(' ').filter(Boolean).map(singular)
  const query = searchQuery([...tokens, ...hashes].join(' '))
  const parts = partsOf(tokens).map(words => ({
    carried: searchQuery(words),
    meant: meanings.get(words) ?? [],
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
      if (preset) return { at: presetNames - 1 + i, preset: preset.name }
    }
    return undefined
  }
  return (device: IndexedDevice): Match | undefined => {
    const at = alone(device)
    if (at !== undefined) return { at }
    return inPresets(device) ?? (query.matches(device.all) ? { at: presetNames + 2 } : undefined)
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
  /** Rows that are here for one of their presets. */
  readonly presets: ReadonlyMap<string, Program>
}

export function findDevices(
  devices: readonly IndexedDevice[],
  { query, tags, place }: DeviceLook,
  { favorites, recent }: DeviceLists,
  presets?: PresetFinder,
): FoundDevices {
  const text = query.trim()
  let matches = devices
  let near = false
  const carried = new Map<string, Program>()
  if (text) {
    const rank = ranking(text, devices)
    const named = presets?.(text)
    const ranked = devices.flatMap(device => {
      const { key } = device.entry
      const { at = Infinity, preset } = rank(device) ?? {}
      // The banks hold the names that the table does not know, such as your own.
      const program = named?.get(key)
      if (program && at >= presetNames) {
        carried.set(key, program)
        return [{ device, at: presetNames }]
      }
      if (preset) carried.set(key, { id: 'factory:' + preset, name: preset, bank: 'Factory' })
      return at === Infinity ? [] : [{ device, at }]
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
  return { rows, counts, tags: open, near, presets: carried }
}

/** The tags to start with. The others come after them. */
const firstTags = 'drums bass melody chords keys pad texture rhythm random delay reverb distortion'.split(' ')
/** The tags in use, and how many of them to show at first. */
export function tagList(entries: readonly CatalogEntry[]) {
  const uses = new Map<string, number>()
  for (const { tags } of entries) for (const tag of tags) uses.set(tag, (uses.get(tag) ?? 0) + 1)
  const known = firstTags.filter(tag => uses.has(tag))
  // The effects of an audio strip have other tags. Those start with the most common ones.
  const first = known.length > 6 ? known : []
  const place = (tag: string) => first.indexOf(tag) + 1 || first.length + 1
  const tags = [...uses.keys()].sort(
    (a, b) => place(a) - place(b) || uses.get(b)! - uses.get(a)! || a.localeCompare(b),
  )
  return { tags, few: first.length || 10 }
}
export const tagName = (tag: string) => (tag === 'lfo' ? 'LFO' : tag.charAt(0).toUpperCase() + tag.slice(1))

/** The best matching preset of each device, by the key of the device. */
export type PresetFinder = (text: string) => ReadonlyMap<string, Program>
export function presetFinder(banks: ReadonlyMap<string, readonly Program[]>): PresetFinder {
  const names = [...banks].flatMap(([key, programs]) =>
    programs
      // Every device has one, so its name says nothing.
      .filter(({ name }) => name !== 'Default')
      .map(program => ({ key, program, name: searchEntry(program.name, []) })),
  )
  return text => {
    const query = searchQuery(text)
    const words = query.words.trim()
    const best = new Map<string, { program: Program; at: number }>()
    // Two letters are in too many names.
    if (words.length > 2)
      for (const { key, program, name } of names) {
        if (!query.matches(name)) continue
        const at = name.title === words ? 0 : name.title.startsWith(words) ? 1 : 2
        if (at < (best.get(key)?.at ?? 3)) best.set(key, { program, at })
      }
    return new Map([...best].map(([key, { program }]) => [key, program]))
  }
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
