import { css, html, LitElement } from 'lit'
import type { Bus } from '@waterfallsim/studio/scene/strip-catalog'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/controllers/pad-dial'

export class HapticSend extends LitElement {
  static override properties = { bus: {}, compact: { type: Boolean } }
  static override styles = css`:host { display: block; min-width: 0; color: #ffc383; }`
  declare bus: Bus
  declare compact?: boolean
  private mix: FallsAudio['haptics'] | undefined
  private readonly refresh = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio) => { this.mix = audio.haptics })
    this.mix?.addEventListener('change', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.mix?.removeEventListener('change', this.refresh)
    this.mix = undefined
    super.disconnectedCallback()
  }
  protected override render() {
    return html`<pad-dial label="Haptics send" caption=${this.compact ? 'H' : 'Haptics'}
      ?compact=${this.compact} ?row=${!this.compact} warm unit=" dB"
      hint="Haptics · Send to controller vibration after pan. Double-click for off."
      .min=${-60} .max=${6} .step=${.1} .initial=${-60} .value=${this.mix?.send(this.bus) ?? -60}
      @dial-value=${(e: CustomEvent<number>) => this.mix?.setSend(this.bus, e.detail)}></pad-dial>`
  }
}
customElements.define('haptic-send', HapticSend)
