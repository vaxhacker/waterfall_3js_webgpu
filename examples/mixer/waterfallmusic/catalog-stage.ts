import type { TemplateResult, nothing } from 'lit'
import type { ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { DeviceStage, programSource } from '@waterfallmusic/sdk/programs'
import { previewVintage } from '@waterfallmusic/sdk/strip-effects'
import { previewDevice, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

// Reading the presets of the next device must not change the picture, so
// programsFor() has a stage of its own.
const front = new DeviceStage()

/** The face of a device as it will be in this place, with one of its presets.
 * It leaves the open song alone. See previewDevice(). */
export function catalogPreview(
  transport: MusicTransport,
  place: ChainPlace,
  key: string,
  context?: DeviceContext,
  program?: string,
): TemplateResult | typeof nothing {
  const device = front.put(place, key)
  if (device) {
    const [bank, effect, model] = key.split(':')
    if (bank === 'strip' && effect === 'EQ+') {
      const project = transport.project
      const track = typeof place === 'number' ? project.destination(place) : place
      device.settings?.write(previewVintage(project.settings, track, model))
    }
    if (program !== undefined) programSource(device)?.load(program)
  }
  return previewDevice(front.project, transport, front.place(place, key), key, context)
}
