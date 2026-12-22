import { html, LitElement } from 'lit'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/page-frame.css'
import type { IconName } from './pixel-icon'
import type { TitleBand } from './title-band'
import './title-band'

/** A raised window with a title band and one page inside it. */
export class PageFrame extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = { icon: {}, kicker: {}, heading: {}, paper: { type: Boolean, reflect: true } }
  declare icon?: IconName
  declare kicker: string
  declare heading: string
  /** A cream page that scrolls, instead of a gray panel of controls. */
  declare paper: boolean

  constructor() {
    super()
    this.kicker = this.heading = ''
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
    return html`<div class="page">
      <title-band .icon=${this.icon} .kicker=${this.kicker} .heading=${this.heading}></title-band>
      <div class="content"><slot></slot></div>
    </div>`
  }
}
customElements.define('page-frame', PageFrame)
