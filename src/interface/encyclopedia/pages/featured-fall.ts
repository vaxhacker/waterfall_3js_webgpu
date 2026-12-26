import { html, LitElement, nothing } from 'lit'
import { entryOf } from '../index'
import { sceneIndex } from '../../../simulation/tours/tours'
import type { Preview } from '../../scenes/browser'
import { emit } from '../../controls/events'
import { hotWords } from '../parts/linked-text'
import focus from '../../controls/focus.css'
import styles from './featured-fall.css'
import { LiveScene } from './live-scene'
import { subjectPictures } from '../pictures/keys'
import '../parts/figure-canvas'
import '../parts/media-box'

const features = ['victoria', 'gullfoss', 'kaieteur', 'havasu', 'angel'].flatMap((id) => {
  const entry = entryOf(id)
  const scene = entry?.scenes?.[0]
  return entry && scene ? [{ entry, scene: sceneIndex(scene) }] : []
})
const still = (c: CanvasRenderingContext2D) => subjectPictures.falls(c, 320, 180)

/** A still in the Apps menu. In the book, motion only starts on request. */
export class FeaturedFall extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    renderer: { attribute: false }, preview: { type: Boolean }, index: { type: Number }, playing: { state: true },
  }
  declare renderer?: Preview | undefined
  declare preview: boolean
  declare index: number
  declare private playing: boolean

  constructor() {
    super()
    this.preview = this.playing = false
    this.index = 0
  }
  private readonly follow = (id: string) => emit(this, 'visit', id)
  protected override render() {
    const feature = features[this.index]
    if (!feature) return nothing
    const { entry, scene } = feature
    return html`<media-box
      featured .label=${entry.title} .caption=${entry.summary} .index=${this.index} .count=${features.length}
      ?plays=${!!this.renderer && LiveScene.canPlay(scene)} ?playing=${this.playing}
      @play=${(e: CustomEvent<boolean>) => (this.playing = e.detail)}
      @page=${(e: CustomEvent<number>) => {
        this.playing = false
        emit(this, 'amend', { feature: e.detail })
      }}
    >
      ${this.preview
        ? html`<figure-canvas .width=${320} .height=${180} .paint=${still}></figure-canvas>`
        : html`<live-scene .index=${scene} .renderer=${this.renderer} .playing=${this.playing}></live-scene>`}
      <span slot="heading">${hotWords(entry.title, entry.id, this.follow, `Open ${entry.title}`)}</span>
    </media-box>`
  }
}
customElements.define('featured-fall', FeaturedFall)
