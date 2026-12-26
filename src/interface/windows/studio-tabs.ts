import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { emit } from '../controls/events'
import focus from '../controls/focus.css'
import styles from './studio-tabs.css'

export interface StudioTab<V extends string = string> {
  readonly id: V
  readonly label?: string
  readonly help: string
}

/** A tab is navigation only. Changing view never dispatches a settings edit.
 * The stable tablist stays above the independently scrollable detail. */
export class StudioTabs<T extends string = string> extends LitElement {
  static override properties = {
    tabs: { attribute: false },
    label: {},
    selected: {},
    reselect: { type: Boolean },
    scrollable: { type: Boolean, reflect: true },
  }
  static override styles = [focus, styles]
  declare tabs: readonly StudioTab<T>[]
  declare label: string
  declare selected: T
  /** Allow selecting the current tab to leave a temporary view such as search. */
  declare reselect?: boolean
  declare scrollable?: boolean

  private activate(id: T) {
    if (this.selected !== id || this.reselect) emit(this, 'change-view', id)
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus(options)
  }
  private keys(e: KeyboardEvent, i: number) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const n = this.tabs.length
    const j =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? n - 1
          : e.key === 'ArrowRight'
            ? (i + 1) % n
            : e.key === 'ArrowLeft'
              ? (i + n - 1) % n
              : -1
    const next = this.tabs[j]
    if (!next) return
    e.preventDefault()
    e.stopPropagation()
    this.activate(next.id)
    this.renderRoot.querySelector<HTMLElement>('#tab-' + j)?.focus({ preventScroll: true })
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected')) this.toTop()
  }
  /** Scroll back to the start, for new content under the same tab. */
  toTop() {
    this.renderRoot.querySelector('[role="tabpanel"]')?.scrollTo(0, 0)
  }
  protected override render() {
    if (!this.tabs?.length) return nothing
    const selected = this.tabs.findIndex((t) => t.id === this.selected)
    return html`<nav role="tablist" aria-label=${this.label}>
      ${this.tabs.map(
        ({ id, label, help }, i) => html`<button type="button" id=${'tab-' + i}
        data-tab=${id} role="tab" tabindex=${i === selected ? '0' : '-1'}
        aria-selected=${i === selected} aria-controls="view" aria-description=${help} data-tip=${help}
        @click=${() => this.activate(id)} @keydown=${(e: KeyboardEvent) => this.keys(e, i)}>${label ?? id}</button>`,
      )}
    <slot name="artwork"></slot>
    </nav>
    <div id="view" role="tabpanel" aria-labelledby=${'tab-' + selected} tabindex="0"><slot></slot></div>`
  }
}
customElements.define('studio-tabs', StudioTabs)
