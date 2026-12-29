import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { sceneFlashes } from '@waterfallsim/studio/scene/flashes'
import { presets, presetView } from '@waterfallsim/studio/scene/settings'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from '../styles/live-scene.css'
import '@waterfallsim/studio/ui/thumbnail'

/** A scene of the simulator as a photograph. It asks for a still when it
 * comes into view, and runs live only while `playing`. */
export class LiveScene extends LitElement {
  static override styles = styles
  static override properties = { index: { type: Number }, renderer: { attribute: false }, playing: { type: Boolean } }
  declare index: number
  declare renderer?: Preview | undefined
  declare playing: boolean
  private stop?: (() => void) | undefined
  private readonly seen = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) this.quit()
  })

  constructor() {
    super()
    this.index = 0
    this.playing = false
  }
  /** Scenes with lightning stay still, so that no page flashes by surprise. */
  static canPlay(index: number) {
    return !!presets[index] && !sceneFlashes(presetView(index))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.seen.observe(this)
    document.addEventListener('visibilitychange', this.quit)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.seen.disconnect()
    document.removeEventListener('visibilitychange', this.quit)
    // A cached page can come back with its Play key and picture intact.
    this.quit()
    this.halt()
  }
  private halt() {
    this.stop?.()
    this.stop = undefined
  }
  /** Give the graphics card back as soon as nobody can see the picture. */
  private readonly quit = () => {
    if (this.playing) emit(this, 'play', false)
  }
  protected override updated(changed: PropertyValues) {
    if (!changed.has('playing') && !changed.has('index') && !changed.has('renderer')) return
    this.halt()
    const canvas = this.renderRoot.querySelector('canvas')
    // The scene and tour libraries borrow the same GPU stage. A covered
    // illustration yields it until the reader explicitly starts it again.
    if (!this.renderer || !LiveScene.canPlay(this.index)) return this.quit()
    if (this.playing && canvas) this.stop = this.renderer(canvas, this.index)
  }
  protected override render() {
    const name = presets[this.index]?.name ?? ''
    return html`<span class="wait" aria-hidden="true">${name}</span>
      <scene-thumb priority .index=${this.index} role="img" aria-label=${`The scene ${name}`}></scene-thumb>
      ${this.playing && this.renderer ? html`<canvas data-tile width="640" height="360" aria-hidden="true"></canvas>` : nothing}`
  }
}
customElements.define('live-scene', LiveScene)
