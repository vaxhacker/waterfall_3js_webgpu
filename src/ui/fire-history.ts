import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { createRef, ref } from 'lit/directives/ref.js'
import { html } from 'lit'

// Use the same −60 to +6 dBFS limits as the stereo meter.
const level = (peak: number) => Math.max(0, Math.min(1, (60 + amplitudeDb(peak)) / 66))

// Three seconds of the dry meter's readings, left above the line, right
// below. Their positions follow elapsed time, including gaps in polling.
export class FireHistory {
  private readonly canvas = createRef<HTMLCanvasElement>()
  private last = 0
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')

  readonly view = html`<div class="history" aria-hidden="true">
    <canvas ${ref(this.canvas)} width="360" height="40"></canvas>
    <span>−3 s</span><span>−2</span><span>−1</span><span>Now</span>
  </div>`

  clear() {
    if (!this.last) return
    const canvas = this.canvas.value
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    this.last = 0
  }

  sample([left, right]: readonly [number, number]) {
    const canvas = this.canvas.value
    if (!this.last && left <= .001 && right <= .001) return
    if (!canvas || this.motion.matches || !canvas.clientWidth) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width, height } = canvas
    const column = Math.floor(performance.now() * width / 3000)
    const shift = column - this.last
    this.last = column
    if (shift >= width) ctx.clearRect(0, 0, width, height)
    else if (shift > 0) {
      // The empty parts of a column must overwrite older peaks too.
      ctx.globalCompositeOperation = 'copy'
      ctx.drawImage(canvas, -shift, 0)
      ctx.globalCompositeOperation = 'source-over'
    }
    const mid = height / 2
    ctx.fillStyle = '#ffc477'
    ctx.fillRect(width - 3, mid - 1, 3, -Math.round((mid - 1) * level(left)))
    ctx.fillStyle = '#ff8850'
    ctx.fillRect(width - 3, mid + 1, 3, Math.round((mid - 1) * level(right)))
  }
}
