import { copyFrame, newNative, tuneCopy, type NativeCopy } from '@waterfallmusic/sdk/effect-copies'
import { envelopePrograms, freshRack, readRack } from '@waterfallmusic/sdk/envelope-rack'
import {
  envelopeTitle,
  modulationPrograms,
  studioKey,
  type StudioModulator,
} from '@waterfallmusic/sdk/studio-routes'
import { rackKey, type Placement } from '@waterfallmusic/sdk/owners'
import type { Slot } from '@waterfallmusic/sdk/constellation/bank'
import { addAvenue, avenue, avenueRow } from '@waterfallmusic/sdk/avenue'
import { audioTrackLimit, type MusicProject, type MusicTracks } from '@waterfallmusic/sdk/project'
import { songStart } from '@waterfallmusic/sdk/receiver'
import type { Device, Patch } from '@waterfallmusic/sdk/devices/types'
import { devices as constellation, fresh, ownerRole } from '@waterfallmusic/sdk/constellation/bank'
import {
  deviceDefaults,
  deviceProgram,
  type DeviceDefinition,
} from '@waterfallmusic/sdk/constellation/parameters'
import { deviceStories } from '@waterfallmusic/sdk/device-stories'
import { inOrder, tagged } from '@waterfallmusic/sdk/device-tags'
import { constellationOn, detachConstellation, detachStudio, detachPlaced } from '@waterfallmusic/sdk/detach'
import { defaultsFor, chainDevice, chainModel, deviceBank, patchFor } from '@waterfallmusic/sdk/devices/bank'
import { generators, type GeneratorStage } from '@waterfallmusic/sdk/generators/bank'
import { guitarPower } from '@waterfallmusic/sdk/guitar/devices'
import {
  defaultMidiEffects,
  isBasic,
  midiDevices,
  midiEffectFields,
  type BasicDevice,
} from '@waterfallmusic/sdk/midi-effects'
import { editedPattern } from '@waterfallmusic/sdk/pattern-slot'
import { expandPattern, patternPresets } from '@waterfallmusic/sdk/pattern-presets'
import { channelNumbers, sourceKey, processesMidi, type NotePattern } from '@waterfallmusic/sdk/sequence'
import {
  addEffect,
  effectInfo,
  effectModels,
  effectOff,
  effectPrograms,
  freshEffect,
  readEffect,
  insertId,
  moveEffect,
  stripOrder,
  takeEffect,
  stripEffects,
  switchEffect,
  writeEffect,
} from '@waterfallmusic/sdk/strip-effects'
import { silent, sourceOn, sourcePower } from '@waterfallsim/studio/scene/arrival'
import type { RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { busAudible } from '@waterfallsim/studio/scene/mixer'
import { arrangeRack, rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { fallsStrip, mixerBuses, type Bus, type Strip } from '@waterfallsim/studio/scene/strip-catalog'
import { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { switchedVoice } from '@waterfallsim/studio/scene/voice-power'
import { banksFor } from '@waterfallsim/studio/ui/app-banks'
import { appInfo } from '@waterfallsim/studio/ui/app-info'
import {
  instrumentIds,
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
  /** More words that find it, such as the circuits inside. */
  readonly words?: readonly string[]
  /** `song`: one copy for the whole song. Adding it to a track moves it there. */
  readonly scope: 'track' | 'song'
}

export interface Program {
  readonly id: string
  readonly name: string
  /** Factory programs are locked. User programs can be renamed and deleted. */
  readonly bank: 'Factory' | 'User'
  /** Section within a large factory bank. */
  readonly family?: string
  /** Step velocities for the pattern preview in the preset list. */
  readonly velocities?: readonly number[]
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

/** What a preset stores. `alone` is the same preset for a song that lacks the
 * other sound `patch` is made from. */
export interface FactoryProgram<P extends DevicePatch = DevicePatch> {
  readonly family?: string
  readonly velocities?: readonly number[]
  readonly name: string
  readonly patch: P
  readonly alone?: P
}
/** Writing a preset merges into the current settings. */
export interface DeviceSettings<P extends DevicePatch = DevicePatch> {
  read(): P
  write(patch: P): void
  /** Which of its patterns this is, for a device that holds more than one. */
  readonly part?: number
  readonly factory: readonly FactoryProgram<P>[]
  readonly presetBank?: string
  /** Does the song have that other sound now? */
  fed?(): boolean
  /** What loading this patch brings back besides it. Default holds no level, as
   * that depends on the song. Loaded after a preset that did set one, it gives
   * the device the level it came in with. */
  levels?(patch: P): P
}

/** One device on a track or an audio strip. The chain, its titlebar and a
 * window all read this. */
export interface TrackDevice {
  /** Stable while the device stays where it is. An effect on an audio strip
   * has the same uid on every track that plays into the strip. */
  readonly uid: string
  /** Stable across track moves. Only explicit placements store this in a song. */
  readonly id?: number
  /** Preset selection follows the device even when Undo crosses Open. */
  /** The key in the channel's score, distinct from the model in the picker. */
  readonly chainId?: string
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
  readonly canBypass?: boolean
  /** Hide the × on devices that cannot be removed. */
  readonly canRemove?: false
  /** Absent when there is nothing to store in a preset. */
  readonly settings?: DeviceSettings
  setBypassed(off: boolean): void
  moveTo?(index: number): void
  /** False when the device would land where it stands now, or when an effect
   * would have no instrument ahead of it. Notes pass every note device before
   * anything sounds, so some places are the same place. */
  canMoveTo?(index: number): boolean
  /** Takes the device off. History brings it back with its settings. */
  remove(): void
}

// ── Catalog ─────────────────────────────────────────────────────────────

/** tagged() fills this in. A device without a row in device-tags.ts still
 * shows up. The tests ask for the row. */
const unsorted = { folder: 'More', tags: [] }

// Some devices named generators also make the sound. On a track they are instruments.
const kindOf = (d: Device): DeviceKind => (d.kind === 'effect' ? 'effect' : d.render ? 'instrument' : 'midi')

const chainKey = (id: string) => 'chain:' + id
const stripKey = (id: string) => 'strip:' + id
const generatorKey = (id: string) => 'generator:' + id
const idOf = ({ key }: CatalogEntry) => key.slice(key.indexOf(':') + 1)

function chainEntries(): CatalogEntry[] {
  return [
    ...(Object.keys(midiDevices) as BasicDevice[]).map(id => ({
      key: chainKey(id),
      title: midiDevices[id].name,
      help: '',
      kind: 'midi' as const,
      ...unsorted,
      scope: 'track' as const,
    })),
    ...[...deviceBank.values()].map(d => ({
      key: chainKey(d.id),
      title: d.title,
      help: d.help,
      kind: kindOf(d),
      ...unsorted,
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
  return [
    ...stripEffects.map(id => {
      const [title, help] = effectInfo[id]
      const models = (effectModels[id] ?? []).flatMap(name => name.split(' · ')).map(slug)
      return {
        key: stripKey(id),
        title,
        help,
        kind: 'effect' as const,
        ...unsorted,
        words: models,
        scope: 'track' as const,
      }
    }),
    ...vintageUnits.map(({ id, name, family, guide }) => ({
      key: stripKey('EQ+:' + id),
      title: 'EQ+ · ' + name,
      help: guide,
      kind: 'effect' as const,
      ...unsorted,
      words: [families[family] ?? slug(family)],
      scope: 'track' as const,
    })),
  ]
}

function rackEntries(): CatalogEntry[] {
  return Object.entries(constellation).map(([id, { title, help, kind }]) => {
    return {
      key: rackKey(id),
      title,
      help,
      kind,
      ...unsorted,
      scope: kind === 'effect' ? 'track' : 'song',
    }
  })
}

// The windows of the simulator that Music installs. WF-33 has its own row.
// PUREMOODS and BEAT DEVIL need the simulator. What has no strip makes no sound.
const notDevices: readonly InstrumentId[] = ['wf33', 'puremoods', 'beatdevil']
const studioIds = instrumentIds.filter(
  id => instruments[id].group === 'Sound' && !!instruments[id].bus && !notDevices.includes(id),
)
function studioEntry(id: InstrumentId): CatalogEntry {
  const { use, tags } = appInfo(id)
  return {
    key: studioKey(id),
    title: instruments[id].title,
    help: use,
    kind: 'instrument',
    ...unsorted,
    words: tags.filter(tag => tag !== 'audio' && tag !== 'modulation'),
    scope: 'song',
  }
}

const px = tagged<CatalogEntry>({
  key: 'px',
  title: 'PX19Lite',
  help: '',
  kind: 'midi',
  ...unsorted,
  words: ['sequencer', 'notes', 'midi'],
  scope: 'track',
})
const roll = tagged<CatalogEntry>({
  key: 'roll',
  title: 'Piano Roll',
  help: '',
  kind: 'midi',
  ...unsorted,
  words: ['draw', 'editor', 'notes', 'pianoroll'],
  scope: 'track',
})
const wf33 = tagged<CatalogEntry>({ ...studioEntry('wf33'), key: 'wf33', words: ['vector'] })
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
  const each = (list: readonly CatalogEntry[]) => list.map(tagged)
  const all = inOrder([
    px,
    roll,
    ...each(
      Object.values(generators).map(g => ({
        key: generatorKey(g.id),
        title: g.title,
        help: g.help,
        kind: 'midi' as const,
        ...unsorted,
        scope: 'track' as const,
      })),
    ),
    avenue,
    ...each(stripEntries()),
    ...each(chainEntries()),
    wf33,
    ...each(rackEntries()),
    ...each(studioIds.map(studioEntry)),
  ])
  // In place, never on a copy: addDevice() knows its built-in devices by
  // the very objects above.
  for (const entry of all) {
    const story = deviceStories[entry.key]
    if (story) Object.assign(entry, { story })
  }
  return all
}
const entries = new Map(everyEntry().map(entry => [entry.key, entry]))

/** Every device of WaterfallMusic, in picker order. */
export function catalog(): readonly CatalogEntry[] {
  return [...entries.values()]
}

export const stripEntry = ({ key, kind }: Pick<CatalogEntry, 'key' | 'kind'>) =>
  key.startsWith(stripKey('')) || (kind === 'effect' && key.startsWith('constellation:'))
/** What a picker offers. `track` is everything that addDevice() takes, and
 * `strip` everything that addStripDevice() takes. A strip holds effects only. */
export function addableDevices(place: 'track' | 'strip'): readonly CatalogEntry[] {
  return place === 'strip' ? catalog().filter(stripEntry) : catalog()
}

// ── Settings ────────────────────────────────────────────────────────────

/** The numbers of a patch that belong to this device. A preset never reaches
 * past it, so a clock or a route in it is left out. */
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
  { key }: Pick<CatalogEntry, 'key'>,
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
  const model = chainModel(id)
  const entry = entries.get(chainKey(model))!
  if (isBasic(model)) {
    const { fields } = midiDevices[model]
    return settingsOf(
      entry,
      () => {
        const chain = sequence.chain(channel)
        return own(id === model ? chain.values : (chain.patches?.[id] ?? basicDefaults), fields)
      },
      patch =>
        sequence.editChain(
          channel,
          id === model ? { set: own(patch, fields) } : { configure: id, patch: own(patch, fields) },
        ),
      () => own(basicDefaults, fields),
      () => basicPrograms[model],
    )
  }
  const device = chainDevice(id)!
  return settingsOf(
    entry,
    () => sequence.chain(channel).patches?.[id] ?? defaultsFor(device),
    patch => sequence.editChain(channel, { configure: id, patch }),
    () => defaultsFor(device),
    // A guitar program leaves out the mix and the stereo routing, so they stay as they are.
    () =>
      device.presets.map(({ name, patch }) => ({
        name,
        patch: guitarPower(device.id) ? patch : patchFor(device, patch),
      })),
  )
}

function generatorSettings({ sequence }: MusicProject, lane: number, id: string): DeviceSettings {
  const spec = generators[id]!
  const { sound = spec.dials.map(({ key }) => key) } = spec
  const defaults = deviceDefaults(spec)
  const stored = () => ({ ...defaults, ...sequence.generator(lane).patches[id] })
  return settingsOf(
    entries.get(generatorKey(id))!,
    () => own(stored(), sound),
    values => {
      const state = sequence.generator(lane)
      const now = stored()
      const patch = own(values, sound)
      const next = { ...now, ...patch }
      sequence.setGenerator(lane, { ...state, patches: { ...state.patches, [id]: next } })
    },
    () => own(defaults, sound),
    programs(spec, sound),
  )
}

// A step as the engine reads it. The song leaves neutral values out.
const plainStep = {
  note: 60,
  velocity: 0,
  gate: 85,
  bar: 1,
  shift: 0,
  time: 1,
  delayMs: 0,
  releaseVelocity: -1,
}
const stepFields = Object.keys(plainStep) as (keyof typeof plainStep)[]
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
  if (sequence.lite(lane)) {
    const read = () => {
      const steps = sequence.steps(lane).slice(0, 16)
      const fields: Patch = {}
      steps.forEach((cell, i) => {
        fields['pitch' + (i + 1)] = cell.note - 60
        fields['velocity' + (i + 1)] = cell.velocity
        fields['durationOffset' + (i + 1)] = cell.durationOffset ?? 0
        fields['delayMs' + (i + 1)] = cell.delayMs ?? 0
        fields['bar' + (i + 1)] = cell.bar ?? 1
        fields['shift' + (i + 1)] = cell.shift ?? 0
      })
      return fields
    }
    const settings = settingsOf(
      px,
      read,
      patch => {
        const slot = sequence.playingSlot(lane)
        const fields = { ...read(), ...patch }
        const steps = sequence.steps(lane)
        for (let i = 0; i < 16; i++) {
          steps[i] = {
            note: 60 + fields['pitch' + (i + 1)]!,
            velocity: fields['velocity' + (i + 1)]!,
            durationOffset: fields['durationOffset' + (i + 1)]!,
            delayMs: fields['delayMs' + (i + 1)]!,
            bar: fields['bar' + (i + 1)]!,
            shift: fields['shift' + (i + 1)]!,
            gate: 85,
          }
        }
        sequence.setNotePattern(lane, slot, { steps })
      },
      () => Object.fromEntries(Object.keys(read()).map(key => [key, key.startsWith('bar') ? 1 : 0])),
      () => [],
      'lite',
    )
    return Object.defineProperties(settings, {
      part: { get: () => sequence.playingSlot(lane) },
      presetBank: { value: 'px19lite' },
    })
  }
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
    () =>
      patternPresets.map(row => {
        const pattern = expandPattern(row, steps.length)
        return {
          name: row.name,
          family: row.family,
          velocities: pattern.steps.map(step => step.velocity),
          patch: flatPattern(pattern),
        }
      }),
  )
  return Object.defineProperty(settings, 'part', { get: () => editedPattern(sequence, lane) })
}

function rackSettings(project: MusicProject, id: string, uid?: string): DeviceSettings {
  const read = () => {
    if (!uid) return project.constellation[id]
    const copy = project.copies[uid]
    return copy && 'module' in copy ? copy : undefined
  }
  const spec = constellation[id]!
  // Where its notes come from is a route of the song, not part of the sound.
  const keys = spec.dials
    .map(dial => dial.key)
    .filter(key => !(spec.kind === 'modulator' && spec.midi && ['noteSource', 'manual'].includes(key)))
  const initial = own(deviceDefaults(spec), keys)
  return settingsOf(
    entries.get(rackKey(id))!,
    () => ({ ...initial, ...own(read()?.patch ?? {}, keys) }),
    patch => {
      const slot = read() ?? fresh(id)
      const change = { patch: { ...slot.patch, ...own(patch, keys) } }
      if (uid) project.editCopy(uid, copy => ('module' in copy ? { ...copy, ...change } : copy))
      else editSlot(project, id, change)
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
/** The Grains presets of WaterfallSim cut up its live waterfall. A song has one
 * only while Falls plays in it. Without it they cut up the recorded water that
 * Default plays. That is louder. Half the level puts all four within 4.5 dB of
 * Default, both by loudness (BS.1770) and by peak, over 24 s at 120 BPM. */
const recordedWater = (patch: DevicePatch): Pick<FactoryProgram, 'alone'> =>
  patch.audioGrainLive === undefined
    ? {}
    : { alone: { ...patch, audioGrainLive: 0, audioGrains: Math.round(Number(patch.audioGrains) / 2) } }
const liveWater = (project: MusicProject) =>
  project.channel(fallsStrip.id) > 0 && sourceOn(project.settings, fallsStrip)
// The programs of the sensor also shape how fast it follows a sound.
const follower = ['chainAttack', 'chainHold', 'chainRelease', 'chainDepth', 'chainAdsr']
function studioSettings(project: MusicProject, id: InstrumentId): DeviceSettings {
  const { keys: all }: InstrumentSpec = instruments[id]
  const keys = [...all, ...(id === 'sensor' ? follower : [])].filter(key => !clocks.has(key))
  const strip = stripOf(id)
  const levels: readonly string[] = strip?.sources ?? []
  const sets = (patch: DevicePatch) => levels.some(key => Object.hasOwn(patch, key))
  const settings = settingsOf<DevicePatch>(
    { key: id === 'wf33' ? wf33.key : studioKey(id) },
    () => kept(project.settings, keys),
    // Studio's own reader checks every value.
    patch => project.tune(kept(patch, keys) as Partial<Settings>),
    () =>
      kept(
        songStart,
        keys.filter(key => !levels.includes(key)),
      ),
    () => [
      ...modulationPrograms(id),
      ...banksFor(id).flatMap(bank =>
        asList(bank.recipes).map(recipe => {
          const patch = kept(prepareRecipe(recipe, bank.base, preservedKeys(bank)).patch, keys)
          return { name: recipe.name, patch, ...recordedWater(patch) }
        }),
      ),
    ],
  )
  settings.fed = () => liveWater(project)
  // Most devices keep their level through every preset, and so it stays yours.
  settings.levels = patch =>
    strip && !sets(patch) && settings.factory.some(row => sets(row.patch)) ? cameIn(project, strip) : {}
  return settings
}

export const modulatorTitle = (id: StudioModulator) =>
  id === 'envelopes' ? envelopeTitle : instruments[id].title

/** Envelope Factory keeps its settings in the score, and not among Studio's dials. */
const envelopeSettings = ({ sequence }: MusicProject) =>
  settingsOf<DevicePatch>(
    { key: studioKey('envelopes') },
    () => ({ ...sequence.envelopes }),
    // A preset of one of the two halves leaves the other as it is.
    patch => sequence.setEnvelopes(readRack({ ...sequence.envelopes, ...patch })),
    () => ({ ...freshRack }),
    () => envelopePrograms.map(({ name, patch }) => ({ name, patch: { ...patch } })),
  )

/** A window has a preset bank and a power switch, with no channel or chain.
 * Its key names the bank that its own presets are saved in. */
export function studioApp(project: MusicProject, id: StudioModulator) {
  const key = studioKey(id)
  return {
    uid: key,
    entry: { key, title: modulatorTitle(id) },
    project,
    settings: id === 'envelopes' ? envelopeSettings(project) : studioSettings(project, id),
    get bypassed() {
      return project.bypassedApps.includes(id)
    },
    setBypassed(off: boolean) {
      const rest = project.bypassedApps.filter(app => app !== id)
      project.bypassedApps = off ? [...rest, id] : rest
    },
  }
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

/** The tracks whose steps play on this channel. The first one is the source
 * that its editors open, so a new PX or generator goes there as well. A script
 * can make a track play its steps on another channel. */
function lanes({ sequence }: MusicProject, channel: number) {
  const main = sequence.sourceOn(channel)
  return channelNumbers
    .filter(track => sequence.primary(track) === channel)
    .sort((a, b) => Number(b === main) - Number(a === main))
}
function sourcesOn(project: MusicProject, channel: number) {
  if (!project.tracks.midi.includes(channel)) return []
  return lanes(project, channel).map(lane => ({ lane, stages: project.sequence.sourceStages(lane) }))
}
export function sourceDevice(project: MusicProject, lane: number, generator: boolean | string = false) {
  const channel = project.sequence.primary(lane)
  const source = sourcesOn(project, channel).find(shown => shown.lane === lane)
  const stage = source?.stages.find(({ id }) =>
    typeof generator === 'string' ? id === generator : generator ? id !== 'px' : id === 'px',
  )
  const entry = stage && (stage.id === 'px' ? px : entries.get(generatorKey(stage.id)))
  return entry && { channel, key: entry.key, uid: uidOf(channel, entry, lane) }
}
function sourceRow(project: MusicProject, channel: number, lane: number, stage: GeneratorStage): TrackDevice {
  const { sequence } = project
  const { id } = stage
  if (id === 'roll') return rollRow(project, channel, lane, stage)
  const entry = id === 'px' ? px : entries.get(generatorKey(id))!
  const edit = (change: (items: GeneratorStage[]) => GeneratorStage[]) => {
    const stages = change(sequence.sourceStages(lane))
    const { patches } = sequence.generator(lane)
    // An empty list means that the steps of a removed PX are parked. Without any,
    // the track is as empty as a new one, and its first step brings PX.
    sequence.setGenerator(lane, {
      active: null,
      patches,
      ...((stages.length || sequence.usesPx(lane)) && { stages }),
    })
  }
  return row(
    channel,
    entry,
    {
      bypassed: !!stage.bypass,
      // Steps that do not fit beside the Bar values of the other tracks stay off.
      canBypass: id !== 'px' || !stage.bypass || sequence.canEnablePx(lane),
      settings: id === 'px' ? pxSettings(project, lane) : generatorSettings(project, lane, id),
      setBypassed: off =>
        edit(items => items.map(item => (item.id === id ? { ...item, bypass: off } : item))),
      // Keep cells, automation and dial values available when the device is put back.
      remove: () => edit(items => items.filter(item => item.id !== id)),
    },
    lane,
  )
}

export const rollTitle = (channel: number, lane: number) =>
  roll.title + (channel === lane ? '' : ' · Lane ' + String(lane).padStart(2, '0'))

function rollRow(
  { sequence }: MusicProject,
  channel: number,
  lane: number,
  stage?: GeneratorStage,
): TrackDevice {
  const entry = lane === channel ? roll : { ...roll, title: rollTitle(channel, lane) }
  const remove = () => sequence.setNotes(lane, undefined)
  // Old saved takes replace the pattern and have no independent position or switch.
  if (!stage) return row(channel, entry, { ...alwaysOn(entry), remove }, lane)
  return row(
    channel,
    entry,
    {
      bypassed: !!stage.bypass,
      setBypassed(bypass) {
        const current = sequence.rollStage(lane)
        if (current) sequence.setRollStage(lane, { ...current, bypass })
      },
      remove,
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
        racksInUse.get(project.tracks)?.delete(lane)
        sequence.setEffects(lane, defaultMidiEffects())
      },
    },
    lane,
  )
  return [rack]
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
    const device = chainDevice(id)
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
const isProcessor = (id: string) => chainDevice(id)?.kind === 'effect'
/** The effects of a chain that have a sound to work on. Each one hears the
 * instruments ahead of it, and WF-33 joins before the first. */
function working(order: readonly string[], joined: boolean) {
  let sound = joined
  return order.filter(id => {
    if (isProcessor(id)) return sound
    sound ||= !!chainDevice(id)?.render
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
  if (effect >= 0 && !isProcessor(id) && chainDevice(id)?.render)
    reorder(project, channel, order.toSpliced(effect, 0, id))
}

function chainLayout(project: MusicProject, channel: number) {
  const { sequence } = project
  const chain = sequence.chainLayout(channel)
  const sources = sourcesOn(project, channel)
  const rows = sources.flatMap(({ lane, stages }) => {
    const editor = sequence.rollStage(lane)
    if (editor) stages.push(editor)
    return stages.map(stage => ({ lane, stage, key: sourceKey(lane, stage.id) }))
  })

  const byKey = new Map(rows.map(row => [row.key, row]))
  const order = sequence.noteOrder(channel, signalOrder(chain.order), rows)
  const arranged = (id: string, to: number) => {
    const next = moved(order, id, to)
    const joined = project.receiver.channel === channel
    const works = working(next, joined)
    const needed = [...working(order, joined), ...(isProcessor(id) ? [id] : [])]
    return needed.every(effect => works.includes(effect)) ? next : undefined
  }
  const save = (next: string[]) =>
    project.batch(() => {
      const native = next.filter(id => !byKey.has(id))
      const changed = rows.some(({ key }) => next.indexOf(key) !== order.indexOf(key))
      const placed = new Map<number, GeneratorStage[]>()
      let after = 0
      next.forEach((key, rank) => {
        const source = byKey.get(key)
        if (source) {
          const { lane, stage } = source
          if (stage.id === 'roll') {
            if (changed && (stage.after !== after || stage.rank !== rank))
              sequence.setRollStage(lane, { ...stage, after, rank })
            return
          }
          const list = placed.get(lane) ?? []
          list.push({ ...stage, after, rank })
          placed.set(lane, list)
        } else if (processesMidi(key)) after++
      })
      if (changed) {
        for (const [lane, stages] of placed)
          sequence.setGenerator(lane, { active: null, patches: sequence.generator(lane).patches, stages })
      }
      reorder(project, channel, native)
    })
  return { chain, order, byKey, arranged, save }
}
function chainRows(project: MusicProject, channel: number): TrackDevice[] {
  const { sequence } = project
  const { chain, order, byKey, arranged } = chainLayout(project, channel)
  // Only a guitar power switch lives in the patch. Leave the rest of the
  // song's dial values in place when reading the device list.
  let detailed: ReturnType<typeof sequence.chain> | undefined
  return order.map((id, index) => {
    const movement = {
      index,
      canMoveTo: (to: number) => {
        const next = to === index || !order[to] ? undefined : arranged(id, to)
        return !!next && signalOrder(next)[to] === id
      },
      moveTo: (to: number) => {
        // The rack can change between pointer down and drop.
        const current = chainLayout(project, channel)
        if (!current.order.includes(id) || !Number.isInteger(to) || to < 0 || to >= current.order.length)
          throw RangeError('No such place')
        const next = current.arranged(id, to)
        if (!next) throw RangeError('An effect only works behind an instrument.')
        current.save(signalOrder(next))
      },
    }
    const source = byKey.get(id)
    if (source) return { ...sourceRow(project, channel, source.lane, source.stage), ...movement }
    // Each guitar device has a switch of its own too. A program or a script may use it.
    const model = chainModel(id)
    const power = guitarPower(model)
    if (power) detailed ??= sequence.chain(channel)
    const off = !!power && (detailed?.patches?.[id]?.[power] ?? 0) >= 0.5
    return {
      ...row(channel, entries.get(chainKey(model))!, {
        bypassed: off || chain.bypassed.includes(id),
        ...movement,
        settings: chainSettings(project, channel, id),
        setBypassed: bypass =>
          project.batch(() => {
            sequence.editChain(channel, { bypass: id, off: bypass })
            if (off && !bypass) sequence.editChain(channel, { configure: id, patch: { [power]: 0 } })
          }),
        remove() {
          sequence.editChain(channel, { remove: id })
        },
      }),
      uid: channel + ':' + chainKey(id),
      chainId: id,
    }
  })
}

const programOf = ({ sequence }: MusicProject, channel: number) => sequence.channel(channel, false).program
const wf33Sound = (project: MusicProject) => {
  const { followsProgram, channel, authoredSound } = project.receiver
  return followsProgram ? programOf(project, channel) : authoredSound
}

/** WF-33 keeps its sound and the track keeps its program. Programs 1–3 are
 * the exception: they pick the sound. Every channel starts at program 0, so
 * that one names the sound that arrives, until WF-33 leaves. */
function placeWf33(project: MusicProject, channel: number, sound = wf33Sound(project)) {
  takeWf33(project)
  project.receive('Wf33', channel)
  const program = programOf(project, channel)
  const { followsProgram } = project.receiver
  project.wf33Program = followsProgram ? { channel, track: project.trackId(channel), program } : undefined
  if (wf33Sound(project) !== sound && (!program || !followsProgram)) project.tune({ audioWf33Sound: sound })
}
function takeWf33(project: MusicProject) {
  const { channel, authoredSound } = project.receiver
  const before = project.wf33Program
  project.wf33Program = undefined
  project.receive('Wf33', 0)
  // Only WF-33 writes the same number here and in its own settings.
  if (
    !channel ||
    before?.channel !== channel ||
    before.track !== project.trackId(channel) ||
    programOf(project, channel) !== authoredSound
  )
    return
  if (before.program !== authoredSound) project.sequence.setChannel(channel, { program: before.program })
}

function wf33Row(project: MusicProject, channel: number): TrackDevice {
  return row(channel, wf33, {
    ...alwaysOn(wf33),
    settings: studioSettings(project, 'wf33'),
    remove: () => project.batch(() => takeWf33(project)),
  })
}

/** Switching one off keeps its channel, so it is still on the track. */
function rackRow(project: MusicProject, channel: number, id: string): TrackDevice {
  const slot = project.constellation[id]!
  return row(channel, entries.get(rackKey(id))!, {
    bypassed: !slot.on,
    settings: rackSettings(project, id),
    setBypassed: off => editSlot(project, id, { on: !off }),
    remove: () => detachConstellation(project, id),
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
  return row(track, entry, {
    id,
    programKey: 'placed#' + id,
    index,
    moveGroup: entry.kind,
    bypassed: !project.constellation[model]?.on,
    settings: rackSettings(project, model),
    setBypassed: off => editSlot(project, model, { on: !off }),
    canMoveTo: to => to !== index && peers[to] !== undefined,
    moveTo: to => project.placements.move(placement, to),
    remove: () => project.batch(() => detachPlaced(project, placement)),
  })
}

function studioRow(project: MusicProject, channel: number, id: InstrumentId): TrackDevice {
  const entry = entries.get(studioKey(id))!
  const strip = stripOf(id)!
  return row(channel, entry, {
    ...alwaysOn(entry),
    settings: studioSettings(project, id),
    remove: () => detachStudio(project, strip.id),
  })
}

// ── An audio strip ──────────────────────────────────────────────────────

/** Master, the strips of the audio tracks and those of the returns. */
export const stripThere = (project: MusicProject, bus: TrackId) => project.hasStrip(bus)
const stripUid = (bus: TrackId, effect: RackEffect) => stripKey(bus + ':' + effect)

/** The other tracks whose sound passes through this strip, straight or by way
 * of another one. */
function sharing(project: MusicProject, channel: number, bus: Bus) {
  const reaches = (n: number) => {
    const to = project.destination(n)
    return !!to && project.reaches(to, bus)
  }
  return project.tracks.midi.filter(n => n !== channel && reaches(n))
}

function stripRows(project: MusicProject, bus: TrackId, channel = 0, shared: readonly number[] = []) {
  const order = stripOrder(project, bus)
  const rows = order.map((effect, index): TrackDevice => {
    const placement = {
      channel,
      bus,
      index,
      ...(shared.length ? { shared } : {}),
      canMoveTo: (to: number) => to !== index && order[to] !== undefined,
      moveTo: (to: number) => moveEffect(project, bus, effect, to),
      remove: () => takeEffect(project, bus, effect),
    }
    const uid = typeof effect === 'string' ? stripUid(bus, effect) : effect.key
    const copy = project.copies[uid]
    if (typeof effect !== 'string' && (!copy || 'module' in copy)) {
      const id = copy?.module ?? insertId(effect)
      return {
        ...placement,
        uid,
        entry: entries.get(rackKey(id))!,
        bypassed: !(copy ?? project.constellation[id]!).on,
        settings: rackSettings(project, id, copy ? uid : undefined),
        setBypassed: off =>
          copy ? project.editCopy(uid, slot => ({ ...slot, on: !off })) : editSlot(project, id, { on: !off }),
      }
    }
    const name = typeof effect === 'string' ? effect : (copy as NativeCopy).effect
    if (name === 'Avenue') return { ...avenueRow(project, bus, channel, shared, uid), ...placement }
    const entry = entries.get(stripKey(name))!
    const read = (): Settings => {
      const current = project.copies[uid] ?? copy
      return current && 'effect' in current ? copyFrame(project.settings, current) : project.settings
    }
    const write = (patch: Partial<Settings>) => {
      if (copy) project.editCopy(uid, slot => ('effect' in slot ? tuneCopy(slot, patch) : slot))
      else project.tune(patch)
    }
    return {
      uid,
      entry,
      ...placement,
      bypassed: effectOff(read(), bus, name),
      settings: settingsOf<DevicePatch>(
        entry,
        () => readEffect(read(), bus, name),
        patch => write(writeEffect(read(), bus, name, patch)),
        () => freshEffect(name, bus),
        () => effectPrograms(name),
        bus,
      ),
      setBypassed: off => write(switchEffect(read(), bus, name, off)),
    }
  })
  if (project.settings.avenue?.[bus]) rows.push(avenueRow(project, bus, channel, shared))
  return rows
}

function identified(project: MusicProject, device: TrackDevice): TrackDevice {
  if (device.id !== undefined) return { ...device, project }
  const { entry, uid, bus, channel } = device
  const address = entry.scope === 'song' ? entry.key : project.trackId(bus ?? channel) + '/' + uid
  return { ...device, project, programKey: address, id: project.placements.sessionId(address) }
}

/** The effects on an audio strip, a return or the Master, in playing order.
 * These are the same devices, with the same uids, as on the tracks that play
 * into the strip. The song keeps one rack per strip. */
export function stripDevices(project: MusicProject, bus: TrackId): readonly TrackDevice[] {
  return stripThere(project, bus) ? stripRows(project, bus).map(d => identified(project, d)) : []
}

/** The devices on a track, in the order the signal takes.
 * 1. Note sources and processors in the order shown.
 * 2. WF-33 joins ahead of the first audio effect,
 *    because every effect in the chain works on its sound too.
 * 3. Constellation and Studio sounds. They hear the notes as they leave the
 *    chain. Their own sound skips its effects and goes straight to Audio To.
 * 4. The effects of the audio strip this track plays into. They work on
 *    everything above, and on the other tracks in `shared`.
 * 5. Modulators that watch the notes and add no sound.
 * An instrument stays an instrument here while it is bypassed.
 * A saved lane rack follows the steps it processes. */
export function trackDevices(
  project: MusicProject,
  channel: number,
  includeOutput = true,
): readonly TrackDevice[] {
  if (!project.tracks.midi.includes(channel)) return []
  // MIDI-only views need neither the output editors nor the sharing graph.
  const strip = includeOutput && project.destination(channel)
  const chain = chainRows(project, channel)
  const inputs: TrackDevice[] = []
  for (const lane of lanes(project, channel)) {
    const rack = noteRackRows(project, channel, lane)
    const replacement = project.sequence.hasRoll(lane) && !project.sequence.overlays(lane)
    if (!replacement && !rack.length) continue
    const state = project.sequence.generator(lane)
    const owner = state.active ? entries.get(generatorKey(state.active))! : px
    const at = chain.findIndex(d => d.uid === uidOf(channel, owner, lane))
    // Only an old replacement take is fixed beside the source it covers.
    if (replacement) rack.unshift(rollRow(project, channel, lane))
    if (at < 0) inputs.push(...rack)
    else chain.splice(at + 1, 0, ...rack)
  }
  chain.unshift(...inputs)
  const effect = chain.findIndex(({ entry }) => entry.kind === 'effect')
  const joined = project.receiver.channel === channel ? [wf33Row(project, channel)] : []
  const rack = constellationOn(project, channel).map(id => rackRow(project, channel, id))
  const placed = (kind: 'instrument' | 'modulator') =>
    project.placements.on(channel, kind).map((d, i, peers) => placedRow(project, d, i, peers))
  const studio = studioIds.flatMap(id => {
    const own = stripOf(id)
    return own && project.channel(own.id) === channel ? [studioRow(project, channel, id)] : []
  })
  return [
    ...chain.toSpliced(effect < 0 ? chain.length : effect, 0, ...joined),
    ...rack.filter(({ entry }) => entry.kind === 'instrument'),
    ...placed('instrument'),
    ...studio,
    ...(strip ? stripRows(project, strip, channel, sharing(project, channel, strip)) : []),
    ...rack.filter(({ entry }) => entry.kind === 'modulator'),
    ...placed('modulator'),
  ].map(d => identified(project, d))
}

/** The FX badge counts bypassed effects too. Reading it for every strip
 * should not construct device editors or trace every other track's output. */
export function effectCount(project: MusicProject, channel: number) {
  if (!project.tracks.midi.includes(channel)) return 0
  const count = project.sequence.chainLayout(channel).order.filter(isProcessor).length
  const bus = project.destination(channel)
  return bus ? count + stripOrder(project, bus).length + Number(!!project.settings.avenue?.[bus]) : count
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
  if (audio.length >= audioTrackLimit) return project.cleanOutput(channel) ?? { to: 'new', shared: true }
  const own = mixerBuses[channel - 1]!.id
  if (!audio.includes(own)) return { to: own, shared: false }
  if (project.independentOutput(own)) return { to: 'new', shared: false }
  // A strip can outlive a deleted MIDI track. Reuse only a clean one,
  // or the single, exact EQ circuit the player explicitly asked for.
  const inserts = stripOrder(project, own)
  const same = circuit && inserts.length === 1 && inserts[0] === 'EQ+' && !otherCircuit(project, own, circuit)
  const used = project.audioInputSources().get(own)?.length || midi.some(n => project.audioTo(n) === own)
  const free =
    !used &&
    busAudible(project.settings, own, false) &&
    !project.settings.avenue?.[own] &&
    (same || project.canMatchOutput(own))
  return { to: free ? own : 'new', shared: false }
}
/** The mix itself stays as it is. */
function giveOutput(project: MusicProject, channel: number, { to }: ReturnType<typeof findOutput>) {
  if (project.destination(channel)) return
  project.connectDeviceOutput(channel, to)
}

/** A Studio sound that nobody turned up yet would play notes in silence. Bring
 * it in as its own power switch does. A level that was set, or that a
 * modulator moves, stays. */
function wake(project: MusicProject, strip: Strip) {
  const { settings } = project
  const moving = !switchedVoice(strip.sources[0]) && strip.sources.some(key => !silent(settings, key))
  const on = moving || sourceOn(settings, strip)
  // A device that comes back keeps the level it has, and its first one for Default.
  if (on && project.arrivals[strip.id]) return
  if (!on) project.tune(sourcePower(settings, strip, true, project))
  const levels = kept(project.settings, strip.sources) as Partial<Settings>
  project.arrivals = { ...project.arrivals, [strip.id]: levels }
}
/** The level a Studio sound came in with. One that no device brought in gets
 * the level it would have alone in a song. */
function cameIn(project: MusicProject, strip: Strip): DevicePatch {
  const known = project.arrivals[strip.id]
  if (known) return known
  const off = Object.fromEntries(strip.sources.map(key => [key, 0]))
  return { ...off, ...kept(sourcePower({ ...songStart, ...off }, strip, true, {}), strip.sources) }
}

/** The track that writes the notes of this channel. */
function writer(project: MusicProject, channel: number) {
  const lane = project.sequence.sourceOn(channel)
  if (lane) return lane
  const { sequence } = project
  const to = sequence.channelLabel(sequence.track(channel).channel)
  throw RangeError(`The steps of this track play on ${to}. Add it there.`)
}

/** A source appended to a shared strip belongs behind its existing rolls. */
function appendSource(project: MusicProject, channel: number, stage: GeneratorStage) {
  const { sequence } = project
  if (sequence.firstRollRank(channel) === undefined) return stage
  const current = writer(project, channel)
  // Appending a ranked row makes the projected order significant even
  // after the roll is removed. Save it on the other lanes in the same edit.
  for (const { lane, stages } of sourcesOn(project, channel)) {
    const state = sequence.generator(lane)
    if (lane !== current && (state.active || state.stages?.some(item => item.rank === undefined)))
      sequence.setGenerator(lane, { active: null, patches: state.patches, stages })
    const roll = sequence.rollStage(lane)
    if (roll && sequence.routing(lane).take?.position?.rank === undefined) sequence.setRollStage(lane, roll)
  }
  return { ...stage, ...sequence.nextSourcePosition(channel) }
}

function install(project: MusicProject, channel: number, entry: CatalogEntry) {
  const { sequence } = project
  const id = idOf(entry)
  if (entry === px) {
    const lane = writer(project, channel)
    // Keep the saved grid when a track with an existing PX score is reinstalled.
    if (!sequence.lite(lane) && !sequence.usesPx(lane) && !sequence.trackDelay(lane))
      sequence.setLite(lane, {})
    const state = sequence.generator(lane)
    const after = sequence.chainLayout(channel).order.filter(processesMidi).length
    // First on its track, PX needs no stored position.
    if (!state.stages && !state.active && !after && sequence.firstRollRank(channel) === undefined) {
      sequence.setGenerator(lane, { ...state, px: true })
      return
    }
    const stages = sequence.sourceStages(lane)
    const present = stages.find(stage => stage.id === 'px')
    if (present) present.bypass = false
    else stages.push(appendSource(project, channel, { id: 'px', after }))
    sequence.setGenerator(lane, { active: null, patches: state.patches, stages })
  } else if (entry === roll) {
    sequence.installRoll(writer(project, channel))
  } else if (entry === wf33) placeWf33(project, channel)
  else if (entry.key === chainKey(id)) addToChain(project, channel, id)
  else if (entry.key === generatorKey(id)) {
    const lane = writer(project, channel)
    const state = sequence.generator(lane)
    const stages = sequence.sourceStages(lane)
    const after = sequence.chain(channel).order.filter(processesMidi).length
    const patch = state.patches[id] ?? deviceDefaults(generators[id]!)
    const written = sequence.usesPx(lane)
    const incoming =
      !!sequence.routeSummary(lane).feed ||
      sequence.hasRoll(lane) ||
      sequence.firstRollRank(channel) !== undefined ||
      sequence.score(channel).notes.length > 0
    if (!state.stages && !state.active && !state.px && !written && !incoming && !after) {
      sequence.setGenerator(lane, { ...state, active: id, patches: { ...state.patches, [id]: patch } })
      return
    }
    // Key and step followers listen by default. Independent phrases layer
    // with whatever reaches them. Preserve a returning device's dial settings.
    if (incoming && !state.patches[id] && Object.hasOwn(patch, 'stepSource')) patch.stepSource = 1
    stages.push(appendSource(project, channel, { id, after, layer: !patch.stepSource }))
    sequence.setGenerator(lane, { active: null, stages, patches: { ...state.patches, [id]: patch } })
  } else if (entry.key === rackKey(id)) {
    if (ownerRole(id)) {
      project.placements.place(entry.key, channel, () => editSlot(project, id, { on: true }))
      return
    }
    if (entry.kind === 'modulator') project.routeTrigger(id, channel)
    editSlot(project, id, { on: true, channel })
  } else {
    const strip = stripOf(id as InstrumentId)!
    project.receive(strip.id, channel)
    wake(project, strip)
  }
}

/** Prefer a spare strip whose original EQ+ already has the requested circuit. */
const otherCircuit = ({ settings }: MusicProject, bus: TrackId, circuit?: string) =>
  !!circuit && rackOrder(settings, bus).includes('EQ+') && readEffect(settings, bus, 'EQ+').model !== circuit

/** `EQ+:classic` is the effect EQ+ with the circuit `classic` in it. */
function installEffect(project: MusicProject, bus: TrackId, entry: CatalogEntry) {
  const index = stripOrder(project, bus).length
  const placeCopy = (copy: NativeCopy) => {
    let uid = ''
    project.batch(() => {
      pin()
      uid = project.addCopy(copy)
    })
    return uid
  }
  // Count hosted positions against an explicit native order even on legacy strips.
  const pin = () => {
    const s = project.settings
    if (!s.effectChains?.[bus]) project.tune(arrangeRack(s, bus, rackOrder(s, bus)), { keepClock: true })
  }
  if (entry === avenue)
    return project.settings.avenue?.[bus]
      ? placeCopy(newNative(bus, index, 'Avenue'))
      : addAvenue(project, bus)
  if (entry.key.startsWith('constellation:')) {
    const id = idOf(entry)
    const send = project.returns.some(letter => project.returnChannel(letter) === bus)
    const slot = { ...fresh(id), ...(send && { level: 100 }), on: true, strip: bus, index }
    let uid = entry.key
    project.batch(() => {
      pin()
      if (project.constellation[id]) uid = project.addCopy({ module: id, ...slot })
      else project.setConstellation({ ...project.constellation, [id]: slot })
    })
    return uid
  }
  const [effect, model] = idOf(entry).split(':') as [RackEffect, string?]
  const patch = addEffect(project.settings, bus, effect, model)
  if (!patch) return placeCopy(newNative(bus, index, effect, model))
  project.tune(patch)
  return stripUid(bus, effect)
}
/** Put an effect on an audio strip, a return or the Master and return its uid. */
export function addStripDevice(project: MusicProject, bus: TrackId, key: string): string {
  if (!stripThere(project, bus)) throw RangeError('No such audio strip')
  const entry = entries.get(key)
  if (!entry) throw RangeError('Unknown device')
  if (!stripEntry(entry)) throw RangeError(entry.title + ' goes on a MIDI track, not on an audio strip')
  return installEffect(project, bus, entry)
}

// A second track can send the same device here without occupying the
// local writer. A parked PX can be added again to wake up its steps.
export function presentOnTrack(project: MusicProject, channel: number) {
  const writer = project.sequence.sourceOn(channel)
  const present = new Set<string>()
  for (const { entry, bypassed, uid } of trackDevices(project, channel)) {
    if (entry === px && bypassed) continue
    if (entry === px || entry.key === roll.key || entry.key.startsWith('generator:')) {
      if (!writer || uid !== uidOf(channel, entry, writer)) continue
    }
    if (entry.kind !== 'effect' && !entry.key.startsWith('chain:')) present.add(entry.key)
  }
  return present
}

/** Check the same routing limits as addDevice once for a whole menu. A
 * processor can be installed before a track has any notes or sound. */
export function trackChoices(project: MusicProject, channel: number) {
  const lane = project.sequence.sourceOn(channel)
  // Below the limit a new strip is always possible. At capacity findOutput
  // must reuse a strip, regardless of the circuit that was requested.
  const output =
    !project.destination(channel) && project.tracks.audio.length >= audioTrackLimit
      ? findOutput(project, channel)
      : undefined
  return (entry: CatalogEntry) => {
    if (entry === px) return !!lane && project.sequence.canEnablePx(lane)
    if (entry === roll || entry.key === generatorKey(idOf(entry))) return !!lane
    if (!output || !stripEntry(entry)) return true
    return (
      !output.shared && (output.to === 'new' || !otherCircuit(project, output.to, idOf(entry).split(':')[1]))
    )
  }
}

/** Put a device on a track and return its uid. One that plays once per song
 * moves here from the track it was on. An instrument is heard right away. An
 * effect from the mixer goes on the audio strip that the track plays into. */
export function addDevice(project: MusicProject, channel: number, key: string): string {
  if (!project.tracks.midi.includes(channel)) throw RangeError('No such MIDI track')
  const entry = entries.get(key)
  if (!entry) throw RangeError('Unknown device')
  if (stripEntry(entry)) {
    // Try it first. A refused effect must not leave a new route behind.
    const strip = project.destination(channel)
    if (strip) return installEffect(project, strip, entry)
    const [effect, circuit] = idOf(entry).split(':') as [RackEffect, string?]
    const output = findOutput(project, channel, circuit)
    // Nobody asked to change the sound of another track.
    if (
      output.to === 'new' &&
      output.shared &&
      circuit &&
      project.tracks.audio.every(bus => otherCircuit(project, bus, circuit))
    )
      throw RangeError('EQ+ is already on every audio strip. Switch its circuit there.')
    if (output.shared)
      throw RangeError(`${project.tracks.audio.length}/${audioTrackLimit} audio tracks are in use`)
    if (output.to !== 'new' && otherCircuit(project, output.to, circuit))
      throw RangeError('EQ+ is already on ' + project.audioLabel(output.to) + '. Switch its circuit there.')
    let uid = ''
    project.batch(() => {
      giveOutput(project, channel, output)
      const bus = project.destination(channel)!
      // An unused strip can still hold this effect from before.
      const there = stripRows(project, bus).find(
        row => row.entry.key === entry.key || row.entry.key === stripKey(effect),
      )
      uid = there?.uid ?? installEffect(project, bus, entry)
    })
    return uid
  }
  const makesNotes = entry === px || entry === roll || entry.key === generatorKey(idOf(entry))
  const uid = uidOf(channel, entry, makesNotes ? writer(project, channel) : channel)
  const present = trackDevices(project, channel).find(device => device.uid === uid)
  if (present && key.startsWith('chain:')) {
    const id = project.nextChainId(channel, idOf(entry))
    project.batch(() => addToChain(project, channel, id))
    return channel + ':' + chainKey(id)
  }
  // Adding steps that a generator had replaced brings them back.
  if (present && !(entry === px && present.bypassed))
    throw RangeError(entry.title + ' is already on this track')
  const output = findOutput(project, channel)
  project.batch(() => {
    install(project, channel, entry)
    if (entry.kind === 'instrument') project.connectFirstOutput(channel, output.to)
  })
  return uid
}
