import { createFilaments } from './designer-filaments'
import { paintSheet, type ProjectedSheet } from './designer-sheet'

type Job = { sheet: ProjectedSheet; width: number; height: number }
type Present = (image: ImageBitmap) => void

// Inline the same rasterizer for hosted and single-file builds. The worker
// receives no scene settings and never touches the user-facing canvas.
function rasterThread(create: typeof createFilaments, draw: typeof paintSheet) {
  const layer = create()
  let canvas: OffscreenCanvas
  self.onmessage = ({ data }: MessageEvent<Job>) => {
    const { sheet, width, height } = data
    if (!canvas || canvas.width !== width || canvas.height !== height)
      canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Missing 2D context')
    ctx.setTransform(width / sheet.width, 0, 0, height / sheet.height, 0, 0)
    draw(ctx, sheet, layer)
    const image = canvas.transferToImageBitmap()
    self.postMessage(image, { transfer: [image] })
  }
}

/** One in-flight animation frame at most. Direct edits can invalidate a
 * pending image without waiting for it or starting a second worker. */
export class DesignerRaster {
  private worker: Worker | undefined
  private present: Present | undefined
  private queued: (() => void) | undefined
  private timeout = 0
  private failed = false

  constructor(private readonly retry: () => void) {}

  // Keep just the latest request, reading the simulation only when the
  // worker is ready. Never queue a backlog of already outdated positions.
  defer(request: () => void) {
    if (!this.timeout) return false
    this.queued = request
    return true
  }

  get available() {
    return !this.failed && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' &&
      typeof OffscreenCanvas.prototype.transferToImageBitmap === 'function'
  }

  submit(sheet: ProjectedSheet, canvas: HTMLCanvasElement, present: Present) {
    if (!this.available || this.timeout) return false
    try {
      if (!this.worker) {
        const code = `(${rasterThread})(${createFilaments},${paintSheet})`
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
        try {
          this.worker = new Worker(url)
        } finally {
          URL.revokeObjectURL(url)
        }
        const worker = this.worker
        const failed = (event: Event) => {
          event.preventDefault()
          if (worker === this.worker) this.fail()
        }
        worker.onerror = failed
        worker.onmessageerror = failed
        worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
          try {
            if (worker !== this.worker) return
            const show = this.present
            const next = this.queued
            this.clear()
            show?.(data)
            next?.()
          } finally {
            data.close()
          }
        }
      }
      const { width, height } = canvas
      this.worker.postMessage({ sheet, width, height }, [sheet.points.buffer])
      this.present = present
      this.timeout = window.setTimeout(this.fail, 1000)
      return true
    } catch {
      // CSP, missing transfer support or a failed worker constructor. In
      // these cases postMessage did not take ownership of the positions.
      this.failed = true
      this.close()
      return false
    }
  }

  cancel() {
    const pending = !!this.present
    this.present = undefined
    this.queued = undefined
    return pending
  }

  private clear() {
    window.clearTimeout(this.timeout)
    this.timeout = 0
    this.cancel()
  }

  private readonly fail = () => {
    const pending = this.present || this.queued
    this.failed = true
    this.close()
    if (pending) this.retry()
  }

  close() {
    this.clear()
    this.worker?.terminate()
    this.worker = undefined
  }
}
