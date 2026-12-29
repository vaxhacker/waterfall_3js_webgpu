import { html, LitElement, type PropertyValues } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/sharing-form.css'

/** The text itself, already selected, for a browser that refuses to copy. */
export class ManualCopy extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { text: {} }
  declare text: string

  private get field() {
    return this.renderRoot.querySelector('textarea')!
  }
  protected override updated(changes: PropertyValues<this>) {
    if (!changes.has('text')) return
    this.field.focus()
    this.field.select()
    this.field.scrollTop = 0
  }
  protected override render() {
    return html`<label>
      <span>Your browser did not allow copying. Press Ctrl+C or ⌘C, or hold the text and choose Copy.</span>
      <textarea readonly rows="4" .value=${this.text} @click=${() => this.field.select()}></textarea>
    </label>`
  }
}
customElements.define('manual-copy', ManualCopy)
