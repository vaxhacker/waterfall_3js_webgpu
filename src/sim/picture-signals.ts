import type { SceneSensor } from '@waterfallsim/studio/scene/scene-sensors'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { pictureSensors, sensorIndex } from '@waterfallsim/studio/scene/scene-detectors'

export const mosaicWidth = 64
export const mosaicHeight = 36
const length = mosaicWidth * mosaicHeight * 4

function start(center: number, size: number, maximum: number) {
  return Math.max(0, Math.min(maximum - size, Math.round(maximum * center / 100 - size / 2)))
}

/** The outline in Sens0R encloses exactly the cells the detector reads,
 * including the clamped area at the very edges of the picture. */
export function pictureBounds(s: Pick<Settings, 'pictureX' | 'pictureY' | 'pictureSize'>) {
  const w = Math.max(1, Math.round(mosaicWidth * s.pictureSize / 100))
  const h = Math.max(1, Math.round(mosaicHeight * s.pictureSize / 100))
  return { left: start(s.pictureX, w, mosaicWidth), top: start(s.pictureY, h, mosaicHeight), w, h }
}

function hue(r: number, g: number, b: number, hi: number, chroma: number) {
  return 60 * (hi === r ? (g - b) / chroma : hi === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma)
}

/** When a gray pixel has no hue, leave the existing target alone. */
export function pickedHue(r: number, g: number, b: number) {
  const hi = Math.max(r, g, b), c = hi - Math.min(r, g, b)
  if (c) return Math.round(hue(r, g, b, hi, c) + 360) % 360
}

/** A detector belongs to one scene bank. The GPU buffer is only borrowed
 * for receive(). Physical time controls crossings, retrigger and release. */
export class PictureSignals {
  private readonly previous = new Uint8Array(length)
  private readonly values = new Float64Array(pictureSensors.length)
  private readonly sampled = new WeakMap<SceneSensor, number>()
  private age = Infinity
  private window = ''
  private target = ''
  private prime = true
  private primeHue = false
  private restart = true
  revision = 0
  aspect = mosaicWidth / mosaicHeight

  /** Owned copy, valid until the next receive. No extra read from the GPU. */
  get image() { return this.age <= .5 ? this.previous : undefined }

  /** A paused or replaced output has no previous frame to compare against. */
  reset() {
    this.age = Infinity
    this.restart = true
  }

  receive(pixels: Uint8Array, s: Settings, aspect = mosaicWidth / mosaicHeight) {
    if (pixels.length !== length) return
    const { left, top, w, h } = pictureBounds(s)
    const region = [left, top, w, h].join('/')
    this.restart ||= this.age > .5
    const first = this.restart || region !== this.window
    this.window = region
    this.prime ||= first
    // Picking a new hue should not erase a flash or change the envelope
    // on any of the other four sources.
    const target = s.pictureHue + '/' + s.pictureBand
    this.primeHue ||= target !== this.target
    this.target = target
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
      // The shorter arc puts pure red 1° from a 359° target. With a 10° band a
      // solid red field scores .9. A pink field (255,127,127) has the same hue but
      // scores .9 × 128/255 because only the chroma contributes.
      const angle = Math.abs((hue(r, g, b, hi, c) + 540 - s.pictureHue) % 360 - 180)
      match += c * Math.max(0, 1 - angle / s.pictureBand)
    }
    this.previous.set(pixels)
    this.aspect = aspect
    this.revision++
    // Each cell contributes at most 255 to each sum. Normalize by cell count as well as
    // byte range so resizing a window over a uniform patch leaves its level alone.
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
        const last = this.sampled.get(ch), value = this.values[i]!
        if (this.prime || (this.primeHue && pictureSensors[i]!.name === 'Hue') || last === undefined)
          ch.prime(gain * value, threshold, this.restart || last === undefined)
        // Compare both frames against today's trim and threshold. Editing
        // either dial on a still picture is not a change in the picture.
        ch.sample(s, dt, gain, threshold, value, 0, last !== undefined && gain * last < threshold)
        if (value !== last) this.sampled.set(ch, value)
      }
    }
    if (this.age <= .5) this.prime = this.primeHue = this.restart = false
  }
}
