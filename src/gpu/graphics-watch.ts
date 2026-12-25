/** Count time only while the page is asking the GPU for pictures. A sleeping
 * computer or a long task can hold up both the frame and its completion. */
export class GraphicsWatch {
  private previous = 0
  private waiting = 0
  private attempts = 0
  private restored: number | undefined

  stalled(now: number, pending: boolean, software = false) {
    this.waiting = pending ? this.waiting + Math.max(0, Math.min(1000, now - this.previous)) : 0
    this.previous = now
    // A software adapter can spend minutes compiling its first draw.
    return this.waiting >= (software ? 180_000 : 15_000)
  }

  completed(now: number) {
    this.previous = now
    this.waiting = 0
    // A first picture alone is not evidence that this scene will keep working.
    if (this.attempts) {
      this.restored ??= now
      if (now - this.restored >= 60_000) this.attempts = 0
    }
  }

  /** Two attempts per incident, including devices that fail during setup. */
  retry() {
    this.waiting = 0
    this.restored = undefined
    if (this.attempts < 2) return ++this.attempts
  }
}
