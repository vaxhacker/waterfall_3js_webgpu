/** Where a reader has been. Going somewhere new drops the way forward, and
 * each stop keeps its own scroll position. */
export class Trail<Stop> {
  private stops: { stop: Stop; scroll: number }[]
  private at = 0
  constructor(first: Stop, private readonly limit = 100) {
    this.stops = [{ stop: first, scroll: 0 }]
  }
  get current() { return this.stops[this.at]!.stop }
  get scroll() { return this.stops[this.at]!.scroll }
  get canBack() { return this.at > 0 }
  get canForward() { return this.at < this.stops.length - 1 }
  /** Remember how far down the present page the reader is. */
  mark(scroll: number) { this.stops[this.at]!.scroll = scroll }
  go(stop: Stop) {
    this.stops = [...this.stops.slice(0, this.at + 1), { stop, scroll: 0 }].slice(-this.limit)
    this.at = this.stops.length - 1
  }
  back() { if (this.canBack) this.at-- }
  forward() { if (this.canForward) this.at++ }
}
