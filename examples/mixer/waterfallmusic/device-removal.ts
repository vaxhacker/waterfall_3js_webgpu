// History restores the song. Preset names and open windows live only on the desk.
import { forgetPrograms } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

export type Removal = (restored: boolean) => void

/** Attach the local part of a removal to the same edit as its song data. */
export function rememberRemoval(project: MusicProject, apply: Removal) {
  project.dispatchEvent(new CustomEvent('device-removed', { detail: apply }))
}

export function takeOff(project: MusicProject, device: TrackDevice) {
  device.remove()
  rememberRemoval(project, forgetPrograms(device))
}
