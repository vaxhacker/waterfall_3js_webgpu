import { availableEffects } from '@waterfallsim/studio/scene/effect-chains'
import { avenue } from '@waterfallmusic/sdk/avenue'
import { isReturn, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { channelHeading, stripHeading } from '@waterfallmusic/sdk/channel-title'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  addableDevices,
  addDevice,
  addStripDevice,
  presentOnTrack,
  stripDevices,
  stripThere,
  trackChoices,
  trackDevices,
  type CatalogEntry,
  type TrackDevice,
} from '@waterfallmusic/sdk/track-devices'

/** What a chain belongs to: a MIDI track by number, or an audio strip, a
 * return or the Master by its bus. */
export type ChainPlace = number | TrackId

export function placeExists(project: MusicProject, place: ChainPlace) {
  return typeof place === 'number' ? project.tracks.midi.includes(place) : stripThere(project, place)
}

/** What Music calls the last strip, as Live does. Songs store it as Master. */
export const mainName = 'Main'

export function placeLabel(project: MusicProject, place: ChainPlace) {
  if (typeof place === 'number') return channelHeading(project, place)
  if (place === 'Master') return mainName
  const id = project.returns.find(id => project.returnChannel(id) === place)
  if (id) return project.returnLabel(id)
  return isReturn(place) ? trackName(place) : stripHeading(project, place)
}

/** Every strip with a chain of effects: the audio tracks, the returns and Main. */
export function stripPlaces(project: MusicProject): { id: TrackId; name: string }[] {
  const returns = project.returns.map(id => project.returnChannel(id))
  const ids: TrackId[] = [...project.tracks.audio.filter(id => !returns.includes(id)), ...returns, 'Master']
  return ids.map(id => ({ id, name: placeLabel(project, id) }))
}

export const canBypass = (device: TrackDevice) => device.canBypass !== false
export const canRemove = (device: TrackDevice) => device.canRemove !== false
export const canMoveTo = (device: TrackDevice, index: number) => device.canMoveTo?.(index) !== false

/** Use one address for an instrument strip even when it appears only on MIDI. */
export function stripPlace(project: MusicProject, strip: TrackId): ChainPlace | undefined {
  if (stripThere(project, strip)) return strip
  if (strip !== 'Master' && !isReturn(strip))
    return project
      .audioInputSources()
      .get(strip)
      ?.find(source => source.channel)?.channel
}

export function effectPlace(project: MusicProject, key: string): ChainPlace | undefined {
  if (!key.startsWith('constellation:')) return
  const strip = project.constellation[parseKey(key).id]?.strip
  if (strip) return stripPlace(project, strip)
}

/** The picker can move a singleton here from any strip, including Main. */
export function effectLocations(project: MusicProject, others?: ReadonlyMap<string, string>) {
  const places = new Map(others)
  for (const [id, slot] of Object.entries(project.constellation)) {
    if (!slot?.strip) continue
    const key = 'constellation:' + id
    places.set(key, placeLabel(project, effectPlace(project, key) ?? slot.strip))
  }
  return places
}

/** Without a project this is the catalog for the kind of place. In a
 * picker, offer only entries the selected track or strip can take now. */
export function addable(place: ChainPlace, project?: MusicProject): readonly CatalogEntry[] {
  const fits: readonly string[] = typeof place === 'number' ? [] : availableEffects(place)
  const entries =
    typeof place === 'number'
      ? addableDevices('track')
      : addableDevices('strip').filter(
          ({ key }) =>
            key === avenue.key || key.startsWith('constellation:') || fits.includes(key.split(':')[1]!),
        )
  if (!project) return entries
  if (!placeExists(project, place)) return []
  const present =
    typeof place === 'number'
      ? presentOnTrack(project, place)
      : new Set(stripDevices(project, place).map(device => device.entry.key))
  const allowed = typeof place === 'number' ? trackChoices(project, place) : undefined
  return entries.filter(entry => {
    const { key } = entry
    // The EQ+ models are alternative circuits inside one effect.
    const device = key.startsWith('strip:') ? key.split(':', 2).join(':') : key
    return !present.has(device) && (!allowed || allowed(entry))
  })
}

/** The devices in one place, in the order the signal passes them. What only
 * watches the notes stands with the notes, ahead of the audio strip. */
export function devicesOn(project: MusicProject, place: ChainPlace): readonly TrackDevice[] {
  if (!placeExists(project, place)) return []
  if (typeof place !== 'number') return stripDevices(project, place)
  const devices = trackDevices(project, place)
  return [...devices.filter(device => !onStrip(device)), ...devices.filter(onStrip)]
}

/** Look up the same device at gesture time. A moved instrument can keep its
 * rack slot, and a replacement track can reuse the old channel number. */
export function deviceReader(project: MusicProject, { channel, bus, uid, id }: TrackDevice) {
  const place = channel || bus!
  const owner = project.trackId(place)
  return () => {
    if (project.trackId(place) !== owner) return
    return devicesOn(project, place).find(row => row.uid === uid && row.id === id && row.bus === bus)
  }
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
/** Steps, a generator or the Piano Roll can supply the notes on a track. */
export function isSource({ entry }: TrackDevice) {
  const { bank } = parseKey(entry.key)
  return bank === 'px' || bank === 'roll' || bank === 'generator'
}
/** The PX track behind a source. A script can make it play on another channel. */
export function laneOf({ uid, channel }: TrackDevice) {
  return Number(/@(\d+)$/.exec(uid)?.[1] ?? channel)
}

/** An effect sits on an audio strip, behind the instruments that play into it. */
export const onStrip = ({ bus }: TrackDevice) => bus !== undefined

/** The audio strip an effect sits on. */
export const stripOf = (device: TrackDevice) => device.bus

/** The other MIDI tracks that play through the same effect. */
export const sharedWith = (device: TrackDevice) => device.shared ?? []
