/** Milliseconds of drawing in one frame, shared by every picture on the page. */
const slice = 7
/** The part of the last frame that drawing may use when frames are slow. */
const share = .4
const longest = 40
/** The pictures being drawn now. */
const busy = new Set<Brushwork>()
let stamp = -1
let end = 0

/** A slow scene has few frames, so each of them has to bring more of a picture.
 * The first frame of a drawing cannot tell how fast the scene is running. */
function budget(now: number) {
  return busy.size ? Math.min(longest, Math.max(slice, (now - stamp) * share)) : slice
}

/**
 * Spreads one drawing over several frames, so a slow brush never holds up the
 * page. The drawing yields wherever it may pause. A pass always finishes with
 * the settings it started from, and requests made meanwhile share one more pass.
 */
export class Brushwork {
  private frame = 0
  private pass: Iterator<unknown> | undefined
  private again = false
  private readonly waiting: (() => void)[] = []

  constructor(private readonly begin: () => Iterator<unknown> | undefined) {}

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
    busy.delete(this)
    this.pass = undefined
    this.again = false
    for (const done of this.waiting.splice(0)) done()
  }
  private readonly step = (now: number) => {
    if (now !== stamp) {
      end = performance.now() + budget(now)
      stamp = now
    }
    busy.add(this)
    this.pass ??= this.begin()
    // Each picture moves on by one step, even when others used up the slice.
    do {
      if (!this.pass?.next().done) continue
      this.pass = this.again ? this.begin() : undefined
      this.again = false
    } while (this.pass && performance.now() < end)
    if (this.pass) this.frame = requestAnimationFrame(this.step)
    else this.finish()
  }
}
