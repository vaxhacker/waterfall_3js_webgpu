import { html, LitElement, type PropertyValues } from 'lit'
import { emit } from '../events'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/find-list.css'
import type { IconName } from './pixel-icon'
import './pixel-icon'

export interface ListItem {
  id: string
  title: string
  note?: string
  icon?: IconName
  /** Small pictures at the right, such as "has a scene". */
  marks?: readonly IconName[]
}

/** A sunken white list. Arrow keys and letters move the bar, Enter or a
 * double click opens the item. `choose` tells what the bar is on. */
export class FindList extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = { label: {}, items: { attribute: false }, chosen: {}, empty: {} }
  declare label: string
  declare items: readonly ListItem[]
  declare chosen: string
  declare empty: string
  private typed = ''
  private typedAt = 0
  /** What stands around a list may make it shorter once the bar has moved. */
  private readonly resize = new ResizeObserver(() => this.show())

  constructor() {
    super()
    this.label = this.chosen = ''
    this.empty = 'Nothing found.'
    this.items = []
  }
  private get at() { return this.items.findIndex(({ id }) => id === this.chosen) }
  /** Move the bar from outside, as a text box above the list does. */
  step(by: number) {
    this.pick(this.at < 0 ? 0 : this.at + by)
  }
  enter() {
    this.open(this.chosen || this.items[0]?.id)
  }
  private pick(index: number) {
    const item = this.items[Math.min(this.items.length - 1, Math.max(0, index))]
    if (item && item.id !== this.chosen) emit(this, 'choose', item.id)
  }
  private open(id: string | undefined) {
    if (id) emit(this, 'open', id)
  }
  private readonly key = (event: KeyboardEvent) => {
    const page = 8
    const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -page, PageDown: page }[event.key]
    if (step !== undefined) this.step(step)
    else if (event.key === 'Home') this.pick(0)
    else if (event.key === 'End') this.pick(this.items.length - 1)
    else if (event.key === 'Enter') this.enter()
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing jumps to the next title that starts that way.
      const now = performance.now()
      this.typed = (now - this.typedAt > 800 ? '' : this.typed) + event.key.toLowerCase()
      this.typedAt = now
      const from = this.typed.length > 1 ? this.at : this.at + 1
      const order = [...this.items.slice(Math.max(0, from)), ...this.items.slice(0, Math.max(0, from))]
      const found = order.find(({ title }) => title.toLowerCase().startsWith(this.typed))
      if (found) emit(this, 'choose', found.id)
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  /** Bring the bar into view, and leave the page around the list alone. */
  private show() {
    const list = this.renderRoot.querySelector('ul')
    const bar = list?.querySelector('[aria-selected="true"]')?.getBoundingClientRect()
    if (!list || !bar) return
    const { top, bottom } = list.getBoundingClientRect()
    list.scrollTop += Math.min(0, bar.top - top - 2) + Math.max(0, bar.bottom - bottom + 2)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('chosen') || changed.has('items')) this.show()
  }
  protected override render() {
    const { items, chosen } = this
    if (!items.length) return html`<p>${this.empty}</p>`
    return html`<ul
      role="listbox" tabindex="0" aria-label=${this.label}
      aria-activedescendant=${this.at < 0 ? '' : `item-${this.at}`}
      @keydown=${this.key}
    >${items.map(({ id, title, note, icon, marks = [] }, i) => html`<li
        id=${`item-${i}`} role="option" aria-selected=${id === chosen} data-hint=${note ?? title}
        @click=${() => { this.pick(i); emit(this, 'press', id) }} @dblclick=${() => this.open(id)}
      >${icon ? html`<pixel-icon .name=${icon}></pixel-icon>` : ''}<span class="title">${title}</span>${marks.map((mark) => html`<pixel-icon class="mark" .name=${mark}></pixel-icon>`)}</li>`)}</ul>`
  }
}
customElements.define('find-list', FindList)
