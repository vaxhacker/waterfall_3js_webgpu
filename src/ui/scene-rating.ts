import { html, LitElement, nothing } from 'lit'
import { criteria, criterionIds, mostStars } from '../sim/scene-ratings'
import { ratingsSaved, rateScene, sceneRatings, watchRatings } from './scene-ratings-store'
import './star-rating'
import styles from './styles/scene-rating.css'

/** The stars of one scene. Every click is saved at once, and all of these
 * for the same scene show it. */
export class SceneRatingRows extends LitElement {
  static override styles = styles
  static override properties = { scene: {} }
  declare scene: string
  private release: (() => void) | undefined

  constructor() {
    super()
    this.scene = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    this.release = watchRatings(() => this.requestUpdate())
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.release?.()
    super.disconnectedCallback()
  }
  protected override render() {
    const { scene } = this, rating = sceneRatings().get(scene) ?? {}
    return html`${criterionIds.map(id => html`<star-rating .label=${criteria[id]} .most=${mostStars} .value=${rating[id] ?? 0}
      ?disabled=${!scene} @rate=${(e: CustomEvent<number>) => {
        e.stopPropagation()
        rateScene(scene, id, e.detail)
      }}></star-rating>`)}${ratingsSaved() ? nothing : html`<small role="status">This browser can’t save ratings. They last until the page closes.</small>`}`
  }
}
customElements.define('scene-rating', SceneRatingRows)
