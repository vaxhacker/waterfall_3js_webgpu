// Chromium's way to hand frames straight to a call. It needs no page to paint.
declare const MediaStreamTrackGenerator: undefined | (new (init: { kind: 'video' }) => MediaStreamTrack & { writable: WritableStream<VideoFrame> })
const direct = typeof MediaStreamTrackGenerator !== 'undefined' && typeof VideoFrame !== 'undefined'

export interface PictureSize { width: number; height: number }

/** Which part of a source fills the frame, and where it lands. A source close
 * to 16:9 loses a little at its edges. A very different one keeps its shape. */
export function fitPicture(source: PictureSize, frame: PictureSize, whole = false) {
  const ratio = (source.width / source.height) / (frame.width / frame.height)
  const fill = !whole && ratio > .75 && ratio < 1.5
  // A 2400 × 1080 source in a 1920 × 1080 frame has ratio 1.25. Filling keeps
  // 1/1.25 of the width, cropping 240 pixels on each side. A shared tab keeps
  // every pixel in view, with 108-pixel bars above and below.
  const cropX = fill ? Math.max(0, 1 - 1 / ratio) : 0, cropY = fill ? Math.max(0, 1 - ratio) : 0
  const width = fill ? frame.width : frame.width * Math.min(1, ratio)
  const height = fill ? frame.height : frame.height * Math.min(1, 1 / ratio)
  return {
    from: [source.width * cropX / 2, source.height * cropY / 2, source.width * (1 - cropX), source.height * (1 - cropY)] as const,
    to: [(frame.width - width) / 2, (frame.height - height) / 2, width, height] as const,
    bars: width < frame.width - .5 || height < frame.height - .5,
  }
}

/** Something laid over the scene in the outgoing picture only. */
export interface PictureLayer {
  /** Two equal stamps are the same picture. Undefined is nothing to lay over. */
  readonly stamp: number | undefined
  paint(paper: CanvasRenderingContext2D, frame: PictureSize): void
}

/** The fixed 16:9 frame that viewers receive. Its size never follows the
 * window, and it holds the last picture when the source rests. */
export class StreamPicture {
  readonly canvas = document.createElement('canvas')
  private context: CanvasRenderingContext2D | null = null
  private get paper() {
    // Keep the preview and Stop button usable if capture is temporarily
    // unavailable. Broadcast can retry the copy on the next picture.
    if (!this.context) {
      this.context = this.canvas.getContext('2d', { alpha: false })
      if (!this.context) throw Error('Capture canvas unavailable')
      this.context.imageSmoothingQuality = 'medium'
    }
    if (this.context.isContextLost?.()) throw Error('Capture canvas lost')
    return this.context
  }
  private due = 0
  private last = -Infinity
  private held = -Infinity
  /** What lies over the scene. A picture of the whole tab has it already. */
  layer: PictureLayer | undefined
  private layered = false
  private stamp: number | undefined
  private fade = 0
  /** Scene pixels are already faded. Any additional titles must follow. */
  set blackout(amount: number) {
    // A paused scene can stop drawing on the very frame a throttle skips.
    if (amount !== this.fade && (amount === 0 || amount === 1)) this.due = performance.now()
    this.fade = amount
  }
  private get titleStamp() {
    return this.layered && this.fade < 1 ? this.layer?.stamp : undefined
  }
  private overlay(paper: CanvasRenderingContext2D) {
    this.layer?.paint(paper, this.canvas)
    if (this.fade > 0) {
      // Blend the clean, already faded picture back over its titles.
      paper.save()
      paper.globalAlpha = this.fade
      paper.drawImage(this.clean, 0, 0)
      paper.restore()
    }
  }

  /** The scene without its layer, kept only while there is one. */
  private readonly clean = Object.assign(document.createElement('canvas'), { width: 0, height: 0 })
  private output: WritableStreamDefaultWriter<VideoFrame> | undefined
  private pending: VideoFrame | undefined
  private skipped = false
  private throttled = false
  /** Request a fresh scene after a lost canvas or a skipped final frame. */
  restored = () => {}
  /** A failed writer may leave its track looking live forever. */
  broken = false
  fps = 30
  /** Pictures offered to the call so far, taken or not. */
  made = 0
  /** Pictures keep flowing while the page is hidden. */
  readonly background = direct

