import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, type PropertyValues } from 'lit'
import { TitlePress } from '@waterfallsim/studio/ui/titles/press'
import { TitleFrames, type TourTitles } from '@waterfallsim/studio/ui/titles/tour-titles'
import styles from './styles/title-overlay.css'

/** The title of a tour over its scenes. Pointers go through it, and without one
 * its canvas has no pixels and nothing runs. */
export class TitleOverlay extends LitElement {
  static override properties = { titles: { attribute: false }, bare: { type: Boolean, reflect: true } }
  static override styles = styles
  declare titles?: TourTitles
  /** The toolbars are hidden. Otherwise titles keep clear of them, by the padding in the style sheet. */
  declare bare: boolean
  private readonly press = new TitlePress()
  private readonly frames = new TitleFrames(() => this.draw())
  private room = { top: 0, bottom: 0 }

  constructor() {
    super()
    observeSize(this, () => this.measure())
    this.bare = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.frames.follow(this.titles)
  }
  override disconnectedCallback() {
    this.frames.follow(undefined)
    super.disconnectedCallback()
  }
  protected override render() {
    return html`<canvas aria-hidden="true" width="0" height="0"></canvas>`
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('titles')) this.frames.follow(this.titles)
    if (changed.has('bare')) this.measure()
  }
  private measure() {
    const { paddingTop, paddingBottom } = getComputedStyle(this)
    this.room = { top: parseFloat(paddingTop), bottom: parseFloat(paddingBottom) }
    this.draw()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas'), picture = this.titles?.picture
    if (!canvas) return true
    if (!picture) {
      if (canvas.width) canvas.width = canvas.height = 0
      this.press.forget()
      return true
    }
    // Letters gain nothing beyond twice the pixels of a page, and a large
    // screen would pay for them with every frame of an entrance.
    const { clientWidth, clientHeight } = this
    const density = Math.min(devicePixelRatio, 2, Math.sqrt(6e6 / Math.max(1, clientWidth * clientHeight)))
    const width = Math.round(clientWidth * density), height = Math.round(clientHeight * density)
    if (!width || !height) return true
    const paper = canvas.getContext('2d')!
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    else paper.clearRect(0, 0, width, height)
    this.press.paint(paper, picture, { width, height, top: this.room.top * density, bottom: this.room.bottom * density })
    return true
  }
}
customElements.define('title-overlay', TitleOverlay)
