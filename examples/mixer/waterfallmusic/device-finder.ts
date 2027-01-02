import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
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
export interface IndexedDevice {
  readonly entry: CatalogEntry
  readonly title: Terms
  readonly tagWords: readonly string[]
  readonly folderWords: readonly string[]
  /** Tags and folder. */
  readonly tagged: Terms
  /** Title, tags and folder, without the other words: drum pads are no pad. */
  readonly named: Terms
  /** Title, tags, folder and the other words for it. */
  readonly labels: Terms
  /** All of that and the help. */
  readonly all: Terms
}

/** Prepare the catalog once. Devices of one folder come together. */
export function indexDevices(entries: readonly CatalogEntry[]): readonly IndexedDevice[] {
  const folders = [...new Set(entries.map(folderPlace))]
  return entries
    .map(entry => {
      const { title, tags, folder, help, words = [] } = entry
      return {
        entry,
        title: searchEntry(title, []),
        tagWords: wordsOf(tags),
        folderWords: wordsOf([folder]),
        tagged: searchEntry('', [...tags, folder]),
        named: searchEntry(title, [...tags, folder]),
        labels: searchEntry(title, [...tags, folder, ...words]),
        all: searchEntry(title, [...tags, folder, ...words], help),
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
  if (word.startsWith(typed)) return true
  if (typed.length < 4) return false
  const slips = typed.length < 8 ? 1 : 2
  // Each extra letter costs a slip. Only a prefix of the word needs to match.
  if (typed.length > word.length + slips) return false
  const width = Math.min(word.length, typed.length + slips)
  let before: number[] = []
  let last = Array.from({ length: width + 1 }, (_, i) => i)
  for (let i = 1; i <= typed.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= width; j++) {
      const same = typed[i - 1] === word[j - 1]
      let cost = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (same ? 0 : 1))
      if (i > 1 && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1])
        cost = Math.min(cost, before[j - 2]! + 1)
      row.push(cost)
      best = Math.min(best, cost)
    }
    if (best > slips) return false
    before = last
    last = row
  }
  return true
}

/** What people call things. A word or phrase here also finds these folders and
 * tags, after everything that carries the words themselves. */
export const synonyms: Readonly<Record<string, readonly string[]>> = {
  '808': ['drums', 'bass'],
  '909': ['drums'],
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
  generative: ['generator'],
  groove: ['timing', 'rhythm'],
  guitar: ['distortion'],
  hall: ['reverb'],
  harmony: ['chords'],
  human: ['humanize'],
  infinite: ['freeze'],
  legato: ['length'],
  limiter: ['dynamics'],
  'lo fi': ['vintage'],
  lofi: ['vintage'],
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
  quantize: ['timing'],
  robotic: ['humanize'],
  room: ['reverb'],
  saturation: ['distortion'],
  scale: ['pitch'],
  sequencer: ['steps'],
  shimmer: ['reverb'],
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
/** The same for the words that only presets are tagged with. */
export const presetSynonyms: Readonly<Record<string, readonly string[]>> = {
  'frequency modulation': ['fm'],
  gritty: ['dirty'],
  hihat: ['hats'],
  lofi: ['crush'],
  mellow: ['soft'],
  punchy: ['punch'],
  shuffle: ['swing'],
  slapback: ['slap'],
}
const singular = (word: string) => (word.length > 2 ? word.replace(/(?<=o)es$|(?<=[^s])s$/, '') : word)
const meanings = new Map<string, readonly string[]>()
for (const [words, means] of [...Object.entries(synonyms), ...Object.entries(presetSynonyms)]) {
  const key = words.split(' ').map(singular).join(' ')
  meanings.set(key, [...(meanings.get(key) ?? []), ...means.map(singular)])
}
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

/** What somebody typed, ready to be compared. */
function readText(text: string) {
  const { words, hashes } = searchQuery(text)
  const tokens = words.split(' ').filter(Boolean).map(singular)
  return {
    words,
    hashes,
    tokens,
    query: searchQuery([...tokens, ...hashes].join(' ')),
    parts: partsOf(tokens).map(words => ({
      carried: searchQuery(words),
      meant: meanings.get(words) ?? [],
    })),
  }
}

/** Presets come after every title, folder and tag of a device, and before a word
 * in its help. */
const labelRank = 9
const presetRank = 12
const helpRank = 20

/** Lower is better. Undefined is no match. */
function ranking(text: string, devices: readonly IndexedDevice[]) {
  const { words, hashes, tokens, query, parts } = readText(text)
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
  return (device: IndexedDevice) => {
    const { title, tagWords, folderWords, labels, all } = device
    const at = titled(device)
    if (words && title.title === words) return 0
    if (inside(device)) return at ?? (tagWords.includes(tokens[0]!) ? 4 : 5)
    if (at) return names ? at + 5 : at
    if (query.matches(labels)) return labelRank
    if (means(device, folderWords)) return 10
    if (means(device, tagWords)) return 11
    return query.matches(all) ? helpRank : undefined
  }
}

/** What the picker is asked to show. A place is `all`, `favorites`, a kind, or
 * a kind and folder. */
export interface DeviceLook {
  readonly query: string
  readonly tags: ReadonlySet<string>
  readonly place: string
}
export interface DeviceLists {
  readonly favorites: ReadonlySet<string>
}
export interface FoundDevices {
  readonly rows: readonly CatalogEntry[]
  /** How many rows each tag would leave. */
  readonly tags: ReadonlyMap<string, number>
  /** Nothing is spelled that way, so these are the closest. */
  readonly near: boolean
  /** Rows that are here for one of their presets. */
  readonly presets: ReadonlyMap<string, Program>
}

export function findDevices(
  devices: readonly IndexedDevice[],
  { query, tags, place }: DeviceLook,
  { favorites }: DeviceLists,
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
      const at = rank(device)
      const preset = named?.get(device.entry.key)
      if (preset && (at === undefined || at === helpRank)) {
        carried.set(device.entry.key, preset.program)
        return [{ device, at: presetRank + preset.at }]
      }
      // Silk plate is a word of the Reverb and the whole name of its preset.
      // The row keeps its place, and adding it brings that room.
      if (preset?.at === 0 && at !== undefined && at >= labelRank)
        carried.set(device.entry.key, preset.program)
      return at === undefined ? [] : [{ device, at }]
    })
    matches = ranked.sort((a, b) => a.at - b.at).map(({ device }) => device)
    const typed = searchQuery(text).words.split(' ').filter(Boolean)
    if (!matches.length && typed.length) {
      matches = devices.filter(({ labels }) => {
        const words = labels.terms.trim().split(' ')
        return typed.every(token => words.some(word => nearly(token, word)))
      })
      near = matches.length > 0
    }
  }
  const places = ({ key, kind, folder }: CatalogEntry) => [
    'all',
    kind,
    kind + '/' + folder,
    ...(favorites.has(key) ? ['favorites'] : []),
  ]
  const open = new Map<string, number>()
  const rows: CatalogEntry[] = []
  const add = (map: Map<string, number>, id: string) => map.set(id, (map.get(id) ?? 0) + 1)
  for (const { entry } of matches) {
    if (![...tags].every(tag => entry.tags.includes(tag))) continue
    if (!places(entry).includes(place)) continue
    rows.push(entry)
    for (const tag of new Set(entry.tags)) add(open, tag)
  }
  return { rows, tags: open, near, presets: carried }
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

