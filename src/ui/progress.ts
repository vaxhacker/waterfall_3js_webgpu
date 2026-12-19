import { LitElement, html, nothing } from 'lit'
import track from './styles/progress.css'

// Native semantics remain inside the component. Labels and max are required
// only when the caller wants a different scale from a normalized [0, 1] value.
export class FlowProgress extends LitElement {
  static override properties = {
    label: { type: String },
    max: { type: Number },
    value: { type: Number },
    busy: { type: Boolean, reflect: true },
    description: { type: String },
  }
  static override styles = track
  declare label: string
  declare max: number
  declare value?: number
  declare busy: boolean
  declare description?: string
  constructor() {
    super()
    this.max = 1
    this.label = 'Progress'
    this.busy = false
  }
  protected override render() {
    return html`<progress
      aria-label=${this.label}
      aria-valuetext=${this.description || nothing}
      max=${this.max}
      value=${this.value ?? nothing}
    ></progress>`
  }
}
customElements.define('flow-progress', FlowProgress)
