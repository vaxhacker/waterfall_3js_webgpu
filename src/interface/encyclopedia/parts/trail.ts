/** Where a reader has been. Going somewhere new drops the way forward, and
 * each stop keeps its own scroll position. */
export class Trail<Stop extends object> {
  private stops: { stop: Stop; scroll: number }[]
  private at = 0
  constructor(first: Stop, private readonly limit = 100) {
    this.stops = [{ stop: first, scroll: 0 }]
  }
  get current() { return this.stops[this.at]!.stop }
  get scroll() { return this.stops[this.at]!.scroll }
  get behind() { return this.stops[this.at - 1]?.stop }
  get ahead() { return this.stops[this.at + 1]?.stop }
  /** Remember how far down the present page the reader is. */
  mark(scroll: number) { this.stops[this.at]!.scroll = scroll }
  /** Change what is remembered of the present stop without leaving it. */
  amend(change: Partial<Stop>) {
    const here = this.stops[this.at]!
    here.stop = { ...here.stop, ...change }
  }
  go(stop: Stop) {
    this.stops = [...this.stops.slice(0, this.at + 1), { stop, scroll: 0 }].slice(-this.limit)
    this.at = this.stops.length - 1
  }
  back() { if (this.behind) this.at-- }
  forward() { if (this.ahead) this.at++ }
}
