import { html, LitElement } from 'lit'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/rack-device.css'

/** An instrument stays mounted when folded. Only its owner remembers
 * the view state, independently from power, presets and the signal graph. */
export class RackDevice extends LitElement {
  static override properties = {
    heading: {}, number: { type: Number }, folded: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles]
  declare heading: string
  declare number: number
  declare folded: boolean

  private toggle() {
    emit(this,'fold-device', !this.folded)
  }

  protected override render() {
    return html`<header @dblclick=${(event:MouseEvent)=>{
      if (!(event.target as Element).closest('button')) this.toggle()
    }}>
      <button type="button" aria-controls="face" aria-expanded=${!this.folded}
        aria-label=${(this.folded?'Expand ':'Fold ')+this.heading}
        @click=${(event:MouseEvent)=>{ if(event.detail <= 1)this.toggle() }}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7"/>
        </svg>
      </button>
      <span>${String(this.number).padStart(2,'0')}</span>
      <h3>${this.heading}</h3>
    </header>
    <div id="face" ?hidden=${this.folded}><slot></slot></div>`
  }
}
customElements.define('rack-device',RackDevice)
