import { LitElement, html, nothing } from 'lit'
import { tourExit } from '@waterfallsim/studio/scene/next-tour'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import { followAction, followActions, readTransition, type Follow, type FollowAction, type Tour } from '@waterfallsim/studio/scene/tours'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/morph'
import '@waterfallsim/studio/ui/transition-fields'
import styles from './styles/follow-action.css'
import segments from './styles/segments.css'

const about: Record<FollowAction, readonly [sign: Parameters<typeof icon>[0], tip: string]> = {
  Stop: ['end', 'The tour rests on its last scene.'],
  Loop: ['repeat', 'The tour starts again.'],
  Random: ['die', 'A random tour starts when this one ends, and another after that.'],
}

/** What happens when a tour ends, with the change into the tour that follows.
 * Compact, it is an icon that opens the list of choices.
 *
 * @fires follow-change the new follow action
 */
export class FollowActionChoice extends LitElement {
  static override styles = [...foundation, segments, styles]
  static override properties = { tour: { attribute: false }, compact: { type: Boolean, reflect: true } }
  declare tour: Tour
  declare compact: boolean

  override focus(options?: FocusOptions) {
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('[aria-pressed=true]')?.focus(options))
  }
  private change(follow: Follow) {
    emit(this, 'follow-change', follow)
  }
  private choose(action: FollowAction) {
    const { morph } = this.tour.after ?? {}
    this.change({ loop: action === 'Loop', after: action === 'Random' ? { ...(morph && { morph }) } : undefined })
  }
  private shape({ detail }: CustomEvent<Partial<SlideOptions>>) {
    const morph = readTransition({ ...tourExit(this.tour), ...detail })
    this.change({ loop: false, after: { ...this.tour.after, morph } })
  }
  private list(current: FollowAction) {
    const [sign, tip] = about[current]
    return html`<label data-tip=${`Follow action · ${tip}`}>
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
    if (!this.tour.after) return nothing
    const options = tourExit(this.tour)
    return html`<details>
        <summary>Morph settings</summary>
        <div class="morph">
          <transition-fields label="Change into the next tour" .options=${options} @transition-change=${this.shape}></transition-fields>
          <morph-controls tour expanded .options=${options} @shape-change=${this.shape}></morph-controls>
        </div>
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
