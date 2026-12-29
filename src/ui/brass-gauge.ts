import { html, LitElement, svg } from 'lit'
import { brassDefs, dot, line, spark, times } from '@waterfallsim/studio/ui/brass-art'
import styles from './styles/brass-gauge.css'

/** Full scale of the gauge. Quarter marks stay round numbers. */
const scales = [100, 200, 400, 800, 2000, 4000, 8000, 12000, 20000, 40000, 80000]
const point = (n: number) => (n >= 1000 ? `${n / 1000}k` : String(n))
const sweep = 232
const ornament = svg`<g fill="#dcc194" transform="translate(91 69) scale(.68) translate(-91 -67)">${spark(91, 67, 10)}${spark(80, 67, 3.5)}${spark(102, 67, 3.5)}
  <path d="M75 66Q58 65 55 58Q59 61 72 61Q70 63 75 66ZM73 69Q62 68 58 64L61 68L69 71ZM107 66Q124 65 127 58Q123 61 110 61Q112 63 107 66ZM109 69Q120 68 124 64L121 68L113 71Z"/></g>`
const plate = svg`${dot(91, 91, 90, '#100d12', '#625347')}${dot(91, 91, 88, '#211b21', '#08090b', 2)}${dot(91, 91, 86, 'url(#rim)', '#5d4130', 1.4)}
  <g opacity=".75">${times(160, i => line('M91 5v5', '#251512', 0.7, `rotate(${2.25 * i} 91 91)`))}</g>
  ${dot(91, 91, 82, 'url(#rim)', '#33201c', 1.2)}${dot(91, 91, 80, 'none', '#ffdfac', 0.9)}${dot(91, 91, 77, '#32201a', '#271e23', 2)}${dot(91, 91, 75, 'url(#face)', 'url(#rim)', 2)}
  ${times(81, j => line(`M91 21v${j % 10 ? (j % 5 ? 4 : 8) : 11}`, j % 10 ? '#c5a77d' : '#f8d799', j % 10 ? 1 : 1.6, `rotate(${sweep * (j / 80 - 0.5)} 91 91)`))}
  ${line('M26 122A72 72 0 1 1 156 122', '#e3bc83', 0.8)}${line('M39 115A57 57 0 1 1 143 115', '#dfb77b', 0.6)}`

/** A count on a brass dial with a counter. The scale is the first round one
 * that holds both the count and `room`, such as the most that could be
 * there, so the needle does not change scale while the count wanders.
 * `strip` lays it out in one line, with whatever is slotted at its end. */
export class BrassGauge extends LitElement {
  static override properties = { value: { type: Number }, room: { type: Number }, label: {}, caption: {}, strip: { type: Boolean, reflect: true } }
  static override styles = styles
  declare value: number
  declare room: number
  declare label: string
  declare caption: string
  declare strip: boolean
  constructor() {
    super()
    this.value = this.room = 0
    this.label = this.caption = ''
    this.strip = false
  }
  protected override render() {
    const { value } = this, need = Math.max(value, this.room)
    const top = scales.find(n => n >= need) ?? need, turn = Math.min(1, value / top) - 0.5
    return html`<div role="meter" aria-label=${this.label} aria-valuemin="0" aria-valuemax=${top} aria-valuenow=${value}>
      ${this.strip ? html`<svg aria-hidden="true" class="small" viewBox="0 0 48 36"><defs>${brassDefs}</defs>
          <path d="M4 29A21 21 0 1 1 44 29" stroke="#a88750" stroke-width="1.5" fill="none"/>
          ${times(21, i => line(`M24 5v${i % 5 ? 3 : 6}`, '#ffe3ae', 1, `rotate(${(i - 10) * 10.5} 24 24)`))}
          <path class="needle" d="M22 24L24 5L26 24Z" fill="#c998ff" style=${`transform:rotate(${210 * turn}deg)`}/>${dot(24, 24, 3, 'url(#rim)')}</svg>
          <b>${value}</b> ${this.caption.toLowerCase()}`
        : html`<svg aria-hidden="true" viewBox="0 0 182 182"><defs>${brassDefs}</defs>${plate}
          <g text-anchor="middle">${times(5, i => {
            const angle = sweep * (i / 4 - 0.5) * Math.PI / 180
            return svg`<text class="mark" x=${91 + 49 * Math.sin(angle)} y=${94 - 49 * Math.cos(angle)}>${point(i * top / 4)}</text>`
          })}${ornament}
          <rect x="57" y="116" width="68" height="25" rx="3" fill="#08070d" stroke="#796443" stroke-width="1.2"/>
          <text class="count" x="92" y="135">${String(value).padStart(4, '0')}</text><text class="caption" x="92" y="155">${this.caption}</text></g>
          <g class="needle" style=${`transform:rotate(${sweep * turn}deg)`}>
            <path d="M91 19 L94 89 L92 105 L90 105 L88 89Z" fill="#f2c184" stroke="#f8db9e" stroke-width=".5"/><path d="M91 19 L94 89 L91 93Z" fill="#bb733d"/>
            ${dot(91, 105, 4, '#19141c', '#dda862', 2)}</g>
          ${dot(91, 91, 9, 'url(#rim)', '#0f0b12')}${dot(91, 91, 5, '#180e14', '#fbda95', 0.8)}${dot(91, 91, 3, 'url(#violet)')}${dot(91, 91, 74, 'url(#lens)')}
          <path fill="#fff" opacity=".038" d="M21 70Q38 15 94 17Q133 20 151 48Q72 54 28 125Q10 96 21 70Z"/></svg>`}
    </div><slot></slot>`
  }
}
customElements.define('brass-gauge', BrassGauge)
