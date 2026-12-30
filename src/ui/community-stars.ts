import { html, LitElement, nothing } from 'lit'
import { failure, myStars, rate, type Rated } from '@waterfallsim/studio/ui/community-client'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/star-rating'
import styles from './styles/community-stars.css'

// The tile, inspector and playback strip can show the same vote. Share an
// in-flight selection so a second click cannot create a second receipt.
const pending = new Map<string, number>()
const controls = new Set<CommunityStars>()

export class CommunityStars extends LitElement {
  static override styles = [...keyStyles, styles]
  static override properties = { sceneId: {}, sceneTitle: {}, compact: { type: Boolean, reflect: true } }
  declare sceneId: string
  declare sceneTitle: string
  declare compact: boolean
  private result?: { id: string; error?: string; label: string }

  override connectedCallback() {
    super.connectedCallback()
    controls.add(this)
  }
  override disconnectedCallback() {
    controls.delete(this)
    super.disconnectedCallback()
  }
  private async vote(event: CustomEvent<number>) {
    event.stopPropagation()
    const id = this.sceneId, stars = event.detail
    if (pending.has(id)) return
    pending.set(id, stars)
    for (const control of controls) if (control.sceneId === id) control.requestUpdate()
    let response: Rated | undefined, error: string | undefined
    try {
      response = await rate(id, 'overall', stars)
    } catch (e) {
      error = failure(e)
    } finally {
      pending.delete(id)
    }
    for (const control of controls) {
      if (control.sceneId !== id) continue
      control.result = error ? { id, error, label: 'Rating not saved' }
        : { id, label: stars ? 'Rated ' + stars + ' out of 5' : 'Rating removed' }
      control.requestUpdate()
      if (response) emit(control, 'community-rated', response)
    }
  }
  protected override render() {
    const id = this.sceneId, saving = pending.get(id)
    const result = this.result?.id === id ? this.result : undefined
    return html`<star-rating ?compact=${this.compact}
      .label=${this.compact ? 'Rate ' + this.sceneTitle : 'Your rating'}
      hint="Vote anonymously. Select the same star again to remove your vote."
      .value=${saving ?? myStars(id, 'overall')} ?disabled=${saving !== undefined}
      @rate=${this.vote}></star-rating>
      <span role="status">${saving !== undefined ? 'Saving rating' : result?.label}</span>
      ${saving === undefined && result?.error ? html`<small role="alert">Couldn’t save. ${result.error}</small>` : nothing}`
  }
}
customElements.define('community-stars', CommunityStars)
