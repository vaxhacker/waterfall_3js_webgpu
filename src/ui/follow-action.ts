import { LitElement, html, nothing } from 'lit'
import { tourExit } from '../sim/next-tour'
import type { SlideOptions } from '../sim/slides'
import { followAction, followActions, readTransition, type Follow, type FollowAction, type Tour } from '../sim/tours'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import './morph'
import './transition-fields'
import styles from './styles/follow-action.css'
import segments from './styles/segments.css'

const about: Record<FollowAction, readonly [sign: Parameters<typeof icon>[0], tip: string]> = {
  Stop: ['end', 'The tour rests on its last scene.'],
  Loop: ['repeat', 'The tour starts again.'],
  'Another tour': ['onward', 'A tour that you pick starts when this one ends.'],
  Random: ['die', 'A random tour starts when this one ends, and another after that.'],
}

/** What happens when a tour ends, with the change into the tour that follows.
 * Compact, it is an icon that opens the list of choices.
 *
 * @fires follow-change the new follow action
 * @fires pick-next to choose the tour that follows
 */
export class FollowActionChoice extends LitElement {
  static override styles = [...foundation, segments, styles]
  static override properties = { tour: { attribute: false }, compact: { type: Boolean, reflect: true } }
  declare tour: Tour
  declare compact: boolean

  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('.tour, [aria-pressed=true]')?.focus(options)
  }
  private readonly pick = () => emit(this, 'pick-next', null)
  private change(follow: Follow) {
    emit(this, 'follow-change', follow)
  }
  private choose(action: FollowAction) {
    if (action === 'Another tour') return this.pick()
    const { morph } = this.tour.after ?? {}
    this.change({ loop: action === 'Loop', after: action === 'Random' ? { ...(morph && { morph }) } : undefined })
  }
  private shape({ detail }: CustomEvent<Partial<SlideOptions>>) {
    const morph = readTransition({ ...tourExit(this.tour), ...detail })
    this.change({ loop: false, after: { ...this.tour.after, morph } })
  }
  private list(current: FollowAction) {
    const { after } = this.tour
    const [sign, tip] = about[current]
    return html`<label data-tip=${`Follow action · ${after?.tour === undefined ? tip : `“${after.tour}” starts when this tour ends.`}`}>
      ${icon(sign, 16)}
      <select aria-label="Follow action" @change=${(e: Event) => {
        // The list closes over the live scene, which has keys of its own.
        const select = e.currentTarget as HTMLSelectElement
        const action = select.value as FollowAction
        select.value = current
        select.blur()
        this.choose(action)
      }}>
        ${followActions.map((action) => html`<option .selected=${action === current}>${action}</option>`)}
      </select>
    </label>`
  }
  private next() {
    const { after } = this.tour
    if (!after) return nothing
    const options = tourExit(this.tour)
    return html`${after.tour === undefined ? nothing : html`<button type="button" class="tour" aria-label=${`Next tour: ${after.tour}`}
        data-tip="Pick another one." @click=${this.pick}>${icon('slideshow', 15)}<span>${after.tour}</span>${icon('down', 13)}</button>`}
      <details>
        <summary>Morph settings</summary>
        <transition-fields label="Change into the next tour" .options=${options} @transition-change=${this.shape}></transition-fields>
        <morph-controls expanded .options=${options} @shape-change=${this.shape}></morph-controls>
        ${after.morph ? html`<button type="button" class="usual" @click=${() => {
          const { morph, ...rest } = after
          this.change({ loop: false, after: rest })
        }}>Use the usual morph</button>` : nothing}
      </details>`
  }
  protected override render() {
    const current = followAction(this.tour)
    if (this.compact) return this.list(current)
    return html`<span id="name">Follow action</span>
      <div class="segments" role="group" aria-labelledby="name">
        ${followActions.map((action) => html`<button type="button" aria-pressed=${action === current}
          data-tip=${about[action][1]} @click=${() => this.choose(action)}>${action}</button>`)}
      </div>
      ${this.next()}`
  }
}
customElements.define('follow-action', FollowActionChoice)
