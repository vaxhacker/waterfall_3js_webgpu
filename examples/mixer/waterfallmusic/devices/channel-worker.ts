import { channelRenderer, type ChannelJob } from '@waterfallmusic/sdk/devices/audio'
import { strike, type Strike } from '@waterfallmusic/sdk/live-strike'

let renderer: ReturnType<typeof channelRenderer> | undefined
type Request = {
  id: number
  jobs?: ChannelJob[]
  /** Live keys, in place of jobs. */
  strikes?: Strike[]
  width?: number
  checkpoints?: number
}
self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { id, jobs = [], strikes, width, checkpoints = 0 } = data
  try {
    if (strikes) {
      const sounds = strikes.map(strike)
      const transfer = sounds.flatMap(s =>
        s ? [s.left.buffer as ArrayBuffer, s.right.buffer as ArrayBuffer] : [],
      )
      return self.postMessage({ id, sounds }, { transfer })
    }
    renderer ??= channelRenderer(width)
    const render = renderer
    let next = 1
    const parts = jobs.map((job, index) => {
      const part = render(job)
      if (next <= checkpoints && index + 1 === Math.ceil((next * jobs.length) / (checkpoints + 1)))
        self.postMessage({ id, checkpoint: next++ })
      return part
    })
    const transfer = parts.flatMap(({ left, right }) => [
      left.buffer as ArrayBuffer,
      right.buffer as ArrayBuffer,
    ])
    self.postMessage({ id, parts }, { transfer })
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : 'could not render the part'
    self.postMessage({ id, error: true, reason })
  }
}
