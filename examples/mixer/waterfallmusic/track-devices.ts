import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { Device, Patch } from '@waterfallmusic/sdk/devices/types'
import { tagged } from '@waterfallmusic/sdk/device-tags'
import { defaultsFor, deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { isBasic, midiDevices, type BasicDevice } from '@waterfallmusic/sdk/midi-effects'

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
  readonly kind: DeviceKind
  /** Second level of the tree, inside its kind. */
  readonly folder: string
  readonly tags: readonly string[]
  /** `song`: one copy for the whole song. Adding it to a track moves it there. */
  readonly scope: 'track' | 'song'
}

export interface Program {
  readonly id: string
  readonly name: string
  /** Factory programs are locked. User programs can be renamed and deleted. */
  readonly bank: 'Factory' | 'User'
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

/** The numbers a preset stores. Writing merges into the current settings. */
export interface DeviceSettings {
  read(): Patch
  write(patch: Patch): void
  readonly factory: readonly { readonly name: string; readonly patch: Patch }[]
}

/** One device on a track. The chain, its titlebar and a window all read this. */
export interface TrackDevice {
  /** Stable while the device stays on this track. */
  readonly uid: string
  readonly entry: CatalogEntry
  readonly channel: number
  readonly bypassed: boolean
  /** Position among the devices that can move. Undefined when its place is fixed. */
  readonly index?: number
  /** Absent when there is nothing to store in a preset. */
  readonly settings?: DeviceSettings
  setBypassed(off: boolean): void
  moveTo?(index: number): void
  remove(): void
}

const folders: Record<Device['kind'], string> = {
  generator: 'Pattern makers',
  transform: 'Note tools',
  monitor: 'Monitors',
  instrument: 'Instruments',
  effect: 'Audio effects',
}
// Some devices named generators also make the sound. On a track they are instruments.
const kindOf = (d: Device): DeviceKind => (d.kind === 'effect' ? 'effect' : d.render ? 'instrument' : 'midi')

const chainKey = (id: string) => 'chain:' + id
const chainEntries: readonly CatalogEntry[] = [
  ...(Object.keys(midiDevices) as BasicDevice[]).map(id => ({
    key: chainKey(id),
    title: midiDevices[id].name,
    help: '',
    kind: 'midi' as const,
    folder: folders.transform,
    tags: [],
    scope: 'track' as const,
  })),
  ...[...deviceBank.values()].map(d => ({
    key: chainKey(d.id),
    title: d.title,
    help: d.help,
    kind: kindOf(d),
    folder: kindOf(d) === 'instrument' && d.kind === 'generator' ? 'Self-playing' : folders[d.kind],
    tags: [],
    scope: 'track' as const,
  })),
]
const entries = new Map(tagged(chainEntries).map(entry => [entry.key, entry]))

/** Every device that can go on a track, in picker order. */
export function catalog(): readonly CatalogEntry[] {
  return [...entries.values()]
}

function chainSettings(project: MusicProject, channel: number, id: string): DeviceSettings {
  const { sequence } = project
  if (isBasic(id)) {
    const { fields } = midiDevices[id]
    return {
      read: () => {
        const { values } = sequence.chain(channel)
        return Object.fromEntries(fields.map(key => [key, values[key]]))
      },
      write: patch => sequence.editChain(channel, { set: patch }),
      factory: [],
    }
  }
  const device = deviceBank.get(id)!
  return {
    read: () => ({ ...defaultsFor(device), ...sequence.chain(channel).patches?.[id] }),
    write: patch => sequence.editChain(channel, { configure: id, patch }),
    factory: device.presets,
  }
}

/** The devices on a track, in the order the signal passes them. */
export function trackDevices(project: MusicProject, channel: number): readonly TrackDevice[] {
  const { sequence } = project
  const chain = sequence.chain(channel)
  return chain.order.map((id, index) => ({
    uid: channel + ':' + chainKey(id),
    entry: entries.get(chainKey(id))!,
    channel,
    bypassed: chain.bypassed.includes(id),
    index,
    settings: chainSettings(project, channel, id),
    setBypassed: off => sequence.editChain(channel, { bypass: id, off }),
    moveTo: to => sequence.editChain(channel, { move: id, to }),
    remove: () => sequence.editChain(channel, { remove: id }),
  }))
}

/** Put a device on a track and return its uid. */
export function addDevice(project: MusicProject, channel: number, key: string): string {
  if (!project.tracks.midi.includes(channel)) throw RangeError('No such MIDI track')
  const entry = entries.get(key)
  if (!entry) throw RangeError('Unknown device')
  const id = key.slice('chain:'.length)
  if (!isBasic(id) && !deviceBank.has(id)) throw RangeError('Unknown device')
  project.sequence.editChain(channel, { add: id })
  return channel + ':' + key
}
