import type { LitElement, ReactiveController } from 'lit'

/** For values that change on every frame, such as a level or a playhead.
 * A fast property calls `mark` in its setter. `draw` then runs once, in the
 * same frame, however many of them changed. Lit renders nothing for it. */
export class Fast implements ReactiveController {
  private due = false
  private rendered = true
  constructor(
    private readonly host: LitElement,
    private readonly draw: (rendered: boolean) => void,
  ) {
    host.addController(this)
  }

  /** Resolve the view's nodes once per Lit render. A template change can
   * replace any of them. Clock updates only touch the current nodes. */
  static parts<T>(host: LitElement, read: (root: LitElement['renderRoot']) => T, draw: (parts: T) => void) {
    let parts: T
    return new Fast(host, rendered => {
      if (rendered) parts = read(host.renderRoot)
      draw(parts)
    })
  }

  hostConnected() {
    if (this.host.hasUpdated) this.mark()
  }
  hostDisconnected() {
    this.due = false
  }
  hostUpdated() {
    this.due = false
    this.rendered = true
    if (this.host.isConnected) this.paint()
  }
  private paint() {
    const rendered = this.rendered
    this.rendered = false
    this.draw(rendered)
  }
  mark() {
    if (this.due || !this.host.isConnected || !this.host.hasUpdated) return
    this.due = true
    queueMicrotask(() => {
      if (!this.due) return
      this.due = false
      this.paint()
    })
  }
}

export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
