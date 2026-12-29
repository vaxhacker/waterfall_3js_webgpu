import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from '../styles/media-box.css'
import '@waterfallsim/studio/ui/reference/tool-key'

/** A framed picture with its caption and keys. It can hold several pictures
 * and pages through them. */
export class MediaBox extends LitElement {
  static override styles = styles
  static override properties = {
    label: {}, caption: {}, index: { type: Number }, count: { type: Number },
    playing: { type: Boolean }, plays: { type: Boolean }, enlarges: { type: Boolean },
  }
  /** The name of the picture on show. */
  declare label: string
  declare caption: string
  declare index: number
  declare count: number
  declare playing: boolean
  /** The picture moves, so it has a play key. */
  declare plays: boolean
  /** The picture has a larger version to open. */
  declare enlarges: boolean

  constructor() {
    super()
    this.label = this.caption = ''
    this.index = 0
    this.count = 1
    this.playing = this.plays = this.enlarges = false
  }
  private turn(by: number) {
    emit(this, 'page', (this.index + by + this.count) % this.count)
  }
  protected override render() {
    return html`<figure>
      <div class="picture"><slot></slot></div>
      <div class="keys">
        ${this.plays ? html`<tool-key compact icon=${this.playing ? 'pause' : 'play'} label=${this.playing ? 'Pause' : 'Play'} hint=${this.playing ? 'Holds the picture still' : 'Sets the picture moving'} @click=${() => emit(this, 'play', !this.playing)}></tool-key>` : ''}
        ${this.enlarges ? html`<tool-key compact icon="enlarge" label="Enlarge" hint="Opens the picture at full size" @click=${() => emit(this, 'enlarge', null)}></tool-key>` : ''}
        <slot name="keys"></slot>
        ${this.count > 1 ? html`<span class="pages">
          <tool-key compact icon="back" label="Previous picture" hint="Shows the picture before this one" @click=${() => this.turn(-1)}></tool-key>
          <span aria-live="polite">${this.index + 1} of ${this.count}</span>
          <tool-key compact icon="forward" label="Next picture" hint="Shows the next picture" @click=${() => this.turn(1)}></tool-key>
        </span>` : ''}
      </div>
      <figcaption><slot name="heading"><b>${this.label}</b></slot>${this.caption ? html`<span> ${this.caption}</span>` : ''}</figcaption>
    </figure>`
  }
}
customElements.define('media-box', MediaBox)
