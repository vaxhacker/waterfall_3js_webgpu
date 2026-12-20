import { html, LitElement, nothing } from 'lit'
import { sectionHint } from './parameter-help'
import focusStyles from './styles/focus.css'
import detailsStyles from './styles/settings-details.css'

/** A native disclosure with slotted controls owned by the settings panel. */
export class SettingsDetails extends LitElement {
  static override properties = { heading: {}, open: { type: Boolean, reflect: true } }
  declare heading: string
  declare open: boolean
  static override styles = [focusStyles, detailsStyles]

  protected override render() {
    return html`<details
      ?open=${this.open}
      @toggle=${(event: Event) => (this.open = (event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary aria-description=${sectionHint(this.heading, 'details') ?? nothing}>${this.heading}</summary>
      <div><slot></slot></div>
    </details>`
  }
}
customElements.define('settings-details', SettingsDetails)
