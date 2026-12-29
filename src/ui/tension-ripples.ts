import { rippleHeight, type TensionSample } from '@waterfallsim/studio/ui/tension-model'

/** The same instant makes the spacing of two liquids easy to compare.
 * The view is 135 mm wide for water. Keep at least a few crests in frame
 * for the much longer waves in low gravity, and magnify very short ones. */
export const rippleInstant = .14
const span = (s: TensionSample) => Math.max(18 * s.length, Math.min(.135, 132 * s.length))
const square = (x: number) => x * x

/** Looking down into a shallow tray lit through a strip of glass. Trace the
 * change in direction and the compression of rays on the bed once per radius.
 * Then each pixel only looks up the ring and reflects the studio lights. */
export class RippleTray {
  private readonly canvas = document.createElement('canvas')
  private readonly pen = this.canvas.getContext('2d')
  private image?: ImageData
  private slope = new Float32Array(0)
  private light = new Float32Array(0)

  paint(target: CanvasRenderingContext2D, w: number, h: number, sample: TensionSample,
    atX: number, atY: number, time: number) {
    const ratio = Math.min(2, devicePixelRatio, 680 / Math.max(w, h))
    const width = Math.round(w * ratio), height = Math.round(h * ratio)
    if (!this.pen || !width || !height) return
    const scale = width / span(sample), cx = atX * width, cy = atY * height
    const foreshortening = .86
    const count = Math.ceil(Math.hypot(width, height / foreshortening)) + 3
    if (this.canvas.width !== width || this.canvas.height !== height || !this.image) {
      this.canvas.width = width
      this.canvas.height = height
      this.image = this.pen.createImageData(width, height)
      this.slope = new Float32Array(count)
      this.light = new Float32Array(count)
    }
    const { slope, light } = this, data = this.image.data
    const elevation = (r: number) => rippleHeight(sample, r / scale, time) * scale
    let here = elevation(0), past = elevation(1)
    const depth = .028 * scale
    for (let i = 0; i < count; i++) {
      const next = elevation(i + 1)
      const tilt = (next - past) * .5, bend = next + past - 2 * here
      const area = (1 + depth * bend) * (1 + depth * tilt / Math.max(i, 1))
      light[i] = 1 / Math.sqrt(.06 + area * area) - .971
      slope[i] = tilt / Math.max(i, 1)
      past = here
      here = next
    }
    let index = 0
    for (let y = 0; y < height; y++) {
      const dy = (y - cy) / foreshortening, by = y / height - .42
      for (let x = 0; x < width; x++) {
        const dx = x - cx, bx = x / width - .5
        const r = Math.sqrt(dx * dx + dy * dy), i = Math.floor(r), f = r - i
        const tilt = (slope[i] ?? 0) * (1 - f) + (slope[i + 1] ?? 0) * f
        const gain = (light[i] ?? 0) * (1 - f) + (light[i + 1] ?? 0) * f
        const u = bx + dx * tilt * 4.2, v = by + dy * tilt * 4.2
        const sky = 1 / (1 + 3.7 * square(u + .2) + 7 * square(v + .24))
        const key = 1 / (1 + 6 * square(u + .34) + 450 * square(v + .34 + .3 * u))
        const rim = 1 / (1 + 36 * square(v - .04) + 1050 * square(u - .49 - v * .47))
        const shine = 7 * Math.abs(tilt) * r * (1.4 * key + 1.7 * rim)
        const bed = 1 / (1 + 7 * bx * bx + 6 * by * by)
        data[index++] = 4 + 7 * bed + 26 * sky + 54 * gain + 28 * key + 255 * shine
        data[index++] = 23 + 66 * bed + 44 * sky + 70 * gain + 50 * key + 27 * rim + 248 * shine
        data[index++] = 36 + 67 * bed + 39 * sky + 60 * gain + 46 * key + 25 * rim + 220 * shine
        data[index++] = 255
      }
    }
    this.pen.putImageData(this.image, 0, 0)
    target.drawImage(this.canvas, 0, 0, w, h)

    const unit = span(sample) <= .04 ? 1 : span(sample) > .4 ? 100 : 10
    const bar = unit * w / (span(sample) * 1000), left = .066 * w, top = .22 * h
    target.strokeStyle = target.fillStyle = '#dafbff'
    target.lineWidth = 1.2
    target.beginPath()
    target.moveTo(left, top - 5)
    target.lineTo(left, top)
    target.lineTo(left + bar, top)
    target.lineTo(left + bar, top - 5)
    target.stroke()
    target.font = '11px ui-monospace, monospace'
    target.fillText(`${unit} mm`, left, top - 10)
  }
}
