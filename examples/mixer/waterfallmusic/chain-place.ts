import { isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import * as model from '@waterfallmusic/sdk/track-devices'
import type { CatalogEntry, TrackDevice } from '@waterfallmusic/sdk/track-devices'

/** What a chain belongs to: a MIDI track by number, or an audio strip, a
 * return or the Master by its bus. */
export type ChainPlace = number | TrackId

export function placeExists(project: MusicProject, place: ChainPlace) {
  if (typeof place === 'number') return project.tracks.midi.includes(place)
  return place === 'Master' || isReturn(place) || project.tracks.audio.includes(place)
}

export function placeLabel(project: MusicProject, place: ChainPlace) {
  if (typeof place === 'number') return project.sequence.channelLabel(place)
  return place === 'Master' || isReturn(place) ? trackName(place) : project.audioLabel(place)
}

// The model of every device joins `track-devices` later. Then import the names
// from it and delete these two types and the four functions that only cast.
type Strips = { stripDevices?: (project: MusicProject, bus: TrackId) => readonly TrackDevice[] }
type Later = TrackDevice & {
  readonly bus?: TrackId
  readonly shared?: readonly number[]
  readonly canBypass?: false
  readonly canRemove?: false
  canMoveTo?(index: number): boolean
}
export const canBypass = (device: TrackDevice) => (device as Later).canBypass !== false
export const canRemove = (device: TrackDevice) => (device as Later).canRemove !== false
export const canMoveTo = (device: TrackDevice, index: number) =>
  (device as Later).canMoveTo?.(index) !== false
/** Some devices play for the whole song and have no place on a track. */
export const goesOnTrack = (entry: CatalogEntry) => !(entry as { offTrack?: string }).offTrack

/** The devices in one place, in the order the signal passes them. */
export function devicesOn(project: MusicProject, place: ChainPlace): readonly TrackDevice[] {
  if (!placeExists(project, place)) return []
  if (typeof place === 'number') return model.trackDevices(project, place)
  return (model as Strips).stripDevices?.(project, place) ?? []
}

/** A key names its bank, then the device in it. A bank of one has only a name. */
export function parseKey(key: string) {
  const cut = key.indexOf(':')
  return cut < 0 ? { bank: key, id: '' } : { bank: key.slice(0, cut), id: key.slice(cut + 1) }
}
/** Steps or a generator: what writes the notes of a PX track. */
export function isSource({ entry }: TrackDevice) {
  const { bank } = parseKey(entry.key)
  return bank === 'px' || bank === 'generator'
}
/** The PX track behind a source. An older song can play it on another channel. */
export function laneOf({ uid, channel }: TrackDevice) {
  return Number(/@(\d+)$/.exec(uid)?.[1] ?? channel)
}

/** An effect sits on an audio strip, behind the instruments that play into it. */
export const onStrip = ({ entry }: TrackDevice) => entry.key.startsWith('strip:')

/** The audio strip an effect sits on. */
export function stripOf(project: MusicProject, device: TrackDevice): TrackId | undefined {
  const { bus } = device as Later
  if (bus) return bus
  const to = project.audioTo(device.channel)
  return to === 'source' || to === 'off' ? undefined : to
}

/** The other MIDI tracks that play through the same effect. */
export const sharedWith = (device: TrackDevice) => (device as Later).shared ?? []
