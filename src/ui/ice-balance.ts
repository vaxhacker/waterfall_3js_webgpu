import { html, LitElement } from 'lit'
import type { Settings } from '../sim/settings'
import { iceReason } from './ice-forms'
import styles from './styles/ice-balance.css'
import { VisibleMeter } from './visible-meter'

/** The ice that was asked for beside the ice that results, and why. */
export class IceBalance extends LitElement {
  static override styles = styles
  static override properties = {
    asked: { attribute: false },
    now: { attribute: false },
    running: { type: Boolean },
    readTime: { attribute: false },
  }
  declare asked: Settings
  declare now: Settings
  declare running?: boolean
  declare readTime?: () => number

  constructor() {
    super()
    new VisibleMeter(this, 500, () => !!this.running && !!this.asked?.iceGrowth)
  }

  protected override render() {
    const { asked, now } = this
    return html`<dl>
      <div class="asked"><dt>You set</dt><dd>${Math.round(asked.freeze)}%</dd></div>
      <div class="now"><dt>Frozen now</dt><dd>${Math.round(now.freeze)}%</dd></div>
    </dl>
    <p data-tip="Cold exposure and Time lapse grow or melt ice from the amount you set. Set both to zero to keep exactly what you set.">
      ${iceReason(asked, now, this.readTime?.() ?? 0, !!this.running)}</p>`
  }
}
customElements.define('ice-balance', IceBalance)
