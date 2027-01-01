import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/tag-manager.css'

export interface TagCount {
  readonly name: string
  readonly count: number
}

/** Every tag with its uses. Rename one in place, or delete it after a second
 * press. The owner does the work and supplies the new list.
 *
 * @fires rename-tag {from, to}
 * @fires delete-tag the tag
 */
export class TagManager extends LitElement {
  static override properties = {
    tags: { attribute: false },
    noun: { attribute: false },
    limit: { type: Number },
    leaving: { state: true },
  }
  static override styles = [...keyStyles, styles]
  declare tags: readonly TagCount[]
  /** What a tag is on, one and many. */
  declare noun: readonly [one: string, many: string]
  declare limit: number
  /** The tag waiting for its second press. */
  declare private leaving: string
  /** The row with the keyboard, while a new list replaces it. */
  private seat = -1
  private renamed = ''

  constructor() {
    super()
    this.tags = []
    this.noun = ['item', 'items']
    this.limit = 32
    this.leaving = ''
  }
  private get inputs() {
    return [...this.renderRoot.querySelectorAll('input')]
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('tags')) return
    const row = this.shadowRoot?.activeElement?.closest('li')
    this.seat = row ? [...this.renderRoot.querySelectorAll('li')].indexOf(row) : -1
  }
  // Renaming or deleting a tag removes its row. Keep the keyboard in the
  // list, on the new name or on the row that moved up.
  protected override updated(changed: PropertyValues<this>) {
    if (!changed.has('tags')) return
    const { seat, inputs } = this
    if (seat >= 0 && !this.shadowRoot?.activeElement)
      (inputs.find((input) => input.value.toLowerCase() === this.renamed) ?? inputs[Math.min(seat, inputs.length - 1)] ??
        this.renderRoot.querySelector('small'))?.focus({ preventScroll: true })
    this.renamed = ''
  }
  private rename(from: string, input: HTMLInputElement) {
    const to = input.value.trim()
    this.renamed = to.replace(/\s+/g, ' ').toLowerCase()
    if (to && to !== from) emit(this, 'rename-tag', { from, to })
    // The owner may refuse or tidy a name. Show the one it kept.
    void this.updateComplete.then(() => (input.value = from))
  }
  protected override render() {
    if (!this.tags.length) return html`<small tabindex="-1">No tags yet.</small>`
    return html`<ul>${repeat(this.tags, ({ name }) => name, ({ name, count }) => {
      const uses = `${count} ${this.noun[count === 1 ? 0 : 1]}`
      const asked = this.leaving === name
      return html`<li>
        <input aria-label=${`Rename ${name}`} maxlength=${this.limit} autocomplete="off" .value=${name}
          @change=${(e: Event) => this.rename(name, e.currentTarget as HTMLInputElement)}
          @keydown=${focusedKey((e: KeyboardEvent) => {
            const input = e.currentTarget as HTMLInputElement
            if (e.key === 'Enter') {
              e.preventDefault()
              this.rename(name, input)
            }
            if (e.key !== 'Escape' || input.value === name) return
            e.preventDefault()
            e.stopPropagation()
            input.value = name
          })}>
        <small>${uses}</small>
        <button type="button" class=${asked ? 'sure' : ''} aria-label=${asked ? `Delete ${name} from ${uses}` : `Delete ${name}`}
          @click=${() => {
            this.leaving = asked ? '' : name
            if (asked) emit(this, 'delete-tag', name)
          }} @blur=${() => { if (asked) this.leaving = '' }}>${asked ? 'Delete?' : icon('close', 14)}</button>
      </li>`
    })}</ul>${this.leaving ? html`<small role="status">Press again to take ${this.leaving} off everything.</small>` : nothing}`
  }
}
customElements.define('tag-manager', TagManager)
