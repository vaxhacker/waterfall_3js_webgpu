import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { action } from '@waterfallsim/studio/ui/shared'
import '@waterfallsim/studio/ui/tag-chips'
import styles from './styles/tag-editor.css'

const suggestions = 8

/** Adds tags to one thing and takes them off. It does not know what the thing
 * is, or where the tags are kept.
 *
 * @fires add-tag the text, from the box or a suggestion
 * @fires remove-tag the tag
 * @fires close-editor null
 */
export class TagEditor extends LitElement {
  static override properties = {
    subject: {},
    tags: { attribute: false },
    known: { attribute: false },
    limit: { type: Number },
    text: { state: true },
  }
  static override styles = [...keyStyles, styles]
  /** What is being tagged, by name. */
  declare subject: string
  declare tags: readonly string[]
  /** Tags already in use elsewhere, offered as one-press suggestions. */
  declare known: readonly string[]
  /** The longest tag that can be typed. */
  declare limit: number
  declare private text: string

  constructor() {
    super()
    this.subject = ''
    this.tags = []
    this.known = []
    this.limit = 32
    this.text = ''
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('input')?.focus(options)
  }
  private add(text: string) {
    if (text.trim()) emit(this, 'add-tag', text.trim())
    this.text = ''
    this.focus()
  }
  protected override render() {
    const typed = this.text.trim().toLowerCase()
    const offered = this.known.filter((tag) => !this.tags.includes(tag) && tag.toLowerCase().includes(typed))
    return html`<div role="group" aria-label=${`Tags for ${this.subject}`} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        emit(this, 'close-editor', null)
      })}>
      <header><strong>Tags for ${this.subject}</strong>${action('close', 'Close tags', () => emit(this, 'close-editor', null), 15)}</header>
      <tag-chips removable .label=${`Tags on ${this.subject}`} .tags=${this.tags} @remove-tag=${() => this.focus()}></tag-chips>
      <form @submit=${(e: Event) => { e.preventDefault(); this.add(this.text) }}>
        <input aria-label="New tag" placeholder="New tag" autocomplete="off" enterkeyhint="done" maxlength=${this.limit}
          .value=${this.text} @input=${(e: Event) => (this.text = (e.currentTarget as HTMLInputElement).value)}>
        <button type="submit" class="add" ?disabled=${!typed}>Add</button>
      </form>
      ${offered.length ? html`<tag-chips class="known" label="Your other tags" verb="Add"
        .tags=${offered.slice(0, suggestions)} @pick-tag=${(e: CustomEvent<string>) => { e.stopPropagation(); this.add(e.detail) }}></tag-chips>` : nothing}
    </div>`
  }
}
customElements.define('tag-editor', TagEditor)
