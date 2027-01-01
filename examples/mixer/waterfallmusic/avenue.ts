import { tagged } from '@waterfallmusic/sdk/device-tags'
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
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'

/** Studio keeps this last processor outside the movable rack, even on Master. */
export const avenue = tagged<CatalogEntry>({
  key: 'strip:Avenue',
  title: 'Waterfall Avenue',
  help: '',
  kind: 'effect',
  folder: 'Dynamics',
  tags: [],
  scope: 'track',
})

const sound = ({ power: _, ...patch }: AvenuePatch) => patch
// A new desk passes unity but its gain, EQ and filter dials work straight
// away. The compressor waits for an explicit choice. Saved strips keep
// their own power switches, including an intentionally sleeping stage.
const initial = sound({ ...avenueDefaults(), InputOn: 1, ToneOn: 1, FilterOn: 1 })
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
export function newAvenue(): AvenuePatch {
  return { ...initial, power: 1 }
}

export function addAvenue(project: MusicProject, bus: TrackId) {
  const { avenue: bank } = project.settings
  if (bank?.[bus]) throw RangeError(avenue.title + ' is already on this audio strip.')
  project.tune({ avenue: { ...bank, [bus]: { name: bus, patch: newAvenue() } } })
  return uid(bus)
}

export function avenueRow(
  project: MusicProject,
  bus: TrackId,
  channel: number,
  shared: readonly number[],
  copyId?: string,
): TrackDevice {
  const current = () => {
    if (!copyId) return project.settings.avenue?.[bus]
    const copy = project.copies[copyId]
    return copy && 'effect' in copy ? copy.patch.avenue?.[bus] : undefined
  }
  const write = (change: AvenuePatch) => {
    const unit = current()
    if (!unit) return
    const patch = { ...unit.patch, ...change }
    if (copyId) {
      project.editCopy(copyId, slot =>
        'effect' in slot ? { ...slot, patch: { avenue: { [bus]: { ...unit, patch } } } } : slot,
      )
    } else project.tune({ avenue: { ...project.settings.avenue, [bus]: { ...unit, patch } } })
  }
  return {
    uid: copyId ?? uid(bus),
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
      if (current())
        project.tune({ avenue: withoutAvenue(project.settings.avenue, bus) }, { keepClock: true })
    },
  }
}
