import { html, LitElement, nothing, svg } from 'lit'
import { Pen } from '@waterfallsim/studio/ui/ink'
import ink from './styles/ink.css'
import styles from './styles/clip-art-checkbox.css'

/** How high above its foot to point, from the right, to touch the check mark. */
export const markHeight = 94

const { part, flat, lines } = new Pen()
/** The light and the dark half of a square bevel. */
const bevel = (x: number, y: number, size: number, width: number) => {
  const right = x + size, bottom = y + size, corners = `${right - width},${y + width}* `, end = ` ${x + width},${bottom - width}*`
  return [
    `${x},${bottom}* ${x},${y}* ${right},${y}* ${corners}${x + width},${y + width}*${end}`,
    `${x},${bottom}* ${right},${bottom}* ${right},${y}* ${corners}${right - width},${bottom - width}*${end}`,
  ] as const
}
const [outerLight, outerDark] = bevel(3, 48, 104, 4), [innerDark, innerLight] = bevel(12.5, 57.5, 85, 5)

const box = svg`${lines('black', '0,152.8,.5 18,153.2,3.6 66,153,4.6 101,152,3.4 114,150.4,.5')}
  ${part('face', '3,48* 107,48* 107,152* 3,152*')}${flat('white', outerLight)}${flat('edge', outerDark)}
  ${flat('edge', innerDark)}${flat('white', innerLight)}${flat('paper', '17.5,62.5* 92.5,62.5* 92.5,137.5* 17.5,137.5*')}
  ${lines('black', '12.5,142,1.4 12.5,57.5,2.6', '12.5,57.5,2.6 97,57.5,1.4')}`
const mark = svg`${part('mark', '19,97* 32.6,86.6* 41,95 48.6,108.6* 62,83 81,54 103,27.4* 112.4,34.6* 92,62 74,95 60,130 53,138.6 45.6,138.4 40,131 31,113')}
  ${lines('sheen', '26,96,.6 34,97.4,3 45,114,.6', '59,96,.6 78,65.4,3.4 102,34.6,.8')}`

/** A check box from a nineties settings page, the size of a crate. The mark is
 * brushed on and does not quite stay inside. It is a picture and not a control,
 * and decorative: say in text what is done. */
export class ClipArtCheckbox extends LitElement {
  static override properties = { checked: { type: Boolean } }
  static override styles = [ink, styles]
  declare checked: boolean

  constructor() {
    super()
    this.checked = false
  }
  protected override render() {
    return html`<svg viewBox="0 0 112 156" aria-hidden="true">${box}${this.checked ? mark : nothing}</svg>`
  }
}
customElements.define('clip-art-checkbox', ClipArtCheckbox)
