import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import type { LitElement, ReactiveController } from 'lit'

// Keep a single invalid analyser block out of the meter's release and
// peak-hold state. Otherwise Math.max propagates NaN even after a scene cut.
export function peakDb(amplitude = 0) {
  return amplitude > 0 && Number.isFinite(amplitude)
    ? Math.min(6, Math.max(-60, 20 * Math.log10(amplitude))) : -60
}

function poll(tick: () => void, delay: number) {
  const timer = window.setInterval(tick, delay)
  return () => window.clearInterval(timer)
}

/** A meter owns the refresh, so its editor, controls and focus stay stable.
 * Stop polling on collapse, scroll out of view, tab hide or disconnect. */
export class VisibleMeter implements ReactiveController {
  private unwatch: (() => void) | undefined
  /** Paint the most recent frame when a hidden client has skipped updates. */
  private deferred = false
  deferUntilShown() {
    this.deferred = true
    return false
  }
  private visible = false
  private timer: (() => void) | undefined
  private cadence = 0
  private fraction = 1
  constructor(
    private readonly host: LitElement,
    private readonly interval: number,
    private readonly active: () => boolean,
    private readonly tick: () => void = () => host.requestUpdate(),
    private readonly release?: () => void,
    private readonly schedule = poll,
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
    if (this.deferred && this.shown) {
      this.deferred = false
      this.host.requestUpdate()
    }
    const running = this.shown && this.active()
    // Only slow a background readout whose face is mostly covered by
    // another pane. Direct input, audio and the scene use their own clocks.
    const interval = Math.max(this.interval, this.fraction < .18 ? 200 : this.fraction < .48 ? 80 : 0)
    if (this.timer && (!running || interval !== this.cadence)) {
      this.timer()
      this.timer = undefined
      if (!running) this.release?.()
    }
    if (running && !this.timer) {
      this.cadence = interval
      this.timer = this.schedule(this.tick, interval)
    }
  }
}
