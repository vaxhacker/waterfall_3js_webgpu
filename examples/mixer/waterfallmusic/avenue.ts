import { byDevice, stripShelves } from '@waterfallmusic/sdk/device-tags'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { CatalogEntry, DevicePatch, TrackDevice } from '@waterfallmusic/sdk/track-devices'
import {
  avenueDefaults,
  avenueDials,
  avenueProgram,
  avenuePrograms,
  readAvenue,
  type AvenuePatch,
  type AvenueRack,
} from '@waterfallsim/studio/scene/avenue'
import { isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'

/** Studio keeps this last processor outside the movable rack, even on Master. */
export const avenue: CatalogEntry = {
  key: 'strip:Avenue',
  title: 'Waterfall Avenue',
  help: 'Shape the stereo mix with tape EQ, four tone bands, a limiter and filters.',
  kind: 'effect',
  ...byDevice(stripShelves).get('Avenue')!,
  scope: 'track',
}

const sound = ({ power: _, ...patch }: AvenuePatch) => patch
const initial = sound(avenueDefaults())
const factory = Object.freeze(
  [
    { name: 'Default', patch: initial },
    ...avenuePrograms.map(name => ({ name, patch: sound(avenueProgram(name)) })),
  ].map(({ name, patch }) => Object.freeze({ name, patch: Object.freeze(patch) })),
)

/** Presets travel between strips. Neither the name nor the switch travels with them. */
export function avenuePreset(values: DevicePatch) {
  const patch = { ...values, power: 0 }
  return sound(readAvenue({ Master: { name: '', patch } })!.Master!.patch)
}

export function withoutAvenue(bank: AvenueRack | null, bus: TrackId) {
  const next = { ...bank }
  delete next[bus]
  return Object.keys(next).length ? next : null
}

const uid = (bus: TrackId) => 'strip:' + bus + ':Avenue'
export function addAvenue(project: MusicProject, bus: TrackId) {
  const { avenue: bank } = project.settings
  if (bank?.[bus]) throw RangeError(avenue.title + ' is already on this audio strip.')
  project.tune({ avenue: { ...bank, [bus]: { name: bus, patch: { ...avenueDefaults(), power: 1 } } } })
  return uid(bus)
}

export function avenueRow(
  project: MusicProject,
  bus: TrackId,
  channel: number,
  shared: readonly number[],
): TrackDevice {
  const current = () => project.settings.avenue?.[bus]
  const write = (change: AvenuePatch) => {
    const unit = current()
    if (!unit) return
    const patch = { ...unit.patch, ...change }
    project.tune({ avenue: { ...project.settings.avenue, [bus]: { ...unit, patch } } })
  }
  return {
    uid: uid(bus),
    entry: avenue,
    channel,
    bus,
    ...(shared.length ? { shared } : {}),
    bypassed: !current()?.patch.power,
    canMoveTo: () => false,
    setBypassed: off => write({ power: Number(!off) }),
    settings: {
      factory,
      read: () => sound(current()?.patch ?? initial),
      write(values) {
        const patch: AvenuePatch = {}
        for (const [key, value] of Object.entries(values)) {
          if (key !== 'power' && Object.hasOwn(avenueDials, key) && typeof value === 'number')
            patch[key] = value
        }
        write(patch)
      },
    },
    remove() {
      const before = project.settings.avenue
      const unit = before?.[bus]
      const strip = project.trackId(bus)
      if (unit) project.tune({ avenue: withoutAvenue(before, bus) }, { keepClock: true })
      return () => {
        if (!unit || current() || (bus !== 'Master' && !isReturn(bus) && !project.tracks.audio.includes(bus)))
          return
        // A later strip can have taken this place.
        if (project.trackId(bus) !== strip) return
        const bank = project.settings.avenue
        // Keep the original order when an untouched song is saved again.
        const keys = new Set([...Object.keys(before!), ...Object.keys(bank ?? {})] as TrackId[])
        const restored: AvenueRack = {}
        for (const id of keys) {
          const keep = id === bus ? unit : bank?.[id]
          if (keep) restored[id] = keep
        }
        project.tune({ avenue: restored }, { keepClock: true })
      }
    },
  }
}
