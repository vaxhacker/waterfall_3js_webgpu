import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { mostStars } from '@waterfallsim/studio/scene/star-ratings'
import type { RatingsStore } from '@waterfallsim/studio/ui/ratings-store'
import '@waterfallsim/studio/ui/star-rating'
import styles from './styles/rating-rows.css'

/** All the stars of one scene or one app. Every click is saved at once, and
 * all of these for the same one show it. */
export class RatingRows extends LitElement {
  static override styles = styles
  static override properties = { store: { attribute: false }, of: {} }
  declare store?: RatingsStore
  /** The name it is stored under. */
  declare of: string
  private release: (() => void) | undefined

  constructor() {
    super()
    this.of = ''
  }
  private watch() {
    this.release?.()
    this.release = this.store?.watch(() => this.requestUpdate())
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.release?.()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('store') && this.isConnected) this.watch()
  }
  protected override render() {
    const { store, of } = this
    if (!store) return nothing
    const rating = store.all().get(of) ?? {}
    return html`${Object.entries(store.criteria).map(([id, label]) => html`<star-rating .label=${label} .hint=${store.hints?.[id] ?? ''} .most=${mostStars} .value=${rating[id] ?? 0}
      ?disabled=${!of} @rate=${(e: CustomEvent<number>) => {
        e.stopPropagation()
        store.rate(of, id, e.detail)
      }}></star-rating>`)}${store.saved ? nothing : html`<small part="note" role="status">This browser can’t save ratings. They last until the page closes.</small>`}`
  }
}
customElements.define('rating-rows', RatingRows)
