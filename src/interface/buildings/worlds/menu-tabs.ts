import { html, LitElement } from 'lit'
import { emit } from '../../controls/events'
import focus from '../../controls/focus.css'
import styles from './menu-tabs.css'

export interface MenuTab { id: string; letter: string }

/** A Motif menu bar used as tabs. Where the names do not fit, one option
 * button holds them all. Choosing a tab only changes the view. The underlined
 * letters work while the bar has the keyboard. */
export class MenuTabs extends LitElement {
  static override styles = [focus, styles]
  static override properties = { tabs: { attribute: false }, selected: {}, label: {}, narrow: { type: Boolean, reflect: true } }
  declare tabs: readonly MenuTab[]
  declare selected: string
  declare label: string
  declare narrow?: boolean

  private choose(id: string) {
    if (id !== this.selected) emit(this, 'change-view', id)
  }
  private readonly keys = async (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const { tabs } = this, n = tabs.length, i = tabs.findIndex(tab => tab.id === this.selected)
    const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[n - 1]
      : event.key === 'ArrowRight' ? tabs[(i + 1) % n] : event.key === 'ArrowLeft' ? tabs[(i + n - 1) % n]
      : tabs.find(tab => tab.letter.toLowerCase() === event.key.toLowerCase())
    if (!next) return
    event.preventDefault()
    event.stopPropagation()
    this.choose(next.id)
    await new Promise(requestAnimationFrame)
    this.renderRoot.querySelector<HTMLElement>('[aria-selected=true]')?.focus({ preventScroll: true })
  }
  protected override render() {
    const { tabs, selected, label } = this
    if (this.narrow) return html`<label class="option">
        <select aria-label=${label} aria-description="Choose which settings are listed below."
          @change=${(e: Event) => this.choose((e.currentTarget as HTMLSelectElement).value)}>
          ${tabs.map(({ id }) => html`<option .selected=${id === selected}>${id}</option>`)}</select><i></i></label>`
    return html`<nav role="tablist" aria-label=${label} @keydown=${this.keys}>${tabs.map(({ id, letter }) => {
      const at = id.indexOf(letter)
      return html`<button type="button" role="tab" aria-label=${id} aria-selected=${id === selected} tabindex=${id === selected ? 0 : -1}
        aria-description=${`List the settings under ${id}.`} @click=${() => this.choose(id)}>${id.slice(0, at)}<u>${letter}</u>${id.slice(at + 1)}</button>`
    })}</nav>`
  }
}
customElements.define('menu-tabs', MenuTabs)
