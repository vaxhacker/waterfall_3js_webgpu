/** Submission order only. Every pass the final picture needs still has to finish.
 * GPU keys can include qualifiers such as "complete", "lake" and "stained". */
export function passPriority(key: string): number {
  const pass = key.slice(key.lastIndexOf(' ') + 1)
  if (/curtain$/i.test(pass) || pass === 'rockSheet' || pass === 'slideSheet') return 0
  if (/^(pool|upperPool|rockSplash|crown|rockWater|slideOver)$|spray$|glisten$/i.test(pass)) return 1
  if (/^(rocks|scanned|floor|slideStone|sky|shadow|scanShadow|rayLight|built|placedStone)$|^flood/i.test(pass))
    return 2
  if (/^(output|bloom|highlights|horizontalGlow|weather|shutter|display|displayHDR|mistLayer|boilLayer)$/.test(pass))
    return 4
  return 3
}

/** Stable within a tier. Never change a descriptor list shared with the synchronous renderer. */
export function orderedPasses<T extends string>(passes: readonly T[]): T[] {
  return [...passes].sort((a, b) => passPriority(a) - passPriority(b))
}

interface Pending {
  key: string
  priority: number
  start: () => void
}

/** Background shader starts are spaced a GPU fence apart. A click that needs
 * one of those exact passes can take it out of the queue immediately. */
export class RenderQueue {
  private readonly pending: Pending[] = []
  private scheduled = false

  constructor(
    private readonly fence: () => Promise<unknown>,
    private readonly afterStall?: (elapsed: number) => Promise<void> | undefined,
  ) {}

  enqueue<T>(key: string, start: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const task = {
        key,
        priority: passPriority(key),
        start() {
          try {
            resolve(start())
          } catch (error) {
            reject(error)
          }
        },
      }
      const later = this.pending.findIndex(other => other.priority > task.priority)
      if (later < 0) this.pending.push(task)
      else this.pending.splice(later, 0, task)
      if (!this.scheduled) {
        this.scheduled = true
        queueMicrotask(() => this.advance())
      }
    })
  }

  /** The cache owns the promise. Taking the queued start preserves every waiter. */
  promote(key: string) {
    const at = this.pending.findIndex(task => task.key === key)
    if (at >= 0) this.pending.splice(at, 1)[0]?.start()
  }

  private async advance() {
    for (let task = this.pending.shift(); task; task = this.pending.shift()) {
      const started = this.afterStall ? performance.now() : 0
      task.start()
      try {
        await this.fence()
        // Leave the next job in the queue so an explicit cut can still claim
        // it and a later curtain can overtake scenery during the paint.
        if (this.afterStall && this.pending.length) {
          const elapsed = performance.now() - started
          if (elapsed > 80) await this.afterStall(elapsed)
        }
      } catch {
        // Each individual compile reports its own failure. Drain on device loss too.
      }
    }
    this.scheduled = false
  }
}

/** One controller per incoming surface. The next draw is only scheduled
 * after the last GPU completion. A long interval freezes refinement. Missed
 * frames never count toward promoting a slow device. */
export class PreviewDetail {
  private last = 0
  private frames = 0
  private level = 0
  private readonly interval: number

  constructor(plan: { fps: number }) {
    this.interval = 1000 / plan.fps
  }

  frame(now: number, idle: boolean) {
    const elapsed = now - this.last
    this.last = now
    this.frames++
    // Paused and reduced-motion surfaces may only get a single draw.
    if (idle) this.level = 3
    else if (this.frames > 2 && elapsed > 0 && elapsed <= this.interval * 1.75) {
      // At most one frame of credit per completion. A constrained device
      // gets the same finish, but takes more time to earn each layer.
      this.level = Math.min(3, this.level + Math.min(elapsed, this.interval) / Math.max(250, this.interval * 6))
    }
    const amount = (offset: number) => {
      const t = Math.max(0, Math.min(1, this.level - offset))
      return t * t * (3 - 2 * t)
    }
    return [amount(0), amount(1), amount(2)] as const
  }
}

/** Count GPU completions rather than animation callbacks. A burst of old
 * notifications after a stall cannot qualify the next effect. */
export class SurfaceRefinement {
  private last = -1
  private consecutive = 0
  private pending = false
  private stopped = false
  private next = 0

  constructor(private readonly count: number) {}

  frame(at: number, eligible: boolean, start: (index: number) => Promise<boolean> | undefined) {
    if (this.stopped || this.next === this.count) return
    const gap = at - this.last
    const steady = this.last >= 0 && gap >= 8 && gap <= 50
    this.last = at
    if (!eligible || !steady) this.consecutive = 0
    if (this.pending) {
      if (gap > 100) this.stopped = true
      return
    }
    if (!eligible || !steady || ++this.consecutive < 60) return
    this.consecutive = 0
    const job = start(this.next++)
    if (!job) return
    this.pending = true
    void job.then(
      ok => {
        this.pending = false
        // The compile may have blocked the very callback that measures the gap.
        if (!ok || performance.now() - this.last > 100) this.stopped = true
      },
      () => {
        this.stopped = true
      },
    )
  }
}
