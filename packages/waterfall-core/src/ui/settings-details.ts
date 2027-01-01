import { html, LitElement, nothing } from 'lit'
import { sectionHint } from '@waterfallsim/studio/ui/parameter-help'
import focusStyles from './styles/focus.css'
import detailsStyles from './styles/settings-details.css'

/** A native disclosure with slotted controls owned by the settings panel.
 * It sends `toggle` as `<details>` does, once it has opened or closed. */
export class SettingsDetails extends LitElement {
  static override properties = { heading: {}, open: { type: Boolean, reflect: true } }
  declare heading: string
  declare open: boolean
  static override styles = [focusStyles, detailsStyles]

  private toggled({ currentTarget }: Event) {
    this.open = (currentTarget as HTMLDetailsElement).open
    this.dispatchEvent(new Event('toggle'))
  }

  protected override render() {
    return html`<details
      ?open=${this.open}
      @toggle=${this.toggled}
    >
      <summary aria-description=${sectionHint(this.heading, 'details') ?? nothing}>${this.heading}</summary>
      <div><slot></slot></div>
    </details>`
  }
}
customElements.define('settings-details', SettingsDetails)
