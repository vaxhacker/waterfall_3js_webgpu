import { LitElement, html } from 'lit'
import './reference/drag-handle'
import styles from './styles/picture-dial.css'

export interface PictureDialSpec {
  id: string
  label: string
  value: number
  min: number
  max: number
  step: number
  text: string
  hint: string
  /** Position in picture units, and the shift that adds one to the value. */
  at: readonly [x: number, y: number]
  along: readonly [x: number, y: number]
  /** Put the caption on this side of the grip. */
  side?: 'left' | 'right'
  idle?: boolean
}

/** A grip on a picture with its name and value beside it. Drag it, or use
 * the arrow keys. It reports `adjust`, and the picture decides what moves. */
export class PictureDial extends LitElement {
  static override properties = { spec: { attribute: false }, width: { type: Number }, height: { type: Number } }
  static override styles = styles
  declare spec: PictureDialSpec
  declare width: number
  declare height: number

  protected override render() {
    const { label, text, at, along, value, min, max, step, hint, side = 'right', idle } = this.spec
    const place = `left:${100 * at[0] / this.width}%;top:${100 * at[1] / this.height}%`
    return html`<drag-handle .label=${label} .text=${text} .hint=${hint} .value=${value}
        .min=${min} .max=${max} .step=${step} .at=${at} .along=${along}
        .width=${this.width} .height=${this.height}></drag-handle>
      <span class=${side} ?data-idle=${idle} aria-hidden="true" style=${place}><b>${label}</b> ${text}</span>`
  }
}
customElements.define('picture-dial', PictureDial)
