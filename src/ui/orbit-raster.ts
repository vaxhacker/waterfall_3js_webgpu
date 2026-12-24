import { bilinear, orbitGrid, orbitPicture, type OrbitPlan } from './post-study'

type Job = { plan: OrbitPlan; width: number; height: number }
/** One picture, and the milliseconds it took to draw. */
export type OrbitPixels = { pixels: Uint8ClampedArray<ArrayBuffer>; spent: number }

// Hosted and single-file builds both hand over the text of the page's own
// routines. The worker receives numbers, and never a scene.
function rasterThread(draw: typeof orbitPicture, sample: typeof bilinear, grid: typeof orbitGrid) {
  let source = new Uint8ClampedArray()
  self.onmessage = ({ data: { plan, width, height } }: MessageEvent<Job>) => {
    const started = performance.now(), pixels = new Uint8ClampedArray(4 * width * height)
    if (source.length !== pixels.length) source = grid(width, height)
    draw(sample, pixels, source, width, height, plan)
    self.postMessage({ pixels, spent: performance.now() - started }, { transfer: [pixels.buffer] })
  }
}

/** Draws orbit pictures beside the frames of the waterfall, one at a time. */
export class OrbitRaster {
  private worker: Worker | undefined
  private busy = false

  /** False while an earlier picture, wanted or not, is still being drawn. */
  draw(job: Job, show: (drawn: OrbitPixels) => void) {
    if (this.busy) return false
    this.busy = true
    this.worker ??= this.start()
    this.worker.onmessage = ({ data }: MessageEvent<OrbitPixels>) => {
      this.busy = false
      show(data)
    }
    this.worker.postMessage(job)
    return true
  }
  close() {
    this.worker?.terminate()
    this.worker = undefined
    this.busy = false
  }
  private start() {
    const code = `(${rasterThread})(${orbitPicture},${bilinear},${orbitGrid})`
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    try {
      return new Worker(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}
