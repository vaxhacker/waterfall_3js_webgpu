import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { devices, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import { detachRoutes, studioModulator } from '@waterfallmusic/sdk/studio-routes'
import type { Placement } from '@waterfallmusic/sdk/owners'
import type { MusicProject } from '@waterfallmusic/sdk/project'

// A device leaves its track the same way whether it goes alone or with the
// whole track. Each function here returns the way back. It returns only what
// the removal changed, and only where nobody has changed it since.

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

/** A device leaves its patch at rest. Undo only reclaims a
 * model that has not been installed on another track since. */
export function detachPlaced(project: MusicProject, row: Placement): () => void {
  const restore = project.placements.take(row)
  if (studioModulator(row.key)) {
    const reconnect = detachRoutes(project, row.key)
    return () => {
      if (restore()) reconnect()
    }
  }
  const id = row.key.slice('constellation:'.length)
  const was = project.constellation[id]!
  const set = (slot: Slot) => project.setConstellation({ ...project.constellation, [id]: slot })
  set({ ...was, on: false })
  return () => {
    const now = project.constellation[id]
    if (now && restore() && was.on && !now.on) set({ ...now, on: true })
  }
}

/** Switched off as well, or it would go on with its own pattern or clock. */
export function detachConstellation(project: MusicProject, id: string): () => void {
  const was = project.constellation[id]!
  const set = (slot: Slot) => project.setConstellation({ ...project.constellation, [id]: slot })
  const listening: Slot['patch'] = devices[id]!.kind === 'modulator' ? { noteSource: 0, manual: 0 } : {}
  set({ ...was, on: false, channel: 0, patch: { ...was.patch, ...listening } })
  const gone = project.constellation[id]!
  return () => {
    const now = project.constellation[id]
    if (!now || now.channel !== gone.channel) return
    const { channel: _, ...slot } = now
    const patch = { ...now.patch }
    for (const key of Object.keys(listening)) {
      if (patch[key] !== gone.patch[key]) continue
      if (was.patch[key] === undefined) delete patch[key]
      else patch[key] = was.patch[key]
    }
    set({
      ...slot,
      // A slot can be without a channel, which is not the same as channel zero.
      ...(was.channel !== undefined && { channel: was.channel }),
      on: now.on === gone.on ? was.on : now.on,
      patch,
    })
  }
}

/** A Studio sound without a track is silent. Its settings stay as they are. */
export function detachStudio(project: MusicProject, bus: Bus): () => void {
  const channel = project.channel(bus)
  project.receive(bus, 0)
  return () => {
    if (!project.channel(bus)) project.receive(bus, channel)
  }
}
