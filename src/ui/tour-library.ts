import type { Preview } from './browser'
import { LitElement, html } from 'lit'
import type { Settings } from '../sim/settings'
import type { Tour } from '../sim/tours'
import { foundation } from './foundation'
import { emit } from './fields'
import { action } from './shared'
import { icon } from './icons'
import './tours'
import styles from './styles/tour-library.css'

/** A single browser and editor for named tours. The transport lives in the lab. */
export class TourLibrary extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    index: { type: Number },
    settings: { attribute: false },
    renderer: { attribute: false },
    activeTour: { attribute: false },
  }

  declare index: number
  declare settings?: Settings
  declare renderer?: Preview
  declare activeTour?: Tour

  focusSearch() {
    const editor = this.renderRoot.querySelector('tour-editor')?.shadowRoot
    editor?.querySelector('tour-picker')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }
  private close = () => emit(this, 'dismiss', null)

  protected override render() {
    return html`<div class="backdrop" @click=${this.close}></div>
      <section class="glass" role="dialog" aria-label="Tours">
        <header>
          ${icon('slideshow', 21)}
          <h2>Tours</h2>
          ${action('close', 'Close tours', this.close)}
        </header>
        <tour-editor .renderer=${this.renderer} .activeTour=${this.activeTour} .index=${this.index ?? 0}
          .settings=${this.settings}></tour-editor>
      </section>`
  }
}
customElements.define('tour-library', TourLibrary)
