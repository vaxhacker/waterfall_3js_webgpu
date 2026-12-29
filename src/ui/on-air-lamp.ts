import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement } from 'lit'
import styles from './styles/on-air-lamp.css'

/** The sign above a studio door. `state` is `off`, `wait` or `on`. */
export class OnAirLamp extends LitElement {
  static override properties = { state: { reflect: true } }
  static override styles = styles
  declare state: 'off' | 'wait' | 'on'
  constructor() {
    super()
    this.state = 'off'
  }
  protected override render() {
    return html`<div aria-hidden="true"><b>${appTitles.onair}</b></div>`
  }
}
customElements.define('on-air-lamp', OnAirLamp)
