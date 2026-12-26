import type { LitElement, ReactiveController } from 'lit'

const spare = 12

/** Draws only the rows in view of a long list and leaves room for the rest.
 * The host scrolls itself, and all of its rows are equally high. */
export class RowWindow implements ReactiveController {
  private total = 0
  private from = 0
  private goal: number | undefined
  private readonly resize = new ResizeObserver(() => this.host.requestUpdate())

  /** `height` is a first guess until a row, marked with `data-id`, is drawn.
   * `head` is the room that a fixed heading takes. */
  constructor(private readonly host: LitElement, private height: number, private readonly head = 0) {
    host.addController(this)
  }
  hostConnected() {
    this.host.addEventListener('scroll', this.follow, { passive: true })
    this.resize.observe(this.host)
  }
  hostDisconnected() {
    this.host.removeEventListener('scroll', this.follow)
    this.resize.disconnect()
  }
  private get room() {
    return Math.max(0, this.host.clientHeight - this.head)
  }
  private first(top: number) {
    return Math.max(0, Math.floor(top / this.height) - spare)
  }
  private readonly follow = () => {
    if (Math.abs(this.first(this.host.scrollTop) - this.from) >= spare / 2) this.host.requestUpdate()
  }
  /** Scroll the row at this index into view with the next update. */
  reach(index: number) {
    if (index >= 0) this.goal = index
  }
  slice<T>(rows: readonly T[]) {
    this.total = rows.length
    if (this.goal !== undefined) {
      const { height, goal, room } = this, { scrollTop } = this.host
      this.top = Math.min(goal * height, Math.max(scrollTop, (goal + 1) * height - room))
      this.goal = undefined
    }
    const end = Math.max(0, rows.length * this.height - this.room)
    this.from = Math.min(this.first(this.top ?? this.host.scrollTop), this.first(end))
    const to = Math.min(rows.length, this.from + Math.ceil(this.room / this.height) + 2 * spare + 1)
    return { rows: rows.slice(this.from, to), from: this.from, before: this.from * this.height, after: (rows.length - to) * this.height }
  }
  private top: number | undefined
  hostUpdated() {
    const height = this.host.renderRoot.querySelector<HTMLElement>('[data-id]')?.offsetHeight
    if (this.top !== undefined && this.total) this.host.scrollTop = this.top
    this.top = undefined
    if (height && height !== this.height) {
      this.height = height
      this.host.requestUpdate()
    }
  }
}
