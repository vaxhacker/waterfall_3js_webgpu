import { html, LitElement } from 'lit'
import { emit } from './fields'
import styles from './styles/color-plane.css'

export interface ColorPoint {
  saturation: number
  lightness: number
}

const percent = (value: number) => Math.max(0, Math.min(100, Math.round(value * 10) / 10))

/** The two HSL sliders beside this field provide its keyboard,
 * numeric, assistive technology and automation equivalents. */
export class ColorPlane extends LitElement {
  static override styles = styles
  static override properties = {
    hue: { type: Number },
    saturation: { type: Number },
    lightness: { type: Number },
  }
  declare hue: number
  declare saturation: number
  declare lightness: number

  private paint(event: PointerEvent) {
    const field = event.currentTarget as HTMLElement
    if (event.type === 'pointerdown') {
      if (event.button !== 0 || !event.isPrimary) return
      field.setPointerCapture(event.pointerId)
    }
    if (!field.hasPointerCapture(event.pointerId)) return
    const rect = field.getBoundingClientRect()
    const x = (100 * (event.clientX - rect.left)) / rect.width
    const y = (100 * (rect.bottom - event.clientY)) / rect.height
    const point: ColorPoint = {
      saturation: event.shiftKey ? this.saturation : percent(x),
      lightness: event.altKey ? this.lightness : percent(y),
    }
    emit(this, 'edit-color', point)
  }

  protected override render() {
    return html`<div aria-hidden="true" data-tip="Drag for saturation and lightness. Hold Shift to lock saturation or Alt to lock lightness."
      style=${'--hue:' + this.hue + ';--sat:' + this.saturation + '%;--light:' + this.lightness + '%'}
      @pointerdown=${this.paint} @pointermove=${this.paint}></div>`
  }
}
customElements.define('color-plane', ColorPlane)
