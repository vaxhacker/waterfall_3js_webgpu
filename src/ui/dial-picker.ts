import type { TemplateResult } from 'lit'
import { FacePicker, type FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import styles from './styles/dial-picker.css'

/** A compact illustrated readout. Bind .value and .options, then handle
 * @choose just as for face-picker. The parent still owns the setting. */
export class DialPicker extends FacePicker {
  static override styles = [...FacePicker.styles, styles]
}
customElements.define('dial-picker', DialPicker)

/** Keep numeric stops (including fractions) as IDs. Labels can round,
 * scale or translate the value without changing what a choice writes. */
export function dialChoices(
  stops: readonly number[],
  label: (value: number) => string,
  draw: (value: number, index: number) => TemplateResult,
): FaceChoice[] {
  return stops.map((value, index) => {
    const diagram = draw(value, index)
    return { id: String(value), label: label(value), diagram, thumbnail: diagram }
  })
}
