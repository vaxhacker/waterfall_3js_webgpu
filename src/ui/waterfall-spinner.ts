import { html, LitElement, nothing } from 'lit'
import styles from './styles/waterfall-spinner.css'

/** Silent in-engine footage over the matching still. Leave the still
 * uncovered if the browser blocks playback or the format is unsupported. */
export class WaterfallSpinner extends LitElement {
  static override styles = styles
  private readonly still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  private readonly refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.still.addEventListener('change', this.refresh)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.still.removeEventListener('change', this.refresh)
    this.renderRoot.querySelector('video')?.pause()
  }
  protected override render() {
    return this.still.matches
      ? nothing
      : html`<video
          aria-hidden="true" playsinline loop autoplay .muted=${true}
          src="intro.webm"
          @playing=${(e: Event) => (e.currentTarget as HTMLVideoElement).classList.add('playing')}
        ></video>`
  }
}
customElements.define('waterfall-spinner', WaterfallSpinner)
