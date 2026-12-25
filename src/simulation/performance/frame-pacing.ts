// A fence means "this work has finished". Its promise may settle much later.
// Treat it as a safety limit, not as a clock. Some WebGPU implementations
// deliver an entire batch of completions about once every 100 ms.
export class FramePacer {
  software = false
  compact = false
  private sent = 0
  private retired = 0
  private due = 0
  private lastTick = 0
  private refresh = 16.67
  private cost = 0
  private recent = 0
  private pressure = 0
  private lastSubmit = 0
  private stalled = false
  private queuedAt = 0
  private lastRetired = 0
  private burst = 0

  get pending() {
    return this.sent - this.retired
  }
  get gpuMs() {
    return this.cost
  }
  get interval() {
    return Math.max(this.pressure, this.cost * 1.035)
  }
  /** The GPU could draw twice the target rate and has nothing waiting. A low
   * rate then comes from the display or the processor. */
  idle(target: number) {
    return this.cost > 0 && this.interval * 2 < 1000 / (target || 60) && this.pending < 2
  }
  // Late promises need a longer window even on very fast adapters.
  // Keep actual outstanding work bounded if a device stops responding.
  get limit() {
    if (this.software || this.compact) return 2
    return Math.min(18, Math.max(2, 1 + Math.ceil(112 / Math.max(this.refresh, this.interval))))
  }
  // A second startup frame on software can stall the compositor for
  // seconds before it gets to present the first one.
  capacity(ready: boolean) {
    return ready ? this.limit : this.software || this.compact ? 1 : 2
  }
  allow(now: number, ready = true) {
    const delta = now - this.lastTick
    this.lastTick = now
    if (delta >= 3 && delta <= 42) this.refresh += (delta - this.refresh) * 0.22
    if (this.stalled) {
      // Residual work after the last batch is more informative than a
      // single slow fence. Allow one newly submitted frame across a poll.
      if (this.pending > 1 && now - this.lastSubmit < 210) {
        this.pressure = Math.min(150, Math.max(this.interval, this.refresh) * 1.14)
      } else if (!this.pending && this.lastRetired >= this.lastSubmit &&
        this.lastRetired - this.lastSubmit < this.pressure * 0.55) {
        // An empty queue that finished well before its deadline disproves
        // residual pressure from a previous workload. Release that debt
        // now, while still respecting measured render cost.
        this.pressure = (this.lastRetired - this.lastSubmit) * 1.12
        this.due = Math.min(this.due, this.lastSubmit + this.interval)
      } else this.pressure *= 0.91
      this.stalled = false
    }
    if (this.pending >= this.capacity(ready)) return false
    return now + 0.45 >= this.due
  }
  submit(now: number) {
    this.lastSubmit = now
    // Carry the fractional remainder across vsyncs without a burst after a pause.
    this.due = Math.max(now - this.refresh * 0.93, this.due) + this.interval
    if (this.due < now) this.due = now
    return ++this.sent
  }
  complete(id: number, time: number) {
    if (id <= this.retired || id > this.sent) return
    const finished = id - this.retired
    this.retired = id
    if (time - this.lastRetired > 3) {
      this.queuedAt = time
      this.burst = 0
    }
    this.burst += finished
    this.lastRetired = time
    if (!this.software && (this.burst > 1 || time - this.queuedAt > 3 || this.pending > 1 || this.pressure)) {
      this.stalled = true
    }
  }
  measure(ms: number) {
    if (this.software || !(ms > 0 && ms < 180)) return
    // A shader compiling on first use can consume a whole frame budget.
    // Sampling every twelfth submission used to multiply one long sample
    // into several seconds of idle time. Confirm steep increases twice.
    // The outstanding-work cap still applies on the very first frame.
    const last = this.recent
    this.recent = ms
    if (!last) this.cost = Math.min(ms, 1000 / 30)
    else if (ms > 1.8 * this.cost + 2 && last < 1.5 * this.cost + 1)
      this.cost += Math.min(2, 0.2 * this.cost)
    else {
      const weight = ms < this.cost * 0.65 ? 0.84 : ms > this.cost * 1.8 ? 0.64 : 0.32
      this.cost += (ms - this.cost) * weight
    }
  }
}
