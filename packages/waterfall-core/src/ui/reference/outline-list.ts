import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/outline-list.css'

export interface OutlineItem {
  id: string
  title: string
  /** 0 for a main heading, 1 for one under it. */
  level: number
}

/** The headings of a long page, in a list that jumps to them. */
export class OutlineList extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = { label: {}, items: { attribute: false }, current: {} }
  declare label: string
  declare items: readonly OutlineItem[]
  declare current: string

  constructor() {
    super()
    this.label = 'Outline'
    this.items = []
    this.current = ''
  }
  protected override render() {
    return html`<nav aria-label=${this.label}><b aria-hidden="true">${this.label}</b>
      <ul>${this.items.map(({ id, title, level }) => html`<li class=${level ? 'sub' : ''}>
        <button type="button" aria-current=${id === this.current ? 'location' : 'false'} data-tip=${`Goes to ${title}`} @click=${() => emit(this, 'jump', id)}>${title}</button>
      </li>`)}</ul>
    </nav>`
  }
}
customElements.define('outline-list', OutlineList)
