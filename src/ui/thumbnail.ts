import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { presets } from '@waterfallsim/studio/scene/settings'
import type { PictureRequest } from '@waterfallsim/studio/ui/scene-pictures'
import thumbnail from './styles/thumbnail.css'

/** Only cards in view may request a GPU frame. Keep the finished image
 * stationary behind optional live playback and never show a recycled tile. */
export class SceneThumb extends LitElement {
  static override properties = { index: { type: Number } }
  static override styles = thumbnail
  declare index: number
  private static observer: IntersectionObserver | undefined
  private visible = false
  private pending: AbortController | undefined
  private url = ''
  private cached = false
  override connectedCallback() {
    super.connectedCallback()
    SceneThumb.observer ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.target as SceneThumb).visibility(e.isIntersecting)
      },
      { threshold: 0 },
    )
    SceneThumb.observer.observe(this)
  }
  override disconnectedCallback() {
    SceneThumb.observer?.unobserve(this)
    this.visibility(false)
    if (this.url) {
      this.url = ''
      this.requestUpdate()
    }
    super.disconnectedCallback()
  }
  private visibility(visible: boolean) {
    this.visible = visible
    if (visible) {
      this.load()
      if (!this.url) this.requestUpdate()
    } else {
      this.pending?.abort()
      this.pending = undefined
    }
  }
  private load() {
    if (!this.isConnected || this.url || this.pending || !presets[this.index]) return
    const priority = this.hasAttribute('priority')
    // Reopening a detail can paint an existing URL in its first Lit update.
    // Storage and rendering still wait for the visibility observer.
    const memoryOnly = !this.visible
    if (memoryOnly && !priority) return
    this.pending = new AbortController()
    const { signal } = this.pending
    const index = this.index
    let immediate = true
    this.dispatchEvent(
      new CustomEvent<PictureRequest>('scene-picture', {
        bubbles: true,
        composed: true,
        detail: {
          index,
          priority,
          memoryOnly,
          signal,
          display: (url) => {
            if (signal.aborted || this.index !== index) return
            this.url = url
            this.cached = immediate
            this.pending = undefined
            this.requestUpdate()
          },
        },
      }),
    )
    immediate = false
    if (memoryOnly) {
      this.pending?.abort()
      this.pending = undefined
    }
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('index')) {
      this.pending?.abort()
      this.pending = undefined
      this.url = ''
      this.load()
    }
  }
  protected override render() {
    // The live canvas only needs a slot on a card which has entered view.
    if (!this.visible && !this.url) return nothing
    return html`${
      this.url
        ? keyed(
            this.url,
            html`<img src=${this.url} ?data-cached=${this.cached} alt="" decoding="async" draggable="false" />`,
          )
        : nothing
    }<slot></slot>`
  }
}
customElements.define('scene-thumb', SceneThumb)
