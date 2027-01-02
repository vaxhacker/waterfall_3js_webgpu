import { channelRenderer, type ChannelJob } from '@waterfallmusic/sdk/devices/audio'
import { padTakes, breakTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
import { strike, type Strike } from '@waterfallmusic/sdk/live-strike'

let renderer: ReturnType<typeof channelRenderer> | undefined
type Request = {
  id: number
  jobs?: ChannelJob[]
  /** Live keys, in place of jobs. */
  strikes?: Strike[]
  width?: number
  checkpoints?: number
  debugTiming?: true
  recordings?: { padTakes?: string[]; breakTakes?: string[] }
}
self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { id, jobs = [], strikes, width, recordings, checkpoints = 0 } = data
  try {
    if (strikes) {
      const sounds = strikes.map(strike)
      const transfer = sounds.flatMap(s =>
        s ? [s.left.buffer as ArrayBuffer, s.right.buffer as ArrayBuffer] : [],
      )
      return self.postMessage({ id, sounds }, { transfer })
    }
    // Only the stress fixture requests timing. Keep clocks out of the per-channel loop.
    const timing = data.debugTiming
      ? { origin: performance.timeOrigin, received: performance.now(), started: 0, rendered: 0, sent: 0 }
      : undefined
    // Only the embedded worker starts with empty private banks. The request
    // carries its own missing banks, so a later job cannot overtake them.
    if (!padTakes.length && recordings?.padTakes) padTakes.push(...recordings.padTakes)
    if (!breakTakes.length && recordings?.breakTakes) breakTakes.push(...recordings.breakTakes)
    renderer ??= channelRenderer(width)
    const render = renderer
    let next = 1
    if (timing) timing.started = performance.now()
    const parts = jobs.map((job, index) => {
      const part = render(job)
      if (next <= checkpoints && index + 1 === Math.ceil((next * jobs.length) / (checkpoints + 1)))
        self.postMessage({ id, checkpoint: next++ })
      return part
    })
    if (timing) timing.rendered = performance.now()
    const transfer = parts.flatMap(({ left, right }) => [
      left.buffer as ArrayBuffer,
      right.buffer as ArrayBuffer,
    ])
    if (timing) timing.sent = performance.now()
    self.postMessage(timing ? { id, parts, timing } : { id, parts }, { transfer })
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : 'could not render the part'
    self.postMessage({ id, error: true, reason })
  }
}
