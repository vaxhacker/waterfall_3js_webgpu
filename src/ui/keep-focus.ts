import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { LitElement, ReactiveController } from 'lit'

const frames = 3

/** Keeps the keyboard in a panel whose controls come and go. When the one in
 * use is removed, disabled or hidden, the browser drops focus on the page,
 * and the next key goes to whatever listens there. This calls `hold`, which
 * should focus something that stays. Focus that someone moves is left alone. */
export class KeepFocus implements ReactiveController {
  private last: Element | undefined
  private left = 0
  private frame: number | undefined

  constructor(private readonly host: LitElement, private readonly hold: () => void) {
    host.addController(this)
  }
  private readonly note = (event: Event) => {
    const [at] = event.composedPath()
    if (at instanceof Element) this.last = at
  }
  // Focus that moves between two controls inside sends no event out here.
  private look() {
    let at = this.host.shadowRoot?.activeElement
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement
    if (at) this.last = at
  }
  // Nested controls can redraw a little after their owner.
  private readonly watch = () => {
    this.look()
    if (!this.last) return
    if (this.frame === undefined) this.frame = requestAnimationFrame(this.check)
    this.left = frames
  }
  private readonly check = () => {
    this.frame = undefined
    const { last, host } = this
    if (!last || !host.isConnected) {
      this.left = 0
      return
    }
    const active = document.activeElement
    if (active && active !== document.body) {
      if (active !== host && !host.shadowRoot?.activeElement) this.last = undefined
    } else if (!last.isConnected || last.matches(':disabled') || !last.checkVisibility()) {
      if (host.checkVisibility()) this.hold()
    } else if (this.left === 1) this.last = undefined
    if (--this.left > 0 && this.frame === undefined) this.frame = requestAnimationFrame(this.check)
  }
  hostConnected() {
    this.host.addEventListener('focusin', this.note)
    for (const type of ['focusout', 'click']) this.host.addEventListener(type, this.watch)
    this.host.addEventListener('keydown', inputDispatcher.focused(this.watch))
  }
  // Before the redraw that may take the control away.
  hostUpdate() {
    this.look()
  }
  hostUpdated() {
    this.watch()
  }
  hostDisconnected() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.last = undefined
    this.left = 0
    this.host.removeEventListener('focusin', this.note)
    for (const type of ['focusout', 'click']) this.host.removeEventListener(type, this.watch)
    this.host.removeEventListener('keydown', inputDispatcher.focused(this.watch))
  }
}
