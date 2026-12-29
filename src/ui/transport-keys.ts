import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { glyph } from '@waterfallsim/studio/ui/console-glyphs'
import part from './styles/console-part.css'
import styles from './styles/transport-keys.css'

const keys = [['reverse', -1, 'Run backward'], ['pause', 0, 'Hold'], ['play', 1, 'Run forward']] as const

/** Three round keys for anything that runs both ways. `direction` is −1, 0
 * or 1. Fires `transport` with the direction asked for. */
export class TransportKeys extends LitElement {
  static override properties = { direction: { type: Number }, subject: {}, disabled: { type: Boolean } }
  static override styles = [part, styles]
  declare direction: number
  /** What runs, for the names of the keys: "Hold the sky". */
  declare subject: string
  declare disabled: boolean
  constructor() {
    super()
    this.direction = 0
    this.subject = ''
    this.disabled = false
  }
  protected override render() {
    return html`<div role="group" aria-label=${('Transport ' + this.subject).trim()}>${keys.map(([mark, way, act]) => {
      const name = way ? act : `${act} ${this.subject}`.trim()
      return html`<button type="button" data-way=${way} aria-label=${name} data-tip=${name} aria-pressed=${this.direction === way} ?disabled=${this.disabled}
        @click=${() => emit(this, 'transport', way)}>${glyph(mark, 1.55)}</button>`
    })}</div>`
  }
}
customElements.define('transport-keys', TransportKeys)
