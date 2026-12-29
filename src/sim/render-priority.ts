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

  constructor(private readonly fence: () => Promise<unknown>) {}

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
    if (at >= 0) this.pending.splice(at, 1)[0]!.start()
  }

  private async advance() {
    for (let task = this.pending.shift(); task; task = this.pending.shift()) {
      task.start()
      try {
        await this.fence()
      } catch {
        // Each individual compile reports its own failure. Drain on device loss too.
      }
    }
    this.scheduled = false
  }
}
