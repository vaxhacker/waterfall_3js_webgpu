import { html, LitElement } from 'lit'
import type { StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import style from './styles/studio-meter.css'

/** A passive tap on the existing processor. Neither a silent rack preview
 * nor a hidden panel needs an audio connection or a refresh timer. */
class StudioMeter extends LitElement {
  static override styles = style
  static override properties = {
    effect: {}, sample: { attribute: false }, active: { type: Boolean }, status: {},
  }
  declare effect: 'RIPTIDE' | 'MISTBANK'
  declare active: boolean
  declare status: string
  declare sample: () => StripReading | undefined
  private readonly visible = new VisibleMeter(this, 50, () => this.active)

  private bar(label: string, peak = 0) {
    const db = peakDb(peak)
    return html`<div class="bar"><span>${label}</span>
      <div class="scale"><div class="shade" style=${'width:' + (6 - db) * 100 / 66 + '%'}></div></div>
      <span ?data-hot=${db >= 0}>${db <= -60 ? '−∞' : db.toFixed(1)}</span></div>`
  }
  protected override render() {
    const rip = this.effect === 'RIPTIDE'
    const read = this.active && this.visible.shown ? this.sample() : undefined
    const values = read?.state === 'active' ? read.values : undefined
    const index = rip ? 2 : 0
    return html`<div class="heading">
      <span>Out · dBFS</span><span>${this.status}</span>
    </div>
    ${this.bar('L', values?.[index])}${this.bar('R', values?.[index + 1])}
    <div class="stats">${rip ? html`
      <span ?data-hot=${(values?.[0] ?? 0) > .01}>+ Clip</span>
      <span ?data-hot=${(values?.[1] ?? 0) > .01}>− Clip</span>
      <span>Limit ${(values?.[5] ?? 0).toFixed(1)} dB</span>` : html`
      <span>Duck ${Math.round(100 * (values?.[4] ?? 0))}%</span>
      <span ?data-lit=${(values?.[2] ?? 0) > .001}>Early</span>
      <span ?data-lit=${(values?.[3] ?? 0) > .001}>Late</span>`}</div>`
  }
}
customElements.define('studio-meter', StudioMeter)
