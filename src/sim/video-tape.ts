import type { Settings } from '@waterfallsim/studio/scene/settings'

export const videoRate = 24
export const tapeSeconds = 4
export const tapeFrames = videoRate * tapeSeconds + 1

export function spacing(s: Settings) {
  return s.dubSync >= .5 ? s.dubBeats * 60 / s.audioTempo : s.dubMs / 1000
}

/** One tape per renderer. The recorded clock stops on hold, but the reverse
 * head can travel around a held loop. Never manufacture frames after a stall. */
export class VideoTape {
  private readonly stamps = new Float64Array(tapeFrames)
  private used = 0
  private next = 0
  private now = 0
  private previous = -Infinity
  private tick = 0
  private reverseTime = 0

  private head(age: number, reverse: boolean, held: boolean, grain: number) {
    if (!age && !reverse) return -1 // live channel
    if (!this.used) return -1
    const oldest = this.used === tapeFrames ? this.next : 0
    if (reverse) {
      // At less than 24 fps the ring can contain more than four seconds.
      // Wrap within the readable window so the head keeps moving on Hold.
      const length = Math.min(tapeSeconds, this.now - this.stamps[oldest]!)
      if (held && length > 0) age = (age + this.reverseTime) % length
      // While the write head moves forward, move back twice as fast relative
      // to it. Restart the grain before the oldest frame is overwritten.
      else age += 2 * (this.reverseTime % grain)
    }
    const at = this.now - Math.min(age, tapeSeconds)
    if (!held && at < this.stamps[oldest]! - 1 / videoRate && this.used < tapeFrames) return -1
    let best = oldest
    for (let i = 1; i < this.used; i++) {
      const candidate = (oldest + i) % tapeFrames
      if (Math.abs(this.stamps[candidate]! - at) > Math.abs(this.stamps[best]! - at)) break
      best = candidate
    }
    return best
  }

  frame(s: Settings, time: number) {
    const held = s.dubFreeze >= .5
    const reverse = s.dubReverse >= .5
    if (time < this.previous) {
      this.next = this.used = this.tick = this.now = this.reverseTime = 0
      this.previous = -Infinity
    }
    const dt = Number.isFinite(this.previous) ? time - this.previous : 0
    if (!held) this.now += dt
    this.reverseTime = reverse ? this.reverseTime + dt : 0
    const gap = spacing(s)
    const colorsOnly = !s.dubA && !s.dubB && !s.dubC
    const levels = [colorsOnly ? 100 : s.dubA, s.dubB, s.dubC]
    const taps = levels.flatMap((gain,i) => {
      const base = colorsOnly ? 0 : (i+1) * gap
      const indices = [s.dubRed, s.dubGreen, s.dubBlue].map(ms =>
        this.head(base + ms / 1000, reverse, held, Math.min(.75, gap)))
      return [...indices, gain / 100]
    })
    let write = -1
    if (!this.used || (!held && time > this.previous && this.now + 1e-6 >= this.tick)) {
      write = this.next
      this.stamps[write] = this.now
      this.next = (write + 1) % tapeFrames
      this.used = Math.min(tapeFrames, this.used + 1)
      this.tick = (Math.floor(this.now * videoRate + 1e-5) + 1) / videoRate
    }
    this.previous = time
    return { taps, write }
  }
}
