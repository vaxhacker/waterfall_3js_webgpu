import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import type { LitElement, ReactiveController } from 'lit'

// Keep a single invalid analyser block out of the meter's release and
// peak-hold state. Otherwise Math.max propagates NaN even after a scene cut.
export function peakDb(amplitude = 0) {
  return amplitude > 0 && Number.isFinite(amplitude)
    ? Math.min(6, Math.max(-60, amplitudeDb(amplitude))) : -60
}

// A strip scrolled into view or a newly selected rack should paint on
// the same frame as the rest of the console. Separate periods preserve
// the usual slower sampling at a partially covered edge.
const clocks = new Map<number, { timer: number; bank: EventTarget; count: number }>()
export function sampleTogether(tick: () => void, delay: number) {
  let clock = clocks.get(delay)
  if (!clock) {
    const bank = new EventTarget()
    const timer = window.setInterval(() => bank.dispatchEvent(new Event('sample')), delay)
    clock = { timer, bank, count: 0 }
    clocks.set(delay, clock)
  }
  clock.count++
  clock.bank.addEventListener('sample', tick)
  return () => {
    clock.bank.removeEventListener('sample', tick)
    if (--clock.count === 0) {
      window.clearInterval(clock.timer)
      clocks.delete(delay)
    }
  }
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
    /** What has to be in view, if a control feeds a picture elsewhere on its panel. */
    private readonly watched: () => HTMLElement = () => host,
  ) {
    host.addController(this)
  }
  get shown() {
    return this.visible && this.host.isConnected && !document.hidden
  }
  hostConnected() {
    this.unwatch = watchMeter(this.watched(), (visible, fraction) => {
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
