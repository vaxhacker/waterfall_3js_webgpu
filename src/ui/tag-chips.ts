import { html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/tag-chips.css'

/** A row of tags. Press one to pick it, or to take it off when `removable`.
 *
 * @fires pick-tag the tag
 * @fires remove-tag the tag, when removable
 */
export class TagChips extends LitElement {
  static override properties = {
    tags: { attribute: false },
    removable: { type: Boolean },
    label: {},
    verb: {},
  }
  static override styles = [...keyStyles, styles]
  declare tags: readonly string[]
  declare removable: boolean
  /** Names the group for assistive technology. */
  declare label: string
  /** What picking a tag does, such as “Show settings tagged”. */
  declare verb: string

  constructor() {
    super()
    this.tags = []
    this.removable = false
    this.label = 'Tags'
    this.verb = 'Choose'
  }
  protected override render() {
    if (!this.tags.length) return nothing
    const { removable } = this
    return html`<div role="group" aria-label=${this.label}>${repeat(this.tags, (tag) => tag, (tag) => html`<button
      type="button" aria-label=${`${removable ? 'Remove' : this.verb} ${tag}`}
      @click=${() => emit(this, removable ? 'remove-tag' : 'pick-tag', tag)}><span>${tag}</span>${removable ? icon('close', 12) : nothing}</button>`)}</div>`
  }
}
customElements.define('tag-chips', TagChips)