export interface FoundPreset {
  readonly program: Program
  /** Lower is better. */
  readonly at: number
}
/** The best matching preset of each device, by the key of the device. */
export type PresetFinder = (text: string) => ReadonlyMap<string, FoundPreset>
/** Finds presets by their names and tags. The device can answer a part: a dark
 * preset of a pad is a dark pad. */
export function presetFinder(
  banks: ReadonlyMap<string, readonly Program[]>,
  devices: readonly IndexedDevice[] = [],
): PresetFinder {
  const index = presetIndex(devices)
  for (const [key, programs] of banks) index.add(key, programs)
  return index.find
}

function indexProgram(program: Program) {
  const { tags = [] } = program
  // Every device has a Default, so that name says nothing.
  const plain = program.name === 'Default'
  const name = plain ? '' : program.name
  const all = searchEntry(name, tags)
  return {
    program,
    plain,
    name: tags.length ? searchEntry(name, []) : all,
    tagWords: tags.map(singular),
    // The words of the vocabulary are plain already.
    tags: { title: '', terms: ` ${tags.join(' ')} `, hashtags: all.hashtags },
    all,
  }
}

type IndexedPreset = ReturnType<typeof indexProgram> & {
  key: string
  owner: IndexedDevice | undefined
}

/** Prepare one bank at a time so the picker can yield between devices.
 * Only expose matches once the whole catalog has been read. */
export function presetIndex(devices: readonly IndexedDevice[]) {
  const owners = new Map(devices.map(device => [device.entry.key, device]))
  const presets: IndexedPreset[] = []
  return {
    add(key: string, programs: readonly Program[]) {
      // One unit of EQ+ has the presets of EQ+ itself, which offers them.
      if (key.split(':').length > 2) return
      const owner = owners.get(key)
      for (const program of programs) presets.push({ key, owner, ...indexProgram(program) })
    },
    find: matchPresets(presets),
  }
}

function matchPresets(presets: readonly IndexedPreset[]): PresetFinder {
  return text => {
    const { words, hashes, query, parts } = readText(text)
    const best = new Map<string, FoundPreset>()
    if (!words && !hashes.length) return best
    // Two letters are in too many names.
    const names = words.length > 2 && !hashes.length
    // Words in tags count before words in names that need the device too: Shard
    // Pad is no pad.
    const known = !hashes.length && parts.some(({ meant }) => meant.length)
    const rank = ({ name, tags, all, tagWords, owner }: IndexedPreset) => {
      const whole = query.matches(all, owner?.named)
      if (!whole && !known) return undefined
      if (names && name.title === words) return 0
      if (names && name.title.startsWith(words)) return 1
      if (names && query.matches(name)) return 2
      if (query.matches(tags, owner?.tagged)) return 3
      if (whole) return 4
      const meant = parts.every(
        ({ carried, meant }) =>
          carried.matches(all, owner?.named) || meant.some(word => tagWords.includes(word)),
      )
      return meant ? 5 : undefined
    }
    for (const preset of presets) {
      const at = rank(preset)
      if (at === undefined) continue
      // Default often repeats a preset that has a name. That one goes first.
      const place = at + (preset.plain ? 0.5 : 0)
      if (place < (best.get(preset.key)?.at ?? 6))
        best.set(preset.key, { program: preset.program, at: place })
    }
    return best
  }
}

const storageKey = 'waterfallmusic.picker.v1'
const strings = (value: unknown) =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : []

/** Favorites. They outlast the page when storage works and last until it closes
 * when it does not. */
export class DeviceShelf implements DeviceLists {
  favorites: ReadonlySet<string> = new Set()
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
    } catch {
      // Private browsing or a damaged entry. Go on with what is here.
    }
  }
  private write() {
    try {
      this.storage().setItem(storageKey, JSON.stringify({ favorites: [...this.favorites] }))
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
}
