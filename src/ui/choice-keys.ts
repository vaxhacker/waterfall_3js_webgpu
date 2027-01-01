import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import group from './styles/choice-group.css'
import styles from './styles/choice-keys.css'

export interface ChoiceKey {
  id: string
  /** The color of a dot before the name. */
  tint?: string
}

/** A few named keys side by side, one of them down. The owner keeps the
 * choice and hears `choice` with the name of the key. With `wrap`, keys that
 * do not fit go on to the next line. */
export class ChoiceKeys extends LitElement {
  static override properties = { keys: { attribute: false }, chosen: {}, name: {} }
  static override styles = [...keyStyles, group, styles]
  declare keys: readonly ChoiceKey[]
  declare chosen: string
  declare name: string
  constructor() {
    super()
    this.keys = []
    this.chosen = ''
    this.name = ''
  }
  protected override render() {
    return html`<div role="group" aria-label=${this.name}>${this.keys.map(({ id, tint }) =>
      html`<button type="button" ?data-entry=${this.chosen === id} aria-pressed=${this.chosen === id} @click=${() => emit(this, 'choice', id)}>
        ${tint ? html`<i style=${`--tint:${tint}`}></i>` : nothing}${id}</button>`)}</div>`
  }
}
customElements.define('choice-keys', ChoiceKeys)
