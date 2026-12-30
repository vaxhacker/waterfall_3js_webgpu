import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import { LitElement, html, type PropertyValues } from 'lit'
import { sameTour, tourDuration, withFollow, type Follow, type Tour } from '@waterfallsim/studio/scene/tours'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { emit } from '@waterfallsim/studio/ui/events'
import { action } from '@waterfallsim/studio/ui/shared'
import { icon } from '@waterfallsim/studio/ui/icons'
import { findTour, firstTour, isRange, savedTours, tourActions, withKeptFollow } from '@waterfallsim/studio/ui/tours'
import type { TourPicker } from '@waterfallsim/studio/ui/tour-picker'
import '@waterfallsim/studio/ui/tour-picker'
import styles from './styles/tour-library.css'
import actions from './styles/tour-actions.css'

/** Select a show, cue its first shot and launch the transport. Drafts live
 * in the separate Tour Editor and cannot replace this selection. */
export class TourLibrary extends LitElement {
  static override styles = [...foundation, actions, styles]
  static override properties = {
    renderer: { attribute: false },
    activeTour: { attribute: false },
    selected: { state: true },
  }
  declare renderer?: Preview
  declare activeTour?: Tour
  declare selected: Tour
  private readonly saved = savedTours()
  private source: Tour | null

  constructor() {
    super()
    this.source = firstTour()
    this.selected = withKeptFollow(this.source)
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    const active = this.activeTour
    if (!changes.has('activeTour') || !active) return
    if (changes.get('activeTour') && sameTour(this.selected, active)) return
    this.source = findTour(active, this.saved) ?? null
    this.selected = active
  }
  async focusSearch() {
    // A keyboard opening mounts two nested views. The picker owns the
    // input and can finish rendering after the library has updated.
    await this.updateComplete
    const picker = this.renderRoot.querySelector<TourPicker>('tour-picker')
    if (!picker) return
    await picker.updateComplete
    if (picker.isConnected) picker.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }
  private select = ({ detail }: CustomEvent<Tour>) => {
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
  private follow(follow: Follow) {
    this.selected = withFollow(this.selected, follow)
    if (!this.held) emit(this, 'follow-tour', this.selected)
  }
  private close = () => emit(this, 'dismiss', null)
  protected override render() {
    return html`<div class="backdrop" @click=${this.close}></div>
      <section class="glass" role="dialog" aria-label="Tours">
        <header>
          ${icon('slideshow', 21)}
          <h2>Tours</h2>
          <span class="running-order" title=${this.selected.name}>
            <b>${this.selected.name || 'Untitled tour'}</b> ${tourDuration(this.selected)}
          </span>
          ${action('close', 'Close tours', this.close)}
        </header>
        <tour-picker .renderer=${this.renderer} .source=${this.source}
          .saved=${this.saved} .draft=${this.selected} @select-tour=${this.select}>
          ${tourActions(this.selected, mode => emit(this, mode, structuredClone(this.selected)))}
          <follow-action .tour=${this.selected} @follow-change=${({ detail }: CustomEvent<Follow>) => this.follow(detail)}
            @pointerdown=${this.hold} @pointerup=${this.release} @pointercancel=${this.release}
            @keydown=${inputDispatcher.focused(this.hold)} @keyup=${inputDispatcher.focused(this.release)} @focusout=${this.release}></follow-action>
          <button class="edit" aria-label="Edit tour" aria-description="Open a copy in the Tour Editor. Keep the current scene and playback."
            @click=${() => emit(this, 'edit-tour', this.selected)}>
            ${icon('sliders', 16)}Edit tour ${icon('right', 16)}
          </button>
        </tour-picker>
      </section>`
  }
}
customElements.define('tour-library', TourLibrary)
