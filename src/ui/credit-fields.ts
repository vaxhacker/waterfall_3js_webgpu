import { html, LitElement } from 'lit'
import { maxMaker, maxTitle } from '../sim/shared-document'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/sharing-form.css'

export interface CreditText {
  heading: string
  maker: string
}

/** Two optional lines that travel with whatever is shared. */
export class CreditFields extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { heading: {}, maker: {} }
  declare heading: string
  declare maker: string

  private field(key: keyof CreditText, label: string, limit: number) {
    return html`<label>
      <span>${label} <small>optional</small></span>
      <input type="text" autocomplete="off" maxlength=${limit} .value=${this[key] ?? ''}
        @input=${(event: Event) =>
          emit<CreditText>(this, 'edit-credit', {
            heading: this.heading, maker: this.maker, [key]: (event.target as HTMLInputElement).value,
          })} />
    </label>`
  }
  protected override render() {
    return html`<div class="pair">
      ${this.field('heading', 'Title', maxTitle)} ${this.field('maker', 'Made by', maxMaker)}
    </div>`
  }
}
customElements.define('credit-fields', CreditFields)
