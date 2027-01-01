import type { DesignerJob } from '@waterfallsim/studio/ui/designer-paint'

declare const DESIGNER_WORKER_SOURCE: string
type Present = (image: ImageBitmap, probing: boolean) => void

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

  submit(job: DesignerJob, canvas: HTMLCanvasElement, present: Present) {
    if (!this.available || this.timeout) return false
    try {
      if (!this.worker) {
        const code = typeof DESIGNER_WORKER_SOURCE === 'string' && DESIGNER_WORKER_SOURCE
        const own = code && URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
        const url = own || document.querySelector<HTMLMetaElement>('meta[name=designer-worker]')?.content
        if (!url) {
          this.failed = true
          return false
        }
        try {
          this.worker = new Worker(url)
        } finally {
          if (own) URL.revokeObjectURL(own)
        }
        const worker = this.worker
        const failed = (event: Event) => {
          event.preventDefault()
          if (worker === this.worker) this.fail()
        }
        worker.onerror = failed
        worker.onmessageerror = failed
        worker.onmessage = ({ data }: MessageEvent<{ image: ImageBitmap; probing: boolean }>) => {
          try {
            if (worker !== this.worker) return
            const show = this.present
            const next = this.queued
            this.clear()
            show?.(data.image, data.probing)
            next?.()
          } finally {
            data.image.close()
          }
        }
      }
      const { width, height } = canvas
      this.worker.postMessage({ job, width, height })
      this.present = present
      this.timeout = window.setTimeout(this.fail, 1000)
      return true
    } catch {
      // Keep direct painting available when the browser cannot start a worker.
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