  constructor() {
    this.resize({ width: 1280, height: 720 })
    this.canvas.addEventListener?.('contextlost', () => this.forget())
    this.canvas.addEventListener?.('contextrestored', () => {
      this.forget()
      this.context = null
      this.restored()
    })
  }
  private redrawSkipped() {
    if (!this.skipped) return
    this.skipped = false
    this.due = 0
    this.restored()
  }
  private forget() {
    this.skipped = false
    this.throttled = false
    this.last = this.held = -Infinity
    this.due = 0
    this.stamp = undefined
    this.drop()
  }
  resize({ width, height }: PictureSize) {
    if (this.canvas.width === width && this.canvas.height === height) return
    this.canvas.width = width
    this.canvas.height = height
    this.context = null
    this.forget()
  }
  /** The track to send. One at a time, until it is stopped. */
  track() {
    this.broken = false
    if (typeof MediaStreamTrackGenerator === 'undefined' || !direct) return this.canvas.captureStream().getVideoTracks()[0]!
    const track = new MediaStreamTrackGenerator({ kind: 'video' })
    const writer = track.writable.getWriter()
    this.output = writer
    this.redrawSkipped()
    const ended = () => { if (this.output === writer) this.broken = true }
    void writer.closed.then(ended, ended)
    return track
  }
  release(track: MediaStreamTrack) {
    track.stop()
    const writer = this.output
    this.output = undefined
    if (this.pending) {
      this.pending.close()
      this.pending = undefined
      void writer?.abort().catch(() => {})
    } else void writer?.close().catch(() => {})
  }
  private send() {
    this.made++
    // A slow encoder skips pictures instead of falling behind.
    const writer = this.output
    if (!writer || this.pending || this.broken || (writer.desiredSize ?? 0) <= 0) return
    // Convert milliseconds to microseconds at the handoff to the encoder. Timestamp
    // each delivery, including repeats of a paused scene, so video keeps advancing
    // alongside live audio.
    const frame = new VideoFrame(this.canvas, { timestamp: Math.round(performance.now() * 1000) })
    this.pending = frame
    const done = () => {
      if (this.pending !== frame) return
      this.pending = undefined
      frame.close()
      this.redrawSkipped()
    }
    void writer.write(frame).then(done, () => {
      done()
      if (this.output === writer) this.broken = true
    })
  }
  /** Copy a source that is on screen now. Extra frames are skipped evenly. */
  draw(source: HTMLCanvasElement | HTMLVideoElement, size: PictureSize, whole = false, preview = false) {
    const now = performance.now(), step = 1000 / this.fps
    if (!size.width || !size.height) return false
    // Never hold a picture of the shared tab after returning to Scene only.
    if (whole === this.layered) this.due = now
    if (now < this.due - step / 4) {
      // A paused scene may have no next frame. Let hold() ask for it if
      // the normal stream of pictures does not resume.
      if (!whole) this.throttled = true
      return false
    }
    this.throttled = false
    // Advance from the previous deadline to avoid accumulating small scheduling errors.
    // After a long stall, restart from now so the next draws do not replay a backlog.
    this.due = Math.max(this.due + step, now)
    // Do not copy a WebGPU image just to discard it at a busy writer.
    // A preview still needs the copy, and a shared tab may not redraw.
    if (this.pending && !whole && !preview) {
      this.made++
      this.skipped = true
      return false
    }
    this.skipped = false
    const { from, to, bars } = fitPicture(size, this.canvas, whole)
    const paper = this.paper
    if (bars) paper.fillRect(0, 0, this.canvas.width, this.canvas.height)
    paper.drawImage(source, ...from, ...to)
    this.last = now
    this.layered = !whole
    this.stamp = this.titleStamp
    if (this.stamp !== undefined) {
      this.keep()
      this.overlay(paper)
    } else this.drop()
    this.send()
    return true
  }
  private keep() {
    // Setting either dimension reallocates the backing store, even if it
    // already has the right size. Keep it for the whole title.
    if (this.clean.width !== this.canvas.width) this.clean.width = this.canvas.width
    if (this.clean.height !== this.canvas.height) this.clean.height = this.canvas.height
    this.clean.getContext('2d', { alpha: false })?.drawImage(this.canvas, 0, 0)
  }
  private drop() {
    if (this.clean.width) this.clean.width = this.clean.height = 0
  }
  /** Nothing has been drawn yet, as while the first scene loads. */
  get blank() { return this.last === -Infinity }
  /** Send the held picture again, so a paused scene stays on the air. What
   * lies over it goes on moving, and leaves nothing behind when it goes.
   * Tells whether the picture is up to date. Ask again if it is not. */
  hold() {
    if (this.blank) return false
    if (this.skipped && this.pending) return true
    const now = performance.now(), step = 1000 / this.fps
    if (this.throttled && now - this.last > 2.5 * step) {
      this.throttled = false
      this.restored()
    }
    const stamp = this.titleStamp, moved = stamp !== this.stamp
    // A running scene draws the layer itself. Do not take its turn.
    if (now - this.last <= (moved ? 2.5 * step : 400) || now - this.held < (moved ? step * .75 : 400)) return !moved
    if (this.context?.isContextLost?.()) {
      this.forget()
      return false
    }
    this.held = now
    if (moved) {
      if (this.stamp === undefined) this.keep()
      else this.paper.drawImage(this.clean, 0, 0)
      this.stamp = stamp
      if (stamp !== undefined) this.overlay(this.paper)
      else this.drop()
    } else if (!this.output) {
      // Only captureStream needs a repaint. Direct tracks take the same
      // canvas again with a fresh timestamp, without another GPU copy.
      this.paper.drawImage(this.canvas, 0, 0)
    }
    this.send()
    return true
  }
}
