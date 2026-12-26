import { html, nothing, type LitElement, type ReactiveController } from 'lit'

/** Renders a long list a few rows ahead of the scroll, so hundreds of
 * controls are never built at once. Slice the rows with `visible` and put
 * `tail` after them. The host needs no scroll handler and no known height. */
export class GrowingList implements ReactiveController {
  private limit: number
  private total = 0
  private seen = 0
  private sentinel: Element | undefined
  private readonly observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting && entry.target === this.sentinel)) return
      if (this.limit >= this.total) return
      this.limit += this.chunk
      this.host.requestUpdate()
    },
    // Inside a scrolled area only the second margin reaches past its edge.
    // Browsers without it build the next rows as the end comes into view.
    { rootMargin: '160px', scrollMargin: '160px' } as IntersectionObserverInit,
  )

  constructor(private readonly host: LitElement, private readonly chunk = 16) {
    this.limit = chunk
    host.addController(this)
  }
  /** Start again at the top, for example when the list is a different one. */
  reset() {
    this.limit = this.chunk
  }
  /** Grow until the row at this index is built, to jump to it. */
  reach(index: number) {
    if (index < this.limit) return
    this.limit = index + this.chunk
    this.host.requestUpdate()
  }
  visible<T>(rows: readonly T[]) {
    this.total = rows.length
    return rows.slice(0, this.limit)
  }
  tail() {
    return this.total > this.limit ? html`<span data-tail aria-hidden="true"></span>` : nothing
  }
  hostConnected() {
    if (this.sentinel) this.observer.observe(this.sentinel)
  }
  hostUpdated() {
    const next = this.host.renderRoot.querySelector('[data-tail]') ?? undefined
    // The same marker can still be in range after the list grows, which an
    // observer reports only once. Watch it afresh, but not on every frame.
    if (next === this.sentinel && this.seen === this.limit) return
    this.observer.disconnect()
    this.sentinel = next
    this.seen = this.limit
    if (next && this.host.isConnected) this.observer.observe(next)
  }
  hostDisconnected() {
    this.observer.disconnect()
  }
}
