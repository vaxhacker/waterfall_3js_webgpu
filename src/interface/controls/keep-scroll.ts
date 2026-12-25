import type { LitElement, ReactiveController } from 'lit'

/** Scrolled areas start at the top again when a view leaves the page and
 * comes back, for example after hiding the interface. This puts them back. */
export class KeepScroll implements ReactiveController {
  private readonly places = new Map<Element, number>()
  private root: ParentNode | undefined

  constructor(private readonly host: LitElement) {
    host.addController(this)
  }
  private readonly note = ({ target }: Event) => {
    if (target instanceof Element && target.isConnected) this.places.set(target, target.scrollTop)
  }
  hostConnected() {
    if (!this.root) {
      this.root = this.host.renderRoot
      this.root.addEventListener('scroll', this.note, { capture: true, passive: true })
      return
    }
    const places = [...this.places]
    void this.host.updateComplete.then(() => {
      for (const [area, top] of places) area.scrollTop = top
    })
  }
}
