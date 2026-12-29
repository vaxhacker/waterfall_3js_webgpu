import { LitElement, type PropertyDeclarations } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import type { PageFrame } from '@waterfallsim/studio/ui/reference/page-frame'
import type { Stop } from '@waterfallsim/studio/ui/encascada/stops'
import '@waterfallsim/studio/ui/reference/page-frame'

/** What the screens share. A page is told where the reader is and asks its
 * host to remember what was chosen, so Back finds it again. */
export abstract class BookPage extends LitElement {
  static override properties: PropertyDeclarations = { stop: { attribute: false } }
  declare stop: Stop
  private get frame() { return this.renderRoot.querySelector<PageFrame>('page-frame') }
  override focus() {
    this.frame?.focus()
  }
  get place() { return this.frame?.place ?? 0 }
  set place(value) {
    if (this.frame) this.frame.place = value
  }
  protected amend(change: Partial<Stop>) {
    emit(this, 'amend', change)
  }
}
