import { watchMeter } from './window-stack'
import type { LitElement, ReactiveController } from 'lit'

/** A meter owns the refresh, so its editor, controls and focus stay stable.
 * Stop polling on collapse, scroll out of view, tab hide or disconnect. */
export class VisibleMeter implements ReactiveController {
  private unwatch: (() => void) | undefined
  private visible = false
  private timer = 0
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
    this.unwatch = watchMeter(this.host, visible => {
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
    if (!running && this.timer) {
      window.clearInterval(this.timer)
      this.timer = 0
      this.release?.()
    } else if (running && !this.timer) {
      this.timer = window.setInterval(this.tick, this.interval)
    }
  }
}
