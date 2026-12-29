import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from './styles/focus.css'
import styles from './styles/page-rocker.css'

/** Two rocker keys that turn through named pages of controls.
 *
 * @fires turn the page to show, counted from 0
 */
export class PageRocker extends LitElement {
  static override properties = {
    pages: { attribute: false },
    page: { type: Number },
    subject: {},
  }
  static override styles = [focus, styles]
  declare pages: readonly string[]
  declare page: number
  declare subject: string

  private key(step: number) {
    const to = (this.page + step + this.pages.length) % this.pages.length
    const label = `${step > 0 ? 'Next' : 'Previous'} ${this.subject} controls`
    return html`<button type="button" aria-label=${label} aria-description=${this.pages[to] ?? ''}
      data-tip=${`${this.pages[to]} · ${to + 1} of ${this.pages.length}`} @click=${() => emit(this, 'turn', to)}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d=${step > 0 ? 'M5 2l6 6-6 6' : 'M11 2L5 8l6 6'}/></svg>
    </button>`
  }
  protected override render() {
    return html`${this.key(-1)}${this.key(1)}
      <span role="status">${this.subject}: ${this.pages[this.page]}, page ${this.page + 1} of ${this.pages.length}</span>`
  }
}
customElements.define('page-rocker', PageRocker)
