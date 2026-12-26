import { html, LitElement } from 'lit'
import styles from './styles/tone-strip.css'

/** A row of color chips that runs from shade to light. */
export class ToneStrip extends LitElement {
  static override styles = styles
  static override properties = { tones: { attribute: false }, label: {} }
  declare tones: readonly string[]
  declare label: string

  protected override render() {
    return html`<span>${this.label}</span><div aria-hidden="true">
      ${this.tones.map(tone => html`<i style=${'background-color:' + tone}></i>`)}
    </div>`
  }
}
customElements.define('tone-strip', ToneStrip)
