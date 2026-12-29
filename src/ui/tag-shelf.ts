import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import type { TagCount } from '@waterfallsim/studio/ui/tag-manager'
import '@waterfallsim/studio/ui/tag-filters'
import '@waterfallsim/studio/ui/tag-manager'
import styles from './styles/tag-shelf.css'

/** People's own tags as a filter, with a way to rename or delete them. The
 * owner keeps the tags and the choice. `picked` holds names in lower case.
 *
 * @fires pick-tag the tag, to add it to the filter or take it out
 * @fires clear-tags
 * @fires rename-tag {from, to}
 * @fires delete-tag the tag
 */
export class TagShelf extends LitElement {
  static override properties = {
    tags: { attribute: false },
    picked: { attribute: false },
    noun: { attribute: false },
    limit: { type: Number },
    hint: {},
    managing: { state: true },
  }
  static override styles = [...keyStyles, styles]
  declare tags: readonly TagCount[]
  declare picked: ReadonlySet<string>
  /** What a tag is on, one and many. */
  declare noun: readonly [one: string, many: string]
  declare limit: number
  /** Shown while there are no tags. Say how to make one. */
  declare hint: string
  declare private managing: boolean

  constructor() {
    super()
    this.tags = []
    this.picked = new Set()
    this.noun = ['item', 'items']
    this.limit = 32
    this.hint = 'No tags yet.'
    this.managing = false
  }
  protected override render() {
    const { tags, managing } = this
    if (!tags.length && !this.picked.size) return html`<small>${this.hint}</small>`
    const options = tags.map(({ name }) => ({ name, key: name.toLowerCase() }))
    return html`<tag-filters .noun=${this.noun} .sections=${[{ title: 'Tags', options }]} .selected=${this.picked}
        .counts=${new Map(tags.map(({ name, count }) => [name.toLowerCase(), count]))}
        @toggle-tag=${(e: CustomEvent<string>) => { e.stopPropagation(); emit(this, 'pick-tag', e.detail) }}>
        <button slot="actions" type="button" aria-expanded=${managing}
          @click=${() => (this.managing = !managing)}>${managing ? 'Done' : 'Rename or delete'}</button>
      </tag-filters>
      ${managing ? html`<tag-manager .tags=${tags} .noun=${this.noun} .limit=${this.limit}></tag-manager>` : nothing}`
  }
}
customElements.define('tag-shelf', TagShelf)
