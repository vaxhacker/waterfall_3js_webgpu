import { html, LitElement, nothing } from 'lit'
import styles from './styles/response-plot.css'

/** The host supplies the curves in SVG coordinates. This element owns no
 * processor, parameter registry or animation loop. A label makes it an image. */
export class ResponsePlot extends LitElement {
  static override styles = styles
  static override properties = {
    curve: {}, reference: {}, grid: {}, label: {}, compact: { type: Boolean, reflect: true },
  }
  declare curve: string
  declare reference?: string
  declare grid?: string
  declare label?: string
  declare compact: boolean

  protected override render() {
    const grid = this.grid ?? (this.compact ? 'M5 9H67M5 19H67M5 29H67M20 4V34M36 4V34M52 4V34' : '')
    return html`<svg viewBox=${this.compact ? '0 0 72 38' : '0 0 90 90'}
      role=${this.label ? 'img' : nothing} aria-label=${this.label ?? nothing}
      aria-hidden=${this.label ? nothing : 'true'}>
      <path part="grid" d=${grid}/>
      <path part="reference" d=${this.reference ?? ''}/>
      <path part="curve" d=${this.curve ?? ''}/>
    </svg>`
  }
}
customElements.define('response-plot', ResponsePlot)

/** A stable array of small plots for the indexed editor's picture menu. */
export function responseChoices(paths: readonly (readonly [string, string?])[]) {
  return paths.map(([curve, reference]) =>
    html`<response-plot compact .curve=${curve} .reference=${reference}></response-plot>`)
}
