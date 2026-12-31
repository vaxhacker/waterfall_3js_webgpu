import {
  modulationPrograms,
  studioActive,
  studioKey,
  studioModulator,
  studioModulators as studioModels,
} from '@waterfallmusic/sdk/studio-routes'
import { rackKey, type Placement } from '@waterfallmusic/sdk/owners'
import type { Slot } from '@waterfallmusic/sdk/constellation/bank'
import { addAvenue, avenue, avenueRow } from '@waterfallmusic/sdk/avenue'
import { audioTrackLimit, MusicProject, type MusicTracks } from '@waterfallmusic/sdk/project'
import type { Device, Patch } from '@waterfallmusic/sdk/devices/types'
import { devices as constellation, fresh, ownerRole } from '@waterfallmusic/sdk/constellation/bank'
import {
  deviceDefaults,
  deviceProgram,
  type DeviceDefinition,
} from '@waterfallmusic/sdk/constellation/parameters'
import {
  byDevice,
  chainShelves,
  constellationShelves,
  generatorTags,
  stripShelves,
  studioFolders,
} from '@waterfallmusic/sdk/device-tags'
import { deviceStories } from '@waterfallmusic/sdk/device-stories'
import { constellationOn, detachConstellation, detachStudio, detachPlaced } from '@waterfallmusic/sdk/detach'
import { defaultsFor, deviceBank, patchFor, startFor } from '@waterfallmusic/sdk/devices/bank'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { guitarPower } from '@waterfallmusic/sdk/guitar/devices'
import {
  defaultMidiEffects,
  isBasic,
  midiDevices,
  midiEffectFields,
  type BasicDevice,
  type MidiEffectField,
} from '@waterfallmusic/sdk/midi-effects'
import { editedPattern } from '@waterfallmusic/sdk/pattern-slot'
import { channelNumbers, patternSlots, type NotePattern } from '@waterfallmusic/sdk/sequence'
import {
  addEffect,
  effectInfo,
  effectModels,
  effectOff,
  effectPrograms,
  freshEffect,
  readEffect,
  removeEffect,
  stripEffects,
  switchEffect,
  writeEffect,
} from '@waterfallmusic/sdk/strip-effects'
import { silent, sourceOn, sourcePower } from '@waterfallsim/studio/scene/arrival'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { busAudible, stripReaches } from '@waterfallsim/studio/scene/mixer'
import { editRack, rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { mixerBuses, type Bus, type Strip } from '@waterfallsim/studio/scene/strip-catalog'
import { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { switchedVoice } from '@waterfallsim/studio/scene/voice-power'
import { banksFor } from '@waterfallsim/studio/ui/app-banks'
import { appInfo } from '@waterfallsim/studio/ui/app-info'
import {
  instrumentIds,
  instrumentOn,
  instruments,
  type InstrumentId,
  type InstrumentSpec,
} from '@waterfallsim/studio/ui/instrument-catalog'
import { asList, prepareRecipe, preservedKeys } from '@waterfallsim/studio/ui/recipes'

/** What goes in and what comes out decides what a device is.
 * midi: notes out. It makes notes, changes them, or both.
 * instrument: sound from notes. effect: sound in, sound out.
 * modulator: moves other devices' controls and passes nothing on.
 * Anything that fits none of these is an app and does not belong on a track. */
export type DeviceKind = 'midi' | 'instrument' | 'effect' | 'modulator'

/** One row in the device picker. */
export interface CatalogEntry {
  /** Unique over every bank, such as `chain:orbitloom` or `px`. */
  readonly key: string
  readonly title: string
  readonly help: string
  /** What it is like to own one, from device-stories.ts. For reading only:
   * the search leaves it out. Absent until somebody has written it. */
  readonly story?: string
  readonly kind: DeviceKind
  /** Second level of the tree, inside its kind. */
  readonly folder: string
  readonly tags: readonly string[]
  /** `song`: one copy for the whole song. Adding it to a track moves it there. */
  readonly scope: 'track' | 'song'
  /** Why this device cannot go on a track. addDevice() refuses it and
   * songDevices() lists it. Absent for every device a track can hold. */
  readonly offTrack?: string
}

export interface Program {
  readonly id: string
  readonly name: string
  /** Factory programs are locked. User programs can be renamed and deleted. */
  readonly bank: 'Factory' | 'User'
  /** What a factory preset sounds like, from preset-tags.ts. The user's own have none. */
  readonly tags?: readonly string[]
}

/** Every device has the same presets: one factory bank, one user bank. */
export interface ProgramSource {
  list(): readonly Program[]
  current(): { readonly id?: string; readonly edited: boolean }
  load(id: string): void
  save(name: string): Program
  rename(id: string, name: string): Program
  remove(id: string): void
}

/** Most devices store numbers only. A few also store a word, a switch or a list. */
export type DevicePatch = Readonly<Record<string, unknown>>

/** What a preset stores. Writing merges into the current settings. */
export interface DeviceSettings<P extends DevicePatch = DevicePatch> {
  read(): P
  write(patch: P): void
  /** Which of its patterns this is, for a device that holds more than one. */
  readonly part?: number
  readonly factory: readonly { readonly name: string; readonly patch: P }[]
}

/** One device on a track or an audio strip. The chain, its titlebar and a
 * window all read this. */
export interface TrackDevice {
  /** Stable while the device stays where it is. An effect on an audio strip
   * has the same uid on every track that plays into the strip. */
  readonly uid: string
  /** Stable across track moves. Only explicit placements store this in a song. */
  readonly id?: number
  /** Session address for preset selection when the device can move. */
  readonly programKey?: string
  readonly entry: CatalogEntry
  /** Where it is from. The loaded preset is remembered for its current song. */
  readonly project?: Pick<MusicProject, 'scene'>
  /** The MIDI channel. 0 in stripDevices(), where no track is meant. */
  readonly channel: number
  /** The audio strip, return or Master that an effect sits on. */
  readonly bus?: TrackId
  /** The other MIDI channels that an edit here changes too, because they play
   * into the same strip. */
  readonly shared?: readonly number[]
  readonly bypassed: boolean
  /** Position among the devices it can change places with. The chain and the
   * audio strip count on their own. Undefined when its place is fixed. */
  readonly index?: number
  /** Independent positions within a chain, for devices of one kind. */
  readonly moveGroup?: DeviceKind
  /** False when the song has no way to store it. Hide the switch then. */
  readonly canBypass?: false
  /** False for steps that nothing replaces. Hide the × then. */
  readonly canRemove?: false
  /** Absent when there is nothing to store in a preset. */
  readonly settings?: DeviceSettings
  setBypassed(off: boolean): void
  moveTo?(index: number): void
  /** False when the device would land where it stands now, or when an effect
   * would have no instrument ahead of it. Notes pass every note device before
   * anything sounds, so some places are the same place. */
  canMoveTo?(index: number): boolean
  /** Returns the way back: it puts the device where it was, with its settings.
   * It leaves later edits alone. It throws a RangeError and changes nothing
   * when the device does not fit the song as it is now. Keep it to try again. */
  remove(): () => void
}

/** A device that plays for the whole song, outside every track. */
export interface SongDevice {
  readonly uid: string
  readonly entry: CatalogEntry
  /** Why it is not on a track, as a sentence to show. */
  readonly reason: string
  readonly on: boolean
  readonly settings?: DeviceSettings
  /** Absent when it has no switch of its own. */
  setOn?(on: boolean): void
}

// ── Catalog ─────────────────────────────────────────────────────────────

const kinds: readonly DeviceKind[] = ['midi', 'instrument', 'effect', 'modulator']
const basicHelp: Record<BasicDevice, string> = {
  pitch: 'Move every note up or down by semitones.',
  range: 'Let only the notes between two keys through.',
  velocity: 'Play the notes softer or harder.',
  length: 'Make the notes shorter or longer.',
  timing: 'Play the notes a little early or late.',
}
const offTrack = {
  effect:
    'It hears one of seven fixed audio strips and adds its sound on another, so it cannot sit in a track.',
}

type Shelf = { readonly folder: string; readonly tags: readonly string[] }
/** A device without a row still shows up. The tests ask for the row. */
const shelved = ({ folder, tags }: Shelf = { folder: 'More', tags: [] }, ownPattern = false) => ({
  folder,
  tags: ownPattern ? [...tags, 'generator'] : tags,
})

// Some devices named generators also make the sound. On a track they are instruments.
const kindOf = (d: Device): DeviceKind => (d.kind === 'effect' ? 'effect' : d.render ? 'instrument' : 'midi')

const chainKey = (id: string) => 'chain:' + id
const stripKey = (id: string) => 'strip:' + id
const generatorKey = (id: string) => 'generator:' + id
const idOf = ({ key }: CatalogEntry) => key.slice(key.indexOf(':') + 1)

function chainEntries(): CatalogEntry[] {
  const shelf = byDevice(chainShelves)
  return [
    ...(Object.keys(midiDevices) as BasicDevice[]).map(id => ({
      key: chainKey(id),
      title: midiDevices[id].name,
      help: basicHelp[id],
      kind: 'midi' as const,
      ...shelved(shelf.get(id)),
      scope: 'track' as const,
    })),
    ...[...deviceBank.values()].map(d => ({
      key: chainKey(d.id),
      title: d.title,
      help: d.help,
      kind: kindOf(d),
      ...shelved(shelf.get(d.id), d.kind === 'generator'),
      scope: 'track' as const,
    })),
  ]
}

// The effects WaterfallSim puts on a mixer strip. A track reaches them through
// the strip it plays into. The older circuits inside EQ+ have a face and a name
// each, so each one can be picked. The device on the strip is EQ+ all the same.
const slug = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')
const families: Readonly<Record<string, string>> = {
  'Passive network': 'passive',
  'Tracking console': 'console',
  'Bus & mastering': 'mastering',
}
function stripEntries(): CatalogEntry[] {
  const shelf = byDevice(stripShelves)
  return [
    avenue,
    ...stripEffects.map(id => {
      const [title, help] = effectInfo[id]
      const { folder, tags } = shelved(shelf.get(id))
      const models = (effectModels[id] ?? []).flatMap(name => name.split(' · ')).map(slug)
      return {
        key: stripKey(id),
        title,
        help,
        kind: 'effect' as const,
        folder,
        tags: [...new Set([...tags, ...models])],
        scope: 'track' as const,
      }
    }),
    ...vintageUnits.map(({ id, name, family, guide }) => ({
      key: stripKey('EQ+:' + id),
      title: 'EQ+ · ' + name,
      help: guide,
      kind: 'effect' as const,
      folder: 'EQ',
      tags: ['eq', 'equalizer', 'vintage', families[family] ?? slug(family)],
      scope: 'track' as const,
    })),
  ]
}

function rackEntries(): CatalogEntry[] {
  const shelf = byDevice(constellationShelves)
  return Object.entries(constellation).map(([id, { title, help, kind, midi }]) => {
    const own = kind === 'instrument' && !midi
    return {
      key: rackKey(id),
      title,
      help,
      kind,
      ...shelved(shelf.get(id), own),
      scope: 'song',
      ...(kind === 'effect' ? { offTrack: offTrack.effect } : {}),
    }
  })
}

// The windows of the simulator that Music installs. WF-33 has its own row.
// PUREMOODS and BEAT DEVIL need the simulator, and the last two only watch
// or rewind what plays, so they stay apps. Avenue is an insert, not a sound.
const studioModulators: readonly InstrumentId[] = studioModels
const notDevices: readonly InstrumentId[] = ['wf33', 'puremoods', 'beatdevil', 'spectra', 'scrubz', 'avenue']
const studioIds = instrumentIds.filter(
  id => (instruments[id].group === 'Sound' || studioModulators.includes(id)) && !notDevices.includes(id),
)
const studioShelf = new Map(
  Object.entries(studioFolders).flatMap(([folder, ids]) => ids.map(id => [id, folder] as const)),
)
function studioEntry(id: InstrumentId): CatalogEntry {
  const { use, tags } = appInfo(id)
  const moves = studioModulators.includes(id)
  const words = tags.filter(tag => tag !== 'audio' && tag !== 'modulation')
  return {
    key: studioKey(id),
    title: instruments[id].title,
    // Studio wrote the sentence for its own app. Here the track opens the sound.
    help: moves ? use : use + ' Notes open and close it. Their pitch is not used.',
    kind: moves ? 'modulator' : 'instrument',
    ...shelved({ folder: studioShelf.get(id) ?? 'More', tags: moves ? words : [...words, 'gated'] }),
    scope: 'song',
  }
}

const px: CatalogEntry = {
  key: 'px',
  title: 'PX-24XXL',
  help: 'Write the notes of this track step by step, with automation lanes beside them.',
  kind: 'midi',
  folder: 'Pattern makers',
  tags: ['sequencer', 'steps', 'automation', 'generator'],
  scope: 'track',
}
const wf33: CatalogEntry = {
  ...studioEntry('wf33'),
  key: 'wf33',
  help: appInfo('wf33').use,
  tags: ['synth', 'keys', 'pad', 'vector'],
}
const sampler: CatalogEntry = {
  key: 'sampler',
  title: 'Sampler',
  help: 'Play 16 pads from the keys, or one pad across the whole keyboard.',
  kind: 'instrument',
  folder: 'Loops and grains',
  tags: ['samples', 'pads', 'drums', 'keys'],
  scope: 'song',
}

// The rack that every track had before its parts became devices. Songs still
// play through it. The catalog leaves it out, because the note tools replace it.
const noteRack: CatalogEntry = {
  key: 'midi-effects',
  title: 'MIDI Effects',
  help: 'Filter the notes and change their velocity, length and timing, ahead of the chain.',
  kind: 'midi',
  folder: 'Note tools',
  tags: ['range', 'velocity', 'length', 'timing'],
  scope: 'track',
}

function everyEntry() {
  const all: CatalogEntry[] = [
    px,
    ...Object.values(generators).map(g => ({
      key: generatorKey(g.id),
      title: g.title,
      help: g.help,
      kind: 'midi' as const,
      ...shelved({ folder: 'Pattern makers', tags: generatorTags[g.id]?.split(' ') ?? [] }, true),
      scope: 'track' as const,
    })),
    ...stripEntries(),
    ...chainEntries(),
    wf33,
    sampler,
    ...rackEntries(),
    ...studioIds.map(studioEntry),
  ]
  const place = ({ kind, folder }: CatalogEntry) => kind + '/' + folder
  const folders = [...new Set(all.map(place))]
  // In place, never on a copy: addDevice() knows PX, WF-33 and the Sampler by
  // the very objects above.
  for (const entry of all) {
    const story = deviceStories[entry.key]
    if (story) Object.assign(entry, { story })
  }
  return all.sort(
    (a, b) =>
      kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || folders.indexOf(place(a)) - folders.indexOf(place(b)),
  )
}
const entries = new Map(everyEntry().map(entry => [entry.key, entry]))

/** Every device of WaterfallMusic, in picker order. The ones with `offTrack`
 * play for the whole song and cannot go on a track. */
export function catalog(): readonly CatalogEntry[] {
  return [...entries.values()]
}

const isEffect = ({ key }: CatalogEntry) => key.startsWith(stripKey(''))
/** What a picker offers. `track` is everything that addDevice() takes, and
 * `strip` everything that addStripDevice() takes. A strip holds effects only. */
export function addableDevices(place: 'track' | 'strip'): readonly CatalogEntry[] {
  return catalog().filter(entry => (place === 'strip' ? isEffect(entry) : !entry.offTrack))
}

// ── Settings ────────────────────────────────────────────────────────────

/** The numbers of a patch that belong to this device. A preset never reaches
 * past it, so a clock or a route in an old one is left out. */
function own(patch: Readonly<Record<string, unknown>>, keys: readonly string[]): Patch {
  const mine: Patch = {}
  for (const key of keys) {
    const value = patch[key]
    if (typeof value === 'number') mine[key] = value
  }
  return mine
}

/** What a patch holds for this Studio device, words and lists included. The
 * whole scene has thousands of settings, and a titlebar reads this as it draws. */
const kept = (patch: object, keys: readonly string[]): DevicePatch => {
  const all = patch as DevicePatch
  return Object.fromEntries(keys.flatMap(key => (all[key] === undefined ? [] : [[key, all[key]]])))
}

/** Nobody can change this object or anything inside it. */
function lock<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value
  for (const part of Object.values(value)) lock(part)
  return Object.freeze(value)
}

type Factory<P extends DevicePatch = Patch> = DeviceSettings<P>['factory']
const factories = new Map<string, Factory<DevicePatch>>()
/** Some banks take a while to resolve. Each is read once, when somebody asks.
 * `place` is what `initial` depends on besides the kind of device. */
function settingsOf<P extends DevicePatch>(
  { key }: CatalogEntry,
  read: () => P,
  write: (patch: P) => void,
  initial: () => P,
  presets: () => Factory<P>,
  place = '',
): DeviceSettings<P> {
  const id = key + '@' + place
  return {
    read,
    write,
    get factory() {
      let list = factories.get(id) as Factory<P> | undefined
      if (!list) {
        const named = presets()
        const plain = named.some(({ name }) => name.toLowerCase() === 'default')
        // A copy, because the numbers of a preset can come from WaterfallSim's own list.
        list = lock(structuredClone(plain ? named : [{ name: 'Default', patch: initial() }, ...named]))
        factories.set(id, list)
      }
      return list
    },
  }
}
const programs = (spec: DeviceDefinition, keys?: readonly string[]) => () =>
  spec.presets.map(({ name }, i) => {
    const patch = deviceProgram(spec, i)
    return { name, patch: keys ? own(patch, keys) : patch }
  })

const basicDefaults = { semitones: 0, lowNote: 0, highNote: 127, curve: 0, gateScale: 100, offsetMs: 0 }
const basicPrograms: Record<BasicDevice, Factory> = {
  pitch: [
    { name: 'Octave down', patch: { semitones: -12 } },
    { name: 'Fifth up', patch: { semitones: 7 } },
    { name: 'Octave up', patch: { semitones: 12 } },
  ],
  range: [
    { name: 'Low split', patch: { lowNote: 0, highNote: 59 } },
    { name: 'High split', patch: { lowNote: 60, highNote: 127 } },
  ],
  velocity: [
    { name: 'Softer', patch: { curve: -35 } },
    { name: 'Firmer', patch: { curve: 35 } },
  ],
  length: [
    { name: 'Staccato', patch: { gateScale: 45 } },
    { name: 'Legato', patch: { gateScale: 115 } },
  ],
  timing: [
    { name: 'Ahead', patch: { offsetMs: -12 } },
    { name: 'Behind', patch: { offsetMs: 12 } },
  ],
}
function chainSettings({ sequence }: MusicProject, channel: number, id: string): DeviceSettings {
  const entry = entries.get(chainKey(id))!
  if (isBasic(id)) {
    const { fields } = midiDevices[id]
    return settingsOf(
      entry,
      () => own(sequence.chain(channel).values, fields),
      patch => sequence.editChain(channel, { set: own(patch, fields) }),
      () => own(basicDefaults, fields),
      () => basicPrograms[id],
    )
  }
  const device = deviceBank.get(id)!
  const initial = defaultsFor(device)
  return settingsOf(
    entry,
    () => ({ ...initial, ...sequence.chain(channel).patches?.[id] }),
    patch => sequence.editChain(channel, { configure: id, patch }),
    () => startFor(device),
    // A guitar program leaves out the mix and the stereo routing, so they stay as they are.
    () =>
      device.presets.map(({ name, patch }) => ({
        name,
        patch: guitarPower(id) ? patch : patchFor(device, patch),
      })),
  )
}

function generatorSettings({ sequence }: MusicProject, lane: number, id: string): DeviceSettings {
  const spec = generators[id]!
  const { sound = spec.dials.map(({ key }) => key), load } = spec
  const defaults = deviceDefaults(spec)
  const stored = () => ({ ...defaults, ...sequence.generator(lane).patches[id] })
  return settingsOf(
    entries.get(generatorKey(id))!,
    () => own(stored(), sound),
    values => {
      const state = sequence.generator(lane)
      const now = stored()
      const patch = own(values, sound)
      const next = { ...now, ...(load?.(now, patch) ?? patch) }
      sequence.setGenerator(lane, { ...state, patches: { ...state.patches, [id]: next } })
    },
    () => own(defaults, sound),
    programs(spec, sound),
  )
}

// A step as the engine reads it. The song leaves neutral values out.
const plainStep = { note: 60, velocity: 0, gate: 85, bar: 1, shift: 0, time: 1, delayMs: 0 }
const stepFields = Object.keys(plainStep) as (keyof typeof plainStep)[]
const isPlain = (step: Partial<typeof plainStep>) =>
  stepFields.every(field => (step[field] ?? plainStep[field]) === plainStep[field])
const emptySteps = (count: number) => Array.from({ length: count }, () => ({ ...plainStep }))
/** A pattern as flat numbers: `note1` to `note24` and so on. */
function flatPattern({
  baseNote,
  durationMs,
  steps,
}: Pick<NotePattern, 'baseNote' | 'durationMs' | 'steps'>) {
  const patch: Patch = { baseNote, durationMs }
  steps.forEach((step, i) => {
    for (const field of stepFields) patch[field + (i + 1)] = step[field] ?? plainStep[field]
  })
  return patch
}
/** The pattern on the desk, which is not always the one that plays. */
function pxSettings({ sequence }: MusicProject, lane: number): DeviceSettings {
  const { steps } = sequence.notePattern(lane)
  const settings = settingsOf(
    px,
    () => flatPattern(sequence.notePattern(lane, editedPattern(sequence, lane))),
    patch => {
      const slot = editedPattern(sequence, lane)
      const now = { ...flatPattern(sequence.notePattern(lane, slot)), ...patch }
      sequence.setNotePattern(lane, slot, {
        baseNote: now.baseNote!,
        durationMs: now.durationMs!,
        steps: steps.map((_, i) => {
          const step = { ...plainStep }
          for (const field of stepFields) step[field] = now[field + (i + 1)]!
          return step
        }),
      })
    },
    () => flatPattern({ baseNote: 60, durationMs: 0, steps: emptySteps(steps.length) }),
    () => [],
  )
  return Object.defineProperty(settings, 'part', { get: () => editedPattern(sequence, lane) })
}

function rackSettings(project: MusicProject, id: string): DeviceSettings {
  const spec = constellation[id]!
  // Where its notes come from is a route of the song, not part of the sound.
  const keys = spec.dials
    .map(dial => dial.key)
    .filter(key => !(spec.kind === 'modulator' && spec.midi && ['noteSource', 'manual'].includes(key)))
  const initial = own(deviceDefaults(spec), keys)
  return settingsOf(
    entries.get(rackKey(id))!,
    () => ({ ...initial, ...own(project.constellation[id]?.patch ?? {}, keys) }),
    patch => {
      const slot = project.constellation[id] ?? fresh(id)
      editSlot(project, id, { patch: { ...slot.patch, ...own(patch, keys) } })
    },
    () => initial,
    programs(spec, keys),
  )
}
function editSlot(project: MusicProject, id: string, change: Partial<Slot>) {
  const rack = project.constellation
  project.setConstellation({ ...rack, [id]: { ...(rack[id] ?? fresh(id)), ...change } })
}

// The song owns its clocks and its reference pitch.
const clocks: ReadonlySet<string> = new Set(['tempo', 'audioTempo', 'audioSwing', 'audioRoot'])
const stripOf = (id: InstrumentId): Strip | undefined => {
  const { bus }: InstrumentSpec = instruments[id]
  return mixerBuses.find(strip => strip.id === bus)
}
// The programs of the sensor also shape how fast it follows a sound.
const follower = ['chainAttack', 'chainHold', 'chainRelease', 'chainDepth', 'chainAdsr']
// A new song does not start on every default of Studio. Its LFOs are deeper, for
// one. Read the values from a song that never plays.
let blank: Settings | undefined
const songStart = () => (blank ??= new MusicProject().settings)
function studioSettings(project: MusicProject, id: InstrumentId): DeviceSettings {
  const { keys: all }: InstrumentSpec = instruments[id]
  const keys = [...all, ...(id === 'sensor' ? follower : [])].filter(key => !clocks.has(key))
  const levels: readonly string[] = stripOf(id)?.sources ?? []
  return settingsOf(
    entries.get(id === 'wf33' ? wf33.key : studioKey(id))!,
    () => kept(project.settings, keys),
    // Studio's own reader checks every value.
    patch => project.tune(kept(patch, keys) as Partial<Settings>),
    () =>
      kept(
        songStart(),
        keys.filter(key => !levels.includes(key)),
      ),
    () => [
      ...modulationPrograms(id),
      ...banksFor(id).flatMap(bank =>
        asList(bank.recipes).map(recipe => ({
          name: recipe.name,
          patch: kept(prepareRecipe(recipe, bank.base, preservedKeys(bank)).patch, keys),
        })),
      ),
    ],
  )
}

// ── A track, in signal order ────────────────────────────────────────────

type Row = Omit<TrackDevice, 'uid' | 'entry' | 'channel'>
const uidOf = (channel: number, { key }: CatalogEntry, lane = channel) =>
  channel + ':' + key + (lane === channel ? '' : '@' + lane)
const row = (channel: number, entry: CatalogEntry, rest: Row, lane = channel): TrackDevice => ({
  uid: uidOf(channel, entry, lane),
  entry,
  channel,
  ...rest,
})
/** The song stores no switch for these, so a bypass could not be saved. */
const alwaysOn = ({ title }: CatalogEntry): Pick<Row, 'bypassed' | 'canBypass' | 'setBypassed'> => ({
  bypassed: false,
  canBypass: false,
  setBypassed: off => {
    if (off) throw RangeError(title + ' has no bypass. Remove it instead.')
  },
})
/** Make an edit and return the way back. A track that is gone stays gone, and
 * a later one with its number never gets its device. Only the first step of
 * `back` can be refused, so a refusal leaves the song as it was. */
function undoable(project: MusicProject, tracks: readonly number[], edit: () => void, back: () => void) {
  const here = () => tracks.map(n => project.tracks.midi.includes(n) && project.trackId(n)).join()
  const before = here()
  project.batch(edit)
  return () => {
    if (here() === before) project.batch(back)
  }
}

/** The tracks whose steps play on this channel. The first one is the source
 * that its editors open, so a new PX or generator goes there as well. In an
 * older song or from a script, a track can play its steps on another channel. */
function lanes({ sequence }: MusicProject, channel: number) {
  const main = sequence.sourceOn(channel)
  return channelNumbers
    .filter(track => sequence.track(track).channel === channel)
    .sort((a, b) => Number(b === main) - Number(a === main))
}
/** What a channel shows of each of them. An empty PX is in sight only where an
 * editor opens it. Placing, showing and finding a source all go by this. */
function sourcesOn(project: MusicProject, channel: number) {
  if (!project.tracks.midi.includes(channel)) return []
  return lanes(project, channel).map((lane, i) => {
    const { state, replaced, used } = pxState(project, lane)
    const generator = state.active ? entries.get(generatorKey(state.active)) : undefined
    return { lane, px: used || (!i && !replaced), generator }
  })
}
/** Where to find the device that shows what a PX track plays: its steps, or
 * the generator in their place. Undefined when no track shows it. */
export function sourceDevice(project: MusicProject, lane: number, generator = false) {
  const { channel } = project.sequence.track(lane)
  const source = sourcesOn(project, channel).find(shown => shown.lane === lane)
  const entry = generator ? source?.generator : source?.px ? px : undefined
  return entry && { channel, key: entry.key, uid: uidOf(channel, entry, lane) }
}

/** The steps of a track and what a generator does with them.
 * One rule decides if PX-24XXL is there, and the song needs no new field for
 * it: PX is on the track unless a generator plays in its place and PX holds
 * nothing. Somebody who adds PX beside a generator sets the generator to
 * `layer`, which every 1.28 song can store. Steps that a generator replaced
 * stay in the song, so PX then shows as bypassed.
 * A take or a monitored input can speak over both. That belongs to the track. */
function pxState({ sequence }: MusicProject, lane: number) {
  const state = sequence.generator(lane)
  const { active, layer, patches } = state
  // This generator reads the steps, so they are not idle.
  const feeds = !!active && !!patches[active]?.stepSource
  const written = patternSlots.filter(slot => sequence.steps(lane, slot).some(step => step.velocity > 0))
  return {
    state,
    feeds,
    replaced: !!active && !layer && !feeds,
    written,
    used: !!written.length || sequence.pattern(lane).on,
  }
}
function setLayer({ sequence }: MusicProject, lane: number, on: boolean) {
  const { layer: _, ...state } = sequence.generator(lane)
  sequence.setGenerator(lane, on ? { ...state, layer: true } : state)
}

function pxRow(project: MusicProject, channel: number, lane: number): TrackDevice {
  const { sequence } = project
  const { state, feeds, replaced, used } = pxState(project, lane)
  const beside = !!state.active && !feeds
  return row(
    channel,
    px,
    {
      // Without a note in it, PX would leave the chain instead of going dark.
      ...(beside && used ? {} : { canBypass: false }),
      bypassed: replaced,
      ...(beside ? {} : { canRemove: false }),
      settings: pxSettings(project, lane),
      setBypassed: off => {
        if (beside) setLayer(project, lane, !off)
        else alwaysOn(px).setBypassed(off)
      },
      remove() {
        if (!beside) throw RangeError('PX-24XXL stays until a generator plays in its place.')
        const { written } = pxState(project, lane)
        const saved = new Map(written.map(slot => [slot, sequence.notePattern(lane, slot)]))
        const automation = sequence.pattern(lane)
        const layered = !!state.layer
        const blank = { baseNote: 60, durationMs: 0, steps: emptySteps(sequence.steps(lane).length) }
        return undoable(
          project,
          [channel, lane],
          () => {
            for (const slot of written) sequence.setNotePattern(lane, slot, blank)
            if (automation.on) sequence.setPattern(lane, { ...automation, on: false })
            if (layered) setLayer(project, lane, false)
          },
          () => {
            // Bars that no longer fit are refused in the part that plays, so it goes first.
            const playing = sequence.playingSlot(lane)
            for (const slot of written.toSorted((a, b) => Number(b === playing) - Number(a === playing))) {
              const now = sequence.notePattern(lane, slot)
              const { baseNote, durationMs, steps } = saved.get(slot)!
              sequence.setNotePattern(lane, slot, {
                ...(now.baseNote === blank.baseNote && { baseNote }),
                ...(now.durationMs === blank.durationMs && { durationMs }),
                ...(now.steps.every(isPlain) && { steps }),
              })
            }
            if (automation.on) sequence.setPattern(lane, { ...sequence.pattern(lane), on: true })
            if (layered && sequence.generator(lane).active) setLayer(project, lane, true)
          },
        )
      },
    },
    lane,
  )
}

const rackFields = Object.keys(midiEffectFields)
const rackDefaults = own({ ...defaultMidiEffects() }, rackFields)
/** The racks that were in use since the tracks last changed. One that comes back
 * to neutral stays there, so a dial can pass its middle. */
const racksInUse = new WeakMap<MusicTracks, Set<number>>()
function noteRackRows(project: MusicProject, channel: number, lane: number): TrackDevice[] {
  const { sequence, tracks } = project
  const inUse = racksInUse.get(tracks) ?? new Set<number>()
  racksInUse.set(tracks, inUse)
  const read = () => own({ ...sequence.effects(lane) }, rackFields)
  const now = read()
  if (rackFields.some(key => now[key] !== rackDefaults[key])) inUse.add(lane)
  if (!inUse.has(lane)) return []
  const rack = row(
    channel,
    noteRack,
    {
      bypassed: sequence.effects(lane).bypass,
      settings: settingsOf(
        noteRack,
        read,
        patch => sequence.setEffects(lane, own(patch, rackFields)),
        () => rackDefaults,
        () => [],
      ),
      setBypassed: bypass => sequence.setEffects(lane, { bypass }),
      remove() {
        const before = sequence.effects(lane)
        racksInUse.get(project.tracks)?.delete(lane)
        return undoable(
          project,
          [channel, lane],
          () => sequence.setEffects(lane, defaultMidiEffects()),
          () => {
            const now = sequence.effects(lane)
            if (rackFields.some(key => now[key as MidiEffectField] !== rackDefaults[key])) return
            racksInUse.get(project.tracks)?.add(lane)
            sequence.setEffects(lane, before)
          },
        )
      },
    },
    lane,
  )
  return [rack]
}

function generatorRow(project: MusicProject, channel: number, lane: number, id: string): TrackDevice {
  const { sequence } = project
  const entry = entries.get(generatorKey(id))!
  return row(
    channel,
    entry,
    {
      ...alwaysOn(entry),
      settings: generatorSettings(project, lane, id),
      remove() {
        const { layer, patches } = sequence.generator(lane)
        return undoable(
          project,
          [channel, lane],
          () => sequence.setGenerator(lane, { active: null, patches }),
          () => {
            const now = sequence.generator(lane)
            if (now.active) return
            const patch = now.patches[id] ?? patches[id]
            sequence.setGenerator(lane, {
              active: id,
              ...(layer && { layer }),
              patches: { ...now.patches, ...(patch && { [id]: patch }) },
            })
          },
        )
      },
    },
    lane,
  )
}

/** The order the signal takes through a chain. All notes pass the whole chain
 * before anything sounds, so a note tool behind an instrument still changes
 * what that instrument plays. Show it where it works. The sounds keep their
 * order. A device that makes notes and sound stays put, and no note tool
 * crosses it. Both orders sound the same. */
function signalOrder(ids: readonly string[]) {
  const order: string[] = []
  let notes = 0
  for (const id of ids) {
    const device = deviceBank.get(id)
    if (!device?.render) order.splice(notes++, 0, id)
    else {
      order.push(id)
      if (device.process) notes = order.length
    }
  }
  return order
}
const moved = (order: readonly string[], id: string, to: number) =>
  order.filter(other => other !== id).toSpliced(to, 0, id)
const isProcessor = (id: string) => deviceBank.get(id)?.kind === 'effect'
/** The effects of a chain that have a sound to work on. Each one hears the
 * instruments ahead of it, and WF-33 and the Sampler join before the first. */
function working(order: readonly string[], joined: boolean) {
  let sound = joined
  return order.filter(id => {
    if (isProcessor(id)) return sound
    sound ||= !!deviceBank.get(id)?.render
    return false
  })
}
function reorder({ sequence }: MusicProject, channel: number, order: readonly string[]) {
  const now = sequence.chain(channel)
  sequence.setChain(channel, {
    ...now,
    order: [...order],
    bypassed: order.filter(id => now.bypassed.includes(id)),
  })
}
/** A new instrument goes ahead of the effects, so that they work on it. */
function addToChain(project: MusicProject, channel: number, id: string) {
  const order = signalOrder(project.sequence.chain(channel).order)
  const effect = order.findIndex(isProcessor)
  project.sequence.editChain(channel, { add: id })
  if (effect >= 0 && !isProcessor(id) && deviceBank.get(id)?.render)
    reorder(project, channel, order.toSpliced(effect, 0, id))
}

function chainRows(project: MusicProject, channel: number): TrackDevice[] {
  const { sequence } = project
  const chain = sequence.chain(channel)
  const order = signalOrder(chain.order)
  /** The order after a move, unless an effect would then stand where it does
   * nothing. A song can already hold one like that. It may stay or improve. */
  const arranged = (id: string, to: number) => {
    const now = signalOrder(sequence.chain(channel).order)
    const next = moved(now, id, to)
    const joined = [project.receiver.channel, project.sampler.routing.channel].includes(channel)
    const works = working(next, joined)
    const needed = [...working(now, joined), ...(isProcessor(id) ? [id] : [])]
    return needed.every(effect => works.includes(effect)) ? next : undefined
  }
  return order.map((id, index) => {
    // Each guitar device has a switch of its own too. Older songs may have used it.
    const power = guitarPower(id)
    const off = !!power && (chain.patches?.[id]?.[power] ?? 0) >= 0.5
    return row(channel, entries.get(chainKey(id))!, {
      bypassed: off || chain.bypassed.includes(id),
      index,
      settings: chainSettings(project, channel, id),
      setBypassed: bypass =>
        project.batch(() => {
          sequence.editChain(channel, { bypass: id, off: bypass })
          if (off && !bypass) sequence.editChain(channel, { configure: id, patch: { [power]: 0 } })
        }),
      canMoveTo: to => {
        const next = to === index ? undefined : arranged(id, to)
        return !!next && signalOrder(next)[to] === id
      },
      moveTo: to => {
        if (!Number.isInteger(to) || to < 0 || to >= order.length) throw RangeError('No such place')
        const next = arranged(id, to)
        if (!next) throw RangeError('An effect only works behind an instrument.')
        reorder(project, channel, next)
      },
      remove() {
        const before = sequence.chain(channel)
        return undoable(
          project,
          [channel],
          () => sequence.editChain(channel, { remove: id }),
          () => {
            // Its settings never left the song. They can be newer by now.
            const now = sequence.chain(channel)
            if (now.order.includes(id)) return
            const patch = now.patches?.[id] ?? before.patches?.[id]
            const off = before.bypassed.includes(id) ? [id] : []
            const order = now.order.toSpliced(before.order.indexOf(id), 0, id)
            sequence.setChain(channel, {
              ...now,
              order,
              bypassed: order.filter(other => [...now.bypassed, ...off].includes(other)),
              ...(patch && { patches: { ...now.patches, [id]: patch } }),
            })
          },
        )
      },
    })
  })
}

const programOf = ({ sequence }: MusicProject, channel: number) => sequence.channel(channel, false).program
const wf33Sound = (project: MusicProject) => {
  const { followsProgram, channel, authoredSound } = project.receiver
  return followsProgram ? programOf(project, channel) : authoredSound
}
/** The track WF-33 is on, with the program that was there before it. */
const found = new WeakMap<MusicProject, { readonly track: string; readonly program: number }>()

/** WF-33 keeps its sound and the track keeps its program. Programs 1–3 are
 * the exception: they pick the sound. Every channel starts at program 0, so
 * that one names the sound that arrives, until WF-33 leaves. */
function placeWf33(project: MusicProject, channel: number, sound = wf33Sound(project)) {
  takeWf33(project)
  project.receive('Wf33', channel)
  const program = programOf(project, channel)
  const { followsProgram } = project.receiver
  if (followsProgram) found.set(project, { track: project.trackId(channel), program })
  if (wf33Sound(project) !== sound && (!program || !followsProgram)) project.tune({ audioWf33Sound: sound })
}
function takeWf33(project: MusicProject) {
  const { channel, authoredSound } = project.receiver
  const before = found.get(project)
  found.delete(project)
  project.receive('Wf33', 0)
  // Only WF-33 writes the same number here and in its own settings.
  if (!channel || before?.track !== project.trackId(channel) || programOf(project, channel) !== authoredSound)
    return
  if (before.program !== authoredSound) project.sequence.setChannel(channel, { program: before.program })
}

function wf33Row(project: MusicProject, channel: number): TrackDevice {
  return row(channel, wf33, {
    ...alwaysOn(wf33),
    settings: studioSettings(project, 'wf33'),
    remove() {
      const sound = wf33Sound(project)
      return undoable(
        project,
        [channel],
        () => takeWf33(project),
        () => {
          if (!project.receiver.channel) placeWf33(project, channel, sound)
        },
      )
    },
  })
}

function samplerRow(project: MusicProject, channel: number): TrackDevice {
  const { sampler: bank } = project
  const keys = ['baseNote', 'keyPad']
  return row(channel, sampler, {
    ...alwaysOn(sampler),
    // The pads themselves are sound, and no song or preset stores them.
    settings: settingsOf(
      sampler,
      () => own({ ...bank.routing }, keys),
      patch => bank.route(own(patch, keys)),
      () => ({ baseNote: 36, keyPad: 0 }),
      () => [],
    ),
    remove: () =>
      undoable(
        project,
        [channel],
        () => bank.route({ channel: 0 }),
        () => {
          if (!bank.routing.channel) bank.route({ channel })
        },
      ),
  })
}

function detached(project: MusicProject, channel: number, detach: () => () => void) {
  let back = () => {}
  return undoable(
    project,
    [channel],
    () => {
      back = detach()
    },
    () => back(),
  )
}

/** Switching one off keeps its channel, so it is still on the track. */
function rackRow(project: MusicProject, channel: number, id: string): TrackDevice {
  const slot = project.constellation[id]!
  return row(channel, entries.get(rackKey(id))!, {
    bypassed: !slot.on,
    settings: rackSettings(project, id),
    setBypassed: off => editSlot(project, id, { on: !off }),
    remove: () => detached(project, channel, () => detachConstellation(project, id)),
  })
}

function placedRow(
  project: MusicProject,
  placement: Placement,
  index: number,
  peers: readonly Placement[],
): TrackDevice {
  const { track, key, id } = placement
  const entry = entries.get(key)!
  const model = idOf(entry)
  const studio = studioModulator(key)
  return row(track, entry, {
    id,
    programKey: project.placements.programKey(id),
    index,
    moveGroup: entry.kind,
    bypassed: studio ? !!placement.off : !project.constellation[model]?.on,
    settings: studio ? studioSettings(project, model as InstrumentId) : rackSettings(project, model),
    setBypassed: off =>
      studio ? project.placements.bypass(placement, off) : editSlot(project, model, { on: !off }),
    canMoveTo: to => to !== index && peers[to] !== undefined,
    moveTo: to => project.placements.move(placement, to),
    remove: () => detached(project, track, () => detachPlaced(project, placement)),
  })
}

function studioRow(project: MusicProject, channel: number, id: InstrumentId): TrackDevice {
  const entry = entries.get(studioKey(id))!
  const strip = stripOf(id)!
  return row(channel, entry, {
    ...alwaysOn(entry),
    settings: studioSettings(project, id),
    remove: () => detached(project, channel, () => detachStudio(project, strip.id)),
  })
}

// ── An audio strip ──────────────────────────────────────────────────────

const stripThere = ({ tracks }: MusicProject, bus: TrackId) =>
  bus === 'Master' || isReturn(bus) || tracks.audio.includes(bus)
const stripUid = (bus: TrackId, effect: RackEffect) => stripKey(bus + ':' + effect)

/** The strips a track plays into. Only a song from before Audio To has more
 * than one: there, each instrument has a strip of its own. */
function stripsOf(project: MusicProject, channel: number): readonly Bus[] {
  const to = project.audioTo(channel)
  if (to === 'off') return []
  if (to !== 'source') return [to]
  const inputs = project.audioInputSources()
  return mixerBuses
    .map(({ id }) => id)
    .filter(id => inputs.get(id)?.some(source => source.channel === channel))
}

/** The other tracks whose sound passes through this strip, straight or by way
 * of another one. */
function sharing(project: MusicProject, channel: number, bus: Bus) {
  const { submix, stripFeeds, tracks } = project
  const reaches = (n: number) => stripsOf(project, n).some(id => stripReaches(submix, stripFeeds, id, bus))
  return tracks.midi.filter(n => n !== channel && reaches(n))
}

function stripRows(project: MusicProject, bus: TrackId, channel = 0, shared: readonly number[] = []) {
  const order = rackOrder(project.settings, bus)
  const rows = order.map((effect, index): TrackDevice => {
    const entry = entries.get(stripKey(effect))!
    return {
      uid: stripUid(bus, effect),
      entry,
      channel,
      bus,
      ...(shared.length ? { shared } : {}),
      bypassed: effectOff(project.settings, bus, effect),
      index,
      settings: settingsOf<DevicePatch>(
        entry,
        () => readEffect(project.settings, bus, effect),
        patch => project.tune(writeEffect(project.settings, bus, effect, patch)),
        () => freshEffect(effect, bus),
        () => effectPrograms(effect),
        bus,
      ),
      setBypassed: off => project.tune(switchEffect(project.settings, bus, effect, off)),
      canMoveTo: to => to !== index && order[to] !== undefined,
      moveTo: to => {
        if (order[to] === undefined) throw RangeError('No such place')
        project.tune(editRack(project.settings, bus, { move: effect, to }) ?? {})
      },
      remove() {
        const { patch, back } = removeEffect(project.settings, bus, effect)
        const strip = project.trackId(bus)
        project.tune(patch, { keepClock: true })
        return () => {
          if (stripThere(project, bus) && project.trackId(bus) === strip)
            project.tune(back(project.settings), { keepClock: true })
        }
      },
    }
  })
  if (project.settings.avenue?.[bus]) rows.push(avenueRow(project, bus, channel, shared))
  return rows
}

function identified(project: MusicProject, device: TrackDevice): TrackDevice {
  if (device.id !== undefined) return { ...device, project }
  const { entry, uid, bus, channel } = device
  const address = entry.scope === 'song' ? entry.key : project.trackId(bus ?? channel) + '/' + uid
  return { ...device, project, id: project.placements.sessionId(address) }
}

/** The effects on an audio strip, a return or the Master, in playing order.
 * These are the same devices, with the same uids, as on the tracks that play
 * into the strip. The song keeps one rack per strip. */
export function stripDevices(project: MusicProject, bus: TrackId): readonly TrackDevice[] {
  return stripThere(project, bus) ? stripRows(project, bus).map(d => identified(project, d)) : []
}

/** The devices on a track, in the order the signal takes.
 * 1. What makes the notes: PX-24XXL and the generator. Their place is fixed.
 * 2. The chain. WF-33 and the Sampler join it ahead of its first effect,
 *    because every effect in the chain works on their sound too.
 * 3. Constellation and Studio sounds. They hear the notes as they leave the
 *    chain. Their own sound skips its effects and goes straight to Audio To.
 * 4. The effects of the audio strip this track plays into. They work on
 *    everything above, and on the other tracks in `shared`.
 * 5. Modulators that watch the notes and add no sound.
 * An instrument stays an instrument here while it is bypassed.
 * The old MIDI Effects rack works between 1 and 2, in the songs that use it. */
export function trackDevices(project: MusicProject, channel: number): readonly TrackDevice[] {
  if (!project.tracks.midi.includes(channel)) return []
  const sources = sourcesOn(project, channel).flatMap(({ lane, px, generator }) => [
    ...(px ? [pxRow(project, channel, lane)] : []),
    ...(generator ? [generatorRow(project, channel, lane, idOf(generator))] : []),
    ...noteRackRows(project, channel, lane),
  ])
  const chain = chainRows(project, channel)
  const effect = chain.findIndex(({ entry }) => entry.kind === 'effect')
  const joined = [
    ...(project.receiver.channel === channel ? [wf33Row(project, channel)] : []),
    ...(project.sampler.routing.channel === channel ? [samplerRow(project, channel)] : []),
  ]
  const rack = constellationOn(project, channel).map(id => rackRow(project, channel, id))
  const placed = (kind: 'instrument' | 'modulator') =>
    project.placements.on(channel, kind).map((d, i, peers) => placedRow(project, d, i, peers))
  const studio = studioIds.flatMap(id => {
    const strip = stripOf(id)
    return strip && project.channel(strip.id) === channel ? [studioRow(project, channel, id)] : []
  })
  return [
    ...sources,
    ...chain.toSpliced(effect < 0 ? chain.length : effect, 0, ...joined),
    ...rack.filter(({ entry }) => entry.kind === 'instrument'),
    ...placed('instrument'),
    ...studio,
    ...stripsOf(project, channel).flatMap(bus =>
      stripRows(project, bus, channel, sharing(project, channel, bus)),
    ),
    ...rack.filter(({ entry }) => entry.kind === 'modulator'),
    ...placed('modulator'),
  ].map(d => identified(project, d))
}

// ── Adding ──────────────────────────────────────────────────────────────

/** Nobody should have to pick an output to hear a new instrument. A track that
 * goes nowhere gets the strip with its own number if nothing else uses it,
 * else a new audio track. When there can be no more of them, sharing one that
 * is not muted still beats silence. Decide this before anything moves. */
function findOutput(
  project: MusicProject,
  channel: number,
  circuit?: string,
): { to: Bus | 'new'; shared: boolean } {
  const { midi, audio } = project.tracks
  const inputs = project.audioInputSources()
  const users = (bus: Bus) =>
    (inputs.get(bus)?.length ?? 0) + midi.filter(n => project.audioTo(n) === bus).length
  const muted = (bus: Bus) => !busAudible(project.settings, bus, false)
  const own = mixerBuses[channel - 1]!.id
  if (audio.length < audioTrackLimit) {
    // An unused strip can already hold an EQ+ with another circuit. That one stays as it is.
    const free = !audio.includes(own) || (!users(own) && !muted(own) && !otherCircuit(project, own, circuit))
    return { to: free ? own : 'new', shared: false }
  }
  const [to = own] = audio.toSorted(
    (a, b) =>
      Number(muted(a)) - Number(muted(b)) || users(a) - users(b) || Number(b === own) - Number(a === own),
  )
  return { to, shared: users(to) > 0 }
}
/** The mix itself stays as it is. */
function giveOutput(project: MusicProject, channel: number, { to }: ReturnType<typeof findOutput>) {
  if (stripsOf(project, channel).length) return
  project.routeAudio(channel, to === 'new' ? project.addAudioTrack() : to)
  project.clearInputUndo()
}

/** A Studio sound that nobody turned up yet would play notes in silence. Bring
 * it in as its own power switch does. A level that was set, or that a
 * modulator moves, stays. */
function wake(project: MusicProject, strip: Strip) {
  const { settings } = project
  const moving = !switchedVoice(strip.sources[0]) && strip.sources.some(key => !silent(settings, key))
  if (!moving && !sourceOn(settings, strip)) project.tune(sourcePower(settings, strip, true, project))
}

/** The track that writes the notes of this channel. */
function writer(project: MusicProject, channel: number) {
  const [lane] = lanes(project, channel)
  if (lane) return lane
  const { sequence } = project
  const to = sequence.channelLabel(sequence.track(channel).channel)
  throw RangeError(`The steps of this track play on ${to}. Add it there.`)
}

function install(project: MusicProject, channel: number, entry: CatalogEntry) {
  const { sequence } = project
  const id = idOf(entry)
  if (entry === px) setLayer(project, writer(project, channel), true)
  else if (entry === wf33) placeWf33(project, channel)
  else if (entry === sampler) project.sampler.route({ channel })
  else if (entry.key === chainKey(id)) addToChain(project, channel, id)
  else if (entry.key === generatorKey(id)) {
    // One generator plays on a track. The one before it keeps its settings.
    const lane = writer(project, channel)
    const state = sequence.generator(lane)
    const patch = state.patches[id] ?? deviceDefaults(generators[id]!)
    sequence.setGenerator(lane, { ...state, active: id, patches: { ...state.patches, [id]: patch } })
  } else if (entry.key === rackKey(id)) {
    if (ownerRole(id)) {
      project.placements.place(entry.key, channel, () => editSlot(project, id, { on: true }))
      return
    }
    if (entry.kind === 'modulator') project.routeTrigger(id, channel)
    editSlot(project, id, { on: true, channel })
  } else if (studioModulator(entry.key)) project.placements.place(entry.key, channel)
  else {
    const strip = stripOf(id as InstrumentId)!
    project.receive(strip.id, channel)
    wake(project, strip)
  }
}

/** A strip holds one EQ+. Is there one already, with another circuit than this? */
const otherCircuit = ({ settings }: MusicProject, bus: TrackId, circuit?: string) =>
  !!circuit && rackOrder(settings, bus).includes('EQ+') && readEffect(settings, bus, 'EQ+').model !== circuit

/** `EQ+:classic` is the effect EQ+ with the circuit `classic` in it. */
function installEffect(project: MusicProject, bus: TrackId, entry: CatalogEntry) {
  if (entry === avenue) return addAvenue(project, bus)
  const [effect, model] = idOf(entry).split(':') as [RackEffect, string?]
  const patch = addEffect(project.settings, bus, effect, model)
  if (!patch) {
    const title = effectInfo[effect][0]
    const advice = model ? ` Switch it to ${entry.title.slice(title.length + 3)} there.` : ''
    throw RangeError(`${title} is already on this audio strip.${advice}`)
  }
  project.tune(patch)
  return stripUid(bus, effect)
}
/** Put an effect on an audio strip, a return or the Master and return its uid. */
export function addStripDevice(project: MusicProject, bus: TrackId, key: string): string {
  if (!stripThere(project, bus)) throw RangeError('No such audio strip')
  const entry = entries.get(key)
  if (!entry) throw RangeError('Unknown device')
  if (!isEffect(entry)) throw RangeError(entry.title + ' goes on a MIDI track, not on an audio strip')
  return installEffect(project, bus, entry)
}

/** Put a device on a track and return its uid. One that plays once per song
 * moves here from the track it was on. An instrument is heard right away. An
 * effect from the mixer goes on the audio strip that the track plays into. */
export function addDevice(project: MusicProject, channel: number, key: string): string {
  if (!project.tracks.midi.includes(channel)) throw RangeError('No such MIDI track')
  const entry = entries.get(key)
  if (!entry) throw RangeError('Unknown device')
  if (entry.offTrack) throw RangeError(`${entry.title} cannot go on a track. ${entry.offTrack}`)
  if (isEffect(entry)) {
    // Try it first. A refused effect must not leave a new route behind.
    const [strip] = stripsOf(project, channel)
    if (strip) return installEffect(project, strip, entry)
    const [effect, circuit] = idOf(entry).split(':') as [RackEffect, string?]
    const output = findOutput(project, channel, circuit)
    // Nobody asked to change the sound of another track.
    if (output.shared)
      throw RangeError(`${project.tracks.audio.length}/${audioTrackLimit} audio tracks are in use`)
    if (output.to !== 'new' && otherCircuit(project, output.to, circuit))
      throw RangeError('EQ+ is already on ' + project.audioLabel(output.to) + '. Switch its circuit there.')
    let uid = ''
    project.batch(() => {
      giveOutput(project, channel, output)
      const bus = stripsOf(project, channel)[0]!
      // An unused strip can still hold this effect from before.
      const there = stripRows(project, bus).find(row => row.entry.key === stripKey(effect))
      uid = there?.uid ?? installEffect(project, bus, entry)
    })
    return uid
  }
  const makesNotes = entry === px || entry.key === generatorKey(idOf(entry))
  const uid = uidOf(channel, entry, makesNotes ? writer(project, channel) : channel)
  const present = trackDevices(project, channel).find(device => device.uid === uid)
  // Adding steps that a generator had replaced brings them back.
  if (present && !(entry === px && present.bypassed))
    throw RangeError(entry.title + ' is already on this track')
  const output = findOutput(project, channel)
  project.batch(() => {
    install(project, channel, entry)
    if (entry.kind === 'instrument') giveOutput(project, channel, output)
  })
  return uid
}

// ── The rest of the song ────────────────────────────────────────────────

/** The devices that play for the whole song: every one that cannot live on a
 * track with this engine, and those that could but play without one now. */
export function songDevices(project: MusicProject): readonly SongDevice[] {
  const rack = Object.entries(constellation).flatMap(([id, { kind }]) => {
    const entry = entries.get(rackKey(id))!
    const slot = project.constellation[id]
    if (project.placements.find(entry.key)) return []
    const loose = slot?.on && (kind === 'instrument' ? !slot.channel : !slot.patch.noteSource)
    if (!entry.offTrack && !loose) return []
    return [
      {
        uid: entry.key,
        entry,
        reason: entry.offTrack ?? 'It runs by itself until you add it to a track.',
        on: !!slot?.on,
        settings: rackSettings(project, id),
        setOn: (on: boolean) => editSlot(project, id, { on }),
      },
    ]
  })
  const modulators = studioModulators.flatMap(id => {
    if (project.placements.find(studioKey(id)) || !studioActive(project.settings, studioKey(id))) return []
    const entry = entries.get(studioKey(id))!
    return {
      uid: entry.key,
      entry,
      reason: 'It runs across the song until you add it to a track.',
      on: true,
      settings: studioSettings(project, id),
    }
  })
  // Songs from before the gates let every Studio sound play by itself.
  const legacy = mixerBuses.flatMap(strip => {
    const id = instrumentOn(strip.id)
    const free = project.instruments.legacy && strip.id !== 'Wf33' && !project.channel(strip.id)
    if (!id || !free || !sourceOn(project.settings, strip)) return []
    const entry = entries.get(studioKey(id))!
    return [
      {
        uid: entry.key,
        entry,
        reason: 'This older song plays it without a track.',
        on: true,
        settings: studioSettings(project, id),
        setOn: (on: boolean) => project.tune(sourcePower(project.settings, strip, on, project)),
      },
    ]
  })
  return [...rack, ...modulators, ...legacy]
}
