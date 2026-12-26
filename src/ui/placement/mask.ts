import type { Point } from '../../placement/world'
import type { LandArea } from '../deer-land'

/** Sample in small slices so a large orbit or a walking path cannot stall
 * input. The mask is only a guide. Each drop uses the full precision solver. */
export class Mask {
  private frame = 0
  stop() { cancelAnimationFrame(this.frame); this.frame = 0 }
  paint(canvas: HTMLCanvasElement, area: LandArea, ratio: number, valid: (p: Point) => boolean, columns = 72) {
    this.stop()
    const rows = Math.max(1, Math.round(columns * ratio)), step = area.across / columns
    const scale = 6
    canvas.removeAttribute('data-ready')
    canvas.width = columns * scale
    canvas.height = rows * scale
    const pen = canvas.getContext('2d')!
    const ink = getComputedStyle(canvas).getPropertyValue('--mask-ink').trim() || '#ffe5b8'
    const pixels = pen.createImageData(columns * scale, rows * scale)
    let i = 0
    const pass = () => {
      const until = performance.now() + 2
      do {
        const col = i % columns, row = Math.floor(i / columns)
        if (!valid({ x: area.x + (col + .5) * step, z: area.z + (row + .5) * step })) {
          for (let y = 0; y < scale; y++) {
            const at = ((row * scale + y) * columns + col) * scale
            for (let x = 0; x < scale; x++) {
              const k = 4 * (at + x)
              pixels.data[k] = 29
              pixels.data[k+1] = 32
              pixels.data[k+2] = 45
              pixels.data[k+3] = 189
            }
          }
        }
        i++
      } while (i < columns * rows && performance.now() < until)
      if (i < columns * rows) this.frame = requestAnimationFrame(pass)
      else {
        pen.putImageData(pixels, 0, 0)
        pen.globalCompositeOperation = 'source-atop'
        pen.strokeStyle = ink
        pen.globalAlpha = .42
        pen.lineWidth = 1.3
        pen.beginPath()
        for (let x = 0; x < canvas.width + canvas.height; x += 15) {
          pen.moveTo(x, 0)
          pen.lineTo(x - canvas.height, canvas.height)
        }
        pen.stroke()
        canvas.setAttribute('data-ready', '')
      }
    }
    pass()
  }
}
