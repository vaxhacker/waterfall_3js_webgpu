import { availableEffects } from '@waterfallsim/studio/scene/effect-chains'
import { isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { channelHeading, stripHeading } from '@waterfallmusic/sdk/channel-title'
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
  if (typeof place === 'number') return channelHeading(project, place)
  return place === 'Master' || isReturn(place) ? trackName(place) : stripHeading(project, place)
}

// The model of every device joins `track-devices` later. Then import the names
// from it and delete these two types and the functions that only cast.
type Strips = {
  stripDevices?: (project: MusicProject, bus: TrackId) => readonly TrackDevice[]
  addStripDevice?: (project: MusicProject, bus: TrackId, key: string) => string
}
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
/** What a picker can offer in this place. Some devices play for the whole song
 * and have no track to go on. A strip takes effects, and Master a few more. */
export function addable(place: ChainPlace): readonly CatalogEntry[] {
  const entries = model.catalog()
  if (typeof place === 'number') return model.addableDevices('track')
  const fits: readonly string[] = availableEffects(place)
  return entries.filter(({ key }) => key.startsWith('strip:') && fits.includes(key.split(':')[1]!))
}

/** The devices in one place, in the order the signal passes them. What only
 * watches the notes stands with the notes, ahead of the audio strip. */
export function devicesOn(project: MusicProject, place: ChainPlace): readonly TrackDevice[] {
  if (!placeExists(project, place)) return []
  if (typeof place !== 'number') return (model as Strips).stripDevices?.(project, place) ?? []
  const devices = model.trackDevices(project, place)
  return [...devices.filter(device => !onStrip(device)), ...devices.filter(onStrip)]
}
/** Put a device in a place and return its uid. */
export function addTo(project: MusicProject, place: ChainPlace, key: string) {
  if (typeof place === 'number') return model.addDevice(project, place, key)
  return (model as Strips).addStripDevice?.(project, place, key)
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
export const stripOf = (device: TrackDevice) => (device as Later).bus

/** The other MIDI tracks that play through the same effect. */
export const sharedWith = (device: TrackDevice) => (device as Later).shared ?? []
