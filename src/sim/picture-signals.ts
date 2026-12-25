import type { SceneSensor } from './scene-sensors'
import type { Settings } from './settings'
import { pictureSensors, sensorIndex } from './scene-detectors'

export const mosaicWidth = 64
export const mosaicHeight = 36
const length = mosaicWidth * mosaicHeight * 4

function start(center: number, size: number, maximum: number) {
  return Math.max(0, Math.min(maximum - size, Math.round(maximum * center / 100 - size / 2)))
}

/** A detector belongs to one scene bank. The GPU buffer is only borrowed
 * for receive(). Physical time controls crossings, retrigger and release. */
export class PictureSignals {
  private readonly previous = new Uint8Array(length)
  private readonly values = new Float64Array(pictureSensors.length)
  private readonly primed = new WeakSet<SceneSensor>()
  private age = Infinity
  private window = ''
  private prime = true

  /** A paused or replaced output has no previous frame to compare against. */
  reset() {
    this.age = Infinity
    this.prime = true
  }

  receive(pixels: Uint8Array, s: Settings) {
    if (pixels.length !== length) return
    const w = Math.max(1, Math.round(mosaicWidth * s.pictureSize / 100))
    const h = Math.max(1, Math.round(mosaicHeight * s.pictureSize / 100))
    const left = start(s.pictureX, w, mosaicWidth), top = start(s.pictureY, h, mosaicHeight)
    const region = [left, top, w, h, s.pictureHue, s.pictureBand].join('/')
    const first = this.age > .5 || region !== this.window
    this.window = region
    this.prime ||= first
    let light = 0, chroma = 0, warm = 0, change = 0, match = 0
    for (let y = top; y < top + h; y++) for (let x = left; x < left + w; x++) {
      const i = 4 * (y * mosaicWidth + x)
      const r = pixels[i]!, g = pixels[i + 1]!, b = pixels[i + 2]!
      const hi = Math.max(r, g, b), c = hi - Math.min(r, g, b)
      light += .2126 * r + .7152 * g + .0722 * b
      chroma += c
      warm += Math.max(0, r - b)
      if (!first) change += Math.max(Math.abs(r - this.previous[i]!),
        Math.abs(g - this.previous[i + 1]!), Math.abs(b - this.previous[i + 2]!))
      if (!c) continue
      const hue = 60 * (hi === r ? (g - b) / c : hi === g ? 2 + (b - r) / c : 4 + (r - g) / c)
      const angle = Math.abs((hue + 540 - s.pictureHue) % 360 - 180)
      match += c * Math.max(0, 1 - angle / s.pictureBand)
    }
    this.previous.set(pixels)
    const scale = 1 / (255 * w * h)
    this.values.set([light * scale, chroma * scale, warm * scale, change * scale, match * scale])
    this.age = 0
  }

  sample(s: Settings, dt: number, gain: number, threshold: number, channels: (SceneSensor | undefined)[]) {
    this.age += dt
    for (let i = 0; i < pictureSensors.length; i++) {
      const ch = channels[sensorIndex(pictureSensors[i]!.level)]
      if (!ch) continue
      if (this.age > .5) ch.silence()
      else {
        if (this.prime || !this.primed.has(ch)) {
          ch.prime(gain * this.values[i]!, threshold)
          this.primed.add(ch)
        }
        ch.sample(s, dt, gain, threshold, this.values[i]!, 0)
      }
    }
    if (this.age <= .5) this.prime = false
  }
}
