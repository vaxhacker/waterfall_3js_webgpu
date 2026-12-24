import type { Preview } from './browser'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { sameTour, type Ending, type Tour } from '../sim/tours'
import { foundation } from './foundation'
import { emit } from './fields'
import { action } from './shared'
import { icon } from './icons'
import { findTour, firstTour, savedTours, tourActions } from './tours'
import './tour-picker'
import styles from './styles/tour-library.css'
import actions from './styles/tour-actions.css'

/** Select a show, cue its first shot and launch the transport. Drafts live
 * in the separate Tour Editor and cannot replace this selection. */
export class TourLibrary extends LitElement {
  static override styles = [...foundation, actions, styles]
  static override properties = {
    renderer: { attribute: false },
    activeTour: { attribute: false },
    live: { attribute: false },
    selected: { state: true },
  }
  declare renderer?: Preview
  declare activeTour?: Tour
  /** Whether that tour has started. */
  declare live?: boolean
  declare selected: Tour
  private readonly saved = savedTours()
  private source: Tour | null

  constructor() {
    super()
    this.selected = this.source = firstTour()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    const active = this.activeTour
    if (!changes.has('activeTour') || !active) return
    if (changes.get('activeTour') && sameTour(this.selected, active)) return
    this.source = findTour(active, this.saved) ?? null
    this.selected = active
  }
  focusSearch() {
    this.renderRoot.querySelector('tour-picker')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }
  private select = ({ detail }: CustomEvent<Tour>) => {
    if (detail !== this.source) this.selected = this.source = detail
    emit(this, 'cue-tour', this.selected)
  }
  private get showing() {
    return !!this.activeTour && sameTour(this.activeTour, this.selected)
  }
  private end = (tour: Tour, ending: Ending) => {
    const { showing } = this
    this.selected = tour
    if (showing) emit(this, 'tour-ending', ending)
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
        <tour-picker .renderer=${this.renderer} .source=${this.source}
          .saved=${this.saved} .draft=${this.selected} @select-tour=${this.select}>
          ${tourActions(this.selected, this.end, mode => emit(this, mode, structuredClone(this.selected)))}
          ${this.live ? html`<div class="actions"><button ?disabled=${this.showing}
            aria-description="The tour on screen finishes its last scene first, even if it loops. Replaces a tour that already waits."
            @click=${() => emit(this, 'play-next', structuredClone(this.selected))}>${icon('right', 16)}Play after this one</button></div>` : nothing}
          <button class="edit" aria-label="Edit tour" aria-description="Open a copy in the Tour Editor. Keep the current scene and playback."
            @click=${() => emit(this, 'edit-tour', this.selected)}>
            ${icon('sliders', 16)}Edit tour ${icon('right', 16)}
          </button>
        </tour-picker>
      </section>`
  }
}
customElements.define('tour-library', TourLibrary)
