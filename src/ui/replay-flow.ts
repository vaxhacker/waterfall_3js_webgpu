import { betweenFrames, flowField } from '@waterfallsim/studio/scene/replay-flow'

// Interpolate one frame behind the video clock. The video stays in charge of
// sound, seeking and time display. No frame or decoded clip survives a seek.
export function followReplay(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const source = document.createElement('canvas')
  const reader = source.getContext('2d', { willReadFrequently: true })
  const writer = canvas.getContext('2d')
  if (!reader || !writer) return
  const outputContext = writer
  let callback = 0, animation = 0, previous: ImageData | undefined, stamp = 0
  function reset() {
    video.cancelVideoFrameCallback(callback)
    cancelAnimationFrame(animation)
    previous = undefined
    canvas.hidden = true
  }
  const collect: VideoFrameRequestCallback = (_, info) => {
    if (video.paused || video.ended || video.seeking || video.playbackRate >= 1) return reset()
    const scale = Math.min(1, 384 / Math.max(info.width,info.height))
    const w = Math.max(1,Math.round(info.width * scale)), h = Math.max(1,Math.round(info.height * scale))
    if (!previous || w !== source.width || h !== source.height) {
      source.width = canvas.width = w
      source.height = canvas.height = h
      previous = undefined
    }
    cancelAnimationFrame(animation)
    reader.drawImage(video,0,0,w,h)
    const current = reader.getImageData(0,0,w,h)
    const elapsed = info.mediaTime - stamp
    if (previous && elapsed > 0 && elapsed < .15) {
      const a = previous.data, b = current.data, output = writer.createImageData(w,h)
      const field = flowField(a,b,w,h)
      const draw = (time: number) => {
        const t = (time - info.expectedDisplayTime) * video.playbackRate / (elapsed * 1000)
        betweenFrames(field,a,b,output.data,t)
        outputContext.putImageData(output,0,0)
        canvas.hidden = false
        if (t < 1) animation = requestAnimationFrame(draw)
      }
      draw(performance.now())
    } else canvas.hidden = true
    previous = current
    stamp = info.mediaTime
    callback = video.requestVideoFrameCallback(collect)
  }
  function start() {
    reset()
    if (!video.paused && !video.seeking && video.playbackRate < 1) callback = video.requestVideoFrameCallback(collect)
  }
  const events = new AbortController()
  for (const type of ['playing','pause','seeking','seeked','ended','ratechange']) video.addEventListener(type,start,{ signal:events.signal })
  start()
  return () => { events.abort(); reset() }
}
