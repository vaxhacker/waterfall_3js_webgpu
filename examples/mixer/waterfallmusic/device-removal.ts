import { devicesOn, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { forgetPrograms } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

/** The last device taken off a track or an audio strip, while it can still
 * come back. A project keeps one, whichever chain it was removed from. */
export interface Removal {
  readonly title: string
  /** Put the device back with its settings, and its window if it had one. */
  undo(): void
}
/** The windows that a device can be open in. */
interface Windows {
  isOut(place: ChainPlace, uid: string): boolean
  open(place: ChainPlace, uid: string): Promise<void>
}

const removals = new WeakMap<MusicProject, Removal & { readonly stop: AbortController; back(): boolean }>()
/** Undefined too while the same device is back already, added by hand. */
export function removedDevice(project: MusicProject): Removal | undefined {
  const removal = removals.get(project)
  return removal?.back() ? undefined : removal
}

/** Give up the way back, and stop watching the song for it. */
export function forgetRemoval(project: MusicProject) {
  removals.get(project)?.stop.abort()
  removals.delete(project)
}

/** Take a device off. The song forgets how to bring back the one before it. */
export function takeOff(project: MusicProject, device: TrackDevice, windows?: Windows) {
  const { uid, entry, bus, channel } = device
  // An effect belongs to its strip, wherever the track goes meanwhile.
  const place = bus ?? channel
  const out = !!windows?.isOut(place, uid)
  const restore = device.remove()
  forgetPrograms(uid)
  forgetRemoval(project)
  const stop = new AbortController()
  const back = () => devicesOn(project, place).some(device => device.uid === uid)
  removals.set(project, {
    title: entry.title,
    stop,
    back,
    undo() {
      forgetRemoval(project)
      restore()
      if (out && back()) void windows?.open(place, uid)
    },
  })
  // A song or a track that comes or goes changes what it would return to.
  project.addEventListener('tracks', () => forgetRemoval(project), { signal: stop.signal })
}
