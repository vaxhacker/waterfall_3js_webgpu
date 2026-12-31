import { availableEffects } from '@waterfallsim/studio/scene/effect-chains'
import { avenue } from '@waterfallmusic/sdk/avenue'
import { isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { channelHeading, stripHeading } from '@waterfallmusic/sdk/channel-title'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  addableDevices,
  addDevice,
  addStripDevice,
  stripDevices,
  trackDevices,
  type CatalogEntry,
  type TrackDevice,
} from '@waterfallmusic/sdk/track-devices'

/** What a chain belongs to: a MIDI track by number, or an audio strip, a
 * return or the Master by its bus. */
export type ChainPlace = number | TrackId

export function placeExists(project: MusicProject, place: ChainPlace) {
  if (typeof place === 'number') return project.tracks.midi.includes(place)
  return project.hasChannel(place)
}

export function placeLabel(project: MusicProject, place: ChainPlace) {
  if (typeof place === 'number') return channelHeading(project, place)
  if (place === 'Master') return trackName(place)
  const id = project.returns.find(id => project.returnChannel(id) === place)
  if (id) return project.returnLabel(id)
  return isReturn(place) ? trackName(place) : stripHeading(project, place)
}

export const canBypass = (device: TrackDevice) => device.canBypass !== false
export const canRemove = (device: TrackDevice) => device.canRemove !== false
export const canMoveTo = (device: TrackDevice, index: number) => device.canMoveTo?.(index) !== false
/** What a picker can offer in this place. Some devices play for the whole song
 * and have no track to go on. A strip takes effects, and Master a few more. */
export function addable(place: ChainPlace): readonly CatalogEntry[] {
  if (typeof place === 'number') return addableDevices('track')
  const fits: readonly string[] = availableEffects(place)
  return addableDevices('strip').filter(({ key }) => key === avenue.key || fits.includes(key.split(':')[1]!))
}

/** The devices in one place, in the order the signal passes them. What only
 * watches the notes stands with the notes, ahead of the audio strip. */
export function devicesOn(project: MusicProject, place: ChainPlace): readonly TrackDevice[] {
  if (!placeExists(project, place)) return []
  if (typeof place !== 'number') return stripDevices(project, place)
  const devices = trackDevices(project, place)
  return [...devices.filter(device => !onStrip(device)), ...devices.filter(onStrip)]
}
/** Put a device in a place and return its uid. */
export function addTo(project: MusicProject, place: ChainPlace, key: string) {
  return typeof place === 'number' ? addDevice(project, place, key) : addStripDevice(project, place, key)
}

/** A key names its bank, then the device in it. A bank of one has only a name. */
export function parseKey(key: string) {
  const cut = key.indexOf(':')
  return cut < 0 ? { bank: key, id: '' } : { bank: key.slice(0, cut), id: key.slice(cut + 1) }
}
/** The window that a device had before it could go on a track. Songs, scripts and
 * the public commands still know it by this name. */
export function deviceApp(key: string) {
  if (key === avenue.key) return 'avenue'
  const { bank, id } = parseKey(key)
  if (bank === 'px') return 'steps'
  if (bank === 'chain') return 'midi-effects'
  if (bank === 'generator') return 'generate-' + id
  if (bank === 'constellation') return 'constellation-' + id
  return bank === 'studio' ? id : bank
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
export const stripOf = (device: TrackDevice) => device.bus

/** The other MIDI tracks that play through the same effect. */
export const sharedWith = (device: TrackDevice) => device.shared ?? []
