import { html, LitElement } from 'lit'
import type { StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import style from './styles/reduction-meter.css'

/** Horizontal gain reduction meters. Worklets send positive dB of
 * attenuation. Read all the linked bands with one worklet request. */
export class ReductionMeter extends LitElement {
  static override styles = style
  static override properties = {
    active: { type: Boolean }, sample: { attribute: false }, bands: { attribute: false }, start: { type: Number },
  }
  declare active: boolean
  declare sample: () => StripReading | undefined
  declare bands: readonly string[]
  declare start: number

  private readonly meter = new VisibleMeter(this, 66, () => this.active, () => this.read(), () => this.read())
  protected override updated() { this.read() }

  private read() {
    const reading = this.active && this.meter.shown ? this.sample() : undefined
    const values = reading?.state === 'active' ? reading.values : undefined
    const bars = this.renderRoot.querySelectorAll('meter')
    for (const [index, bar] of bars.entries()) {
      const held = values?.[this.start + index] ?? 0
      const db = Number.isFinite(held) ? Math.max(0, held) : 0
      const text = db.toFixed(1) + ' dB'
      if (bar.getAttribute('aria-valuetext') === text) continue
      bar.value = db
      bar.setAttribute('aria-valuetext', text)
      bar.nextElementSibling!.textContent = text
    }
  }
  protected override render() {
    return html`${this.bands.map(name => html`<label>
      <span>${name}</span><meter min="0" max="30" aria-label=${name + ' gain reduction'}></meter><b></b>
    </label>`)}`
  }
}
customElements.define('reduction-meter', ReductionMeter)
