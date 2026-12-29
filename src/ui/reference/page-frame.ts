import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/page-frame.css'
import type { TitleBand } from '@waterfallsim/studio/ui/reference/title-band'
import '@waterfallsim/studio/ui/reference/title-band'

/** The browser can report zero once a window has been detached. Store each
 * visible reading position without scheduling a Lit render on scroll. */
export function rememberPlace(event: Event) {
  const element = event.currentTarget
  if (element instanceof HTMLElement) emit(element, 'reading-position', element.scrollTop)
}

/** Shared scroll position and heading focus for the reference views. */
export class PageFrame extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = { heading: {}, paper: { type: Boolean, reflect: true } }
  declare heading: string
  /** Allow the whole page to scroll for long, illustrated content. */
  declare paper: boolean

  constructor() {
    super()
    this.heading = ''
    this.paper = false
  }
  override focus() {
    this.renderRoot.querySelector<TitleBand>('title-band')?.focus()
  }
  /** How far down the page the reader is. */
  get place() { return this.renderRoot.querySelector('.page')?.scrollTop ?? 0 }
  set place(value) {
    const page = this.renderRoot.querySelector('.page')
    if (page) page.scrollTop = value
  }
  protected override render() {
    return html`<div class="page" @scroll=${rememberPlace}>
      <title-band .heading=${this.heading}></title-band>
      <div class="content"><slot></slot></div>
    </div>`
  }
}
customElements.define('page-frame', PageFrame)
