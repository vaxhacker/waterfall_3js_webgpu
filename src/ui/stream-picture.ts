// Chromium's way to hand frames straight to a call. It needs no page to paint.
declare const MediaStreamTrackGenerator: undefined | (new (init: { kind: 'video' }) => MediaStreamTrack & { writable: WritableStream<VideoFrame> })
const direct = typeof MediaStreamTrackGenerator !== 'undefined' && typeof VideoFrame !== 'undefined'

export interface PictureSize { width: number; height: number }

/** Which part of a source fills the frame, and where it lands. A source close
 * to 16:9 loses a little at its edges. A very different one keeps its shape. */
export function fitPicture(source: PictureSize, frame: PictureSize, whole = false) {
  const ratio = (source.width / source.height) / (frame.width / frame.height)
  const fill = !whole && ratio > .75 && ratio < 1.5
  const cropX = fill ? Math.max(0, 1 - 1 / ratio) : 0, cropY = fill ? Math.max(0, 1 - ratio) : 0
  const width = fill ? frame.width : frame.width * Math.min(1, ratio)
  const height = fill ? frame.height : frame.height * Math.min(1, 1 / ratio)
  return {
    from: [source.width * cropX / 2, source.height * cropY / 2, source.width * (1 - cropX), source.height * (1 - cropY)] as const,
    to: [(frame.width - width) / 2, (frame.height - height) / 2, width, height] as const,
    bars: width < frame.width - .5 || height < frame.height - .5,
  }
}

/** The fixed 16:9 frame that viewers receive. Its size never follows the
 * window, and it holds the last picture when the source rests. */
export class StreamPicture {
  readonly canvas = document.createElement('canvas')
  private readonly paper = this.canvas.getContext('2d', { alpha: false })!
  private due = 0
  private last = -Infinity
  private output: WritableStreamDefaultWriter<VideoFrame> | undefined
  fps = 30
  /** Pictures offered to the call so far, taken or not. */
  made = 0
  /** Pictures keep flowing while the page is hidden. */
  readonly background = direct

  constructor() {
    this.resize({ width: 1280, height: 720 })
  }
  resize({ width, height }: PictureSize) {
    if (this.canvas.width === width && this.canvas.height === height) return
    this.canvas.width = width
    this.canvas.height = height
    this.paper.imageSmoothingQuality = 'medium'
  }
  /** The track to send. One at a time, until it is stopped. */
  track() {
    if (typeof MediaStreamTrackGenerator === 'undefined' || !direct) return this.canvas.captureStream().getVideoTracks()[0]!
    const track = new MediaStreamTrackGenerator({ kind: 'video' })
    this.output = track.writable.getWriter()
    this.output.closed.catch(() => {})
    return track
  }
  release(track: MediaStreamTrack) {
    track.stop()
    this.output?.close().catch(() => {})
    this.output = undefined
  }
  private send() {
    this.made++
    // A slow encoder skips pictures instead of falling behind.
    if (!this.output || (this.output.desiredSize ?? 0) <= 0) return
    const frame = new VideoFrame(this.canvas, { timestamp: Math.round(performance.now() * 1000) })
    this.output.write(frame).catch(() => frame.close())
  }
  /** Copy a source that is on screen now. Extra frames are skipped evenly. */
  draw(source: HTMLCanvasElement | HTMLVideoElement, size: PictureSize, whole = false) {
    const now = performance.now(), step = 1000 / this.fps
    if (now < this.due - step / 4 || !size.width || !size.height) return
    this.due = Math.max(this.due + step, now)
    const { from, to, bars } = fitPicture(size, this.canvas, whole)
    if (bars) this.paper.fillRect(0, 0, this.canvas.width, this.canvas.height)
    this.paper.drawImage(source, ...from, ...to)
    this.last = now
    this.send()
  }
  /** Nothing has been drawn yet, as while the first scene loads. */
  get blank() { return this.last === -Infinity }
  /** Send the held picture again, so a paused scene stays on the air. */
  hold() {
    if (performance.now() - this.last <= 400) return
    this.paper.drawImage(this.canvas, 0, 0)
    this.send()
  }
}
