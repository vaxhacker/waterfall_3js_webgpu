import { html, LitElement } from 'lit'
import '../../controls/drag-target'
import type { Pull } from '../../controls/drag-target'
import { emit } from '../../controls/events'
import styles from './stream-arrow.css'

/** Pixels for a speed. A slow stream still has an arrow to take hold of. */
export const arrowLength = (value: number, most: number, room: number) => Math.sign(value) * room * Math.sqrt(Math.abs(value) / most)
export const arrowValue = (length: number, most: number, room: number) => Math.sign(length) * most * Math.min(1, Math.abs(length) / room) ** 2

/** A stream on a chart, as an arrow with its speed beside it. Pull its head
 * down the stream or up. The window has a slider with the same value.
 * @fires stream-held with whether a hand has the arrow
 * @fires stream with the new speed */
export class StreamArrow extends LitElement {
  static override styles = styles
  static override properties = { value: { type: Number }, most: { type: Number }, room: { type: Number }, text: {} }
  declare value: number
  declare most: number
  /** Pixels from still water to the fastest. */
  declare room: number
  declare text: string
  private start = 0

  constructor() {
    super()
    this.value = 0
    this.most = 1
    this.room = 100
    this.text = ''
  }
  private readonly take = () => {
    this.start = arrowLength(this.value, this.most, this.room)
    emit(this, 'stream-held', true)
  }
  private readonly move = ({ detail: { up } }: CustomEvent<Pull>) => {
    emit(this, 'stream', arrowValue(this.start - up, this.most, this.room))
  }
  protected override render() {
    const length = arrowLength(this.value, this.most, this.room), way = length < 0 ? -1 : 1, tip = way * Math.max(3, Math.abs(length))
    const feathers = Array.from({ length: Math.max(0, Math.floor((Math.abs(length) - 16) / 9)) + 1 }, (_, i) => `M-7 ${way * (9 * i - 5)}L0 ${way * 9 * i}L7 ${way * (9 * i - 5)}`)
    return html`<svg aria-hidden="true">
        <path d="M0 0V${tip.toFixed(1)}"/><path class="feathers" d=${feathers.slice(0, 5).join('')}/>
        <path class="head" d="M-8 0L0 ${15 * way}L8 0Z" transform="translate(0 ${tip.toFixed(1)})"/>
        <text x="15" y=${(tip + way * 7 + 4).toFixed(1)}>${this.text}</text>
      </svg>
      <drag-target quiet style="top:${(tip + way * 7).toFixed(1)}px" @pull-start=${this.take} @pull=${this.move}
        @pull-end=${() => emit(this, 'stream-held', false)}></drag-target>`
  }
}
customElements.define('stream-arrow', StreamArrow)
