import type { LitElement, ReactiveController } from 'lit'

/** For values that change on every frame, such as a level or a playhead.
 * A fast property calls `mark` in its setter. `draw` then runs once, in the
 * same frame, however many of them changed. Lit renders nothing for it. */
export class Fast implements ReactiveController {
  private due = false
  constructor(
    private readonly host: LitElement,
    private readonly draw: () => void,
  ) {
    host.addController(this)
  }
  hostUpdated() {
    this.draw()
  }
  mark() {
    if (this.due) return
    this.due = true
    queueMicrotask(() => {
      this.due = false
      if (this.host.hasUpdated) this.draw()
    })
  }
}

export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
