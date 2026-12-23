/** Whether the browser has stopped painting this page. A hidden tab says so
 * itself. A window behind another one often does not: it still counts as
 * visible, and gets about one frame a second. So this looks at the frames.
 * A slow computer still paints faster than that, and must not count. */
export class PageRest {
  private painted = 0
  resting = false

  /** An animation frame has come. Two close together mean the page is back. */
  paint(now: number) {
    if (now - this.painted < 400) this.resting = false
    this.painted = now
  }
  /** Asked from a timer that the browser does not slow down. */
  check(now: number, hidden: boolean) {
    if (hidden || now - this.painted > 600) this.resting = true
    return this.resting
  }
}
