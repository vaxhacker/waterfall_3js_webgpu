import { LitElement, html } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import focus from './styles/focus.css'
import styles from './styles/status-lamps.css'

export interface StatusLamp {
  id: string
  label: string
  /** Lit: reaching the picture. Held: set, but something stops it. */
  state: 'lit' | 'held' | 'off'
  text: string
}

/** A row of labeled lamps. Each names its state in words, so color is never
 * the only sign. Pressing one reports `pick` with its id.
 * @fires pick */
export class StatusLamps extends LitElement {
  static override properties = { label: {}, lamps: { attribute: false }, hint: {} }
  static override styles = [focus, styles]
  declare label: string
  declare hint: string
  declare lamps: readonly StatusLamp[]

  constructor() {
    super()
    this.label = this.hint = ''
    this.lamps = []
  }
  protected override render() {
    return html`<ul aria-label=${this.label}>${repeat(this.lamps, lamp => lamp.id, ({ id, label, state, text }) => html`<li>
      <button type="button" data-lamp=${id} data-state=${state} aria-description=${this.hint} @click=${() => emit(this, 'pick', id)}>
        <i aria-hidden="true"></i><b>${label}</b> <span>${text}</span>
      </button></li>`)}</ul>`
  }
}
customElements.define('status-lamps', StatusLamps)
