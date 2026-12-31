import { devicesOn, placeExists, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { forgetPrograms } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

/** The last device taken off a track or an audio strip, while it can still
 * come back. A project keeps one, whichever chain it was removed from. */
export interface Removal {
  readonly title: string
  /** Put the device back with its settings, and its window if it had one. A
   * device that does not fit the song now stays on offer. */
  undo(): void
}
/** The windows that a device can be open in. */
interface Windows {
  isOut(place: ChainPlace, uid: string): boolean
  open(place: ChainPlace, uid: string): Promise<void>
}

interface PendingRemoval extends Removal {
  back(): boolean
  current(): boolean
}
const removals = new WeakMap<MusicProject, PendingRemoval>()
const watching = new WeakMap<MusicProject, AbortController>()
/** The offer belongs to one branch. Only the visible one needs a listener. */
export const removalOffer = (project: MusicProject) => removals.get(project)
export function offerRemoval(project: MusicProject, removal?: PendingRemoval) {
  if (removal === removals.get(project)) return
  forgetRemoval(project)
  if (!removal) return
  const stop = new AbortController()
  watching.set(project, stop)
  removals.set(project, removal)
  project.addEventListener(
    'tracks',
    () => {
      if (!removal.current()) forgetRemoval(project)
    },
    { signal: stop.signal },
  )
}
/** Undefined too while the same device is back already, added by hand. */
export function removedDevice(project: MusicProject): Removal | undefined {
  const removal = removals.get(project)
  return removal?.back() ? undefined : removal
}

/** Give up the way back, and stop watching the song for it. */
export function forgetRemoval(project: MusicProject) {
  watching.get(project)?.abort()
  watching.delete(project)
  removals.delete(project)
}

/** Take a device off. The song forgets how to bring back the one before it.
 * `refused` gets the reason when Undo cannot bring it back, and '' when it did. */
export function takeOff(
  project: MusicProject,
  device: TrackDevice,
  windows?: Windows,
  refused?: (reason: string) => void,
) {
  const { uid, entry, bus, channel } = device
  // An effect belongs to its strip, wherever the track goes meanwhile.
  const place = bus ?? channel
  const there = placeExists(project, place)
  const out = !!windows?.isOut(place, uid)
  const track = project.trackId(place)
  const restore = device.remove()
  const programs = forgetPrograms(device)
  // A strip without a track of its own only shows through the MIDI track that plays it.
  const back = () => devicesOn(project, there ? place : channel).some(device => device.uid === uid)
  offerRemoval(project, {
    title: entry.title,
    back,
    // It returns to this track only. The others can come and go.
    current: () => placeExists(project, place) === there && project.trackId(place) === track,
    undo() {
      if (removals.get(project) !== this || !this.current() || back()) return
      try {
        restore()
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        refused?.(error.message)
        return
      }
      refused?.('')
      forgetRemoval(project)
      if (back()) {
        programs()
        if (out) void windows?.open(place, uid)
      }
    },
  })
}
