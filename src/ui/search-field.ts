import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import { action } from '@waterfallsim/studio/ui/shared'
import styles from './styles/search-field.css'

/** A search box with a clear button. Escape clears it, and only an empty one
 * lets Escape through to close the window around it.
 *
 * @fires search-change the text after each edit
 */
export class SearchField extends LitElement {
  static override properties = { value: {}, label: {}, hint: {} }
  static override styles = [...keyStyles, styles]
  declare value: string
  /** The name of the field, also shown while it is empty. */
  declare label: string
  declare hint?: string

  constructor() {
    super()
    this.value = ''
    this.label = 'Search'
  }
  private get input() {
    return this.renderRoot.querySelector('input')
  }
  override focus(options?: FocusOptions) {
    this.input?.focus(options)
  }
  private change(text: string) {
    this.value = text
    emit(this, 'search-change', text)
  }
  private clear() {
    this.change('')
    this.focus()
  }
  protected override render() {
    return html`${icon('search', 15)}
      <input type="search" aria-label=${this.label} placeholder=${this.label} aria-description=${this.hint ?? nothing}
        autocomplete="off" spellcheck="false" .value=${this.value}
        @input=${(e: Event) => this.change((e.currentTarget as HTMLInputElement).value)}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          // The IME owns Enter and Escape, including in an empty picker.
          if (e.isComposing || e.keyCode === 229) {
            if (e.key === 'Enter' || e.key === 'Escape') e.stopPropagation()
            return
          }
          if (e.key !== 'Escape' || e.defaultPrevented || !this.value) return
          e.preventDefault()
          this.clear()
        })}>
      ${this.value ? action('close', 'Clear search', () => this.clear(), 15) : nothing}`
  }
}
customElements.define('search-field', SearchField)
