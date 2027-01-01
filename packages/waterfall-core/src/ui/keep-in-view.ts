import type { LitElement, ReactiveController } from 'lit'

/** Holds one part of a scrolled area in sight while either changes size, unless
 * someone has scrolled away from it to read something else. */
export class KeepInView implements ReactiveController {
  private inView = true
  private size = ''
  private watched: Element | undefined
  private readonly observer = new ResizeObserver(() => {
    this.size = this.measure()
    if (this.inView) this.show()
  })

  /** Both are selectors in the view of the host. */
  constructor(private readonly host: LitElement, private readonly area: string, private readonly part: string) {
    host.addController(this)
  }
  private get kept() {
    return this.host.renderRoot.querySelector(this.part)
  }
  /** Undefined follows the prompt, even after its contents change height. */
  get position() { return this.inView ? undefined : this.watched?.scrollTop }
  restore(position: number | undefined) {
    this.inView = position === undefined
    if (position === undefined) this.show()
    else if (this.watched) this.watched.scrollTop = position
  }
  show() {
    this.kept?.scrollIntoView({ block: 'nearest' })
  }
  /** Now, and once what was added has all its parts. */
  follow() {
    this.show()
    requestAnimationFrame(() => this.show())
  }
  private measure() {
    return `${this.watched?.clientHeight} ${this.kept?.clientHeight}`
  }
  private readonly note = () => {
    // A hidden or folded window has no size and says nothing about reading.
    // Neither does a scroll that is told only after something grew.
    if (!this.kept || !this.watched?.clientHeight || this.measure() !== this.size) return
    this.inView = this.kept.getBoundingClientRect().bottom <= this.watched.getBoundingClientRect().bottom + 1
  }
  hostUpdated() {
    const area = this.host.renderRoot.querySelector(this.area) ?? undefined
    if (area === this.watched) return
    this.stop()
    this.watched = area
    if (area && this.host.isConnected) this.watch(area)
  }
  hostConnected() {
    if (this.watched) this.watch(this.watched)
  }
  hostDisconnected() {
    this.stop()
  }
  private watch(area: Element) {
    area.addEventListener('scroll', this.note, { passive: true })
    for (const box of [area, this.kept]) if (box) this.observer.observe(box)
  }
  private stop() {
    this.watched?.removeEventListener('scroll', this.note)
    this.observer.disconnect()
  }
}
