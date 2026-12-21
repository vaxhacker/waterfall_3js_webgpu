import { containingWindow } from './window-stack'
import type { LitElement, ReactiveController } from 'lit'

/** A meter owns the refresh, so its editor, controls and focus stay stable.
 * Stop polling on collapse, scroll out of view, tab hide or disconnect. */
export class VisibleMeter implements ReactiveController {
  private panel: Element | null = null
  private visible = false
  private timer = 0
  private readonly observer = new IntersectionObserver((entries) => {
    this.visible = !!entries.at(-1)?.isIntersecting
    this.sync()
  })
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
    return this.visible && this.host.isConnected && !document.hidden && !this.panel?.hasAttribute('covered')
  }
  hostConnected() {
    this.panel = containingWindow(this.host)
    this.panel?.addEventListener('coveragechange', this.sync)
    document.addEventListener('visibilitychange', this.sync)
    this.observer.observe(this.host)
  }
  hostDisconnected() {
    this.panel?.removeEventListener('coveragechange', this.sync)
    this.panel = null
    document.removeEventListener('visibilitychange', this.sync)
    this.observer.disconnect()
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
