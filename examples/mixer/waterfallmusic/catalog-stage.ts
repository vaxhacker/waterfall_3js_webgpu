import type { TemplateResult, nothing } from 'lit'
import { programSource } from '@waterfallmusic/sdk/programs'
import { MusicProject } from '@waterfallmusic/sdk/project'
import { previewDevice, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import {
  addDevice,
  trackDevices,
  type Program,
  type ProgramSource,
  type TrackDevice,
} from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

const channel = 1
/** A song that nobody hears, with one device in it. A picker can show the
 * presets and the face of a device without touching the song that is open. */
class Stage {
  private made?: MusicProject
  get project() {
    if (!this.made) {
      this.made = new MusicProject()
      this.made.addMidiTrack()
    }
    return this.made
  }
  /** Put a fresh device there. Undefined when it cannot go on a track. */
  put(key: string): TrackDevice | undefined {
    const { project } = this
    for (const device of trackDevices(project, channel)) device.remove()
    try {
      addDevice(project, channel, key)
    } catch (error) {
      if (error instanceof RangeError) return undefined
      throw error
    }
    const device = trackDevices(project, channel).find(({ entry }) => entry.key === key)
    // The presets remember what each device loaded last. This one is no
    // device of the open song, so it needs a name of its own.
    return device && { ...device, uid: 'stage:' + key }
  }
}
// Reading the next bank must not change the picture.
const [shelf, front] = [new Stage(), new Stage()]

const sources = new Map<string, ProgramSource | undefined>()
/** The presets of a device from `catalog()`, Factory and User, before it is on
 * a track. They have the same ids there. */
export function catalogPrograms(key: string): readonly Program[] {
  if (!sources.has(key)) {
    const device = shelf.put(key)
    sources.set(key, device && programSource(device))
  }
  return sources.get(key)?.list() ?? []
}

/** The face of a device, with one of its presets. See previewDevice(). */
export function catalogPreview(
  transport: MusicTransport,
  key: string,
  context?: DeviceContext,
  program?: string,
): TemplateResult | typeof nothing {
  const device = front.put(key)
  if (device && program !== undefined) programSource(device)?.load(program)
  return previewDevice(front.project, transport, channel, key, context)
}
