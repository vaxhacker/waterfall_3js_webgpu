import {
  acceptChannel,
  type ChannelJob,
  type ChannelResult,
  type RenderedPart,
} from '@waterfallmusic/sdk/devices/audio'
import { rackTakes } from '@waterfallmusic/sdk/devices/recordings'
import { padTakes, heldTakes, breakTakes, loopTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
import { RenderWorker } from '@waterfallmusic/sdk/edit-renderer'

type Request = { jobs: ChannelJob[] }
type Reply = { parts?: ChannelResult[] }

/** Dry voices and their inserts stay together. The sample bank is sent
 * once, by copy, so playback and export can still use the host's takes. */
export class BackgroundChannels extends RenderWorker<Request, Reply, RenderedPart[]> {
  constructor() {
    super('music-channel-worker', 'WaterfallMusic instruments', 5000, worker => {
      worker.postMessage({ padTakes, heldTakes, breakTakes, loopTakes, rackTakes })
    })
  }
  protected override accept({ jobs }: Request, { parts }: Reply) {
    if (
      !Array.isArray(parts) ||
      parts.length !== jobs.length ||
      !jobs.every(
        (job, index) => parts[index]?.channel === job.channel && parts[index]?.signature === job.signature,
      )
    )
      throw RangeError('Invalid channel render')
    return parts.map(acceptChannel)
  }
  render(jobs: ChannelJob[], finish: (parts: RenderedPart[]) => void, cancelled?: () => void) {
    if (!jobs.length) return false
    return this.send({ jobs }, parts => finish(parts ?? []), cancelled)
  }
}
