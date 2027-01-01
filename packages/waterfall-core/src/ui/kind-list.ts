import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import { surgeKinds, type SurgeKind } from '@waterfallsim/studio/scene/surge-kinds'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/kind-picture'
import type { KindPicture } from '@waterfallsim/studio/ui/kind-picture'
import styles from './styles/kind-list.css'

const ways: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** All kinds of surges as pictures, one of them chosen. In a row they slide
 * sideways where there is no room.
 * @fires choose with the name of the kind */
export class KindList extends LitElement {
  static override styles = styles
  static override properties = { value: {} }
  declare value: SurgeKind
  /** An arrow key takes the focus along, once the new kind has come down. */
  private follows = false

  private get pictures() {
    return [...this.renderRoot.querySelectorAll<KindPicture>('kind-picture')]
  }
  private choose(kind: SurgeKind, follows = false) {
    this.follows = follows
    emit(this, 'choose', kind)
  }
  private readonly key = (event: KeyboardEvent) => {
    const way = ways[event.key]
    if (!way) return
    event.preventDefault()
    const count = surgeKinds.length, at = surgeKinds.indexOf(this.value)
    const kind = surgeKinds[(at + way + count) % count]
    if (!kind) return
    this.choose(kind, true)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('value')) return
    // Slides the chosen one into view, and moves nothing around the list.
    const list = this.renderRoot.querySelector('div'), chosen = this.pictures.find(picture => picture.kind === this.value)
    if (this.follows) chosen?.focus({ preventScroll: true })
    this.follows = false
    if (!list || !chosen || list.scrollWidth <= list.clientWidth) return
    const left = chosen.offsetLeft - list.offsetLeft, right = left + chosen.offsetWidth - list.clientWidth
    list.scrollLeft = Math.max(right, Math.min(left, list.scrollLeft))
  }
  protected override render() {
    return html`<div role="radiogroup" data-setting="surgeKind" aria-label="Kind of surge" aria-description=${advice.surgeKind} @keydown=${inputDispatcher.focused(this.key)}>
      ${surgeKinds.map(kind => html`<kind-picture .kind=${kind} .chosen=${kind === this.value} @click=${() => this.choose(kind)}></kind-picture>`)}
    </div>`
  }
}
customElements.define('kind-list', KindList)
