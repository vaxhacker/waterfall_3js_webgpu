import {
  pendingChannel,
  matchesChannel,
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
    // 30 seconds, as the WAV writer waits. The time includes unpacking the program and the
    // first long part on a busy computer. Nothing else renders this song when it runs out,
    // and each new Play starts a cold worker, so a short limit could refuse Play for good.
    super('music-channel-worker', 'WaterfallMusic instruments', 30_000, worker => {
      worker.postMessage({ padTakes, heldTakes, breakTakes, loopTakes, rackTakes })
    })
  }
  protected override accept({ jobs }: Request, { parts }: Reply) {
    if (
      !Array.isArray(parts) ||
      parts.length !== jobs.length ||
      !jobs.every((job, index) => matchesChannel(job, parts[index]))
    )
      throw RangeError('Invalid channel render')
    return parts.map(pendingChannel)
  }
  render(jobs: ChannelJob[], finish: (parts: RenderedPart[]) => void, cancelled?: () => void) {
    if (!jobs.length) return false
    // One busy drum rack can take longer than the watchdog to render. Let
    // the worker prove progress at most three times, keeping the final
    // stereo transfer and signature checks atomic.
    return this.send({ jobs }, finish, cancelled, Math.min(3, jobs.length - 1))
  }
}
