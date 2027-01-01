import { channelRenderer, type ChannelJob } from '@waterfallmusic/sdk/devices/audio'

const render = channelRenderer()
self.onmessage = ({ data: { id, jobs } }: MessageEvent<{ id: number; jobs: ChannelJob[] }>) => {
  try {
    const parts = jobs.map(render)
    const transfer = parts.flatMap(({ left, right }) => [
      left.buffer as ArrayBuffer,
      right.buffer as ArrayBuffer,
    ])
    self.postMessage({ id, parts }, { transfer })
  } catch {
    // The host retains the current performance and can use its local renderer.
    self.postMessage({ id, error: true })
  }
}
