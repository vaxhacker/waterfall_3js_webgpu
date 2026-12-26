export interface PictureRequest {
  readonly index: number
  readonly priority?: boolean
  readonly memoryOnly?: boolean
  readonly signal: AbortSignal
  readonly display: (url: string) => void
}
interface PictureJob {
  readonly controller: AbortController
  readonly listeners: Set<PictureRequest>
}
type Draw = (index: number, signal: AbortSignal) => Promise<Blob | undefined>

/** Only screenshots of public presets are cached. No personal scenes,
 * device inputs or URLs are written to storage. Keys never leave the page. */
export class PictureCache {
  private available: Promise<Cache | undefined> | undefined
  constructor(
    private readonly version: string,
    /** The address of a picture that came with the app, if it still shows
     * the scene as it is. */
    private readonly shipped: (index: number) => Promise<string | undefined> | undefined = () => undefined,
    private readonly patience = 8000,
  ) {}
  private async published(index: number, signal: AbortSignal) {
    const path = await this.shipped(index)
    if (!path || signal.aborted) return
    const answer = await fetch(new URL(path, document.baseURI), { signal })
    if (!answer.ok) return
    const blob = await answer.blob()
    if (blob.size && blob.type.startsWith('image/')) return blob
  }
  /** Gives up on a stalled connection, so the page draws the scene. */
  private async download(index: number, signal?: AbortSignal) {
    if (!/^https?:$/.test(location.protocol)) return
    const limit = new AbortController()
    const stop = () => limit.abort()
    const timer = setTimeout(stop, this.patience)
    signal?.addEventListener('abort', stop, { once: true })
    const stopped = new Promise<undefined>((resolve) => limit.signal.addEventListener('abort', () => resolve(undefined), { once: true }))
    try {
      return await Promise.race([this.published(index, limit.signal), stopped])
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
    }
  }
  private storage() {
    if (!this.version || !/^https?:$/.test(location.protocol)) return
    try {
      this.available ??= caches.open('cascade-preset-pictures').catch(() => undefined)
      return this.available
    } catch {
      return
    }
  }
  private key(index: number) {
    return new URL('./gallery/' + index + '.webp', document.baseURI).href
  }
  /** Stops a download when the signal aborts. */
  async load(index: number, signal?: AbortSignal) {
    // Without a connection, look for one drawn here before.
    const published = await this.download(index, signal).catch(() => undefined)
    if (published || signal?.aborted) return published
    const storage = await this.storage()
    if (!storage) return
    const hit = await storage.match(this.key(index))
    if (hit?.headers.get('x-cascade-version') !== this.version) return
    const blob = await hit.blob()
    if (blob.size && blob.type.startsWith('image/')) return blob
  }
  async save(index: number, blob: Blob) {
    const storage = await this.storage()
    if (!storage) return
    await storage.put(this.key(index), new Response(blob, { headers: { 'x-cascade-version': this.version } }))
  }
}

/** All gallery, tour and crossfader views share these jobs. Prefer cache
 * hits even while the GPU is busy. Scrolls drop obsolete work immediately. */
export class ScenePictures {
  private readonly urls = new Map<number, string>()
  private readonly jobs = new Map<number, PictureJob>()
  private readonly waiting = new Set<number>()
  private running = false
  private closed = false
  private timer = 0
  private render: Draw | undefined
  private canDraw = () => true

  constructor(private readonly cache: Pick<PictureCache, 'load' | 'save'>) {}

  start(draw: Draw, canDraw: () => boolean) {
    this.render = draw
    this.canDraw = canDraw
    this.schedule()
  }

  request(request: PictureRequest) {
    const { index, signal, display } = request
    if (this.closed || signal.aborted || !Number.isInteger(index) || index < 0) return
    const hit = this.urls.get(index)
    if (hit) {
      display(hit)
      return
    }
    if (request.memoryOnly) return
    let job = this.jobs.get(index)
    if (!job) {
      job = { controller: new AbortController(), listeners: new Set() }
      this.jobs.set(index, job)
      void this.restore(index, job)
    }
    job.listeners.add(request)
    signal.addEventListener(
      'abort',
      () => {
        if (this.jobs.get(index) !== job) return
        job.listeners.delete(request)
        if (!job.listeners.size) {
          this.jobs.delete(index)
          this.waiting.delete(index)
          job.controller.abort()
        }
      },
      { once: true, signal: job.controller.signal },
    )
  }
  private async restore(index: number, job: PictureJob) {
    const stored = await this.cache.load(index, job.controller.signal).catch(() => undefined)
    if (job.controller.signal.aborted) return
    if (stored) {
      this.finish(index, job, stored)
      return
    }
    this.waiting.add(index)
    this.schedule()
  }
  private schedule(delay = 32) {
    if (!this.render || this.running || this.closed || this.timer || !this.waiting.size) return
    this.timer = window.setTimeout(() => {
      this.timer = 0
      void this.next()
    }, delay)
  }
  private async next() {
    if (!this.render || this.closed || !this.waiting.size) return
    if (document.hidden || !this.canDraw()) {
      this.schedule(110)
      return
    }
    // Detail views and the selected tour should fill before neighboring
    // cards, even when CacheStorage answers the list requests first.
    let index = this.waiting.values().next().value!
    for (const candidate of this.waiting) {
      const job = this.jobs.get(candidate)
      if (job && [...job.listeners].some((request) => request.priority)) {
        index = candidate
        break
      }
    }
    this.waiting.delete(index)
    const job = this.jobs.get(index)
    if (!job) {
      this.schedule()
      return
    }
    this.running = true
    try {
      const blob = await this.render(index, job.controller.signal)
      if (!job.controller.signal.aborted && blob) {
        this.finish(index, job, blob)
        void this.cache.save(index, blob).catch(() => undefined)
      }
    } catch (error) {
      if (!job.controller.signal.aborted) console.warn('Could not render library scene', index, error)
    } finally {
      if (this.jobs.get(index) === job) {
        this.jobs.delete(index)
        job.controller.abort()
      }
      this.running = false
      this.schedule()
    }
  }
  private finish(index: number, job: PictureJob, blob: Blob) {
    const url = URL.createObjectURL(blob)
    this.urls.set(index, url)
    this.jobs.delete(index)
    job.controller.abort()
    for (const r of job.listeners) if (!r.signal.aborted) r.display(url)
  }
  dispose() {
    this.closed = true
    clearTimeout(this.timer)
    for (const job of this.jobs.values()) job.controller.abort()
    this.jobs.clear()
    this.waiting.clear()
    for (const url of this.urls.values()) URL.revokeObjectURL(url)
    this.urls.clear()
    this.render = undefined
  }
}
