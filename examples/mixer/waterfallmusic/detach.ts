import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { devices, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import type { Placement } from '@waterfallmusic/sdk/owners'
import type { MusicProject } from '@waterfallmusic/sdk/project'

// A device leaves its track the same way whether it goes alone or with the
// whole track. History brings it back.

/** The Constellation devices on a track. An instrument that is switched off
 * is still there. A modulator is there while it listens to the notes. */
export function constellationOn(project: MusicProject, channel: number): readonly string[] {
  return Object.entries(devices).flatMap(([id, { kind, midi }]) => {
    const slot = project.constellation[id]
    if (!slot || !midi) return []
    const at = kind === 'instrument' ? slot.channel : slot.patch.noteSource ? (slot.channel ?? 1) : 0
    return at === channel ? [id] : []
  })
}

/** A device leaves its patch at rest. */
export function detachPlaced(project: MusicProject, row: Placement) {
  project.placements.take(row)
  const id = row.key.slice('constellation:'.length)
  project.setConstellation({ ...project.constellation, [id]: { ...project.constellation[id]!, on: false } })
}

/** Switched off as well, or it would go on with its own pattern or clock. */
export function detachConstellation(project: MusicProject, id: string) {
  const was = project.constellation[id]!
  const listening: Slot['patch'] = devices[id]!.kind === 'modulator' ? { noteSource: 0, manual: 0 } : {}
  const gone = { ...was, on: false, channel: 0, patch: { ...was.patch, ...listening } }
  project.setConstellation({ ...project.constellation, [id]: gone })
}

/** A Studio sound without a track is silent. Its settings stay as they are. */
export function detachStudio(project: MusicProject, bus: Bus) {
  project.receive(bus, 0)
}
