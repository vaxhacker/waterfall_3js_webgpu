import { type AnimationOptions, encodeAnimation } from '@waterfallsim/studio/scene/animated'

function waitForVideo(video: HTMLVideoElement, event: 'loadeddata' | 'seeked', signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const listeners = new AbortController()
    const finish = (error?: Error) => {
      clearTimeout(timer)
      listeners.abort()
      if (error) reject(error)
      else resolve()
    }
    const failed = () => finish(Error('Cannot read this clip. Try WebM or save the original video.'))
    const timer = window.setTimeout(failed, 15_000)
    const options = { signal: listeners.signal }
    signal.addEventListener('abort', () => finish(signal.reason), options)
    video.addEventListener('error', failed, options)
    video.addEventListener(event, () => finish(), options)
  })
}

// Read from an independent, paused player. The preview remains usable at
// its own playback speed and position, even if the export is cancelled.
export async function animationFromVideo(
  clip: { url: string; seconds: number },
  options: AnimationOptions,
  signal: AbortSignal,
  progress: (done: number, frames: number) => void,
) {
  const video = document.createElement('video')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!context) throw Error('This browser cannot read video frames.')
  try {
    video.playsInline = video.muted = true
    video.preload = 'auto'
    const ready = waitForVideo(video, 'loadeddata', signal)
    video.src = clip.url
    await ready
    // MediaRecorder can produce a playable WebM with no duration field.
    const source = {
      width: video.videoWidth,
      height: video.videoHeight,
      seconds: Number.isFinite(video.duration) ? video.duration : clip.seconds,
    }
    return await encodeAnimation(
      source,
      options,
      async (time, width, height) => {
        // Each requested time is an absolute position in the original clip. Attach the
        // listener before seeking, and wait until the decoder has replaced the old
        // picture before reading the canvas. A repeated time already has its picture.
        if (video.currentTime !== time) {
          const seeked = waitForVideo(video, 'seeked', signal)
          video.currentTime = time
          await seeked
        }
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width
          canvas.height = height
        }
        context.imageSmoothingQuality = 'high'
        context.drawImage(video, 0, 0, width, height)
        return context.getImageData(0, 0, width, height).data
      },
      signal,
      progress,
    )
  } finally {
    video.removeAttribute('src')
    video.load()
    canvas.width = canvas.height = 0
  }
}
