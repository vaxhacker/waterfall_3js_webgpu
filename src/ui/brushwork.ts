/** Milliseconds of drawing in one frame, shared by every picture on the page. */
const slice = 7
/** The part of a slow frame that a first picture may use, and its limit. */
const share = .4
const longest = 40
/** In place of a frame while a drawing waits for a promise. */
const waiting = -1
/** The pictures being drawn on an empty sheet. */
const empty = new Set<Brushwork>()
let stamp = -1
let end = 0

/** A slow scene has few frames, so each has to bring more of a first picture.
 * A picture that only changes can wait: the old one stays up. The first frame
 * of a drawing cannot tell how fast the scene is running. */
function budget(now: number) {
  return empty.size ? Math.min(longest, Math.max(slice, (now - stamp) * share)) : slice
}

/**
 * Spreads one drawing over several frames, so a slow brush never holds up the
 * page. The drawing yields wherever it may pause, or a promise of something that
 * it has to wait for. A pass always finishes with the settings it started from,
 * and requests made meanwhile share one more pass.
 */
export class Brushwork {
  private frame = 0
  private pass: Iterator<unknown> | undefined
  private again = false
  private readonly waiting: (() => void)[] = []

  /** `blank` tells whether there is no picture yet. */
  constructor(private readonly begin: () => Iterator<unknown> | undefined, private readonly blank = () => false) {}

  /** Resolves once everything requested so far is on screen. */
  get settled() {
    return this.frame ? new Promise<void>(done => this.waiting.push(done)) : Promise.resolve()
  }
  request() {
    if (this.pass) this.again = true
    this.frame ||= requestAnimationFrame(this.step)
  }
  stop() {
    cancelAnimationFrame(this.frame)
    this.finish()
  }
  private finish() {
    this.frame = 0
    empty.delete(this)
    this.pass = undefined
    this.again = false
    for (const done of this.waiting.splice(0)) done()
  }
  private wait(job: Promise<unknown>) {
    const { pass } = this, resume = () => { if (this.pass === pass) this.frame = requestAnimationFrame(this.step) }
    this.frame = waiting
    empty.delete(this)
    void job.then(resume, resume)
  }
  private readonly step = (now: number) => {
    if (now !== stamp) {
      end = performance.now() + budget(now)
      stamp = now
    }
    if (this.blank()) empty.add(this)
    else empty.delete(this)
    try {
      this.pass ??= this.begin()
      // Each picture moves on by one step, even when others used up the slice.
      do {
        const next = this.pass?.next()
        if (next?.value instanceof Promise) return this.wait(next.value)
        if (!next?.done) continue
        this.pass = this.again ? this.begin() : undefined
        this.again = false
      } while (this.pass && performance.now() < end)
    } catch (error) {
      // The next request may draw again.
      this.finish()
      throw error
    }
    if (this.pass) this.frame = requestAnimationFrame(this.step)
    else this.finish()
  }
}
