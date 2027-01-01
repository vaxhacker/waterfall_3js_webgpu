import type { LitElement } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'

/** Subscribe after Lit has placed the canvas in the window. The same feed
 * can outlive several canvases, and a cached canvas can outlive its feed.
 * Lab owns visibility, frame pacing and the GPU resources behind the feed. */
export function videoPreview(host: LitElement & { watchVideo?: VideoFeed | undefined }, selector = 'canvas') {
  let current: { canvas: HTMLCanvasElement, feed: VideoFeed, release: () => void } | undefined

  function stop() {
    current?.release()
    current = undefined
  }
  function follow() {
    if (!host.isConnected) return
    const feed = host.watchVideo
    const canvas = feed && host.renderRoot.querySelector<HTMLCanvasElement>(selector)
    if (!canvas || !feed) return stop()
    if (current?.canvas === canvas && current.feed === feed) return
    stop()
    current = { canvas, feed, release: feed(canvas) }
  }
  host.addController({
    hostConnected() {
      if (host.hasUpdated) follow()
    },
    hostUpdated: follow,
    hostDisconnected: stop,
  })
}
