import { LitElement, html } from 'lit'
import { instrumentIds, instruments, isInstrument, type InstrumentId } from './instrument-catalog'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/instrument-menu.css'

/** Select an app to open or focus it. Selection is navigation only. */
export class InstrumentMenu extends LitElement {
  static override properties = { open: { attribute: false } }
  static override styles = [...foundation, styles]
  declare open?: ReadonlySet<InstrumentId>
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('select')?.focus(options)
  }
  private choose(e: Event) {
    const menu = e.currentTarget as HTMLSelectElement
    const id = menu.value
    menu.value = ''
    if (isInstrument(id)) emit(this, 'open-instrument', id)
  }
  protected override render() {
    return html`<select aria-label="Open an instrument" aria-description="Open or bring forward a window. Keeps playback and current settings."
      title="Apps · Open a water, sky, video or sound instrument" @change=${this.choose}>
      <option value="" disabled selected>Apps</option>
      ${(['Water', 'Sky', 'Video', 'Sound'] as const).map(
        (group) => html`<optgroup label=${group}>
        ${instrumentIds
          .filter((id) => instruments[id].group === group)
          .map(
            (id) =>
              html`<option value=${id}>${instruments[id].title}${this.open?.has(id) ? ' · open' : ''}</option>`,
          )}
      </optgroup>`,
      )}
    </select>`
  }
}
customElements.define('instrument-menu', InstrumentMenu)
