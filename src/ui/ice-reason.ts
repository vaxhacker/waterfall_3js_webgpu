import { html, LitElement } from 'lit'
import type { Settings } from '../sim/settings'
import { iceReason } from './ice-forms'
import styles from './styles/ice-reason.css'
import { VisibleMeter } from './visible-meter'

/** Why the falls hold more or less ice than was asked for. */
export class IceReason extends LitElement {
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
    return html`<p data-tip="Cold exposure and Time lapse grow or melt ice from the amount you set. Set both to zero to keep exactly what you set.">
      ${iceReason(asked, now, this.readTime?.() ?? 0, !!this.running)}</p>`
  }
}
customElements.define('ice-reason', IceReason)
