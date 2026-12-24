import type { Preview } from './browser'
import { LitElement, html, type PropertyValues } from 'lit'
import { sameTour, withFollow, type Follow, type Tour } from '../sim/tours'
import { foundation } from './foundation'
import { emit } from './fields'
import { action } from './shared'
import { icon } from './icons'
import { findTour, firstTour, isRange, savedTours, tourActions, withKeptFollow } from './tours'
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
    asks: { attribute: false },
    leading: { state: true },
    selected: { state: true },
  }
  declare renderer?: Preview
  declare activeTour?: Tour
  /** Opened to pick the tour that follows this one. */
  declare asks?: Tour
  /** The next tour picked here follows this one. */
  declare private leading: Tour | undefined
  declare selected: Tour
  private readonly saved = savedTours()
  private source: Tour | null

  constructor() {
    super()
    this.source = firstTour()
    this.selected = withKeptFollow(this.source)
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('asks')) this.leading = this.asks
    const active = this.activeTour
    if (!changes.has('activeTour') || !active) return
    if (changes.get('activeTour') && sameTour(this.selected, active)) return
    this.source = findTour(active, this.saved) ?? null
    this.selected = active
  }
  protected override updated(changes: PropertyValues) {
    // The button that had the focus is gone.
    if (changes.has('leading')) this.renderRoot.querySelector<HTMLElement>(this.leading ? '.edit' : 'follow-action')?.focus({ preventScroll: true })
  }
  focusSearch() {
    this.renderRoot.querySelector('tour-picker')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }
  private select = ({ detail }: CustomEvent<Tour>) => {
    const before = this.leading
    if (before) {
      const saved = this.saved.includes(detail)
      const morph = before.after?.morph && { morph: before.after.morph }
      this.leading = undefined
      return this.follow({ loop: false, after: { ...morph, tour: detail.name, ...(saved && { saved }) } }, before)
    }
    if (detail !== this.source) {
      this.source = detail
      this.selected = withKeptFollow(detail)
    }
    emit(this, 'cue-tour', this.selected)
  }
  /** The tour as it was when a slider was taken. Only where it is let go counts. */
  private held: Tour | undefined
  private readonly hold = (e: Event) => {
    if (isRange(e.composedPath()[0])) this.held ??= this.selected
  }
  private readonly release = () => {
    const { held, selected } = this
    this.held = undefined
    if (held && held !== selected) emit(this, 'follow-tour', selected)
  }
  private follow(follow: Follow, tour = this.selected) {
    this.selected = withFollow(tour, follow)
    if (!this.held) emit(this, 'follow-tour', this.selected)
  }
  private close = () => emit(this, 'dismiss', null)
  private readonly cancel = () => {
    if (this.asks) this.close()
    else this.leading = undefined
  }
  protected override render() {
    const before = this.leading
    return html`<div class="backdrop" @click=${this.close}></div>
      <section class="glass" role="dialog" aria-label="Tours">
        <header>
          ${icon('slideshow', 21)}
          <h2>${before ? `Which tour follows “${before.name}”?` : 'Tours'}</h2>
          ${action('close', 'Close tours', this.close)}
        </header>
        <tour-picker .renderer=${this.renderer} .source=${this.source}
          .saved=${this.saved} .draft=${this.selected} @select-tour=${this.select}>
          ${before ? html`<button class="edit" @click=${this.cancel}>Cancel</button>`
          : html`${tourActions(this.selected, mode => emit(this, mode, structuredClone(this.selected)))}
          <follow-action .tour=${this.selected} @follow-change=${({ detail }: CustomEvent<Follow>) => this.follow(detail)}
            @pointerdown=${this.hold} @pointerup=${this.release} @pointercancel=${this.release}
            @keydown=${this.hold} @keyup=${this.release} @focusout=${this.release}
            @pick-next=${() => { this.leading = this.selected }}></follow-action>
          <button class="edit" aria-label="Edit tour" aria-description="Open a copy in the Tour Editor. Keep the current scene and playback."
            @click=${() => emit(this, 'edit-tour', this.selected)}>
            ${icon('sliders', 16)}Edit tour ${icon('right', 16)}
          </button>`}
        </tour-picker>
      </section>`
  }
}
customElements.define('tour-library', TourLibrary)
