import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** Holds the scroll bar of a window whose panel is taller than the window.
 *
 * With `overflow: auto` the browser lays a panel out without the bar and then
 * again beside it, for every number that changes inside: 23 ms at a time in
 * SCRIPTURE, 20 times a second. That bar shows either way, so it can stay. */
export class SteadyBar implements ReactiveController {
  private readonly observer = new ResizeObserver(() => this.settle())
  private body: HTMLElement | undefined

  constructor(private readonly host: HTMLElement & ReactiveControllerHost) {
    host.addController(this)
  }

  hostConnected() {
    if (this.body) this.watch()
  }
  hostUpdated() {
    const root = this.host.shadowRoot
    if (this.body || !root) return
    this.body = root.getElementById('content') ?? undefined
    root.addEventListener('slotchange', this.watch)
    this.watch()
  }
  hostDisconnected() {
    this.observer.disconnect()
  }

  private panels() {
    return [...this.host.children].filter((e): e is HTMLElement => e instanceof HTMLElement && !e.slot)
  }
  private readonly watch = () => {
    this.observer.disconnect()
    if (!this.body) return
    for (const e of [this.body, ...this.panels()]) this.observer.observe(e)
  }
  /** Any new size goes back to the browser's own choice first. A bar that only
   * an open list asks for is left alone, because it goes away with the list. */
  private settle() {
    const { body } = this
    if (!body) return
    body.style.overflowY = ''
    const bar = body.offsetWidth - body.clientWidth - 2 * body.clientLeft
    if (bar > 0 && this.panels().some(e => e.offsetHeight > body.clientHeight)) body.style.overflowY = 'scroll'
  }
}
