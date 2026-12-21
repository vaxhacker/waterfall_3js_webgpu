import { watchMeter } from './window-stack'
import type { LitElement, ReactiveController } from 'lit'

/** A meter owns the refresh, so its editor, controls and focus stay stable.
 * Stop polling on collapse, scroll out of view, tab hide or disconnect. */
export class VisibleMeter implements ReactiveController {
  private unwatch: (() => void) | undefined
  private visible = false
  private timer = 0
  private cadence = 0
  private fraction = 1
  constructor(
    private readonly host: LitElement,
    private readonly interval: number,
    private readonly active: () => boolean,
    private readonly tick: () => void = () => host.requestUpdate(),
    private readonly release?: () => void,
  ) {
    host.addController(this)
  }
  get shown() {
    return this.visible && this.host.isConnected && !document.hidden
  }
  hostConnected() {
    this.unwatch = watchMeter(this.host, (visible, fraction) => {
      this.fraction = fraction
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }
  hostDisconnected() {
    this.unwatch?.()
    this.unwatch = undefined
    document.removeEventListener('visibilitychange', this.sync)
    this.visible = false
    this.sync()
  }
  hostUpdated() {
    this.sync()
  }
  private readonly sync = () => {
    const running = this.shown && this.active()
    // Only slow a background readout whose face is mostly covered by
    // another pane. Direct input, audio and the scene use their own clocks.
    const interval = Math.max(this.interval, this.fraction < .18 ? 200 : this.fraction < .48 ? 80 : 0)
    if (this.timer && (!running || interval !== this.cadence)) {
      window.clearInterval(this.timer)
      this.timer = 0
      if (!running) this.release?.()
    }
    if (running && !this.timer) {
      this.cadence = interval
      this.timer = window.setInterval(this.tick, interval)
    }
  }
}
